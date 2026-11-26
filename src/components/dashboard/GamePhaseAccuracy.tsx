import React from "react";
import { Card } from "@/components/shared/Card";
import { PhaseAccuracy } from "@/types";
import { Compass, BookOpen, Brain, Gauge, Flag } from "lucide-react";

interface GamePhaseAccuracyProps {
  phaseAccuracy: PhaseAccuracy;
}

export const GamePhaseAccuracy: React.FC<GamePhaseAccuracyProps> = ({
  phaseAccuracy,
}) => {
  const phases = [
    {
      title: "Opening Accuracy",
      accuracy: phaseAccuracy.opening,
      benchmark: phaseAccuracy.openingBenchmark || 80.0,
      description: "Moves 1-12: Book theory, pawn structure and piece development",
      icon: BookOpen,
      color: "text-blue-400",
      barColor: "bg-blue-500",
    },
    {
      title: "Middlegame Accuracy",
      accuracy: phaseAccuracy.middlegame,
      benchmark: phaseAccuracy.middlegameBenchmark || 70.0,
      description: "Moves 13-30: Positional maneuvering, piece coordination and plans",
      icon: Compass,
      color: "text-amber-400",
      barColor: "bg-amber-500",
    },
    {
      title: "Calculation Accuracy",
      accuracy: phaseAccuracy.calculation,
      benchmark: phaseAccuracy.calculationBenchmark || 65.0,
      description: "Tactical depth, candidate moves evaluation and blunder avoidance",
      icon: Brain,
      color: "text-rose-400",
      barColor: "bg-rose-500",
    },
    {
      title: "Endgame Accuracy",
      accuracy: phaseAccuracy.endgame,
      benchmark: phaseAccuracy.endgameBenchmark || 72.0,
      description: "Move 31+: King activity, pawn promotions and conversion precision",
      icon: Flag,
      color: "text-emerald-400",
      barColor: "bg-emerald-500",
    },
  ];

  return (
    <Card className="flex flex-col justify-between">
      {/* Header */}
      <div className="pb-4 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
            <Gauge className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Game Phase Accuracy</h3>
            <p className="text-xs text-slate-400">
              Diagnostic breakdown comparing your phase play against 1700+ ELO averages.
            </p>
          </div>
        </div>
      </div>

      {/* Phase Cards Grid */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {phases.map((phase) => {
          const delta = Number((phase.accuracy - phase.benchmark).toFixed(1));
          const Icon = phase.icon;

          return (
            <div
              key={phase.title}
              className="rounded-xl border border-surface-border bg-surface-subtle p-3.5 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-md bg-surface-elevated border border-surface-border">
                    <Icon className={`h-4 w-4 ${phase.color}`} />
                  </div>
                  <h4 className="text-xs font-bold text-slate-200">
                    {phase.title}
                  </h4>
                </div>

                <div className="text-right">
                  <span className="text-base font-bold font-mono text-white">
                    {phase.accuracy.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className={`h-full rounded-full ${phase.barColor}`}
                    style={{ width: `${phase.accuracy}%` }}
                  />
                </div>
              </div>

              {/* Delta & Benchmark */}
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Benchmark: <span className="text-slate-300 font-mono">{phase.benchmark}%</span>
                </span>
                <span
                  className={`font-semibold font-mono ${
                    delta >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {delta >= 0 ? `+${delta}%` : `${delta}%`} vs Peer
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
