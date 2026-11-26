import { createClient } from "@/lib/supabase/server";
import { fetchChesscomGames } from "@/lib/integrations/chesscom";
import { fetchLichessGames } from "@/lib/integrations/lichess";
import { processPgnUpload } from "@/lib/integrations/pgn-upload";
import { persistGamesToSupabase } from "@/lib/chess/game-persistence";
import { sanitizeUsername } from "@/lib/validations";
import {
  ChessProvider,
  ChesscomResumeCursor,
  Database,
  ImportResumeCursor,
  LichessResumeCursor,
  NormalizedGame,
} from "@/types";

type JsonType = Database["public"]["Tables"]["import_jobs"]["Insert"]["resume_cursor"];

export interface ExecuteImportParams {
  jobId: string;
  userId: string;
  provider: ChessProvider;
  username?: string | null;
  limit: number;
  pgn?: string | null;
  resumeCursor?: ImportResumeCursor | null;
  priorCounts?: {
    fetchedCount: number;
    insertedCount: number;
    duplicateCount: number;
    skippedCount: number;
    errorCount: number;
  };
}

export interface ExecuteImportOutput {
  success: boolean;
  jobId: string;
  status: "completed" | "partially_completed" | "failed";
  isRateLimited: boolean;
  retryAfterSeconds?: number;
  resumable: boolean;
  stats: {
    fetchedCount: number;
    insertedCount: number;
    duplicateCount: number;
    skippedCount: number;
    errorCount: number;
  };
  deltaStats: {
    fetchedCount: number;
    insertedCount: number;
    duplicateCount: number;
    skippedCount: number;
    errorCount: number;
  };
  message: string;
}

export async function executeImportJob(params: ExecuteImportParams): Promise<ExecuteImportOutput> {
  const supabase = await createClient();
  const {
    jobId,
    userId,
    provider,
    username,
    limit,
    pgn,
    resumeCursor,
    priorCounts = {
      fetchedCount: 0,
      insertedCount: 0,
      duplicateCount: 0,
      skippedCount: 0,
      errorCount: 0,
    },
  } = params;

  let games: NormalizedGame[] = [];
  let deltaFetched = 0;
  let deltaSkipped = 0;
  let safeErrorMessage: string | null = null;
  let isRateLimited = false;
  let isIncomplete = false;
  let retryAfterSeconds: number | undefined;
  let nextCursor: ImportResumeCursor | null = null;

  try {
    if (provider === "chesscom") {
      if (!username) {
        throw new Error("Username is required for Chess.com import.");
      }
      const res = await fetchChesscomGames(
        username,
        limit,
        resumeCursor?.provider === "chesscom" ? (resumeCursor as ChesscomResumeCursor) : null
      );
      games = res.games;
      deltaFetched = res.fetchedCount;
      deltaSkipped = res.skippedCount;
      safeErrorMessage = res.errorMessage || null;
      isRateLimited = Boolean(res.isRateLimited);
      isIncomplete = Boolean(res.isIncomplete);
      retryAfterSeconds = res.retryAfterSeconds;
      nextCursor = res.resumeCursor ?? null;
    } else if (provider === "lichess") {
      if (!username) {
        throw new Error("Username is required for Lichess import.");
      }
      const res = await fetchLichessGames(
        username,
        limit,
        resumeCursor?.provider === "lichess" ? (resumeCursor as LichessResumeCursor) : null
      );
      games = res.games;
      deltaFetched = res.fetchedCount;
      deltaSkipped = res.skippedCount;
      safeErrorMessage = res.errorMessage || null;
      isRateLimited = Boolean(res.isRateLimited);
      isIncomplete = Boolean(res.isIncomplete);
      retryAfterSeconds = res.retryAfterSeconds;
      nextCursor = res.resumeCursor ?? null;
    } else if (provider === "pgn") {
      if (!pgn) {
        throw new Error("PGN content is required for PGN import.");
      }
      const res = processPgnUpload(pgn, username);
      games = res.games;
      deltaFetched = res.totalParsed;
      deltaSkipped = res.skippedCount;
      safeErrorMessage = res.errorMessage || null;
    }

    let deltaInserted = 0;
    let deltaDuplicates = 0;
    let deltaErrors = 0;

    if (games.length > 0) {
      const persistRes = await persistGamesToSupabase(userId, games, provider);
      deltaInserted = persistRes.insertedCount;
      deltaDuplicates = persistRes.duplicateCount;
      deltaErrors = persistRes.errorCount;
      if (persistRes.errors.length > 0 && !safeErrorMessage) {
        safeErrorMessage = persistRes.errors[0];
      }

      if ((provider === "chesscom" || provider === "lichess") && username) {
        const normalized = sanitizeUsername(username);
        await supabase.from("linked_profiles").upsert(
          {
            user_id: userId,
            provider,
            username,
            normalized_username: normalized,
            last_imported_at: new Date().toISOString(),
          },
          { onConflict: "user_id,provider,normalized_username" }
        );
      }
    }

    const totalFetched = priorCounts.fetchedCount + deltaFetched;
    const totalInserted = priorCounts.insertedCount + deltaInserted;
    const totalDuplicates = priorCounts.duplicateCount + deltaDuplicates;
    const totalSkipped = priorCounts.skippedCount + deltaSkipped;
    const totalErrors = priorCounts.errorCount + deltaErrors;

    let finalStatus: "completed" | "partially_completed" | "failed" = "completed";
    if (isIncomplete || isRateLimited || nextCursor !== null) {
      finalStatus = "partially_completed";
    } else if (safeErrorMessage && totalInserted === 0 && totalDuplicates === 0) {
      finalStatus = "failed";
    } else if (safeErrorMessage && (totalInserted > 0 || totalSkipped > 0)) {
      finalStatus = "partially_completed";
    }

    const completedAt = finalStatus === "completed" || finalStatus === "failed" ? new Date().toISOString() : null;

    await supabase
      .from("import_jobs")
      .update({
        status: finalStatus,
        fetched_count: totalFetched,
        inserted_count: totalInserted,
        duplicate_count: totalDuplicates,
        skipped_count: totalSkipped,
        error_count: totalErrors,
        safe_error_message: safeErrorMessage,
        resume_cursor: (nextCursor as unknown as JsonType) ?? null,
        completed_at: completedAt,
      })
      .eq("id", jobId)
      .eq("user_id", userId);

    const resumable = finalStatus === "partially_completed" && nextCursor !== null;

    return {
      success: finalStatus !== "failed" && !isRateLimited,
      jobId,
      status: finalStatus,
      isRateLimited,
      retryAfterSeconds,
      resumable,
      stats: {
        fetchedCount: totalFetched,
        insertedCount: totalInserted,
        duplicateCount: totalDuplicates,
        skippedCount: totalSkipped,
        errorCount: totalErrors,
      },
      deltaStats: {
        fetchedCount: deltaFetched,
        insertedCount: deltaInserted,
        duplicateCount: deltaDuplicates,
        skippedCount: deltaSkipped,
        errorCount: deltaErrors,
      },
      message:
        safeErrorMessage ||
        `Import finished: ${totalInserted} new games added, ${totalDuplicates} duplicates ignored${totalSkipped > 0 ? `, ${totalSkipped} invalid/skipped` : ""}.`,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unexpected import processing failure";
    await supabase
      .from("import_jobs")
      .update({
        status: "failed",
        safe_error_message: errMsg,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .eq("user_id", userId);

    throw err;
  }
}
