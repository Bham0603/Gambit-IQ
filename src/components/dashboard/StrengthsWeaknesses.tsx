import React from "react";
import { Card } from "@/components/shared/Card";
import { StrengthWeakness } from "@/types";
import { CheckCircle2, AlertOctagon, Lightbulb, Sparkles } from "lucide-react";

interface StrengthsWeaknessesProps {
  items: StrengthWeakness[];
}

export const StrengthsWeaknesses: React.FC<StrengthsWeaknessesProps> = ({
  items,
}) => {
  const strengths = items.filter((i) => i.type === "strength");
  const weaknesses = items.filter((i) => i.type === "weakness");

  return (
    <Card className="flex flex-col">
      {/* Header */}
      <div className="pb-4 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              AI Diagnostic: Strengths & Weaknesses
            </h3>
            <p className="text-xs text-slate-400">
              Personalized pattern detection extracted from your recent 142 games.
            </p>
          </div>
        </div>
      </div>

      {/* Grid of Strengths vs Weaknesses */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Key Strengths */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <CheckCircle2 className="h-4 w-4" />
            Key Strengths
          </div>

          {strengths.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-100">
                  {item.title}
                </h4>
                <span className="rounded px-2 py-0.5 text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 shrink-0">
                  {item.metric}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {item.description}
              </p>
              <div className="mt-3 flex items-start gap-1.5 text-[11px] text-emerald-400/90 pt-2 border-t border-emerald-500/20">
                <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{item.recommendation}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Priority Improvement Areas */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-400 uppercase tracking-wider">
            <AlertOctagon className="h-4 w-4" />
            Priority Improvement Areas
          </div>

          {weaknesses.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-100">
                  {item.title}
                </h4>
                <span className="rounded px-2 py-0.5 text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/30 shrink-0">
                  {item.metric}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {item.description}
              </p>
              <div className="mt-3 flex items-start gap-1.5 text-[11px] text-rose-300/90 pt-2 border-t border-rose-500/20">
                <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{item.recommendation}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
