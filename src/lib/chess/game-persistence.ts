import { createClient } from "../supabase/server";
import { NormalizedGame, ChessProvider, DbChessGame, Database } from "@/types";

export interface PersistenceResult {
  insertedCount: number;
  duplicateCount: number;
  errorCount: number;
  insertedGames: DbChessGame[];
  errors: string[];
}

/**
 * Persists a batch of normalized chess games to Supabase for the authenticated user.
 * Strictly respects deduplication on:
 * - (user_id, content_hash) across all providers
 * - (user_id, provider, provider_game_id) scoped within provider
 * - In-batch duplicates (same game repeated within a single PGN upload or import batch)
 */
export async function persistGamesToSupabase(
  userId: string,
  games: NormalizedGame[],
  provider: ChessProvider
): Promise<PersistenceResult> {
  const supabase = await createClient();

  if (games.length === 0) {
    return {
      insertedCount: 0,
      duplicateCount: 0,
      errorCount: 0,
      insertedGames: [],
      errors: [],
    };
  }

  // 1. Query existing hashes and provider IDs for this user
  const contentHashes = Array.from(new Set(games.map((g) => g.contentHash)));
  const providerGameIds = Array.from(
    new Set(games.map((g) => g.providerGameId).filter((id): id is string => Boolean(id)))
  );

  const existingHashSet = new Set<string>();
  const hashChunkSize = 100;
  for (let i = 0; i < contentHashes.length; i += hashChunkSize) {
    const hashSlice = contentHashes.slice(i, i + hashChunkSize);
    const { data: existingByHash } = await supabase
      .from("chess_games")
      .select("content_hash")
      .eq("user_id", userId)
      .in("content_hash", hashSlice);

    existingByHash?.forEach((g) => existingHashSet.add(g.content_hash));
  }

  const existingIdSet = new Set<string>();
  if (providerGameIds.length > 0) {
    for (let i = 0; i < providerGameIds.length; i += hashChunkSize) {
      const idSlice = providerGameIds.slice(i, i + hashChunkSize);
      const { data: existingById } = await supabase
        .from("chess_games")
        .select("provider_game_id")
        .eq("user_id", userId)
        .eq("provider", provider)
        .in("provider_game_id", idSlice);

      existingById?.forEach((g) => {
        if (g.provider_game_id) existingIdSet.add(g.provider_game_id);
      });
    }
  }

  type ChessGameInsert = Database["public"]["Tables"]["chess_games"]["Insert"];
  const toInsert: ChessGameInsert[] = [];

  let duplicateCount = 0;

  for (const g of games) {
    const isDuplicate =
      existingHashSet.has(g.contentHash) ||
      Boolean(g.providerGameId && existingIdSet.has(g.providerGameId));

    if (isDuplicate) {
      duplicateCount++;
      continue;
    }

    // Track in-batch items so intra-batch duplicates never trigger a PostgreSQL unique violation
    existingHashSet.add(g.contentHash);
    if (g.providerGameId) {
      existingIdSet.add(g.providerGameId);
    }

    toInsert.push({
      user_id: userId,
      provider: g.provider,
      provider_game_id: g.providerGameId || null,
      content_hash: g.contentHash,
      external_url: g.externalUrl || null,
      white_player: g.whitePlayer,
      black_player: g.blackPlayer,
      white_rating: g.whiteRating ?? null,
      black_rating: g.blackRating ?? null,
      white_title: g.whiteTitle ?? null,
      black_title: g.blackTitle ?? null,
      result: g.result,
      player_color: g.playerColor ?? null,
      player_result: g.playerResult ?? null,
      played_at: g.playedAt ? g.playedAt.toISOString() : null,
      time_control: g.timeControl ?? null,
      game_speed: g.gameSpeed ?? null,
      rated: g.rated ?? null,
      opening: g.opening ?? null,
      eco: g.eco ?? null,
      termination: g.termination ?? null,
      pgn: g.pgn,
      clock_data_available: g.clockDataAvailable,
      source_metadata: g.sourceMetadata as unknown as ChessGameInsert["source_metadata"],
    });
  }

  if (toInsert.length === 0) {
    return {
      insertedCount: 0,
      duplicateCount,
      errorCount: 0,
      insertedGames: [],
      errors: [],
    };
  }

  // Insert in batches of 50 with graceful row-level fallback if a concurrent unique conflict occurs
  const insertedGames: DbChessGame[] = [];
  const errors: string[] = [];
  let insertedCount = 0;
  let errorCount = 0;

  const chunkSize = 50;
  for (let i = 0; i < toInsert.length; i += chunkSize) {
    const chunk = toInsert.slice(i, i + chunkSize);
    const { data, error } = await supabase
      .from("chess_games")
      .insert(chunk)
      .select();

    if (!error && data) {
      insertedCount += data.length;
      insertedGames.push(...(data as DbChessGame[]));
      continue;
    }

    // Fallback to row-by-row insert so one concurrent duplicate or bad row does not abort the batch
    for (const row of chunk) {
      const { data: singleData, error: singleErr } = await supabase
        .from("chess_games")
        .insert(row)
        .select()
        .single();

      if (singleErr) {
        if (singleErr.code === "23505") {
          duplicateCount++;
        } else {
          errorCount++;
          errors.push(singleErr.message);
        }
      } else if (singleData) {
        insertedCount++;
        insertedGames.push(singleData as DbChessGame);
      }
    }
  }

  return {
    insertedCount,
    duplicateCount,
    errorCount,
    insertedGames,
    errors,
  };
}
