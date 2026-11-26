import React from "react";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { BookOpen } from "lucide-react";

interface OpeningStat {
  name: string;
  eco: string;
  color: "white" | "black";
  gamesCount: number;
  winRate: number;
  accuracy: number;
  avgBlunders: number;
}

const OPENING_STATS: OpeningStat[] = [
  {
    name: "Sicilian Defense (Najdorf / Scheveningen)",
    eco: "B80-B90",
    color: "black",
    gamesCount: 38,
    winRate: 60.5,
    accuracy: 81.2,
    avgBlunders: 0.9,
  },
  {
    name: "Queen's Gambit Declined (Ragozin / Tartakower)",
    eco: "D30-D58",
    color: "white",
    gamesCount: 44,
    winRate: 65.9,
    accuracy: 86.4,
    avgBlunders: 0.5,
  },
  {
    name: "Caro-Kann Defense (Advance / Classical)",
    eco: "B12-B18",
    color: "black",
    gamesCount: 26,
    winRate: 53.8,
    accuracy: 76.5,
    avgBlunders: 1.2,
  },
  {
    name: "Italian Game (Giuoco Piano / Evans Gambit)",
    eco: "C50-C54",
    color: "white",
    gamesCount: 22,
    winRate: 45.4,
    accuracy: 72.8,
    avgBlunders: 1.6,
  },
  {
    name: "English Opening (Reversed Sicilian)",
    eco: "A20-A29",
    color: "white",
    gamesCount: 12,
    winRate: 66.7,
    accuracy: 84.1,
    avgBlunders: 0.8,
  },
];

export const OpeningPerformanceTable: React.FC = () => {
  return (
    <Card className="overflow-hidden">
      <div className="pb-4 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Opening Repertoire Breakdown</h3>
            <p className="text-xs text-slate-400">
              Win rate, move accuracy, and blunder frequency per opening family.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-surface-border text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-3 px-3">Opening Family</th>
              <th className="py-3 px-3">Side</th>
              <th className="py-3 px-3 text-right">Games</th>
              <th className="py-3 px-3 text-right">Win Rate</th>
              <th className="py-3 px-3 text-right">Accuracy</th>
              <th className="py-3 px-3 text-right">Avg Blunders</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border/60">
            {OPENING_STATS.map((stat) => (
              <tr key={stat.name} className="hover:bg-surface-elevated/60 transition-colors">
                <td className="py-3 px-3">
                  <span className="font-semibold text-slate-100 block">{stat.name}</span>
                  <span className="text-[10px] font-mono text-gold-400">{stat.eco}</span>
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs capitalize ${
                      stat.color === "white" ? "text-slate-200" : "text-slate-400"
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full border ${
                        stat.color === "white"
                          ? "bg-slate-100 border-slate-300"
                          : "bg-slate-900 border-slate-600"
                      }`}
                    />
                    {stat.color}
                  </span>
                </td>
                <td className="py-3 px-3 text-right font-mono text-slate-300">
                  {stat.gamesCount}
                </td>
                <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">
                  {stat.winRate.toFixed(1)}%
                </td>
                <td className="py-3 px-3 text-right font-mono font-bold text-gold-400">
                  {stat.accuracy.toFixed(1)}%
                </td>
                <td className="py-3 px-3 text-right font-mono text-rose-400">
                  {stat.avgBlunders.toFixed(1)} / game
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
