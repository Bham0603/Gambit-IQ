"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { DEMO_RECENT_GAMES } from "@/lib/demo-data";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  Sparkles,
  Cpu,
  Info,
  ShieldAlert,
  Award,
} from "lucide-react";

// Dynamically import Chessboard without SSR
const Chessboard = dynamic(
  () => import("react-chessboard").then((mod) => mod.Chessboard),
  {
    ssr: false,
    loading: () => (
      <div className="aspect-square w-full max-w-[480px] rounded-lg bg-surface-elevated animate-pulse flex items-center justify-center text-slate-500 text-xs">
        Loading Chessboard Engine...
      </div>
    ),
  }
);

interface MoveStep {
  moveNumber: number;
  white: { move: string; eval: string; classification: string };
  black: { move: string; eval: string; classification: string };
  fen: string;
}

const SAMPLE_MOVES: MoveStep[] = [
  {
    moveNumber: 1,
    white: { move: "e4", eval: "+0.2", classification: "book" },
    black: { move: "c5", eval: "+0.3", classification: "book" },
    fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2",
  },
  {
    moveNumber: 2,
    white: { move: "Nf3", eval: "+0.3", classification: "book" },
    black: { move: "d6", eval: "+0.2", classification: "book" },
    fen: "rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3",
  },
  {
    moveNumber: 3,
    white: { move: "d4", eval: "+0.3", classification: "book" },
    black: { move: "cxd4", eval: "+0.3", classification: "book" },
    fen: "rnbqkbnr/pp2pppp/3p4/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4",
  },
  {
    moveNumber: 4,
    white: { move: "Nxd4", eval: "+0.4", classification: "best" },
    black: { move: "Nf6", eval: "+0.3", classification: "best" },
    fen: "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5",
  },
  {
    moveNumber: 5,
    white: { move: "Nc3", eval: "+0.4", classification: "best" },
    black: { move: "a6", eval: "+0.4", classification: "book" },
    fen: "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6",
  },
  {
    moveNumber: 6,
    white: { move: "Be3", eval: "+0.5", classification: "best" },
    black: { move: "e5", eval: "+0.4", classification: "good" },
    fen: "rnbqkb1r/1p3ppp/p2p1n2/4p3/3NP3/2N1B3/PPP2PPP/R2QKB1R w KQkq - 0 7",
  },
  {
    moveNumber: 7,
    white: { move: "Nb3", eval: "+0.5", classification: "best" },
    black: { move: "Be6", eval: "+0.4", classification: "best" },
    fen: "rn1qkb1r/1p3ppp/p2pbn2/4p3/4P3/1NN1B3/PPP2PPP/R2QKB1R w KQkq - 1 8",
  },
  {
    moveNumber: 8,
    white: { move: "f3", eval: "+0.6", classification: "excellent" },
    black: { move: "h5", eval: "+1.2", classification: "inaccuracy" },
    fen: "rn1qkb1r/1p3pp1/p2pbn2/4p2p/4P3/1NN1BP2/PPP3PP/R2QKB1R w KQkq - 0 9",
  },
];

