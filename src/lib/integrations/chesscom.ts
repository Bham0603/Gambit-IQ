import { NormalizedGame, ChesscomResumeCursor } from "@/types";
import { splitMultiGamePgn, parseAndNormalizeGame } from "../chess/pgn-parser";
import { sanitizeUsername } from "../validations";

const CHESSCOM_BASE_URL = "https://api.chess.com/pub";
const USER_AGENT = `${process.env.CHESSCOM_APP_NAME || "GambitIQ"}/1.0 (${process.env.CHESSCOM_CONTACT_EMAIL || "support@gambitiq.com"})`;
const REQUEST_TIMEOUT_MS = 15000;

export interface ChesscomFetchResult {
  success: boolean;
  games: NormalizedGame[];
  fetchedCount: number;
  skippedCount: number;
  cachedArchiveHits: number;
  statusCode?: number;
  errorMessage?: string;
  isRateLimited?: boolean;
  isIncomplete?: boolean;
  retryAfterSeconds?: number;
  resumeCursor?: ChesscomResumeCursor | null;
}

export interface ChesscomProfile {
  username: string;
  player_id: number;
  url: string;
  name?: string;
  status: string;
}

function parseRetryAfterSeconds(headerVal: string | null, fallbackSeconds: number = 30): number {
  if (!headerVal) return fallbackSeconds;
  const numeric = Number(headerVal);
  if (!Number.isNaN(numeric) && numeric > 0) {
    return Math.min(Math.ceil(numeric), 300);
  }
  const dateMs = Date.parse(headerVal);
  if (!Number.isNaN(dateMs)) {
    const diff = Math.ceil((dateMs - Date.now()) / 1000);
    if (diff > 0) return Math.min(diff, 300);
  }
  return fallbackSeconds;
}

/**
 * Validates player existence against Chess.com PubAPI with timeout and 429 handling.
 */
export async function verifyChesscomPlayer(username: string): Promise<{
  exists: boolean;
  profile?: ChesscomProfile;
  error?: string;
  isRateLimited?: boolean;
  retryAfterSeconds?: number;
}> {
  const clean = sanitizeUsername(username);
  if (!clean) {
    return { exists: false, error: "Username cannot be empty" };
  }

  try {
    const res = await fetch(`${CHESSCOM_BASE_URL}/player/${clean}`, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: 3600 },
    });

    if (res.status === 404) {
      return { exists: false, error: `Chess.com player "${clean}" not found.` };
    }

    if (res.status === 429) {
      const retryAfterSeconds = parseRetryAfterSeconds(res.headers.get("retry-after"), 30);
      return {
        exists: false,
        isRateLimited: true,
        retryAfterSeconds,
        error: `Chess.com API rate limit reached. Please wait ${retryAfterSeconds}s before trying again.`,
      };
    }

    if (!res.ok) {
      return { exists: false, error: `Chess.com API returned status ${res.status}` };
    }

    const data: ChesscomProfile = await res.json();
    return { exists: true, profile: data };
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      exists: false,
      error: isTimeout
        ? "Chess.com API request timed out. Please try again."
        : err instanceof Error
        ? err.message
        : "Failed to connect to Chess.com",
    };
  }
}

/**
 * Downloads public games for a player from Chess.com PubAPI.
 * - Sequential monthly archive downloads (newest-first)
 * - HTTP 304 ETag caching awareness
 * - HTTP 429 cooldown & checkpoint resume_cursor
 * - Request timeouts (AbortSignal.timeout)
 */
