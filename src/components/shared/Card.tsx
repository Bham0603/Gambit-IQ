import React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "default" | "elevated" | "interactive";
  glow?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  variant = "default",
  glow = false,
  ...props
}) => {
  const variantStyles = {
    default: "bg-surface border border-surface-border",
    elevated: "bg-surface-elevated border border-surface-border shadow-card",
    interactive:
      "bg-surface border border-surface-border hover:border-slate-700 hover:bg-surface-elevated transition-all duration-200 cursor-pointer",
  };

  return (
    <div
      className={cn(
        "rounded-xl p-5",
        variantStyles[variant],
        glow && "border-gold-500/30 shadow-goldGlow",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
