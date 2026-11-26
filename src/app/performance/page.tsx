import React from "react";
import { OpeningPerformanceTable } from "@/components/analytics/OpeningPerformanceTable";
import { BlunderDistributionChart } from "@/components/analytics/BlunderDistributionChart";
import { RatingProgressChart } from "@/components/analytics/RatingProgressChart";
import { GamePhaseAccuracy } from "@/components/dashboard/GamePhaseAccuracy";
import { DEMO_PHASE_ACCURACY } from "@/lib/demo-data";
import { TrendingUp, Sparkles, ShieldCheck } from "lucide-react";
import { Card } from "@/components/shared/Card";

export default function PerformancePage() {
  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-gold-400" />
          Performance Analytics
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Deep-dive diagnostic into openings, phase mastery, rating trajectories and tactical blunder patterns.
        </p>
      </div>

      {/* Phase Accuracy Diagnostics */}
      <GamePhaseAccuracy phaseAccuracy={DEMO_PHASE_ACCURACY} />

      {/* Opening Repertoire Breakdown */}
      <OpeningPerformanceTable />

      {/* Charts Grid: Blunder Distribution & Rating Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BlunderDistributionChart />
        <RatingProgressChart />
      </div>
    </div>
  );
}
