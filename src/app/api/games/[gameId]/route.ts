import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ gameId: string }> }
) {
  try {
    const { gameId } = await context.params;
    const auth = await getServerAuthContext();
    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    const { data: game, error } = await supabase
      .from("chess_games")
      .select("*")
      .eq("id", gameId)
      .eq("user_id", auth.user.id)
      .single();

    if (error || !game) {
      return NextResponse.json({ success: false, error: "Game not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: game });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to retrieve game" }, { status: 500 });
  }
}
