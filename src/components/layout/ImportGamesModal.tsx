"use client";

import React, { useState, useRef } from "react";
import {
  X,
  Upload,
  FileText,
  AlertCircle,
  Globe,
  CheckCircle2,
  UploadCloud,
  FileCheck,
  Loader2,
  Clock,
  Layers,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Badge } from "@/components/shared/Badge";

interface ImportGamesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess?: () => void;
}

type ImportStage = "idle" | "validating" | "fetching" | "persisting" | "completed" | "error";

interface ImportStats {
  fetchedCount: number;
  insertedCount: number;
  duplicateCount: number;
  skippedCount: number;
  errorCount: number;
}

export const ImportGamesModal: React.FC<ImportGamesModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [platform, setPlatform] = useState<"chesscom" | "lichess" | "pgn">("chesscom");
  const [username, setUsername] = useState("");
  const [limit, setLimit] = useState<number>(50);
  const [pgnText, setPgnText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);

  const [stage, setStage] = useState<ImportStage>("idle");
  const [stats, setStats] = useState<ImportStats | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resumableJobId, setResumableJobId] = useState<string | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".pgn") && !file.name.endsWith(".txt")) {
      setErrorMessage("Please select a valid .pgn or .txt file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("File exceeds the 5 MB maximum size limit.");
      return;
    }

    setFileName(file.name);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setPgnText(content);
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".pgn") && !file.name.endsWith(".txt")) {
      setErrorMessage("Please drop a valid .pgn or .txt file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("File exceeds the 5 MB maximum size limit.");
      return;
    }

    setFileName(file.name);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setPgnText(content);
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setStats(null);

    if (platform === "pgn") {
      if (!pgnText.trim()) {
        setErrorMessage("Please upload a .pgn file or paste PGN game text.");
        return;
      }
    } else {
      if (!username.trim()) {
        setErrorMessage(`Please enter your ${platform === "chesscom" ? "Chess.com" : "Lichess"} username.`);
        return;
      }
    }

    setStage("validating");

    try {
      setStage("fetching");

      const response = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: platform,
          username: username.trim() || undefined,
          limit: limit,
          pgn: platform === "pgn" ? pgnText : undefined,
        }),
      });

      setStage("persisting");
      const result = await response.json();

      if (!response.ok || !result.success) {
        setStage("error");
        setErrorMessage(result.error || result.message || "Failed to import games.");
        if (result.stats) {
          setStats(result.stats);
        }
        if (result.resumable && result.jobId) {
          setResumableJobId(result.jobId);
          setRetryAfterSeconds(result.retryAfterSeconds ?? null);
        }
        return;
      }

      setResumableJobId(result.resumable ? result.jobId : null);
      setRetryAfterSeconds(null);
      setStage("completed");
      setStats(result.stats);
      setSuccessMessage(result.message || "Games successfully imported.");

      if (onImportSuccess) {
        onImportSuccess();
      }
    } catch (err) {
      setStage("error");
      setErrorMessage(err instanceof Error ? err.message : "Network error importing games.");
    }
  };

  const handleResumeJob = async () => {
    if (!resumableJobId) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setStage("fetching");

    try {
      const response = await fetch(`/api/imports/${resumableJobId}/continue`, {
        method: "POST",
      });
      setStage("persisting");
      const result = await response.json();

      if (!response.ok || !result.success) {
        setStage("error");
        setErrorMessage(result.error || result.message || "Could not resume import job yet.");
        if (result.stats) setStats(result.stats);
        if (result.retryAfterSeconds) setRetryAfterSeconds(result.retryAfterSeconds);
        return;
      }

      setResumableJobId(result.resumable ? result.jobId : null);
      setRetryAfterSeconds(null);
      setStage("completed");
      setStats(result.stats);
      setSuccessMessage(result.message || "Resumed import completed.");

      if (onImportSuccess) {
        onImportSuccess();
      }
    } catch (err) {
      setStage("error");
      setErrorMessage(err instanceof Error ? err.message : "Network error resuming import.");
    }
  };

  const resetForm = () => {
    setStage("idle");
    setStats(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setResumableJobId(null);
    setRetryAfterSeconds(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl rounded-2xl border border-surface-border bg-surface-elevated p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-surface-border">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Import Chess Games</h2>
              <Badge variant="gold" size="sm">
                Phase 2 Active
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Sync real games from public platforms or upload PGN files to your database.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Platform Selection Tabs */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={stage === "fetching" || stage === "persisting"}
            onClick={() => {
              setPlatform("chesscom");
              resetForm();
            }}
            className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
              platform === "chesscom"
                ? "bg-gold-500/15 border-gold-500 text-gold-300"
                : "bg-surface border-surface-border text-slate-400 hover:text-white hover:border-slate-700"
            }`}
          >
            <Globe className="h-5 w-5 mb-1.5 text-emerald-400" />
            <span>Chess.com</span>
          </button>

          <button
            type="button"
            disabled={stage === "fetching" || stage === "persisting"}
            onClick={() => {
              setPlatform("lichess");
              resetForm();
            }}
            className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
              platform === "lichess"
                ? "bg-gold-500/15 border-gold-500 text-gold-300"
                : "bg-surface border-surface-border text-slate-400 hover:text-white hover:border-slate-700"
            }`}
          >
            <Globe className="h-5 w-5 mb-1.5 text-blue-400" />
            <span>Lichess.org</span>
          </button>

          <button
            type="button"
            disabled={stage === "fetching" || stage === "persisting"}
            onClick={() => {
              setPlatform("pgn");
              resetForm();
            }}
            className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
              platform === "pgn"
                ? "bg-gold-500/15 border-gold-500 text-gold-300"
                : "bg-surface border-surface-border text-slate-400 hover:text-white hover:border-slate-700"
            }`}
          >
            <FileText className="h-5 w-5 mb-1.5 text-purple-400" />
            <span>PGN File</span>
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {platform !== "pgn" ? (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {platform === "chesscom" ? "Chess.com" : "Lichess"} Public Username
                </label>
                <input
                  type="text"
                  placeholder={platform === "chesscom" ? "e.g. Hikaru or MagnusCarlsen" : "e.g. DrNykterstein"}
                  value={username}
                  disabled={stage === "fetching" || stage === "persisting"}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-surface-border bg-surface px-3.5 py-2 text-sm text-slate-200 placeholder-slate-500 focus:border-gold-500/50 focus:outline-none focus:ring-1 focus:ring-gold-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Game Import Limit
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[25, 50, 100].map((num) => (
                    <button
                      key={num}
                      type="button"
                      disabled={stage === "fetching" || stage === "persisting"}
                      onClick={() => setLimit(num)}
                      className={`py-1.5 text-xs font-medium rounded-lg border transition-all ${
                        limit === num
                          ? "bg-gold-500/20 text-gold-300 border-gold-500/40 font-semibold"
                          : "bg-surface border-surface-border text-slate-400 hover:text-white"
                      }`}
                    >
                      {num} Games
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  PGN File (Max 5 MB, up to 100 games)
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pgn,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-5 border border-dashed border-surface-border rounded-xl bg-surface cursor-pointer hover:border-gold-500/50 hover:bg-surface-elevated transition-colors text-center"
                >
                  <UploadCloud className="h-6 w-6 text-gold-400 mb-1" />
                  <p className="text-xs text-slate-200 font-medium">
                    {fileName ? (
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <FileCheck className="h-4 w-4" />
                        Selected: {fileName}
                      </span>
                    ) : (
                      "Drop .pgn file here or click to browse files"
                    )}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Multi-game PGN supported with move legality validation
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Or Paste PGN Notation Directly
                </label>
                <textarea
                  rows={4}
                  placeholder={`[Event "Live Chess"]\n[White "Player1"]\n[Black "Player2"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 1-0`}
                  value={pgnText}
                  onChange={(e) => {
                    setPgnText(e.target.value);
                    if (fileName) setFileName(null);
                  }}
                  className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs font-mono text-slate-200 placeholder-slate-500 focus:border-gold-500/50 focus:outline-none focus:ring-1 focus:ring-gold-500/50"
                />
              </div>
            </div>
          )}

          {/* Progress / Status Indicators */}
          {(stage === "fetching" || stage === "persisting") && (
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-xs text-blue-300 flex items-center gap-3">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" />
              <div>
                <p className="font-semibold">
                  {stage === "fetching" ? "Contacting chess provider..." : "Validating moves & persisting to Supabase..."}
                </p>
                <p className="text-[11px] text-blue-300/80 mt-0.5">
                  Running sequential archive ingestion and deterministic deduplication.
                </p>
              </div>
            </div>
          )}

          {/* Error Feedback */}
          {errorMessage && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Import Issue</p>
                <p className="text-[11px] text-rose-300/90 mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Success / Summary Stats Feedback */}
          {stats && (
            <div className="rounded-xl border border-surface-border bg-surface p-3.5 text-xs space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage || "Import Completed"}</span>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1 text-center font-mono">
                <div className="p-2 rounded-lg bg-surface-elevated border border-surface-border">
                  <span className="text-[10px] text-slate-400 block uppercase font-sans">Fetched</span>
                  <span className="text-sm font-bold text-white">{stats.fetchedCount}</span>
                </div>
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                  <span className="text-[10px] text-emerald-400 block uppercase font-sans">Imported</span>
                  <span className="text-sm font-bold text-emerald-300">{stats.insertedCount}</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700/60">
                  <span className="text-[10px] text-slate-400 block uppercase font-sans">Duplicates</span>
                  <span className="text-sm font-bold text-slate-300">{stats.duplicateCount}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25">
                  <span className="text-[10px] text-amber-400 block uppercase font-sans">Skipped</span>
                  <span className="text-sm font-bold text-amber-300">{stats.skippedCount}</span>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-surface-border">
            {stage === "completed" ? (
              <Button variant="ghost" size="sm" type="button" onClick={resetForm} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                Import More
              </Button>
            ) : (
              <span className="text-[11px] text-slate-500">
                Data saved with strict user-level RLS
              </span>
            )}

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="md" type="button" onClick={onClose}>
                {stage === "completed" ? "Done" : "Cancel"}
              </Button>

              {resumableJobId && (
                <Button
                  variant="outline"
                  size="md"
                  type="button"
                  onClick={handleResumeJob}
                  disabled={stage === "fetching" || stage === "persisting"}
                  icon={<RotateCcw className="h-4 w-4" />}
                >
                  {retryAfterSeconds ? `Resume (Cooldown ${retryAfterSeconds}s)` : "Resume Import"}
                </Button>
              )}

              {stage !== "completed" && (
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  disabled={stage === "fetching" || stage === "persisting"}
                  icon={stage === "fetching" || stage === "persisting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                >
                  {platform === "pgn" ? "Validate & Save" : "Start Import"}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
