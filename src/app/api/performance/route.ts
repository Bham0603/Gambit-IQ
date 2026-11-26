import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import {
  DEMO_PLAYER_STATS,
  DEMO_PHASE_ACCURACY,
  DEMO_GOALS,
  DEMO_ACCURACY_TREND,
  DEMO_STRENGTHS_WEAKNESSES,
} from "@/lib/demo-data";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const allowDemoFallback = searchParams.get("demoFallback") === "true";

    const auth = await getServerAuthContext();

    if (!auth.isConfigured || !auth.isAuthenticated || !auth.user) {
      if (allowDemoFallback) {
        return NextResponse.json(
          {
            success: true,
            stats: DEMO_PLAYER_STATS,
            phaseAccuracy: DEMO_PHASE_ACCURACY,
            goals: DEMO_GOALS,
            trend: DEMO_ACCURACY_TREND,
            strengthsWeaknesses: DEMO_STRENGTHS_WEAKNESSES,
            isDemoData: true,
            analysisPending: false,
            notice: "Showing illustrative preview metrics. Sign in to track your imported games.",
          },
          { status: 200 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          stats: null,
          isDemoData: false,
          requiresAuth: true,
          analysisPending: true,
        },
        { status: 200 }
      );
    }

    const supabase = await createClient();
    const { data: rows, error } = await supabase
      .from("chess_games")
      .select("player_result")
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const totalGames = rows?.length ?? 0;
    let wins = 0;
    let losses = 0;
    let draws = 0;

    for (const row of rows || []) {
      if (row.player_result === "win") wins++;
      else if (row.player_result === "loss") losses++;
      else if (row.player_result === "draw") draws++;
    }

    const decidedGames = wins + losses + draws;
    const winRate = decidedGames > 0 ? Number(((wins / decidedGames) * 100).toFixed(1)) : 0;

    return NextResponse.json(
      {
        success: true,
        isDemoData: false,
        analysisPending: true,
        stats: {
          totalGames,
          gamesAnalysed: 0,
          wins,
          losses,
          draws,
          winRate,
          overallAccuracy: null,
          blunderRate: null,
        },
        notice:
          "Real game counts active. Stockfish accuracy, blunder rate, and phase analytics are pending Phase 3.",
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to compute performance metrics",
      },
      { status: 500 }
    );
  }
}
