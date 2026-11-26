"use client";

import React from "react";
import { Search, Filter, RotateCcw } from "lucide-react";
import { GameResult, PieceColor, TimeControl } from "@/types";

interface GameFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  resultFilter: GameResult | "all";
  onResultFilterChange: (res: GameResult | "all") => void;
  colorFilter: PieceColor | "all";
  onColorFilterChange: (col: PieceColor | "all") => void;
  timeControlFilter: TimeControl | "all";
  onTimeControlFilterChange: (tc: TimeControl | "all") => void;
  onReset: () => void;
}

export const GameFilters: React.FC<GameFiltersProps> = ({
  searchQuery,
  onSearchChange,
  resultFilter,
  onResultFilterChange,
  colorFilter,
  onColorFilterChange,
  timeControlFilter,
  onTimeControlFilterChange,
  onReset,
}) => {
  return (
    <div className="rounded-xl border border-surface-border bg-surface p-4 space-y-4">
      {/* Top Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Filter by opponent name, opening variation, or ECO code..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-10 w-full rounded-lg border border-surface-border bg-surface-elevated pl-10 pr-4 text-xs text-slate-200 placeholder-slate-400 focus:border-gold-500/50 focus:outline-none focus:ring-1 focus:ring-gold-500/50"
        />
      </div>

      {/* Filter Selectors Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Result Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Result:</span>
            <div className="flex rounded-lg border border-surface-border bg-surface-elevated p-0.5">
              {(["all", "win", "loss", "draw"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => onResultFilterChange(r)}
                  className={`px-2.5 py-1 rounded capitalize font-medium transition-all ${
                    resultFilter === r
                      ? "bg-gold-500 text-slate-950 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Color Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Color:</span>
            <div className="flex rounded-lg border border-surface-border bg-surface-elevated p-0.5">
              {(["all", "white", "black"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => onColorFilterChange(c)}
                  className={`px-2.5 py-1 rounded capitalize font-medium transition-all ${
                    colorFilter === c
                      ? "bg-gold-500 text-slate-950 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Time Control Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Speed:</span>
            <div className="flex rounded-lg border border-surface-border bg-surface-elevated p-0.5">
              {(["all", "blitz", "rapid", "bullet"] as const).map((tc) => (
                <button
                  key={tc}
                  onClick={() => onTimeControlFilterChange(tc)}
                  className={`px-2.5 py-1 rounded capitalize font-medium transition-all ${
                    timeControlFilter === tc
                      ? "bg-gold-500 text-slate-950 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tc}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reset Filter Button */}
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-slate-400 hover:text-gold-400 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Filters</span>
        </button>
      </div>
    </div>
  );
};
