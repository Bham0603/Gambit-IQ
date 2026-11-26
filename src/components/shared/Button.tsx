import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "goldOutline";
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", icon, children, disabled, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/50 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";

    const sizeStyles = {
      sm: "text-xs px-2.5 py-1.5 rounded-md gap-1.5",
      md: "text-sm px-3.5 py-2 rounded-lg gap-2",
      lg: "text-base px-5 py-2.5 rounded-lg gap-2.5",
    };

    const variantStyles = {
      primary:
        "bg-gold-500 text-slate-950 font-semibold hover:bg-gold-400 shadow-sm hover:shadow-goldGlow",
      secondary:
        "bg-surface-elevated text-slate-200 hover:bg-surface-hover hover:text-white border border-surface-border",
      outline:
        "border border-surface-border text-slate-300 hover:text-white hover:border-slate-500 bg-transparent",
      goldOutline:
        "border border-gold-500/40 text-gold-300 hover:bg-gold-500/10 hover:border-gold-500",
      ghost:
        "text-slate-400 hover:text-slate-200 hover:bg-surface-elevated/60 bg-transparent",
      danger:
        "bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
        disabled={disabled}
        {...props}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
