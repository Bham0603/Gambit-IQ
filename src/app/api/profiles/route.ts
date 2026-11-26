import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { sanitizeUsername } from "@/lib/validations";

export async function GET() {
  try {
    const auth = await getServerAuthContext();
    if (!auth.isConfigured || !auth.isAuthenticated || !auth.user) {
      return NextResponse.json({ success: true, profiles: [] });
    }

    const supabase = await createClient();
    const { data: profiles, error } = await supabase
      .from("linked_profiles")
      .select("*")
      .eq("user_id", auth.user.id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, profiles: profiles || [] });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to load profiles" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getServerAuthContext();
    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { provider, username } = body;

    if (!provider || !["chesscom", "lichess"].includes(provider)) {
      return NextResponse.json({ success: false, error: "Invalid provider" }, { status: 400 });
    }

    if (!username || typeof username !== "string") {
      return NextResponse.json({ success: false, error: "Username is required" }, { status: 400 });
    }

    const normalized = sanitizeUsername(username);
    const supabase = await createClient();

    const { data: linked, error } = await supabase
      .from("linked_profiles")
      .upsert({
        user_id: auth.user.id,
        provider,
        username,
        normalized_username: normalized,
      }, { onConflict: "user_id,provider,normalized_username" })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, profile: linked });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to save profile" },
      { status: 500 }
    );
  }
}
