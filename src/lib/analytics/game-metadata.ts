import { TimeControl } from "@/types";

/**
 * Parses chess TimeControl header into standard categories: bullet, blitz, rapid, classical.
 * Supports standard formats:
 * - "180" (seconds)
 * - "180+2" (base seconds + increment)
 * - "600" (10 minutes = rapid)
 * - "900+10" (15+10 = rapid)
 * - "classical", "blitz", "rapid", "bullet"
 */
export function parseGameSpeed(timeControl: string | null | undefined): TimeControl | null {
  if (!timeControl) return null;

  const clean = timeControl.trim().toLowerCase();

  // Direct word match
  if (clean.includes("bullet") || clean === "ultra-bullet") return "bullet";
  if (clean.includes("blitz")) return "blitz";
  if (clean.includes("rapid")) return "rapid";
  if (clean.includes("classical") || clean.includes("correspondence") || clean.includes("daily")) return "classical";

  // Numeric format: e.g. "180+2" or "600"
  const match = clean.match(/^(\d+)(?:\+(\d+))?$/);
  if (match) {
    const baseSeconds = parseInt(match[1], 10);
    const increment = match[2] ? parseInt(match[2], 10) : 0;
    
    // Estimated total game time calculation for a 40-move game
    const totalEstimatedSeconds = baseSeconds + (40 * increment);

    if (totalEstimatedSeconds < 180) return "bullet"; // < 3 mins
    if (totalEstimatedSeconds < 600) return "blitz";  // < 10 mins
    if (totalEstimatedSeconds < 3600) return "rapid"; // < 60 mins
    return "classical";
  }

  // Odds / Daily format e.g. "1/86400"
  if (clean.includes("/")) {
    return "classical";
  }

  return null;
}

/**
 * Checks whether the PGN contains move clock timestamps (e.g. [%clk 0:02:59])
 */
export function hasClockData(pgn: string): boolean {
  return /\[%clk\s+[\d:.]+\]/i.test(pgn);
}

/**
 * Formats a PGN date (e.g., "2024.11.20" or "2024.??.??") into a Date or null
 */
export function parsePgnDate(dateStr: string | null | undefined, timeStr?: string | null): Date | null {
  if (!dateStr || dateStr.includes("?")) return null;

  try {
    const cleanDate = dateStr.replace(/\./g, "-").trim();
    if (timeStr && timeStr.includes(":")) {
      const fullIso = `${cleanDate}T${timeStr.trim()}Z`;
      const d = new Date(fullIso);
      return isNaN(d.getTime()) ? new Date(cleanDate) : d;
    }
    const d = new Date(cleanDate);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}
