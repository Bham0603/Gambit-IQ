import React from "react";
import { Card } from "@/components/shared/Card";
import { GoalItem } from "@/types";
import { Target, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";

interface GoalsProgressProps {
  goals: GoalItem[];
}

export const GoalsProgress: React.FC<GoalsProgressProps> = ({ goals }) => {
  return (
    <Card className="flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-surface-border">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Your Goals Progress</h3>
              <p className="text-xs text-slate-400">
                Key milestones targeted for this rating bracket.
              </p>
            </div>
          </div>
          <Link
            href="/goals"
            className="text-xs font-semibold text-gold-400 hover:text-gold-300 transition-colors"
          >
            View All →
          </Link>
        </div>

        {/* Goals List */}
        <div className="mt-4 space-y-4">
          {goals.map((goal) => {
            const isCompleted = goal.progressPercentage >= 100;
            const isNeedsAttention = goal.status === "needs_attention";

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-surface-border bg-surface-subtle p-3.5 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">
                      {goal.title}
                    </h4>
                    <p className="text-xs text-slate-400">{goal.description}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold font-mono text-white">
                      {goal.current}
                      <span className="text-slate-400 font-normal text-xs">
                        {" "}/ {goal.target} {goal.unit}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Progress Bar Container */}
                <div className="mt-2.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isCompleted
                          ? "bg-emerald-500"
                          : isNeedsAttention
                          ? "bg-amber-400"
                          : "bg-gold-500"
                      }`}
                      style={{
                        width: `${Math.min(goal.progressPercentage, 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Progress: <span className="text-slate-200 font-medium">{goal.progressPercentage}%</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      isCompleted
                        ? "text-emerald-400"
                        : isNeedsAttention
                        ? "text-amber-400"
                        : "text-gold-400"
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Completed
                      </>
                    ) : isNeedsAttention ? (
                      <>
                        <AlertCircle className="h-3 w-3" /> Focus Area
                      </>
                    ) : (
                      "On Track"
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};