export async function fetchChesscomGames(
  username: string,
  maxGames: number = 50,
  resumeCursor?: Partial<ChesscomResumeCursor> | null
): Promise<ChesscomFetchResult> {
  const clean = sanitizeUsername(username);
  const targetLimit = resumeCursor?.remainingGamesNeeded ?? maxGames;

  // Respect active retry cooldown without blocking the request
  if (resumeCursor?.retryAfterIso) {
    const retryMs = Date.parse(resumeCursor.retryAfterIso);
    if (!Number.isNaN(retryMs) && retryMs > Date.now()) {
      const retryAfterSeconds = Math.ceil((retryMs - Date.now()) / 1000);
      return {
        success: false,
        games: [],
        fetchedCount: 0,
        skippedCount: 0,
        cachedArchiveHits: 0,
        statusCode: 429,
        isRateLimited: true,
        isIncomplete: true,
        retryAfterSeconds,
        errorMessage: `Chess.com cooldown active. Please wait ${retryAfterSeconds}s before resuming.`,
        resumeCursor: {
          provider: "chesscom",
          username: clean,
          archives: resumeCursor.archives,
          nextArchiveIndex: resumeCursor.nextArchiveIndex ?? 0,
          remainingGamesNeeded: targetLimit,
          etags: resumeCursor.etags,
          retryAfterIso: resumeCursor.retryAfterIso,
        },
      };
    }
  }

  // Skip re-verifying player when resuming an existing archive cursor
  if (!resumeCursor?.archives) {
    const verify = await verifyChesscomPlayer(clean);
    if (!verify.exists) {
      const retryIso = verify.isRateLimited
        ? new Date(Date.now() + (verify.retryAfterSeconds ?? 30) * 1000).toISOString()
        : null;
      return {
        success: false,
        games: [],
        fetchedCount: 0,
        skippedCount: 0,
        cachedArchiveHits: 0,
        statusCode: verify.isRateLimited ? 429 : undefined,
        errorMessage: verify.error,
        isRateLimited: verify.isRateLimited,
        isIncomplete: Boolean(verify.isRateLimited),
        retryAfterSeconds: verify.retryAfterSeconds,
        resumeCursor: verify.isRateLimited
          ? {
              provider: "chesscom",
              username: clean,
              nextArchiveIndex: 0,
              remainingGamesNeeded: targetLimit,
              retryAfterIso: retryIso,
              lastError: verify.error ?? null,
            }
          : null,
      };
    }
  }

  const etags: Record<string, string> = { ...(resumeCursor?.etags || {}) };
  let reversedArchives: string[] = resumeCursor?.archives ? [...resumeCursor.archives] : [];

  try {
    if (reversedArchives.length === 0) {
      const archivesRes = await fetch(`${CHESSCOM_BASE_URL}/player/${clean}/games/archives`, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: "no-store",
      });

      if (archivesRes.status === 429) {
        const retryAfterSeconds = parseRetryAfterSeconds(archivesRes.headers.get("retry-after"), 30);
        return {
          success: false,
          games: [],
          fetchedCount: 0,
          skippedCount: 0,
          cachedArchiveHits: 0,
          statusCode: 429,
          isRateLimited: true,
          isIncomplete: true,
          retryAfterSeconds,
          errorMessage: `Chess.com archive list rate-limited (429). Retry after ${retryAfterSeconds}s.`,
          resumeCursor: {
            provider: "chesscom",
            username: clean,
            nextArchiveIndex: 0,
            remainingGamesNeeded: targetLimit,
            etags,
            retryAfterIso: new Date(Date.now() + retryAfterSeconds * 1000).toISOString(),
            lastError: "HTTP 429 on archive list",
          },
        };
      }

      if (!archivesRes.ok) {
        return {
          success: false,
          games: [],
          fetchedCount: 0,
          skippedCount: 0,
          cachedArchiveHits: 0,
          statusCode: archivesRes.status,
          errorMessage: `Failed to fetch game archives for ${clean} (Status: ${archivesRes.status})`,
        };
      }

      const archivesData: { archives: string[] } = await archivesRes.json();
      const archives = archivesData.archives || [];

      if (archives.length === 0) {
        return {
          success: true,
          games: [],
          fetchedCount: 0,
          skippedCount: 0,
          cachedArchiveHits: 0,
          isIncomplete: false,
          resumeCursor: null,
        };
      }

      reversedArchives = [...archives].reverse();
    }

    const startIndex = Math.max(0, resumeCursor?.nextArchiveIndex ?? 0);
    const collectedGames: NormalizedGame[] = [];
    let totalFetched = 0;
    let skippedCount = 0;
    let cachedArchiveHits = 0;

    for (let idx = startIndex; idx < reversedArchives.length; idx++) {
      if (collectedGames.length >= targetLimit) {
        break;
      }

      const archiveUrl = reversedArchives[idx];
      const pgnUrl = `${archiveUrl}/pgn`;
      const headers: Record<string, string> = {
        "User-Agent": USER_AGENT,
        Accept: "application/x-chess-pgn, text/plain",
      };
      if (etags[archiveUrl]) {
        headers["If-None-Match"] = etags[archiveUrl];
      }

      let pgnRes: Response;
      try {
        pgnRes = await fetch(pgnUrl, {
          headers,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          cache: "no-store",
        });
      } catch (fetchErr) {
        const isTimeout =
          fetchErr instanceof Error && (fetchErr.name === "TimeoutError" || fetchErr.name === "AbortError");
        const msg = isTimeout
          ? "Chess.com archive request timed out. Partial games preserved for resume."
          : fetchErr instanceof Error
          ? fetchErr.message
          : "Network error downloading Chess.com archive.";
        return {
          success: collectedGames.length > 0,
          games: collectedGames.slice(0, targetLimit),
          fetchedCount: totalFetched,
          skippedCount,
          cachedArchiveHits,
          isIncomplete: true,
          errorMessage: msg,
          resumeCursor: {
            provider: "chesscom",
            username: clean,
            archives: reversedArchives,
            nextArchiveIndex: idx,
            remainingGamesNeeded: Math.max(1, targetLimit - collectedGames.length),
            etags,
            lastError: msg,
          },
        };
      }

      // HTTP 304 Not Modified: cached archive has no new games since last ETag
      if (pgnRes.status === 304) {
        cachedArchiveHits++;
        continue;
      }

      if (pgnRes.status === 429) {
        const retryAfterSeconds = parseRetryAfterSeconds(pgnRes.headers.get("retry-after"), 30);
        return {
          success: collectedGames.length > 0,
          games: collectedGames.slice(0, targetLimit),
          fetchedCount: totalFetched,
          skippedCount,
          cachedArchiveHits,
          statusCode: 429,
          isRateLimited: true,
          isIncomplete: true,
          retryAfterSeconds,
          errorMessage: `Rate limit reached during Chess.com archive download. Retry after ${retryAfterSeconds}s to resume.`,
          resumeCursor: {
            provider: "chesscom",
            username: clean,
            archives: reversedArchives,
            nextArchiveIndex: idx,
            remainingGamesNeeded: Math.max(1, targetLimit - collectedGames.length),
            etags,
            retryAfterIso: new Date(Date.now() + retryAfterSeconds * 1000).toISOString(),
            lastError: "HTTP 429 during monthly archive fetch",
          },
        };
      }

      if (!pgnRes.ok) {
        continue;
      }

      const responseEtag = pgnRes.headers.get("etag");
      if (responseEtag) {
        etags[archiveUrl] = responseEtag;
      }

      const pgnText = await pgnRes.text();
      const rawGames = splitMultiGamePgn(pgnText);
      totalFetched += rawGames.length;

      // Archives contain games chronologically; reverse for newest-first
      const reversedRawGames = [...rawGames].reverse();

      for (const raw of reversedRawGames) {
        if (collectedGames.length >= targetLimit) break;
        const normalized = parseAndNormalizeGame(raw, "chesscom", clean);
        if (normalized.isValid) {
          collectedGames.push(normalized);
        } else {
          skippedCount++;
        }
      }
    }

    return {
      success: true,
      games: collectedGames.slice(0, targetLimit),
      fetchedCount: totalFetched,
      skippedCount,
      cachedArchiveHits,
      isIncomplete: false,
      resumeCursor: null,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    const msg = isTimeout
      ? "Chess.com request timed out. You can resume this import job."
      : err instanceof Error
      ? err.message
      : "Unexpected error fetching Chess.com games";
    return {
      success: false,
      games: [],
      fetchedCount: 0,
      skippedCount: 0,
      cachedArchiveHits: 0,
      isIncomplete: isTimeout,
      errorMessage: msg,
      resumeCursor: isTimeout
        ? {
            provider: "chesscom",
            username: clean,
            archives: reversedArchives.length > 0 ? reversedArchives : undefined,
            nextArchiveIndex: resumeCursor?.nextArchiveIndex ?? 0,
            remainingGamesNeeded: targetLimit,
            etags,
            lastError: msg,
          }
        : null,
    };
  }
}
