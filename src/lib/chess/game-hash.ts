import { createHash } from "crypto";

/**
 * Normalizes a PGN game into a deterministic canonical string before SHA-256 hashing.
 *
 * Design guarantees:
 * 1. Reimporting the same game (even with added/removed comments, variations, NAGs,
 *    clock annotations [%clk], or whitespace differences) produces the SAME hash.
 * 2. Different games with identical move sequences (e.g., rematches at different times,
 *    different rounds, different URLs/links, or different setups/FENs) produce DISTINCT hashes.
 * 3. Cross-provider duplicate behaviour:
 *    - Provider IDs (`provider_game_id`) are uniquely scoped per `(user_id, provider)`.
 *    - `content_hash` is unique per `user_id` across ALL providers (`chesscom`, `lichess`, `pgn`),
 *      so importing an identical game via API and later via PGN export (with matching canonical
 *      headers & moves) automatically deduplicates rather than storing duplicate copies.
 */
export function normalizePgnForHashing(pgn: string): string {
  const trimmed = pgn.trim();

  // Separate header lines (before move text) so comments in move text never spoof tags
  const { headers, moveBody } = splitHeadersAndBody(trimmed);

  const event = (headers["event"] || "").toLowerCase().trim();
  const white = (headers["white"] || "").toLowerCase().trim();
  const black = (headers["black"] || "").toLowerCase().trim();
  const date = (headers["utcdate"] || headers["date"] || "").trim();
  const time = (headers["utctime"] || headers["time"] || headers["starttime"] || "").trim();
  const round = (headers["round"] || "").trim();
  const result = (headers["result"] || "").trim();
  const timeControl = (headers["timecontrol"] || "").trim();
  const fen = (headers["fen"] || "").trim();

  // Normalize canonical source URL / site (Link is Chess.com's per-game URL; Site is Lichess's)
  const rawLocation = (headers["link"] || headers["site"] || "").trim().toLowerCase();
  const location = rawLocation.replace(/\/+$/, "");

  // Clean move body: strip {comments}, nested (variations), NAGs, move numbers, outcome markers
  const withoutComments = stripCurlyComments(moveBody);
  const withoutVariations = stripParenVariations(withoutComments);

  const movesText = withoutVariations
    // Remove NAGs like $1, $2, etc.
    .replace(/\$\d+/g, "")
    // Remove any stray inline bracketed annotations [%clk ...]
    .replace(/\[%[^\]]*\]/g, "")
    // Remove move numbering e.g. "1." or "1..."
    .replace(/\b\d+\.{1,3}/g, "")
    // Remove terminating game outcomes from move string
    .replace(/(?:1-0|0-1|1\/2-1\/2|\*)\s*$/, "")
    // Normalize whitespace
    .replace(/\s+/g, " ")
    .trim();

  return [
    `E:${event}`,
    `W:${white}`,
    `B:${black}`,
    `D:${date}`,
    `T:${time}`,
    `RD:${round}`,
    `R:${result}`,
    `TC:${timeControl}`,
    `L:${location}`,
    `F:${fen}`,
    `M:${movesText}`,
  ].join("|");
}

export function generateGameContentHash(pgn: string): string {
  const normalized = normalizePgnForHashing(pgn);
  return createHash("sha256").update(normalized, "utf8").digest("hex");
}

function splitHeadersAndBody(pgn: string): {
  headers: Record<string, string>;
  moveBody: string;
} {
  const headers: Record<string, string> = {};
  const lines = pgn.split(/\r?\n/);
  const bodyLines: string[] = [];
  let inMoves = false;

  for (const line of lines) {
    const t = line.trim();
    if (!inMoves) {
      if (!t) {
        continue;
      }
      if (/^(?:\[[A-Za-z0-9_]+\s+"(?:[^"\\]|\\.)*"\]\s*)+$/.test(t)) {
        const tagRegex = /\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\]/g;
        let match: RegExpExecArray | null;
        while ((match = tagRegex.exec(t)) !== null) {
          const key = match[1].toLowerCase();
          const val = match[2].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
          headers[key] = val;
        }
        continue;
      }
      inMoves = true;
    }
    bodyLines.push(line);
  }

  return { headers, moveBody: bodyLines.join(" ") };
}

function stripCurlyComments(text: string): string {
  let out = "";
  let inBrace = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") {
      inBrace = true;
    } else if (ch === "}" && inBrace) {
      inBrace = false;
      out += " ";
    } else if (!inBrace) {
      out += ch;
    }
  }
  return out;
}

function stripParenVariations(text: string): string {
  let out = "";
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") {
      depth++;
    } else if (ch === ")") {
      if (depth > 0) {
        depth--;
        if (depth === 0) out += " ";
      }
    } else if (depth === 0) {
      out += ch;
    }
  }
  return out;
}
