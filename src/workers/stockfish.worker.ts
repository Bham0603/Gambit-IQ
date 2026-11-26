/**
 * Web Worker for Stockfish WASM Chess Engine
 * 
 * PHASE 1 ARCHITECTURE STUB:
 * Browser Web Worker message contract for Stockfish 16 WASM.
 * The full Stockfish WASM execution pipeline, UCI command parsing,
 * and multi-threaded Web Worker will be activated in Phase 2.
 */

export interface WorkerMessageIn {
  type: "INIT" | "POSITION" | "GO" | "STOP" | "QUIT";
  fen?: string;
  moves?: string[];
  depth?: number;
}

export interface WorkerMessageOut {
  type: "READY" | "INFO" | "BEST_MOVE" | "ERROR";
  depth?: number;
  score?: number;
  pv?: string[];
  bestMove?: string;
}

// In Phase 2: self.onmessage = (e: MessageEvent<WorkerMessageIn>) => { ... }
export const WORKER_STUB_READY = true;
