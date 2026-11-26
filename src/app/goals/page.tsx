"use client";

import React, { useState } from "react";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { DEMO_GOALS } from "@/lib/demo-data";
import { GoalItem } from "@/types";
import {
  Target,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trophy,
  Sparkles,
} from "lucide-react";

export default function GoalsPage() {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showGoalModal, setShowGoalModal] = useState(false);

  const filteredGoals =
    categoryFilter === "all"
      ? DEMO_GOALS
      : DEMO_GOALS.filter((g) => g.category === categoryFilter);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Target className="h-6 w-6 text-gold-400" />
            My Improvement Goals
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Structured benchmarks designed to eliminate blunders, master time pressure, and improve accuracy.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setShowGoalModal(true)}
        >
          Create Goal
        </Button>
      </div>

      {/* Category Pills Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {["all", "discipline", "time", "tactics", "accuracy"].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
              categoryFilter === cat
                ? "bg-gold-500 text-slate-950 font-bold shadow-sm"
                : "bg-surface border border-surface-border text-slate-400 hover:text-white"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredGoals.map((goal) => {
          const isCompleted = goal.progressPercentage >= 100;
          const isAttention = goal.status === "needs_attention";

          return (
            <Card
              key={goal.id}
              className="flex flex-col justify-between hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={isCompleted ? "win" : isAttention ? "warning" : "gold"} size="sm">
                      {goal.category.toUpperCase()}
                    </Badge>
                    <span className="text-[11px] text-slate-400">
                      {isCompleted ? "Completed" : "Active Target"}
                    </span>
                  </div>

                  <span className="text-lg font-bold font-mono text-white">
                    {goal.current}
                    <span className="text-xs text-slate-400 font-normal">
                      {" "}/ {goal.target} {goal.unit}
                    </span>
                  </span>
                </div>

                <h3 className="text-base font-bold text-white">{goal.title}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {goal.description}
                </p>
              </div>

              {/* Progress bar container */}
              <div className="mt-5 pt-3 border-t border-surface-border">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Progress</span>
                  <span className="font-mono font-bold text-white">
                    {goal.progressPercentage}%
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isCompleted
                        ? "bg-emerald-500"
                        : isAttention
                        ? "bg-amber-400"
                        : "bg-gold-500"
                    }`}
                    style={{
                      width: `${Math.min(goal.progressPercentage, 100)}%`,
                    }}
                  />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Milestone Showcase */}
      <Card className="bg-gradient-to-r from-surface to-surface-elevated border-gold-500/25">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gold-500/15 text-gold-400 border border-gold-500/30">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Upcoming Milestone: 1800 ELO Rapid Candidate
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Current rating: 1740 ELO. 60 rating points away from the Club Master milestone.
              </p>
            </div>
          </div>

          <Badge variant="gold" size="md">
            Target: Dec 2024
          </Badge>
        </div>
      </Card>

      {/* Goal Creator Modal (UI Placeholder) */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface-elevated p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white">Set a New Chess Goal</h3>
            <p className="text-xs text-slate-400 mt-1">
              Custom goal persistence with Supabase PostgreSQL will be activated in Phase 2.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. 50 blunder-free games in Blitz"
                  className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Target Value
                </label>
                <input
                  type="number"
                  placeholder="50"
                  className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowGoalModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  alert("Goal creation persistence will be enabled with Supabase in Phase 2.");
                  setShowGoalModal(false);
                }}
              >
                Save Goal
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
