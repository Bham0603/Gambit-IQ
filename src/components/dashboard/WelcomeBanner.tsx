import React from "react";
import { Sparkles, Calendar, ShieldCheck, Flame, Clock } from "lucide-react";
import { Badge } from "@/components/shared/Badge";
import { DEMO_DATA_NOTICE } from "@/lib/demo-data";

interface WelcomeBannerProps {
  playerName?: string;
  totalGames?: number;
  isRealData?: boolean;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({
  playerName = "Player",
  totalGames = 142,
  isRealData = false,
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-surface-border bg-gradient-to-r from-surface to-surface-elevated p-6 lg:p-8">
      {/* Decorative background chess knight watermark */}
      <div className="pointer-events-none absolute -right-6 -bottom-8 opacity-5">
        <svg width="240" height="240" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 22H5V20H19V22M17.5 18H6.5L7.4 15.6C7.9 14.3 8.3 12.9 8.6 11.5L9 9.8C8.5 9.7 7.7 9.3 7.3 8.9L6.6 8.2C5.9 7.5 5.7 6.4 6.2 5.5C6.4 5.1 6.8 4.7 7.2 4.4L8.7 3.3C9.3 2.9 10 2.7 10.7 2.8C11.5 2.9 12.2 3.3 12.6 4L13.1 4.7C13.6 5.4 14.5 5.8 15.3 5.6C16 5.4 16.6 4.9 17 4.3L17.5 3.5C18.2 4.6 18.2 6.1 17.6 7.2L16.4 9.4C16.1 10 16 10.7 16.2 11.3L16.6 13C17.1 14.6 17.4 16.3 17.5 18Z" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-gold-400 bg-gold-500/10 border border-gold-500/20 px-2.5 py-1 rounded-full">
              <Sparkles className="h-3.5 w-3.5" />
              {isRealData ? "Live Chess Repository" : "AI Performance Telemetry"}
            </span>
            <Badge variant="neutral" size="sm">
              <Calendar className="h-3 w-3 mr-1" />
              {isRealData ? "Phase 2 Active" : "Preview Mode"}
            </Badge>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Welcome back, <span className="text-gold-400">{playerName}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-xl leading-relaxed">
            {isRealData ? (
              totalGames > 0 ? (
                <>
                  You have{" "}
                  <span className="text-emerald-400 font-semibold">{totalGames}</span> imported{" "}
                  {totalGames === 1 ? "game" : "games"} stored in your database. Engine evaluation
                  metrics are pending Phase 3.
                </>
              ) : (
                <>
                  Your account is connected. Import your games from Chess.com, Lichess, or a PGN
                  file to start building your repository.
                </>
              )
            ) : (
              <>
                Here&apos;s how your chess is developing. Your rolling accuracy is trending upwards
                by <span className="text-emerald-400 font-semibold">+3.2%</span> over your last 30
                games.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-surface-border bg-surface/70 px-4 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {isRealData ? "Imported Repository" : "Analysed Repository"}
            </p>
            <p className="text-lg font-bold text-white font-mono">
              {totalGames} <span className="text-xs text-slate-400 font-normal">Games</span>
            </p>
          </div>

          {isRealData ? (
            <div className="rounded-xl border border-surface-border bg-surface/70 px-4 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="h-3 w-3 text-gold-400" />
                Engine Status
              </p>
              <p className="text-sm font-bold text-gold-400 mt-0.5">Analysis pending</p>
            </div>
          ) : (
            <div className="rounded-xl border border-surface-border bg-surface/70 px-4 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Flame className="h-3 w-3 text-amber-400" />
                Active Streak
              </p>
              <p className="text-lg font-bold text-white font-mono">
                5 <span className="text-xs text-slate-400 font-normal">Days</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Notice Banner */}
      <div className="mt-4 pt-3 border-t border-surface-border/60 flex items-center gap-2 text-xs text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 text-gold-400 shrink-0" />
        <span>
          {isRealData
            ? "Connected to Supabase with Row Level Security. Stockfish evaluations, blunder counts, and phase diagnostics will populate in Phase 3."
            : DEMO_DATA_NOTICE}
        </span>
      </div>
    </div>
  );
};
