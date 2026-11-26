"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  UploadCloud,
  Menu,
  ChevronDown,
  User,
  ShieldCheck,
  CheckCircle2,
  LogIn,
  LogOut,
  Swords,
} from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Badge } from "@/components/shared/Badge";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onOpenImportModal: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Dashboard",
    subtitle: "Real-time overview of your chess metrics and development trajectory",
  },
  "/games": {
    title: "My Games",
    subtitle: "Complete repository of imported and reviewed games",
  },
  "/review": {
    title: "Game Review",
    subtitle: "Interactive move-by-move evaluation and engine insight workspace",
  },
  "/performance": {
    title: "Performance Analytics",
    subtitle: "Deep-dive diagnostic into game phases, accuracy and blunders",
  },
  "/training": {
    title: "Training Center",
    subtitle: "Curated tactical drills generated directly from your game mistakes",
  },
  "/goals": {
    title: "My Goals",
    subtitle: "Track tactical, time-control and accuracy milestones",
  },
  "/settings": {
    title: "Settings & Preferences",
    subtitle: "Configure platform connections, board themes and notifications",
  },
};

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  onOpenImportModal,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentUser, setCurrentUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => {
        setCurrentUser(user);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setCurrentUser(session?.user ?? null);
      });

      return () => {
        subscription.unsubscribe();
      };
    } catch {
      // Supabase credentials not set yet or client initialization skipped
    }
  }, []);

  const handleSignOut = async () => {
    setShowProfileMenu(false);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
      setCurrentUser(null);
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  const routeInfo = ROUTE_TITLES[pathname] || {
    title: "GambitIQ",
    subtitle: "Understand Your Game. Master Your Strategy.",
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-surface-border bg-surface/90 px-6 backdrop-blur-md">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-400 hover:bg-surface-elevated hover:text-white lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              {routeInfo.title}
            </h1>
            <Badge variant="gold" size="sm" className="hidden sm:inline-flex">
              Phase 2 Live
            </Badge>
          </div>
          <p className="hidden text-xs text-slate-400 sm:block">
            {routeInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Global Search Bar */}
        <div className="relative hidden md:block w-64 lg:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search games, openings, opponents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-surface-border bg-surface-elevated pl-9 pr-12 text-xs text-slate-200 placeholder-slate-400 transition-all focus:border-gold-500/50 focus:outline-none focus:ring-1 focus:ring-gold-500/50"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-surface-border bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
            ⌘K
          </kbd>
        </div>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative rounded-lg p-2 text-slate-400 hover:bg-surface-elevated hover:text-white border border-surface-border transition-colors"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-gold-400" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-surface-border bg-surface-elevated p-4 shadow-card z-50 animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-surface-border">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Notifications
                </span>
                <span className="text-[11px] text-gold-400 cursor-pointer hover:underline">
                  Mark all read
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                <div className="flex items-start gap-3 rounded-lg p-2 bg-surface/50 border border-surface-border/60">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      Phase 2 Data Integration Active
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Import Chess.com, Lichess, and PGN games directly into your database.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-lg p-2 bg-surface/50 border border-surface-border/60">
                  <ShieldCheck className="h-4 w-4 text-gold-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      Sample Data Loaded
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      142 illustrative games ready for exploration.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Import Games CTA Button */}
        <Button
          variant="primary"
          size="md"
          icon={<UploadCloud className="h-4 w-4" />}
          onClick={onOpenImportModal}
        >
          Import Games
        </Button>

        {/* User Profile / Auth Area */}
        {currentUser ? (
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface-elevated p-1.5 pr-2.5 text-xs text-slate-200 hover:border-slate-600 transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gold-500/20 text-gold-400 font-bold text-xs">
                {(currentUser.email?.charAt(0) || "U").toUpperCase()}
              </div>
              <span className="hidden md:inline font-medium max-w-[130px] truncate">
                {currentUser.email?.split("@")[0] || "User"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-surface-border bg-surface-elevated p-2 shadow-card z-50 animate-fade-in">
                <div className="px-3 py-2 border-b border-surface-border">
                  <p className="text-xs font-semibold text-white truncate">
                    {currentUser.email}
                  </p>
                  <p className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Supabase Connected
                  </p>
                </div>
                <div className="py-1">
                  <Link
                    href="/games"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-surface hover:text-white"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    My Games
                  </Link>
                  <Link
                    href="/settings"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-surface hover:text-white"
                  >
                    <User className="h-3.5 w-3.5" />
                    Settings
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-gold-500/50 hover:text-white transition-colors"
            >
              <LogIn className="h-3.5 w-3.5 text-gold-400" />
              <span>Sign In</span>
            </Link>
            <Link
              href="/register"
              className="hidden sm:inline-flex items-center rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-gold-400 transition-colors"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
