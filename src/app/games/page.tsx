"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { GameFilters } from "@/components/games/GameFilters";
import { GameList } from "@/components/games/GameList";
import { ChessGame, GameResult, PieceColor, TimeControl } from "@/types";
import { Swords, Info, Loader2, CheckCircle2, ChevronLeft, ChevronRight, UploadCloud } from "lucide-react";
import { Button } from "@/components/shared/Button";

export default function GamesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [resultFilter, setResultFilter] = useState<GameResult | "all">("all");
  const [colorFilter, setColorFilter] = useState<PieceColor | "all">("all");
  const [timeControlFilter, setTimeControlFilter] = useState<TimeControl | "all">("all");

  const [games, setGames] = useState<ChessGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isDemoData, setIsDemoData] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const pageSize = 20;

  const fetchGames = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(pageSize),
          demoFallback: "true",
        });

        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (resultFilter !== "all") params.set("result", resultFilter);
        if (colorFilter !== "all") params.set("color", colorFilter);
        if (timeControlFilter !== "all") params.set("speed", timeControlFilter);

        const res = await fetch(`/api/games?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load games");
        const json = await res.json();

        if (json.success) {
          setGames(json.data || []);
          setTotal(json.total || 0);
          setPage(json.page || 1);
          setIsDemoData(Boolean(json.isDemoData));
          setNotice(json.notice || null);
        }
      } catch (err) {
        console.error("Error fetching games:", err);
      } finally {
        setLoading(false);
      }
    },
    [searchQuery, resultFilter, colorFilter, timeControlFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchGames(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchGames]);

  // Listen for imported games event from modal
  useEffect(() => {
    const handleImportSuccess = () => {
      fetchGames(1);
    };
    window.addEventListener("gambitiq:games-imported", handleImportSuccess);
    return () => {
      window.removeEventListener("gambitiq:games-imported", handleImportSuccess);
    };
  }, [fetchGames]);

  const handleReset = () => {
    setSearchQuery("");
    setResultFilter("all");
    setColorFilter("all");
    setTimeControlFilter("all");
  };

  const winCount = games.filter((g) => g.result === "win").length;
  const gamesWithAccuracy = games.filter((g) => g.accuracy != null);
  const avgAccuracy =
    gamesWithAccuracy.length > 0
      ? (
          gamesWithAccuracy.reduce((acc, g) => acc + (g.accuracy || 0), 0) /
          gamesWithAccuracy.length
        ).toFixed(1)
      : null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Swords className="h-6 w-6 text-gold-400" />
            My Games Repository
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Search, filter and review matches imported into your analytical database.
          </p>
        </div>

        {/* Stats Pill Box */}
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-xs">
            <span className="text-slate-400">Total:</span>{" "}
            <span className="font-bold font-mono text-white">{total}</span>
          </div>
          <div className="rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-xs">
            <span className="text-slate-400">Wins:</span>{" "}
            <span className="font-bold font-mono text-emerald-400">{winCount}</span>
          </div>
          <div className="rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-xs">
            <span className="text-slate-400">Avg Acc:</span>{" "}
            <span className="font-bold font-mono text-gold-400">
              {avgAccuracy !== null ? `${avgAccuracy}%` : "Pending"}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <GameFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        resultFilter={resultFilter}
        onResultFilterChange={setResultFilter}
        colorFilter={colorFilter}
        onColorFilterChange={setColorFilter}
        timeControlFilter={timeControlFilter}
        onTimeControlFilterChange={setTimeControlFilter}
        onReset={handleReset}
      />

      {/* Real Data vs Demo Data Context Banner */}
      {isDemoData ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-gold-500/30 bg-gold-500/10 p-3 text-xs text-gold-300">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-gold-400 shrink-0" />
            <span>
              {notice ||
                "Showing illustrative sample data. Sign in to view your imported games from Chess.com, Lichess, or PGN files."}
            </span>
          </div>
          <Link
            href="/login"
            className="text-xs font-semibold text-white underline hover:text-gold-200 shrink-0"
          >
            Sign In / Connect
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface/60 p-3 text-xs text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            Connected to your analytical database ({total} games persisted). Stockfish engine
            evaluations and tactical blunder classification will be computed in Phase 3.
          </span>
        </div>
      )}

      {/* Game List / Loading */}
      {loading ? (
        <div className="rounded-xl border border-surface-border bg-surface p-12 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 text-gold-400 animate-spin" />
          <p className="text-xs text-slate-400 font-medium">Loading chess games repository...</p>
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-200">No games found</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {isDemoData
              ? "No demo games matched your filter criteria. Try clearing your filters."
              : "You haven't imported any games yet. Click 'Import Games' in the header to import from Chess.com, Lichess, or PGN files."}
          </p>
          {handleReset && (
            <Button variant="outline" size="sm" onClick={handleReset}>
              Reset Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <GameList games={games} />

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-surface-border pt-4 text-xs text-slate-400">
              <div>
                Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}{" "}
                games
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => {
                    const prev = Math.max(1, page - 1);
                    fetchGames(prev);
                  }}
                  icon={<ChevronLeft className="h-3.5 w-3.5" />}
                >
                  Previous
                </Button>
                <span className="px-2 text-slate-300 font-medium">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || loading}
                  onClick={() => {
                    const next = Math.min(totalPages, page + 1);
                    fetchGames(next);
                  }}
                  icon={<ChevronRight className="h-3.5 w-3.5" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
