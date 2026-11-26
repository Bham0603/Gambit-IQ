import React from "react";
import Link from "next/link";
import { ChessGame } from "@/types";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { Swords, ExternalLink, ShieldAlert, Award } from "lucide-react";

interface RecentGamesTableProps {
  games: ChessGame[];
  totalGames?: number;
  isRealData?: boolean;
}

export const RecentGamesTable: React.FC<RecentGamesTableProps> = ({
  games,
  totalGames,
  isRealData = false,
}) => {
  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
            <Swords className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Recent Games</h3>
            <p className="text-xs text-slate-400">
              Telemetry from your latest matches across all connected sources.
            </p>
          </div>
        </div>

        <Link
          href="/games"
          className="text-xs font-semibold text-gold-400 hover:text-gold-300 transition-colors self-start sm:self-auto"
        >
          View All {totalGames ?? games.length} Games →
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400">
          {isRealData
            ? "No imported games yet. Click 'Import Games' in the top bar to connect Chess.com, Lichess, or upload a PGN file."
            : "No games available."}
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-surface-border text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-3 px-3">Opponent</th>
              <th className="py-3 px-3">Result</th>
              <th className="py-3 px-3">Colour</th>
              <th className="py-3 px-3">Time Control</th>
              <th className="py-3 px-3">Opening</th>
              <th className="py-3 px-3 text-right">Accuracy</th>
              <th className="py-3 px-3">Date</th>
              <th className="py-3 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border/60">
            {games.map((game) => {
              const isWin = game.result === "win";
              const isLoss = game.result === "loss";

              return (
                <tr
                  key={game.id}
                  className="hover:bg-surface-elevated/60 transition-colors group"
                >
                  {/* Opponent */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-100">
                        {game.opponent}
                      </span>
                      <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-slate-400 border border-surface-border">
                        {game.opponentRating}
                      </span>
                    </div>
                  </td>

                  {/* Result */}
                  <td className="py-3 px-3">
                    <Badge
                      variant={isWin ? "win" : isLoss ? "loss" : "draw"}
                      size="sm"
                    >
                      {game.result.toUpperCase()}
                    </Badge>
                  </td>

                  {/* Colour played */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5 capitalize text-slate-300">
                      <span
                        className={`h-2.5 w-2.5 rounded-full border ${
                          game.color === "white"
                            ? "bg-slate-100 border-slate-300"
                            : "bg-slate-900 border-slate-600"
                        }`}
                      />
                      {game.color}
                    </div>
                  </td>

                  {/* Time control */}
                  <td className="py-3 px-3 text-slate-300">
                    <span className="rounded bg-surface-elevated px-2 py-0.5 text-[11px] border border-surface-border">
                      {game.timeControlDisplay}
                    </span>
                  </td>

                  {/* Opening */}
                  <td className="py-3 px-3 max-w-[200px]">
                    <p className="truncate text-slate-300" title={game.opening}>
                      {game.opening}
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">
                      {game.eco} • {game.movesCount} moves
                    </span>
                  </td>

                  {/* Accuracy */}
                  <td className="py-3 px-3 text-right">
                    {game.accuracy != null ? (
                      <>
                        <span
                          className={`font-mono font-bold ${
                            game.accuracy >= 85
                              ? "text-emerald-400"
                              : game.accuracy >= 75
                              ? "text-gold-400"
                              : "text-amber-400"
                          }`}
                        >
                          {game.accuracy.toFixed(1)}%
                        </span>
                        {game.opponentAccuracy != null && (
                          <div className="text-[10px] text-slate-400">
                            opp: {game.opponentAccuracy.toFixed(1)}%
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-medium bg-surface-elevated text-slate-400 border border-surface-border">
                        Analysis pending
                      </span>
                    )}
                  </td>

                  {/* Date */}
                  <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                    {game.date}
                  </td>

                  {/* Review Action */}
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <Link
                      href={`/review?gameId=${game.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-400 hover:text-gold-300 group-hover:underline"
                    >
                      Review
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </Card>
  );
};
