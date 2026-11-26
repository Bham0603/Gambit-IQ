"use client";

import React, { useState } from "react";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { DEMO_PLAYER_PROFILE } from "@/lib/demo-data";
import {
  Settings,
  User,
  Globe,
  Sliders,
  Bell,
  Cpu,
  Lock,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"profile" | "platforms" | "board" | "engine">("profile");

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Settings className="h-6 w-6 text-gold-400" />
          Settings & Preferences
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Manage your account profile, platform connections, and analytical preferences.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl border border-surface-border bg-surface p-1 max-w-lg">
        <button
          onClick={() => setActiveTab("profile")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "profile"
              ? "bg-gold-500 text-slate-950 font-bold shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Profile
        </button>
        <button
          onClick={() => setActiveTab("platforms")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "platforms"
              ? "bg-gold-500 text-slate-950 font-bold shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Platforms
        </button>
        <button
          onClick={() => setActiveTab("board")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "board"
              ? "bg-gold-500 text-slate-950 font-bold shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Board & UI
        </button>
        <button
          onClick={() => setActiveTab("engine")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            activeTab === "engine"
              ? "bg-gold-500 text-slate-950 font-bold shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Engine
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "profile" && (
        <Card className="space-y-4 max-w-2xl">
          <div className="pb-3 border-b border-surface-border">
            <h3 className="text-sm font-bold text-white">Public Profile</h3>
            <p className="text-xs text-slate-400">
              Personal chess telemetry identifier.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Display Name
              </label>
              <input
                type="text"
                defaultValue={DEMO_PLAYER_PROFILE.name}
                className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Username Handle
              </label>
              <input
                type="text"
                defaultValue={DEMO_PLAYER_PROFILE.username}
                className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Blitz Rating Anchor
                </label>
                <input
                  type="number"
                  defaultValue={DEMO_PLAYER_PROFILE.ratingBlitz}
                  className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Rapid Rating Anchor
                </label>
                <input
                  type="number"
                  defaultValue={DEMO_PLAYER_PROFILE.ratingRapid}
                  className="w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-slate-200 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-surface-border flex justify-end">
            <Button
              variant="primary"
              size="sm"
              onClick={() => alert("Profile update will sync with Supabase in Phase 2.")}
            >
              Save Profile Changes
            </Button>
          </div>
        </Card>
      )}

      {activeTab === "platforms" && (
        <Card className="space-y-4 max-w-2xl">
          <div className="pb-3 border-b border-surface-border">
            <h3 className="text-sm font-bold text-white">Connected Chess Platforms</h3>
            <p className="text-xs text-slate-400">
              Link your accounts for automated match synchronization.
            </p>
          </div>

          <div className="space-y-3">
            {/* Chess.com Card */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-surface-border bg-surface-elevated">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-100">Chess.com</p>
                  <p className="text-[11px] text-slate-400">Not linked (Phase 2 Integration)</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => alert("Chess.com OAuth and webhook integration begins in Phase 2.")}
              >
                Connect Handle
              </Button>
            </div>

            {/* Lichess Card */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-surface-border bg-surface-elevated">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-100">Lichess.org</p>
                  <p className="text-[11px] text-slate-400">Not linked (Phase 2 Integration)</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => alert("Lichess OAuth and API streaming begins in Phase 2.")}
              >
                Connect Handle
              </Button>
            </div>
          </div>
        </Card>
      )}

      {activeTab === "board" && (
        <Card className="space-y-4 max-w-2xl">
          <div className="pb-3 border-b border-surface-border">
            <h3 className="text-sm font-bold text-white">Board & Piece Styling</h3>
            <p className="text-xs text-slate-400">
              Custom styling for the Game Review and Training boards.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Color Scheme
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["Charcoal Navy (Default)", "Woodland Forest", "Classic Oak"].map((t, idx) => (
                  <button
                    key={t}
                    className={`p-2.5 rounded-lg border text-xs font-semibold text-left ${
                      idx === 0
                        ? "bg-gold-500/15 border-gold-500 text-gold-300"
                        : "bg-surface border-surface-border text-slate-400"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {activeTab === "engine" && (
        <Card className="space-y-4 max-w-2xl">
          <div className="pb-3 border-b border-surface-border">
            <h3 className="text-sm font-bold text-white">Stockfish 16 Engine Telemetry</h3>
            <p className="text-xs text-slate-400">
              Engine search depth and Web Worker resource allocation.
            </p>
          </div>

          <div className="rounded-xl border border-gold-500/20 bg-gold-500/5 p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-gold-400 mb-1">
              <Cpu className="h-4 w-4" />
              <span>Stockfish WASM Configuration (Phase 2)</span>
            </div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              Engine depth settings, multi-PV candidate evaluation lines, and browser Web Worker thread allocation will be enabled alongside the live analysis pipeline in Phase 2.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
