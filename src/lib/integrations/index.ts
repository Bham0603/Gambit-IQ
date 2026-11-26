/**
 * External Platform Integrations (Chess.com & Lichess)
 * 
 * Architectural contracts and schemas for Phase 2 API ingestion.
 */

export interface ImportRequest {
  platform: "chess.com" | "lichess" | "pgn";
  username?: string;
  timeClass?: "all" | "bullet" | "blitz" | "rapid";
  gamesLimit?: number;
  pgnContent?: string;
}

export interface ImportResult {
  success: boolean;
  importedCount: number;
  status: "completed" | "pending_phase_2" | "error";
  message: string;
}

export const PLATFORM_CONFIGS = {
  "chess.com": {
    name: "Chess.com",
    apiEndpoint: "https://api.chess.com/pub/player",
    rateLimitMs: 250,
  },
  lichess: {
    name: "Lichess",
    apiEndpoint: "https://lichess.org/api",
    rateLimitMs: 1000,
  },
};
