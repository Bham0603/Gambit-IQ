import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "gold" | "win" | "loss" | "draw" | "neutral" | "warning";
  size?: "sm" | "md";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "neutral",
  size = "md",
  className,
}) => {
  const variantStyles = {
    gold: "bg-gold-500/10 text-gold-400 border-gold-500/25",
    win: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    loss: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    draw: "bg-slate-500/15 text-slate-400 border-slate-500/30",
    neutral: "bg-slate-800/80 text-slate-300 border-slate-700/60",
    warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  };

  const sizeStyles = {
    sm: "text-[11px] px-2 py-0.5",
    md: "text-xs px-2.5 py-1",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border",
        sizeStyles[size],
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
};
