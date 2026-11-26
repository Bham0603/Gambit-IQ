"use client";

import { useState } from "react";
import { ChessGame } from "@/types";
import { DEMO_RECENT_GAMES } from "@/lib/demo-data";

export function useChessGame(gameId?: string) {
  const [game] = useState<ChessGame>(() => {
    if (!gameId) return DEMO_RECENT_GAMES[0];
    return DEMO_RECENT_GAMES.find((g) => g.id === gameId) || DEMO_RECENT_GAMES[0];
  });

  return {
    game,
    isDemo: true,
  };
}
