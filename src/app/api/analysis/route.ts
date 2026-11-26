import { NextResponse } from "next/server";
import { DEMO_RECENT_GAMES } from "@/lib/demo-data";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get("gameId")?.trim();

    if (!gameId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required parameter 'gameId'.",
        },
        { status: 400 }
      );
    }

    if (gameId.length > 50) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid gameId format.",
        },
        { status: 400 }
      );
    }

    const game = DEMO_RECENT_GAMES.find((g) => g.id === gameId);

    if (!game) {
      return NextResponse.json(
        {
          success: false,
          error: `Game with id '${gameId}' not found in demo repository.`,
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: game,
        analysisMode: "phase_1_preview",
        engineStatus: "unattached_phase_1",
        engineNotice: "Stockfish 16 WASM move-by-move evaluation pipeline will be attached in Phase 2.",
        isDemoData: true,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Internal server error retrieving game analysis." },
      { status: 500 }
    );
  }
}
