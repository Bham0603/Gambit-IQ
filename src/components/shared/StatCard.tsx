import React from "react";
import { cn } from "@/lib/utils";
import { Card } from "./Card";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  delta?: {
    value: number;
    label: string;
    isPositiveGood?: boolean; // For blunders, a negative delta is good!
  };
  icon?: React.ReactNode;
  accentColor?: "gold" | "emerald" | "rose" | "blue";
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  delta,
  icon,
  accentColor = "gold",
}) => {
  const accentBorder = {
    gold: "group-hover:border-gold-500/40",
    emerald: "group-hover:border-emerald-500/40",
    rose: "group-hover:border-rose-500/40",
    blue: "group-hover:border-blue-500/40",
  };

  const isGood = delta
    ? delta.isPositiveGood !== false
      ? delta.value > 0
      : delta.value < 0
    : false;

  return (
    <Card
      variant="default"
      className={cn(
        "group relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5",
        accentBorder[accentColor]
      )}
    >
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </p>
        {icon && (
          <div className="rounded-lg bg-surface-elevated p-2 text-gold-400 border border-surface-border/60">
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-slate-100 font-mono">
          {value}
        </span>
      </div>

      {(delta || subtitle) && (
        <div className="mt-2.5 flex items-center gap-2 text-xs">
          {delta && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium px-1.5 py-0.5 rounded",
                isGood
                  ? "text-emerald-400 bg-emerald-500/10"
                  : delta.value === 0
                  ? "text-slate-400 bg-slate-500/10"
                  : "text-rose-400 bg-rose-500/10"
              )}
            >
              {delta.value > 0 ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : delta.value < 0 ? (
                <ArrowDownRight className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              {delta.value > 0 ? `+${delta.value}` : delta.value}
            </span>
          )}
          <span className="text-slate-400 truncate">
            {delta?.label || subtitle}
          </span>
        </div>
      )}
    </Card>
  );
};
