import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { executeImportJob } from "@/lib/integrations/import-runner";
import { ChessProvider, ImportResumeCursor } from "@/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;
    const auth = await getServerAuthContext();

    if (!auth.isConfigured) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    const { data: job, error } = await supabase
      .from("import_jobs")
      .select("*")
      .eq("id", jobId)
      .eq("user_id", auth.user.id)
      .single();

    if (error || !job) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }

    if (job.status === "completed") {
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
        jobId: job.id,
        status: job.status,
        resumable: false,
        stats: {
          fetchedCount: job.fetched_count,
          insertedCount: job.inserted_count,
          duplicateCount: job.duplicate_count,
          skippedCount: job.skipped_count,
          errorCount: job.error_count,
        },
        message: "Import job is already completed.",
      });
    }

    const cursor = (job.resume_cursor || null) as ImportResumeCursor | null;

    if (job.provider === "pgn" || !cursor) {
      return NextResponse.json(
        {
          success: false,
          jobId: job.id,
          status: job.status,
          resumable: false,
          error:
            job.provider === "pgn"
              ? "PGN upload jobs cannot be resumed automatically; please re-upload the file."
              : "No checkpoint cursor available to resume this import job.",
        },
        { status: 400 }
      );
    }

    // Do NOT block the HTTP request during cooldown; immediately report remaining seconds
    if (cursor.retryAfterIso) {
      const retryAtMs = Date.parse(cursor.retryAfterIso);
      if (!Number.isNaN(retryAtMs) && retryAtMs > Date.now()) {
        const retryAfterSeconds = Math.ceil((retryAtMs - Date.now()) / 1000);
        return NextResponse.json(
          {
            success: false,
            jobId: job.id,
            status: job.status,
            isRateLimited: true,
            retryAfterSeconds,
            resumable: true,
            stats: {
              fetchedCount: job.fetched_count,
              insertedCount: job.inserted_count,
              duplicateCount: job.duplicate_count,
              skippedCount: job.skipped_count,
              errorCount: job.error_count,
            },
            error: `Cooldown active (${retryAfterSeconds}s remaining). Please resume after the cooldown ends.`,
          },
          { status: 429 }
        );
      }
    }

    await supabase
      .from("import_jobs")
      .update({ status: "running" })
      .eq("id", job.id)
      .eq("user_id", auth.user.id);

    const result = await executeImportJob({
      jobId: job.id,
      userId: auth.user.id,
      provider: job.provider as ChessProvider,
      username: job.username,
      limit: cursor.remainingGamesNeeded || job.requested_limit,
      resumeCursor: cursor,
      priorCounts: {
        fetchedCount: job.fetched_count,
        insertedCount: job.inserted_count,
        duplicateCount: job.duplicate_count,
        skippedCount: job.skipped_count,
        errorCount: job.error_count,
      },
    });

    return NextResponse.json(result, {
      status: result.isRateLimited ? 429 : 200,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to resume import job",
      },
      { status: 500 }
    );
  }
}
