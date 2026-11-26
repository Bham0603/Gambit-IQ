import React from "react";
import { StatCard } from "@/components/shared/StatCard";
import { PlayerStats } from "@/types";
import { Target, Swords, Trophy, AlertTriangle } from "lucide-react";

interface RealPerformanceSummary {
  totalGames: number;
  gamesAnalysed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

interface PerformanceCardsProps {
  stats: PlayerStats;
  realSummary?: RealPerformanceSummary | null;
}

export const PerformanceCards: React.FC<PerformanceCardsProps> = ({ stats, realSummary }) => {
  if (realSummary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Overall Accuracy */}
        <StatCard
          title="Overall Accuracy"
          value="Pending"
          subtitle="Stockfish analysis arrives in Phase 3"
          icon={<Target className="h-5 w-5 text-gold-400" />}
          accentColor="gold"
        />

        {/* 2. Imported Games */}
        <StatCard
          title="Imported Games"
          value={realSummary.totalGames}
          subtitle={`${realSummary.wins}W - ${realSummary.losses}L - ${realSummary.draws}D (${realSummary.gamesAnalysed} analysed)`}
          icon={<Swords className="h-5 w-5 text-slate-300" />}
          accentColor="blue"
        />

        {/* 3. Win Rate */}
        <StatCard
          title="Win Rate"
          value={realSummary.totalGames > 0 ? `${realSummary.winRate.toFixed(1)}%` : "—"}
          subtitle={
            realSummary.totalGames > 0
              ? `${realSummary.wins} victories in ${realSummary.totalGames} encounters`
              : "Import games to calculate win rate"
          }
          icon={<Trophy className="h-5 w-5 text-emerald-400" />}
          accentColor="emerald"
        />

        {/* 4. Blunder Rate */}
        <StatCard
          title="Blunder Rate"
          value="Pending"
          subtitle="Engine evaluation queued for Phase 3"
          icon={<AlertTriangle className="h-5 w-5 text-rose-400" />}
          accentColor="rose"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Overall Accuracy */}
      <StatCard
        title="Overall Accuracy"
        value={`${stats.overallAccuracy.toFixed(1)}%`}
        subtitle="Across all tracked games"
        delta={{
          value: stats.accuracyDelta,
          label: "vs last month",
          isPositiveGood: true,
        }}
        icon={<Target className="h-5 w-5 text-gold-400" />}
        accentColor="gold"
      />

      {/* 2. Games Analysed */}
      <StatCard
        title="Games Analysed"
        value={stats.gamesAnalysed}
        subtitle={`${stats.wins}W - ${stats.losses}L - ${stats.draws}D`}
        delta={{
          value: 12,
          label: "new this week",
          isPositiveGood: true,
        }}
        icon={<Swords className="h-5 w-5 text-slate-300" />}
        accentColor="blue"
      />

      {/* 3. Win Rate */}
      <StatCard
        title="Win Rate"
        value={`${stats.winRate.toFixed(1)}%`}
        subtitle={`${stats.wins} victories in 142 encounters`}
        delta={{
          value: stats.winRateDelta,
          label: "win rate improvement",
          isPositiveGood: true,
        }}
        icon={<Trophy className="h-5 w-5 text-emerald-400" />}
        accentColor="emerald"
      />

      {/* 4. Blunder Rate */}
      <StatCard
        title="Blunder Rate"
        value={`${stats.blunderRate.toFixed(1)}`}
        subtitle="Average blunders per game"
        delta={{
          value: stats.blunderRateDelta,
          label: "reduction in blunders",
          isPositiveGood: false, // Negative blunder rate delta is GOOD
        }}
        icon={<AlertTriangle className="h-5 w-5 text-rose-400" />}
        accentColor="rose"
      />
    </div>
  );
};
