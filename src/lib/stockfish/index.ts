/**
 * Stockfish Web Worker Integration Interface
 * 
 * Phase 1 Architecture: Stub interfaces and initialization hooks.
 * Full Stockfish WASM evaluation pipeline will be executed in Web Workers in Phase 2.
 */

export interface StockfishEvaluation {
  depth: number;
  score: number; // in centipawns or mate in N
  isMate: boolean;
  bestMove: string;
  pv: string[];
}

export interface StockfishAnalysisProgress {
  currentMove: number;
  totalMoves: number;
  percentage: number;
}

export const STOCKFISH_STATUS = {
  ENGINE_PHASE: "Phase 2 Target",
  WASM_SUPPORTED: true,
  WORKER_ENABLED: false,
  MESSAGE: "Stockfish WASM evaluation worker is architected for Phase 2 integration.",
};
