import { NormalizedGame } from "@/types";
import { splitMultiGamePgn, parseAndNormalizeGame } from "../chess/pgn-parser";

export const MAX_PGN_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_GAMES_PER_IMPORT = 100;

export interface PgnUploadResult {
  success: boolean;
  games: NormalizedGame[];
  totalParsed: number;
  validCount: number;
  skippedCount: number;
  errorMessage?: string;
}

/**
 * Validates and parses raw multi-game PGN file content.
 * Enforces size limit (5MB) and game count limit (100 games).
 * Skips individual invalid games while preserving valid games.
 */
export function processPgnUpload(
  pgnContent: string,
  targetUsername?: string | null
): PgnUploadResult {
  if (!pgnContent || !pgnContent.trim()) {
    return {
      success: false,
      games: [],
      totalParsed: 0,
      validCount: 0,
      skippedCount: 0,
      errorMessage: "PGN content is empty.",
    };
  }

  // Check size in bytes
  const byteLength = Buffer.byteLength(pgnContent, "utf8");
  if (byteLength > MAX_PGN_SIZE_BYTES) {
    return {
      success: false,
      games: [],
      totalParsed: 0,
      validCount: 0,
      skippedCount: 0,
      errorMessage: `File exceeds maximum allowed size of 5 MB (size: ${(byteLength / (1024 * 1024)).toFixed(2)} MB).`,
    };
  }

  const rawGames = splitMultiGamePgn(pgnContent);

  if (rawGames.length === 0) {
    return {
      success: false,
      games: [],
      totalParsed: 0,
      validCount: 0,
      skippedCount: 0,
      errorMessage: "No recognizable chess games found in PGN content.",
    };
  }

  const gamesToProcess = rawGames.slice(0, MAX_GAMES_PER_IMPORT);
  const validGames: NormalizedGame[] = [];
  let skipped = 0;

  for (const raw of gamesToProcess) {
    const normalized = parseAndNormalizeGame(raw, "pgn", targetUsername);
    if (normalized.isValid) {
      validGames.push(normalized);
    } else {
      skipped++;
    }
  }

  if (rawGames.length > MAX_GAMES_PER_IMPORT) {
    skipped += (rawGames.length - MAX_GAMES_PER_IMPORT);
  }

  return {
    success: validGames.length > 0,
    games: validGames,
    totalParsed: rawGames.length,
    validCount: validGames.length,
    skippedCount: skipped,
    errorMessage: validGames.length === 0 ? "All parsed games failed move legality validation." : undefined,
  };
}
