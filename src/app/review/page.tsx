import React from "react";
import { GameReviewWorkspace } from "@/components/chess/GameReviewWorkspace";
import { Eye, ShieldCheck } from "lucide-react";

export default function ReviewPage() {
  return (
    <div className="space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Eye className="h-6 w-6 text-gold-400" />
          Game Review Workspace
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Explore tactical decisions and move-by-move accuracy for your recorded matches.
        </p>
      </div>

      <GameReviewWorkspace />
    </div>
  );
}
