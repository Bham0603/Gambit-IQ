import { Chess } from "chess.js";
import { NormalizedGame, ChessProvider } from "@/types";
import { generateGameContentHash } from "./game-hash";
import { parseGameSpeed, hasClockData, parsePgnDate } from "../analytics/game-metadata";
import { resolvePlayerPerspective, parseRatingNumber } from "./game-normalizer";

export interface ParsedPgnGame {
  headers: Record<string, string>;
  movesPgn: string;
  rawPgn: string;
}

const TAG_LINE_REGEX = /^\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\](?:\s+\[[A-Za-z0-9_]+\s+"(?:[^"\\]|\\.)*"\])*$/;
const RESULT_END_REGEX = /(?:1-0|0-1|1\/2-1\/2|\*)\s*$/;

/**
 * Robust multi-game PGN splitter.
 * - Handles multi-game PGNs with or without `[Event ...]` headers.
 * - Handles blank lines inside move comments and between headers and moves without splitting a game.
 * - Isolates malformed games (including unclosed `{` comments) so they never corrupt subsequent games.
 */
export function splitMultiGamePgn(fullPgn: string): string[] {
  if (!fullPgn || !fullPgn.trim()) {
    return [];
  }

  const games: string[] = [];
  const lines = fullPgn.split(/\r?\n/);

  let currentLines: string[] = [];
  let state: "empty" | "headers" | "moves" = "empty";
  let hasEventTag = false;
  let sawBlankLineAfterTerminalResult = false;
  let braceDepth = 0;

  const flushCurrent = () => {
    const joined = currentLines.join("\n").trim();
    if (joined.length > 0) {
      games.push(joined);
    }
    currentLines = [];
    state = "empty";
    hasEventTag = false;
    sawBlankLineAfterTerminalResult = false;
    braceDepth = 0;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    const isExplicitEventStart = /^\[Event\s+"(?:[^"\\]|\\.)*"\]\s*$/i.test(trimmed);

    // If a new top-level [Event "..."] tag starts, always flush any prior game (even if prior game had unclosed '{')
    if (isExplicitEventStart && (state === "moves" || (state === "headers" && hasEventTag))) {
      flushCurrent();
    }

    // Track comment braces only within non-event lines
    if (braceDepth > 0) {
      currentLines.push(line);
      braceDepth = updateBraceDepth(line, braceDepth);
      continue;
    }

    if (!trimmed) {
      if (state !== "empty") {
        currentLines.push(line);
        // Check if last non-empty line in moves ended with a terminal game result
        if (state === "moves") {
          for (let j = currentLines.length - 2; j >= 0; j--) {
            const prev = currentLines[j].trim();
            if (prev) {
              if (RESULT_END_REGEX.test(prev)) {
                sawBlankLineAfterTerminalResult = true;
              }
              break;
            }
          }
        }
      }
      continue;
    }

    const tagMatch = trimmed.match(TAG_LINE_REGEX);
    if (tagMatch) {
      // Transitioning from moves back to headers -> new game starts (works even without [Event] tags)
      if (state === "moves") {
        flushCurrent();
      } else if (state === "headers" && tagMatch[1].toLowerCase() === "event" && hasEventTag) {
        flushCurrent();
      }

      if (tagMatch[1].toLowerCase() === "event") {
        hasEventTag = true;
      }
      state = "headers";
      sawBlankLineAfterTerminalResult = false;
      currentLines.push(line);
      continue;
    }

    // Headerless bare-move game boundary: previous game ended with result + blank line, new line starts "1."
    if (state === "moves" && sawBlankLineAfterTerminalResult && /^1\.\s*\S/.test(trimmed)) {
      flushCurrent();
    }

    sawBlankLineAfterTerminalResult = false;
    state = "moves";
    currentLines.push(line);
    braceDepth = updateBraceDepth(line, braceDepth);
  }

  flushCurrent();
  return games;
}

function updateBraceDepth(line: string, initialDepth: number): number {
  let depth = initialDepth;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "{") depth++;
    else if (line[i] === "}" && depth > 0) depth--;
  }
  return depth;
}

