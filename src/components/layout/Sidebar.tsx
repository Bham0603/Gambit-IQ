"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Swords,
  Eye,
  TrendingUp,
  Dumbbell,
  Target,
  Settings,
  Sparkles,
  Crown,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DEMO_PLAYER_PROFILE } from "@/lib/demo-data";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    badge: null,
  },
  {
    name: "My Games",
    href: "/games",
    icon: Swords,
    badge: "142",
  },
  {
    name: "Game Review",
    href: "/review",
    icon: Eye,
    badge: "Preview",
  },
  {
    name: "Performance",
    href: "/performance",
    icon: TrendingUp,
    badge: null,
  },
  {
    name: "Training",
    href: "/training",
    icon: Dumbbell,
    badge: "3 New",
  },
  {
    name: "My Goals",
    href: "/goals",
    icon: Target,
    badge: null,
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    badge: null,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 flex w-72 flex-col border-r border-surface-border bg-surface transition-transform duration-300 lg:static lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-20 items-center justify-between border-b border-surface-border px-6">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-slate-950 font-black shadow-md shadow-gold-500/20 group-hover:shadow-goldGlow transition-all">
              <Crown className="h-6 w-6 fill-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-bold tracking-tight text-white">
                  Gambit<span className="text-gold-400">IQ</span>
                </span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-surface-elevated text-gold-400 border border-gold-500/30">
                  v0.1
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium tracking-wide">
                Master Your Strategy
              </p>
            </div>
          </Link>

          {/* Mobile close button */}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-surface-elevated hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5">
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Platform Menu
          </div>

          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "group flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-gold-500/15 text-gold-300 border border-gold-500/35 font-semibold shadow-sm"
                    : "text-slate-300 hover:bg-surface-elevated hover:text-white border border-transparent"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4 transition-colors",
                      isActive
                        ? "text-gold-400"
                        : "text-slate-400 group-hover:text-slate-200"
                    )}
                  />
                  <span>{item.name}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {item.badge && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                        isActive
                          ? "bg-gold-500/25 text-gold-200 border border-gold-500/40"
                          : "bg-surface-elevated text-slate-400 border border-surface-border"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && <ChevronRight className="h-3.5 w-3.5 text-gold-400" />}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Phase 1 Architecture Banner */}
        <div className="px-4 pb-4">
          <div className="rounded-xl border border-gold-500/20 bg-gold-500/5 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-gold-400 mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Phase 1: Foundation</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Stockfish engine analysis & live chess APIs will be activated in Phase 2.
            </p>
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="border-t border-surface-border p-4 bg-surface-subtle">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-elevated font-bold text-gold-400 border border-surface-border">
              <span>{DEMO_PLAYER_PROFILE.name.charAt(0)}</span>
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {DEMO_PLAYER_PROFILE.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                Rapid: <span className="text-gold-400 font-mono font-medium">{DEMO_PLAYER_PROFILE.ratingRapid}</span>
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
