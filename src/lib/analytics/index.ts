import { ChessGame, PhaseAccuracy, PlayerStats } from "@/types";

export function calculateWinRate(games: ChessGame[]): number {
  if (games.length === 0) return 0;
  const wins = games.filter((g) => g.result === "win").length;
  return Number(((wins / games.length) * 100).toFixed(1));
}

export function calculateAverageAccuracy(games: ChessGame[]): number {
  const analyzedGames = games.filter((g) => g.accuracy != null);
  if (analyzedGames.length === 0) return 0;
  const sum = analyzedGames.reduce((acc, g) => acc + (g.accuracy ?? 0), 0);
  return Number((sum / analyzedGames.length).toFixed(1));
}

export function calculateAverageBlunders(games: ChessGame[]): number {
  const analyzedGames = games.filter((g) => g.blunders != null);
  if (analyzedGames.length === 0) return 0;
  const sum = analyzedGames.reduce((acc, g) => acc + (g.blunders ?? 0), 0);
  return Number((sum / analyzedGames.length).toFixed(1));
}
