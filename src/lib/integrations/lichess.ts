import { NormalizedGame, LichessResumeCursor } from "@/types";
import { splitMultiGamePgn, parseAndNormalizeGame } from "../chess/pgn-parser";
import { sanitizeUsername } from "../validations";

const LICHESS_BASE_URL = "https://lichess.org/api";
const USER_AGENT = "GambitIQ/1.0 (support@gambitiq.com)";
const LICHESS_RATE_LIMIT_COOLDOWN_SECONDS = 60;
const REQUEST_TIMEOUT_MS = 20000;

export interface LichessFetchResult {
  success: boolean;
  games: NormalizedGame[];
  fetchedCount: number;
  skippedCount: number;
  statusCode?: number;
  errorMessage?: string;
  isRateLimited?: boolean;
  isIncomplete?: boolean;
  retryAfterSeconds?: number;
  resumeCursor?: LichessResumeCursor | null;
}

function parseLichessRetrySeconds(retryAfterHeader: string | null): number {
  if (retryAfterHeader) {
    const parsed = Number(retryAfterHeader);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return Math.max(LICHESS_RATE_LIMIT_COOLDOWN_SECONDS, Math.min(Math.ceil(parsed), 300));
    }
  }
  return LICHESS_RATE_LIMIT_COOLDOWN_SECONDS;
}

/**
 * Validates public player existence on Lichess with timeout and 60s 429 cooldown enforcement.
 */
export async function verifyLichessPlayer(username: string): Promise<{
  exists: boolean;
  error?: string;
  isRateLimited?: boolean;
  retryAfterSeconds?: number;
}> {
  const clean = sanitizeUsername(username);
  if (!clean) {
    return { exists: false, error: "Username cannot be empty" };
  }

  try {
    const res = await fetch(`${LICHESS_BASE_URL}/user/${clean}`, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: 3600 },
    });

    if (res.status === 404) {
      return { exists: false, error: `Lichess player "${clean}" does not exist.` };
    }

    if (res.status === 429) {
      const retryAfterSeconds = parseLichessRetrySeconds(res.headers.get("retry-after"));
      return {
        exists: false,
        isRateLimited: true,
        retryAfterSeconds,
        error: `Lichess API rate limit reached (HTTP 429). Please wait ${retryAfterSeconds} seconds before resuming.`,
      };
    }

    if (!res.ok) {
      return { exists: false, error: `Lichess API responded with status ${res.status}` };
    }

    return { exists: true };
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      exists: false,
      error: isTimeout
        ? "Lichess API connection timed out."
        : err instanceof Error
        ? err.message
        : "Failed to connect to Lichess API",
    };
  }
}

/**
 * Fetches recent games in PGN format from Lichess public API.
 * On HTTP 429, persists a 60-second cooldown timestamp in `resumeCursor` and
 * returns immediately without holding the HTTP request open for 60 seconds.
 */