export const GameReviewWorkspace: React.FC = () => {
  const [boardOrientation, setBoardOrientation] = useState<"white" | "black">("white");
  const [currentStepIndex, setCurrentStepIndex] = useState(SAMPLE_MOVES.length - 1);
  const currentGame = DEMO_RECENT_GAMES[0];

  const currentMove = SAMPLE_MOVES[currentStepIndex] || SAMPLE_MOVES[0];

  const handleNext = () => {
    if (currentStepIndex < SAMPLE_MOVES.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const handleFirst = () => setCurrentStepIndex(0);
  const handleLast = () => setCurrentStepIndex(SAMPLE_MOVES.length - 1);
  const handleFlip = () =>
    setBoardOrientation((prev) => (prev === "white" ? "black" : "white"));

  return (
    <div className="space-y-6">
      {/* Top Match Card */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-base">
                Player (1740) vs {currentGame.opponent} ({currentGame.opponentRating})
              </span>
              <Badge variant="win" size="sm">
                WIN
              </Badge>
              <Badge variant="gold" size="sm">
                81.6% Acc
              </Badge>
            </div>
            <p className="text-xs text-slate-400">
              {currentGame.opening} ({currentGame.eco}) • {currentGame.timeControlDisplay} • Played on {currentGame.platform}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleFlip}
            >
              Flip Board ({boardOrientation})
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Review Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Chessboard & Evaluation Bar (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <Card className="w-full max-w-[540px] p-4 flex flex-col items-center">
            {/* Eval bar and Board container */}
            <div className="flex w-full gap-3 justify-center">
              {/* Vertical Evaluation Bar Visual */}
              <div className="w-5 rounded-lg bg-surface-elevated border border-surface-border overflow-hidden flex flex-col justify-end relative shadow-inner">
                <div
                  className="w-full bg-slate-200 transition-all duration-300 rounded-b-md"
                  style={{ height: "62%" }}
                />
                <span className="absolute top-1 left-0 right-0 text-[9px] font-mono font-bold text-center text-slate-400">
                  +1.2
                </span>
              </div>

              {/* Board */}
              <div className="w-full max-w-[460px] aspect-square rounded-xl overflow-hidden border border-surface-border shadow-2xl">
                <Chessboard
                  options={{
                    position: currentMove.fen,
                    boardOrientation: boardOrientation,
                    allowDragging: false,
                    darkSquareStyle: { backgroundColor: "#1e2838" },
                    lightSquareStyle: { backgroundColor: "#334155" },
                  }}
                />
              </div>
            </div>

            {/* Move Navigation Controls */}
            <div className="mt-5 flex items-center justify-center gap-2 w-full">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleFirst}
                disabled={currentStepIndex === 0}
                icon={<ChevronsLeft className="h-4 w-4" />}
                title="First move"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePrev}
                disabled={currentStepIndex === 0}
                icon={<ChevronLeft className="h-4 w-4" />}
                title="Previous move"
              />

              <div className="px-4 py-1.5 rounded-lg bg-surface-elevated border border-surface-border text-xs font-mono font-bold text-slate-200">
                Move {currentMove.moveNumber} / {SAMPLE_MOVES.length}
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleNext}
                disabled={currentStepIndex === SAMPLE_MOVES.length - 1}
                icon={<ChevronRight className="h-4 w-4" />}
                title="Next move"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLast}
                disabled={currentStepIndex === SAMPLE_MOVES.length - 1}
                icon={<ChevronsRight className="h-4 w-4" />}
                title="Last move"
              />
            </div>
          </Card>
        </div>

        {/* Right: Move List & Classification Panel (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="h-[480px] flex flex-col">
            <div className="pb-3 border-b border-surface-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="h-4 w-4 text-gold-400" />
                Move Notation & Analysis
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                Eval: {currentMove.black.eval}
              </span>
            </div>

            {/* Move table */}
            <div className="flex-1 overflow-y-auto mt-2 divide-y divide-surface-border/40 text-xs">
              {SAMPLE_MOVES.map((step, idx) => {
                const isSelected = idx === currentStepIndex;

                return (
                  <div
                    key={step.moveNumber}
                    onClick={() => setCurrentStepIndex(idx)}
                    className={`grid grid-cols-12 items-center py-2 px-2.5 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-gold-500/15 border border-gold-500/30 text-white"
                        : "hover:bg-surface-elevated text-slate-300"
                    }`}
                  >
                    <span className="col-span-2 font-mono text-slate-400 font-bold">
                      {step.moveNumber}.
                    </span>

                    <div className="col-span-5 flex items-center gap-1.5">
                      <span className="font-semibold">{step.white.move}</span>
                      <span className="text-[10px] px-1 py-0.2 rounded bg-surface-elevated text-slate-400 font-mono">
                        {step.white.eval}
                      </span>
                    </div>

                    <div className="col-span-5 flex items-center gap-1.5">
                      <span className="font-semibold">{step.black.move}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                          step.black.classification === "inaccuracy"
                            ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                            : "bg-surface-elevated text-slate-400"
                        }`}
                      >
                        {step.black.classification}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Engine Integration Notice */}
            <div className="pt-3 border-t border-surface-border mt-2">
              <div className="rounded-xl border border-gold-500/20 bg-gold-500/5 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-gold-400 mb-1">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Stockfish 16 Engine (Phase 2)</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Deep multi-PV search, engine depth controls, blunder highlighting, and best-alternative arrows will be unlocked in Phase 2.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
