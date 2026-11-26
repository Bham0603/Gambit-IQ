"use client";

import React, { useState, useEffect } from "react";
import { WelcomeBanner } from "@/components/dashboard/WelcomeBanner";
import { PerformanceCards } from "@/components/dashboard/PerformanceCards";
import { PerformanceTrendChart } from "@/components/dashboard/PerformanceTrendChart";
import { GoalsProgress } from "@/components/dashboard/GoalsProgress";
import { GamePhaseAccuracy } from "@/components/dashboard/GamePhaseAccuracy";
import { RecentGamesTable } from "@/components/dashboard/RecentGamesTable";
import { StrengthsWeaknesses } from "@/components/dashboard/StrengthsWeaknesses";
import { Card } from "@/components/shared/Card";
import {
  DEMO_PLAYER_STATS,
  DEMO_ACCURACY_TREND,
  DEMO_GOALS,
  DEMO_PHASE_ACCURACY,
  DEMO_RECENT_GAMES,
  DEMO_STRENGTHS_WEAKNESSES,
  DEMO_PLAYER_PROFILE,
} from "@/lib/demo-data";
import { ChessGame } from "@/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { CheckCircle2, Info, Cpu } from "lucide-react";

interface RealSummary {
  totalGames: number;
  gamesAnalysed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export default function DashboardPage() {
  const [recentGames, setRecentGames] = useState<ChessGame[]>(DEMO_RECENT_GAMES);
  const [totalGames, setTotalGames] = useState<number>(DEMO_PLAYER_PROFILE.totalGamesTracked);
  const [playerName, setPlayerName] = useState<string>(DEMO_PLAYER_PROFILE.name);
  const [isRealData, setIsRealData] = useState<boolean>(false);
  const [realSummary, setRealSummary] = useState<RealSummary | null>(null);

  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      try {
        if (isSupabaseConfigured()) {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user && !ignore) {
            setPlayerName(
              user.user_metadata?.display_name ||
                user.user_metadata?.full_name ||
                user.email?.split("@")[0] ||
                "Chess Player"
            );
          }
        }

        const [gamesRes, perfRes] = await Promise.all([
          fetch("/api/games?limit=5&demoFallback=true"),
          fetch("/api/performance?demoFallback=true"),
        ]);

        if (ignore) return;

        if (gamesRes.ok) {
          const gamesJson = await gamesRes.json();
          if (gamesJson.success) {
            if (!gamesJson.isDemoData) {
              setIsRealData(true);
              setRecentGames(gamesJson.data || []);
              setTotalGames(gamesJson.total ?? (gamesJson.data?.length || 0));
            } else {
              setIsRealData(false);
              setRecentGames(gamesJson.data || DEMO_RECENT_GAMES);
              setTotalGames(gamesJson.total ?? DEMO_PLAYER_PROFILE.totalGamesTracked);
            }
          }
        }

        if (perfRes.ok) {
          const perfJson = await perfRes.json();
          if (perfJson.success && !perfJson.isDemoData && perfJson.stats) {
            setIsRealData(true);
            setRealSummary(perfJson.stats);
          } else {
            setRealSummary(null);
          }
        }
      } catch {
        // Keep demo data fallback when offline/unconfigured
      }
    }

    fetchData();

    const handleImportSuccess = () => {
      fetchData();
    };
    window.addEventListener("gambitiq:games-imported", handleImportSuccess);
    return () => {
      ignore = true;
      window.removeEventListener("gambitiq:games-imported", handleImportSuccess);
    };
  }, []);

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Welcome Section */}
      <WelcomeBanner playerName={playerName} totalGames={totalGames} isRealData={isRealData} />

      {/* Real Data vs Demo Preview Notice */}
      {isRealData ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            <strong>Real game integration active:</strong> Showing your live Supabase repository (
            {totalGames} {totalGames === 1 ? "game" : "games"}). Deep Stockfish evaluations,
            blunder classifications, and phase accuracy models are pending Phase 3.
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface/60 p-3 text-xs text-slate-400">
          <Info className="h-4 w-4 text-gold-400 shrink-0" />
          <span>
            Displaying illustrative preview analytics. Sign in and use &ldquo;Import Games&rdquo;
            above to connect your Chess.com, Lichess, or PGN library.
          </span>
        </div>
      )}

      {/* 2. Performance Metric Cards */}
      <PerformanceCards stats={DEMO_PLAYER_STATS} realSummary={isRealData ? realSummary : null} />

      {/* 3. Recent Games Table (Prioritized when authenticated) */}
      <RecentGamesTable games={recentGames} totalGames={totalGames} isRealData={isRealData} />

      {/* 4. Engine-Dependent Modules */}
      {isRealData ? (
        <Card className="p-6 border border-surface-border bg-surface/70">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-gold-500/10 text-gold-400 border border-gold-500/20">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Engine Analytics Pending (Phase 3)
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                No simulated or demo accuracy charts are displayed for your real games. Rolling
                accuracy trends, opening/middlegame/endgame phase breakdowns, and AI tactical
                diagnostic insights will populate automatically once Stockfish Web Worker analysis
                is enabled in Phase 3.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <>
          {/* Performance Trend (Interactive Recharts Area Chart — Preview Only) */}
          <PerformanceTrendChart data={DEMO_ACCURACY_TREND} />

          {/* Goals Progress and Game Phase Accuracy Grid (Preview Only) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GoalsProgress goals={DEMO_GOALS} />
            <GamePhaseAccuracy phaseAccuracy={DEMO_PHASE_ACCURACY} />
          </div>

          {/* AI Diagnostic Strengths & Weaknesses (Preview Only) */}
          <StrengthsWeaknesses items={DEMO_STRENGTHS_WEAKNESSES} />
        </>
      )}
    </div>
  );
}
