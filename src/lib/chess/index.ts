/**
 * Chess game representation and validation utilities
 * Prepares the architectural bridge for chess.js in subsequent phases.
 */
import { Chess } from "chess.js";

export function createChessInstance(fen?: string): Chess {
  return new Chess(fen);
}

export function validateFen(fen: string): boolean {
  try {
    const chess = new Chess(fen);
    return chess.isGameOver() !== undefined;
  } catch {
    return false;
  }
}

export function validatePgn(pgn: string): { valid: boolean; moveCount: number; error?: string } {
  try {
    const chess = new Chess();
    chess.loadPgn(pgn);
    const moves = chess.history();
    return {
      valid: moves.length > 0,
      moveCount: moves.length,
    };
  } catch (err) {
    return {
      valid: false,
      moveCount: 0,
      error: err instanceof Error ? err.message : "Invalid PGN format",
    };
  }
}