/**
 * Extracts header tags from the header section of a single PGN game.
 * Supports escaped quotes and ignores bracketed tags appearing inside move comments.
 */
export function parsePgnHeaders(pgnText: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const lines = pgnText.split(/\r?\n/);
  let inMoves = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (!inMoves && TAG_LINE_REGEX.test(trimmed)) {
      const tagRegex = /\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\]/g;
      let match: RegExpExecArray | null;
      while ((match = tagRegex.exec(trimmed)) !== null) {
        headers[match[1]] = match[2].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      }
    } else {
      inMoves = true;
    }
  }

  return headers;
}

/**
 * Parses and validates an individual PGN string using chess.js.
 * Returns a fully normalized game record with legality validation.
 */
export function parseAndNormalizeGame(
  rawPgn: string,
  provider: ChessProvider,
  targetUsername?: string | null
): NormalizedGame {
  const headers = parsePgnHeaders(rawPgn);
  const contentHash = generateGameContentHash(rawPgn);

  const whitePlayer = headers["White"] || "White";
  const blackPlayer = headers["Black"] || "Black";
  const result = headers["Result"] || "*";
  const whiteRating = parseRatingNumber(headers["WhiteElo"]);
  const blackRating = parseRatingNumber(headers["BlackElo"]);
  const whiteTitle = headers["WhiteTitle"] || null;
  const blackTitle = headers["BlackTitle"] || null;
  const timeControl = headers["TimeControl"] || null;
  const gameSpeed = parseGameSpeed(timeControl);
  const rated = headers["Rated"]
    ? headers["Rated"].toLowerCase() === "true" || headers["Rated"] === "1"
    : null;
  const opening = headers["Opening"] || null;
  const eco = headers["ECO"] || null;
  const termination = headers["Termination"] || null;
  const playedAt = parsePgnDate(
    headers["UTCDate"] || headers["Date"],
    headers["UTCTime"] || headers["Time"]
  );
  const externalUrl = headers["Link"] || headers["Site"] || null;

  // Perspective calculation
  const { playerColor, playerResult } = resolvePlayerPerspective(
    whitePlayer,
    blackPlayer,
    result,
    targetUsername
  );

  // Validate move legality using chess.js
  let isValid = false;
  let validationError: string | undefined;
  let moveCount = 0;

  try {
    const chess = new Chess();
    chess.loadPgn(rawPgn);
    const history = chess.history();
    moveCount = history.length;
    isValid = moveCount > 0;
    if (!isValid) {
      validationError = "No valid moves found in PGN";
    }
  } catch (err) {
    isValid = false;
    validationError = err instanceof Error ? err.message : "Invalid PGN move sequence";
  }

  return {
    provider,
    providerGameId: extractProviderGameId(headers, externalUrl, provider),
    contentHash,
    externalUrl,
    whitePlayer,
    blackPlayer,
    whiteRating,
    blackRating,
    whiteTitle,
    blackTitle,
    result,
    playerColor,
    playerResult,
    playedAt,
    timeControl,
    gameSpeed,
    rated,
    opening,
    eco,
    termination,
    pgn: rawPgn,
    clockDataAvailable: hasClockData(rawPgn),
    sourceMetadata: {
      headers,
      moveCount,
    },
    moveCount,
    isValid,
    validationError,
  };
}

export function extractProviderGameId(
  headers: Record<string, string>,
  url: string | null,
  provider: ChessProvider
): string | null {
  if (headers["GameId"]) return headers["GameId"];
  if (headers["LichessId"]) return headers["LichessId"];

  if (url) {
    if (provider === "lichess" || url.includes("lichess.org")) {
      const match = url.match(
        /lichess\.org\/(?!(?:tournament|training|analysis|study|team|blog)\b)([a-zA-Z0-9]{8,12})(?:\/|\?|#|$)/
      );
      if (match) return match[1];
    }
    if (provider === "chesscom" || url.includes("chess.com")) {
      const match =
        url.match(/chess\.com\/(?:analysis\/)?game\/live\/(\d+)/) ||
        url.match(/chess\.com\/(?:analysis\/)?game\/daily\/(\d+)/);
      if (match) return match[1];
    }
  }

  return null;
}