export async function fetchLichessGames(
  username: string,
  maxGames: number = 50,
  resumeCursor?: Partial<LichessResumeCursor> | null
): Promise<LichessFetchResult> {
  const clean = sanitizeUsername(username);
  const targetLimit = Math.min(resumeCursor?.remainingGamesNeeded ?? maxGames, 100);

  // Enforce persisted 60s cooldown immediately without sleeping inside the HTTP handler
  if (resumeCursor?.retryAfterIso) {
    const retryMs = Date.parse(resumeCursor.retryAfterIso);
    if (!Number.isNaN(retryMs) && retryMs > Date.now()) {
      const retryAfterSeconds = Math.ceil((retryMs - Date.now()) / 1000);
      return {
        success: false,
        games: [],
        fetchedCount: 0,
        skippedCount: 0,
        statusCode: 429,
        isRateLimited: true,
        isIncomplete: true,
        retryAfterSeconds,
        errorMessage: `Lichess 60-second cooldown active. Please wait ${retryAfterSeconds}s before resuming.`,
        resumeCursor: {
          provider: "lichess",
          username: clean,
          nextUntilMs: resumeCursor.nextUntilMs ?? null,
          remainingGamesNeeded: targetLimit,
          retryAfterIso: resumeCursor.retryAfterIso,
          lastError: resumeCursor.lastError ?? null,
        },
      };
    }
  }

  // Only verify player on initial fetch (not when resuming from an already-validated cursor)
  if (!resumeCursor?.nextUntilMs && !resumeCursor?.retryAfterIso) {
    const verify = await verifyLichessPlayer(clean);
    if (!verify.exists) {
      const cooldown = verify.retryAfterSeconds ?? LICHESS_RATE_LIMIT_COOLDOWN_SECONDS;
      return {
        success: false,
        games: [],
        fetchedCount: 0,
        skippedCount: 0,
        statusCode: verify.isRateLimited ? 429 : undefined,
        errorMessage: verify.error,
        isRateLimited: verify.isRateLimited,
        isIncomplete: Boolean(verify.isRateLimited),
        retryAfterSeconds: verify.isRateLimited ? cooldown : undefined,
        resumeCursor: verify.isRateLimited
          ? {
              provider: "lichess",
              username: clean,
              nextUntilMs: null,
              remainingGamesNeeded: targetLimit,
              retryAfterIso: new Date(Date.now() + cooldown * 1000).toISOString(),
              lastError: verify.error ?? "HTTP 429 on profile verification",
            }
          : null,
      };
    }
  }

  try {
    const params = new URLSearchParams({
      max: String(targetLimit),
      moves: "true",
      tags: "true",
      clocks: "true",
      opening: "true",
      finished: "true",
      sort: "dateDesc",
    });

    if (resumeCursor?.nextUntilMs) {
      params.set("until", String(resumeCursor.nextUntilMs));
    }

    const res = await fetch(`${LICHESS_BASE_URL}/games/user/${clean}?${params.toString()}`, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/x-chess-pgn",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (res.status === 429) {
      const retryAfterSeconds = parseLichessRetrySeconds(res.headers.get("retry-after"));
      const retryAfterIso = new Date(Date.now() + retryAfterSeconds * 1000).toISOString();
      return {
        success: false,
        games: [],
        fetchedCount: 0,
        skippedCount: 0,
        statusCode: 429,
        isRateLimited: true,
        isIncomplete: true,
        retryAfterSeconds,
        errorMessage: `Lichess HTTP 429 (Too Many Requests). Please wait ${retryAfterSeconds}s before resuming this job.`,
        resumeCursor: {
          provider: "lichess",
          username: clean,
          nextUntilMs: resumeCursor?.nextUntilMs ?? null,
          remainingGamesNeeded: targetLimit,
          retryAfterIso,
          lastError: "HTTP 429 on games export",
        },
      };
    }

    if (!res.ok) {
      return {
        success: false,
        games: [],
        fetchedCount: 0,
        skippedCount: 0,
        statusCode: res.status,
        errorMessage: `Lichess games API error (Status: ${res.status})`,
      };
    }

    const pgnText = await res.text();
    const rawGames = splitMultiGamePgn(pgnText);
    const normalizedGames: NormalizedGame[] = [];
    let skippedCount = 0;

    for (const raw of rawGames) {
      if (normalizedGames.length >= targetLimit) break;
      const parsed = parseAndNormalizeGame(raw, "lichess", clean);
      if (parsed.isValid) {
        normalizedGames.push(parsed);
      } else {
        skippedCount++;
      }
    }

    return {
      success: true,
      games: normalizedGames,
      fetchedCount: rawGames.length,
      skippedCount,
      isIncomplete: false,
      resumeCursor: null,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    const msg = isTimeout
      ? "Lichess API request timed out. Job checkpoint saved for safe resumption."
      : err instanceof Error
      ? err.message
      : "Unexpected error fetching Lichess games";
    return {
      success: false,
      games: [],
      fetchedCount: 0,
      skippedCount: 0,
      isIncomplete: isTimeout,
      errorMessage: msg,
      resumeCursor: isTimeout
        ? {
            provider: "lichess",
            username: clean,
            nextUntilMs: resumeCursor?.nextUntilMs ?? null,
            remainingGamesNeeded: targetLimit,
            lastError: msg,
          }
        : null,
    };
  }
}
