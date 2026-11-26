import test from "node:test";
import assert from "node:assert/strict";
import { fetchLichessGames } from "@/lib/integrations/lichess";
import { fetchChesscomGames } from "@/lib/integrations/chesscom";

const VALID_PGN_1 = `[Event "Rated Blitz game"]
[Site "https://lichess.org/game1111"]
[Date "2024.05.01"]
[White "tester"]
[Black "opp1"]
[Result "1-0"]
[TimeControl "180+0"]

1. e4 e5 2. Nf3 Nc6 1-0`;

const VALID_PGN_2 = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.04.01"]
[White "tester"]
[Black "opp2"]
[Result "0-1"]
[TimeControl "300"]
[Link "https://www.chess.com/game/live/222222"]

1. d4 d5 2. c4 e6 0-1`;

test("fetchLichessGames (mocked): HTTP 429 enforces 60s cooldown, persists retry cursor, and returns immediately without blocking", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("/api/user/")) {
      return new Response(JSON.stringify({ id: "tester" }), { status: 200 });
    }
    return new Response("Too Many Requests", {
      status: 429,
      headers: { "retry-after": "60" },
    });
  }) as typeof fetch;

  try {
    const start = Date.now();
    const result = await fetchLichessGames("tester", 20);
    const elapsedMs = Date.now() - start;

    assert.ok(elapsedMs < 2000, `Expected immediate non-blocking return, took ${elapsedMs}ms`);
    assert.equal(result.success, false);
    assert.equal(result.isRateLimited, true);
    assert.equal(result.isIncomplete, true);
    assert.equal(result.retryAfterSeconds, 60);
    assert.ok(result.resumeCursor, "Must persist resumeCursor on 429");
    assert.equal(result.resumeCursor?.provider, "lichess");
    assert.ok(result.resumeCursor?.retryAfterIso, "Must persist retryAfterIso timestamp");

    // Verify calling again while cooldown is active also returns immediately without hitting API
    let networkCalledDuringCooldown = false;
    globalThis.fetch = (async () => {
      networkCalledDuringCooldown = true;
      return new Response("", { status: 200 });
    }) as typeof fetch;

    const earlyResume = await fetchLichessGames("tester", 20, result.resumeCursor);
    assert.equal(networkCalledDuringCooldown, false, "Should not hit Lichess API before cooldown expires");
    assert.equal(earlyResume.isRateLimited, true);
    assert.ok((earlyResume.retryAfterSeconds ?? 0) > 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fetchLichessGames (mocked): resumes safely after cooldown expires", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    return new Response(VALID_PGN_1, { status: 200 });
  }) as typeof fetch;

  try {
    const expiredCursor = {
      provider: "lichess" as const,
      username: "tester",
      nextUntilMs: null,
      remainingGamesNeeded: 10,
      retryAfterIso: new Date(Date.now() - 1000).toISOString(),
    };

    const resumed = await fetchLichessGames("tester", 10, expiredCursor);
    assert.equal(resumed.success, true);
    assert.equal(resumed.games.length, 1);
    assert.equal(resumed.isIncomplete, false);
    assert.equal(resumed.resumeCursor, null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fetchChesscomGames (mocked): handles HTTP 304 caching, sequential archives, and 429 resume checkpoint", async () => {
  const originalFetch = globalThis.fetch;
  const archive1 = "https://api.chess.com/pub/player/tester/games/2024/04";
  const archive2 = "https://api.chess.com/pub/player/tester/games/2024/05";
  const seenIfNoneMatch: string[] = [];

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers || {}) as Record<string, string>;

    if (url.endsWith("/player/tester")) {
      return new Response(JSON.stringify({ username: "tester", player_id: 1, url, status: "basic" }), {
        status: 200,
      });
    }
    if (url.endsWith("/games/archives")) {
      return new Response(JSON.stringify({ archives: [archive1, archive2] }), { status: 200 });
    }
    if (url === `${archive2}/pgn`) {
      if (headers["If-None-Match"]) {
        seenIfNoneMatch.push(headers["If-None-Match"]);
        return new Response(null, { status: 304 });
      }
      return new Response(VALID_PGN_2, {
        status: 200,
        headers: { etag: '"etag-may-2024"' },
      });
    }
    if (url === `${archive1}/pgn`) {
      // Simulate 429 on second archive
      return new Response("Rate Limited", {
        status: 429,
        headers: { "retry-after": "15" },
      });
    }
    return new Response("Not Found", { status: 404 });
  }) as typeof fetch;

  try {
    // 1. Initial run fetches archive2 (newest), gets 429 on archive1 (older) -> partial completion
    const partial = await fetchChesscomGames("tester", 10);
    assert.equal(partial.success, true);
    assert.equal(partial.games.length, 1);
    assert.equal(partial.isRateLimited, true);
    assert.equal(partial.isIncomplete, true);
    assert.equal(partial.retryAfterSeconds, 15);
    assert.equal(partial.resumeCursor?.nextArchiveIndex, 1);
    assert.equal(partial.resumeCursor?.etags?.[archive2], '"etag-may-2024"');

    // 2. Test HTTP 304 ETag caching when checking archive2 again with cached ETag
    const cachedCursor = {
      provider: "chesscom" as const,
      username: "tester",
      archives: [archive2, archive1],
      nextArchiveIndex: 0,
      remainingGamesNeeded: 10,
      etags: { [archive2]: '"etag-may-2024"' },
      retryAfterIso: null,
    };

    const with304 = await fetchChesscomGames("tester", 10, cachedCursor);
    assert.deepEqual(seenIfNoneMatch, ['"etag-may-2024"']);
    assert.equal(with304.cachedArchiveHits, 1, "HTTP 304 must be counted as cache hit without error");
    assert.equal(with304.isRateLimited, true, "Then hits 429 on archive1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
