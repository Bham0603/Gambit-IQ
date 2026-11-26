import { PieceColor, GameResult } from "@/types";

export interface PlayerPerspective {
  playerColor: PieceColor | null;
  playerResult: GameResult | null;
}

/**
 * Derives player_color and player_result from the imported account's perspective.
 * When the player's identity cannot be determined, returns null rather than inventing values.
 */
export function resolvePlayerPerspective(
  whitePlayer: string,
  blackPlayer: string,
  resultTag: string,
  targetUsername?: string | null
): PlayerPerspective {
  if (!targetUsername || !targetUsername.trim()) {
    return { playerColor: null, playerResult: null };
  }

  const normalizedTarget = targetUsername.trim().toLowerCase();
  const normalizedWhite = whitePlayer.trim().toLowerCase();
  const normalizedBlack = blackPlayer.trim().toLowerCase();

  let playerColor: PieceColor | null = null;
  if (normalizedWhite === normalizedTarget) {
    playerColor = "white";
  } else if (normalizedBlack === normalizedTarget) {
    playerColor = "black";
  }

  if (!playerColor) {
    return { playerColor: null, playerResult: null };
  }

  let playerResult: GameResult | null = null;
  const cleanResult = resultTag.trim();

  if (cleanResult === "1-0") {
    playerResult = playerColor === "white" ? "win" : "loss";
  } else if (cleanResult === "0-1") {
    playerResult = playerColor === "black" ? "win" : "loss";
  } else if (cleanResult === "1/2-1/2") {
    playerResult = "draw";
  }

  return { playerColor, playerResult };
}

export function parseRatingNumber(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return isNaN(val) || val <= 0 ? null : val;
  const num = parseInt(val, 10);
  return isNaN(num) || num <= 0 ? null : num;
}
