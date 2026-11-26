"use client";

import React, { useState } from "react";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { DEMO_TRAINING_DRILLS } from "@/lib/demo-data";
import { TrainingDrill } from "@/types";
import {
  Dumbbell,
  Sparkles,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  Flame,
} from "lucide-react";

export default function TrainingPage() {
  const [selectedDrill, setSelectedDrill] = useState<TrainingDrill>(
    DEMO_TRAINING_DRILLS[0]
  );
  const [activeTab, setActiveTab] = useState<"blunders" | "puzzles" | "endgame">("blunders");

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Dumbbell className="h-6 w-6 text-gold-400" />
            Tactical Training Center
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Personalized tactical positions generated directly from blunders in your actual games.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="gold" size="md">
            <Flame className="h-3.5 w-3.5 mr-1" />
            3 Drills Available
          </Badge>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex rounded-xl border border-surface-border bg-surface p-1 max-w-md">
        <button
          onClick={() => setActiveTab("blunders")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "blunders"
              ? "bg-gold-500 text-slate-950 shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          My Mistakes ({DEMO_TRAINING_DRILLS.length})
        </button>
        <button
          onClick={() => setActiveTab("puzzles")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "puzzles"
              ? "bg-gold-500 text-slate-950 shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Daily Tactical Challenge
        </button>
        <button
          onClick={() => setActiveTab("endgame")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "endgame"
              ? "bg-gold-500 text-slate-950 shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Endgame Drills
        </button>
      </div>

      {/* Main Training Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Position Practice View (7 Cols) */}
        <div className="lg:col-span-7">
          <Card className="p-6 flex flex-col justify-between h-full">
            <div>
              {/* Drill Meta Header */}
              <div className="flex items-start justify-between pb-4 border-b border-surface-border">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      {selectedDrill.title}
                    </span>
                    <Badge
                      variant={
                        selectedDrill.difficulty === "Advanced"
                          ? "loss"
                          : selectedDrill.difficulty === "Intermediate"
                          ? "warning"
                          : "win"
                      }
                      size="sm"
                    >
                      {selectedDrill.difficulty}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Theme: <span className="text-gold-400 font-medium">{selectedDrill.theme}</span> • Derived from game vs{" "}
                    <span className="text-slate-200">{selectedDrill.derivedFromOpponent}</span>
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    {selectedDrill.accuracyLoss}% Acc Loss
                  </span>
                </div>
              </div>

              {/* FEN & Visual Display Container */}
              <div className="mt-6 flex flex-col items-center justify-center p-8 rounded-xl border border-surface-border bg-surface-elevated text-center">
                <div className="p-4 rounded-2xl bg-surface border border-surface-border mb-4">
                  <Layers className="h-10 w-10 text-gold-400 animate-pulse" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Find the Strongest Continuation
                </h3>
                <p className="text-xs text-slate-400 max-w-md mt-1 leading-relaxed">
                  In your game against {selectedDrill.derivedFromOpponent}, a critical tactical mistake occurred here. Play the correct defensive or counter-attacking move.
                </p>

                <div className="mt-4 px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-[11px] font-mono text-slate-400 max-w-sm truncate">
                  FEN: {selectedDrill.fen}
                </div>
              </div>
            </div>

            {/* Drill Actions & Phase 2 note */}
            <div className="mt-6 pt-4 border-t border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Cpu className="h-3.5 w-3.5 text-gold-400" />
                <span>Interactive solver with Stockfish engine guidance in Phase 2</span>
              </div>

              <Button
                variant="primary"
                size="md"
                icon={<Play className="h-4 w-4" />}
                onClick={() =>
                  alert("Training solver engine will be connected in Phase 2.")
                }
              >
                Solve Position
              </Button>
            </div>
          </Card>
        </div>

        {/* Right: Available Drills Queue (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <div className="pb-3 border-b border-surface-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Curated Drill Queue</h3>
              <span className="text-xs text-slate-400 font-mono">
                {DEMO_TRAINING_DRILLS.length} Positions
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {DEMO_TRAINING_DRILLS.map((drill) => {
                const isSelected = selectedDrill.id === drill.id;

                return (
                  <div
                    key={drill.id}
                    onClick={() => setSelectedDrill(drill)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-gold-500/15 border-gold-500/40 text-white shadow-sm"
                        : "bg-surface-elevated/50 border-surface-border hover:border-slate-700 text-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-100">
                        {drill.title}
                      </h4>
                      <Badge variant={isSelected ? "gold" : "neutral"} size="sm">
                        {drill.movesToSolve} Moves
                      </Badge>
                    </div>

                    <p className="text-[11px] text-slate-400 mt-1">
                      Theme: {drill.theme}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-surface-border/60">
                      <span>vs {drill.derivedFromOpponent}</span>
                      <span className="font-mono text-rose-400">
                        {drill.accuracyLoss}% swing
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Phase 2 Architecture Notice */}
          <div className="rounded-xl border border-gold-500/20 bg-gold-500/5 p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-gold-400 mb-1">
              <Sparkles className="h-4 w-4" />
              <span>AI Training Generator (Phase 2)</span>
            </div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              Whenever Stockfish detects a move with &gt;1.5 centipawn swing, GambitIQ will automatically slice the position into a repeatable spaced-repetition flashcard drill.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
