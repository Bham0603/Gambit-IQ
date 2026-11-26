import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { executeImportJob } from "@/lib/integrations/import-runner";
import { ChessProvider } from "@/types";

const importSchema = z.object({
  provider: z.enum(["chesscom", "lichess", "pgn"]),
  username: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
  pgn: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const auth = await getServerAuthContext();
    if (!auth.isConfigured) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Supabase database credentials are not configured. Please add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your .env.local file.",
        },
        { status: 503 }
      );
    }

    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required. Please sign in to import chess games.",
        },
        { status: 401 }
      );
    }

    const userId = auth.user.id;
    let bodyData: unknown;
    try {
      bodyData = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const parsed = importSchema.safeParse(bodyData);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Validation error: " + parsed.error.issues.map((i) => i.message).join(", "),
        },
        { status: 400 }
      );
    }

    const { provider, username, limit, pgn } = parsed.data;

    // Validate provider-specific required fields BEFORE creating an import_jobs row
    if ((provider === "chesscom" || provider === "lichess") && (!username || !username.trim())) {
      return NextResponse.json(
        {
          success: false,
          error: `Username is required for ${provider === "chesscom" ? "Chess.com" : "Lichess"} import.`,
        },
        { status: 400 }
      );
    }

    if (provider === "pgn" && (!pgn || !pgn.trim())) {
      return NextResponse.json(
        { success: false, error: "PGN content is required for PGN import." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Create an import_jobs record
    const { data: job, error: jobError } = await supabase
      .from("import_jobs")
      .insert({
        user_id: userId,
        provider,
        username: username?.trim() || null,
        status: "running",
        requested_limit: limit,
      })
      .select()
      .single();

    if (jobError || !job) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to initialize import job record: " + (jobError?.message || "Unknown error"),
        },
        { status: 500 }
      );
    }

    const result = await executeImportJob({
      jobId: job.id,
      userId,
      provider: provider as ChessProvider,
      username: username?.trim() || null,
      limit,
      pgn: pgn || null,
    });

    return NextResponse.json(result, {
      status: result.isRateLimited ? 429 : 200,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Internal error processing import: " +
          (err instanceof Error ? err.message : "Unknown error"),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const auth = await getServerAuthContext();
    if (!auth.isConfigured || !auth.isAuthenticated || !auth.user) {
      return NextResponse.json({ success: true, jobs: [] });
    }

    const supabase = await createClient();
    const { data: jobs, error } = await supabase
      .from("import_jobs")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, jobs: jobs || [] });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to load import history",
      },
      { status: 500 }
    );
  }
}
