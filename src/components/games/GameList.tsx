"use client";

import React from "react";
import Link from "next/link";
import { ChessGame } from "@/types";
import { Badge } from "@/components/shared/Badge";
import { ExternalLink, Eye, Flame, ShieldAlert, Award } from "lucide-react";

interface GameListProps {
  games: ChessGame[];
}

export const GameList: React.FC<GameListProps> = ({ games }) => {
  if (games.length === 0) {
    return (
      <div className="rounded-xl border border-surface-border bg-surface p-12 text-center">
        <p className="text-sm font-semibold text-slate-300">
          No games match your current filter criteria
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Try adjusting your search terms or clearing result/color filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {games.map((game) => {
        const isWin = game.result === "win";
        const isLoss = game.result === "loss";

        return (
          <div
            key={game.id}
            className="group rounded-xl border border-surface-border bg-surface p-4 hover:border-slate-700 hover:bg-surface-elevated/70 transition-all duration-200"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Opponent & Opening Meta */}
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={isWin ? "win" : isLoss ? "loss" : "draw"}
                    size="sm"
                  >
                    {game.result.toUpperCase()}
                  </Badge>

                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <span
                      className={`h-2.5 w-2.5 rounded-full border ${
                        game.color === "white"
                          ? "bg-slate-100 border-slate-300"
                          : "bg-slate-900 border-slate-600"
                      }`}
                    />
                    <span className="capitalize">{game.color}</span>
                  </div>

                  <span className="text-slate-400 text-xs">•</span>

                  <span className="text-xs font-semibold text-slate-200">
                    vs {game.opponent}
                  </span>

                  <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-slate-400 border border-surface-border">
                    {game.opponentRating}
                  </span>

                  <span className="text-slate-400 text-xs">•</span>

                  <span className="rounded bg-surface-elevated px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-surface-border">
                    {game.timeControlDisplay}
                  </span>

                  <span className="text-slate-400 text-xs">•</span>

                  <span className="text-[11px] text-slate-400">{game.date}</span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-200 truncate">
                    {game.opening}
                  </span>
                  <span className="text-[10px] font-mono text-gold-400 bg-gold-500/10 px-1.5 py-0.5 rounded border border-gold-500/20">
                    {game.eco}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    ({game.movesCount} moves)
                  </span>
                </div>

                {game.terminationReason && (
                  <p className="text-[11px] text-slate-400 italic">
                    {game.terminationReason}
                  </p>
                )}
              </div>

              {/* Accuracy & Tactical Errors Breakdown */}
              <div className="flex items-center gap-6 self-start lg:self-auto shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-surface-border/60 w-full lg:w-auto justify-between lg:justify-end">
                {/* Accuracy */}
                <div className="text-center">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Accuracy
                  </span>
                  {game.accuracy != null ? (
                    <span
                      className={`font-mono font-bold text-base ${
                        game.accuracy >= 85
                          ? "text-emerald-400"
                          : game.accuracy >= 75
                          ? "text-gold-400"
                          : "text-amber-400"
                      }`}
                    >
                      {game.accuracy.toFixed(1)}%
                    </span>
                  ) : (
                    <span className="inline-block mt-0.5 rounded px-2 py-0.5 text-[10px] font-medium bg-surface-elevated text-slate-400 border border-surface-border">
                      Analysis pending
                    </span>
                  )}
                </div>

                {/* Blunder / Mistake Chips */}
                {game.accuracy != null ? (
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span
                      className="flex items-center gap-0.5 px-2 py-1 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      title="Blunders"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      {game.blunders ?? 0}B
                    </span>
                    <span
                      className="flex items-center gap-0.5 px-2 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      title="Mistakes"
                    >
                      {game.mistakes ?? 0}M
                    </span>
                    <span
                      className="flex items-center gap-0.5 px-2 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700"
                      title="Inaccuracies"
                    >
                      {game.inaccuracies ?? 0}I
                    </span>
                  </div>
                ) : (
                  <div className="hidden sm:flex items-center text-[11px] text-slate-500 italic">
                    Engine evaluation queued
                  </div>
                )}

                {/* Review Link CTA */}
                <Link
                  href={`/review?gameId=${game.id}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated text-xs font-semibold text-gold-400 hover:text-slate-950 hover:bg-gold-500 border border-gold-500/30 transition-all duration-200"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Review</span>
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
