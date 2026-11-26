import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { DEMO_RECENT_GAMES } from "@/lib/demo-data";
import { ChessGame, DbChessGame } from "@/types";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
    const searchQuery = searchParams.get("q")?.trim();
    const resultFilter = searchParams.get("result");
    const colorFilter = searchParams.get("color");
    const providerFilter = searchParams.get("provider");
    const speedFilter = searchParams.get("speed");
    const allowDemoFallback = searchParams.get("demoFallback") === "true";

    const auth = await getServerAuthContext();

    // If Supabase is not configured or user not logged in:
    if (!auth.isConfigured || !auth.isAuthenticated || !auth.user) {
      if (allowDemoFallback) {
        // Return demo data with explicit flag
        let demo = [...DEMO_RECENT_GAMES];
        if (resultFilter && resultFilter !== "all") demo = demo.filter((g) => g.result === resultFilter);
        if (colorFilter && colorFilter !== "all") demo = demo.filter((g) => g.color === colorFilter);
        if (speedFilter && speedFilter !== "all") demo = demo.filter((g) => g.timeControl === speedFilter);
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          demo = demo.filter(
            (g) =>
              g.opponent.toLowerCase().includes(q) ||
              g.opening.toLowerCase().includes(q) ||
              g.eco.toLowerCase().includes(q)
          );
        }
        return NextResponse.json({
          success: true,
          data: demo,
          total: demo.length,
          page: 1,
          limit: demo.length || limit,
          isDemoData: true,
          notice: "Showing illustrative sample data. Sign in with Supabase to view your imported games.",
        });
      }

      return NextResponse.json({
        success: true,
        data: [],
        total: 0,
        page: 1,
        limit,
        isDemoData: false,
        requiresAuth: true,
        notice: "Please sign in to view your imported chess games.",
      });
    }

    const supabase = await createClient();
    const userId = auth.user.id;

    let query = supabase
      .from("chess_games")
      .select("*", { count: "exact" })
      .eq("user_id", userId);

    if (resultFilter && resultFilter !== "all") {
      query = query.eq("player_result", resultFilter as "win" | "loss" | "draw");
    }

    if (colorFilter && colorFilter !== "all") {
      query = query.eq("player_color", colorFilter as "white" | "black");
    }

    if (providerFilter && providerFilter !== "all") {
      query = query.eq("provider", providerFilter as "chesscom" | "lichess" | "pgn");
    }

    if (speedFilter && speedFilter !== "all") {
      query = query.eq("game_speed", speedFilter);
    }

    if (searchQuery) {
      const safeSearch = searchQuery.replace(/[,()%*\\]/g, " ").trim();
      if (safeSearch) {
        query = query.or(
          `white_player.ilike.%${safeSearch}%,black_player.ilike.%${safeSearch}%,opening.ilike.%${safeSearch}%,eco.ilike.%${safeSearch}%`
        );
      }
    }

    const offset = (page - 1) * limit;
    const { data: rows, count, error } = await query
      .order("played_at", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const total = count || 0;

    // Map database rows to UI ChessGame structure
    const games: ChessGame[] = ((rows || []) as DbChessGame[]).map((row) => {
      const isPlayerWhite = row.player_color === "white";
      const opponent = isPlayerWhite ? row.black_player : row.white_player;
      const opponentRating = (isPlayerWhite ? row.black_rating : row.white_rating) || 1500;
      const userRating = (isPlayerWhite ? row.white_rating : row.black_rating) || 1500;

      return {
        id: row.id,
        opponent,
        opponentRating,
        userRating,
        result: (row.player_result || "draw") as "win" | "loss" | "draw",
        color: (row.player_color || "white") as "white" | "black",
        timeControl: (row.game_speed || "rapid") as "bullet" | "blitz" | "rapid" | "classical",
        timeControlDisplay: row.time_control || row.game_speed || "Standard",
        accuracy: null, // STRICT RULE: No fake accuracy; will be computed by Stockfish in future phases
        opponentAccuracy: null,
        date: row.played_at ? new Date(row.played_at).toLocaleDateString() : "Recent",
        opening: row.opening || "Standard Opening",
        eco: row.eco || "A00",
        movesCount: (row.source_metadata as { moveCount?: number })?.moveCount || 0,
        platform: row.provider,
        pgn: row.pgn,
        terminationReason: row.termination || undefined,
        isAnalyzed: false,
      };
    });

    return NextResponse.json({
      success: true,
      data: games,
      total,
      page,
      limit,
      isDemoData: false,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to query games" },
      { status: 500 }
    );
  }
}
