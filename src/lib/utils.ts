import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAccuracy(val: number): string {
  return `${val.toFixed(1)}%`;
}

export function getAccuracyColorClass(accuracy: number): {
  text: string;
  bg: string;
  border: string;
} {
  if (accuracy >= 85) {
    return {
      text: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    };
  }
  if (accuracy >= 70) {
    return {
      text: "text-gold-400",
      bg: "bg-gold-500/10",
      border: "border-gold-500/20",
    };
  }
  if (accuracy >= 55) {
    return {
      text: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
    };
  }
  return {
    text: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
  };
}

export function getResultBadgeClass(result: 'win' | 'loss' | 'draw'): {
  text: string;
  bg: string;
  border: string;
  label: string;
} {
  switch (result) {
    case 'win':
      return {
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/15',
        border: 'border-emerald-500/30',
        label: 'Win',
      };
    case 'loss':
      return {
        text: 'text-rose-400',
        bg: 'bg-rose-500/15',
        border: 'border-rose-500/30',
        label: 'Loss',
      };
    case 'draw':
      return {
        text: 'text-slate-400',
        bg: 'bg-slate-500/15',
        border: 'border-slate-500/30',
        label: 'Draw',
      };
  }
}
