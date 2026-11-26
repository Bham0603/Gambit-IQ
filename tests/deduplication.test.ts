import test from "node:test";
import assert from "node:assert/strict";
import { generateGameContentHash } from "@/lib/chess/game-hash";

test("generateGameContentHash: produces consistent SHA-256 hash (64 hex characters)", () => {
  const pgn = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.12"]
[White "PlayerOne"]
[Black "PlayerTwo"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0`;

  const hash1 = generateGameContentHash(pgn);
  const hash2 = generateGameContentHash(pgn);

  assert.equal(typeof hash1, "string");
  assert.equal(hash1.length, 64, "SHA-256 output must be exactly 64 hex characters");
  assert.equal(hash1, hash2, "Identical PGN must produce identical hash");
});

test("generateGameContentHash: deduplicates across whitespace and formatting differences", () => {
  const pgnStandard = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.12"]
[White "PlayerOne"]
[Black "PlayerTwo"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0`;

  const pgnDifferentWhitespace = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.12"]
[White "PlayerOne"]
[Black "PlayerTwo"]
[Result "1-0"]


1.   e4    e5   
2.   Nf3   Nc6    1-0
`;

  assert.equal(
    generateGameContentHash(pgnStandard),
    generateGameContentHash(pgnDifferentWhitespace),
    "Re-spaced moves must produce identical content hash"
  );
});

test("generateGameContentHash: strips clock annotations, comments, and nested variations before hashing", () => {
  const pgnAnnotated = `[Event "Rated Blitz game"]
[Site "https://lichess.org/AbCd1234"]
[Date "2024.03.12"]
[UTCTime "14:30:00"]
[White "PlayerOne"]
[Black "PlayerTwo"]
[Result "1-0"]

1. e4 { [%clk 0:02:59] } 1... e5 (1... c5 { Sicilian :) } (1... e6)) { [%clk 0:02:58] } 2. Nf3$1 { great move } 2... Nc6 1-0`;

  const pgnClean = `[Event "Rated Blitz game"]
[Site "https://lichess.org/AbCd1234"]
[Date "2024.03.12"]
[UTCTime "14:30:00"]
[White "PlayerOne"]
[Black "PlayerTwo"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0`;

  assert.equal(
    generateGameContentHash(pgnAnnotated),
    generateGameContentHash(pgnClean),
    "Clocks, comments, NAGs, and nested variations must normalize to identical hash"
  );
});

test("generateGameContentHash: distinct games with IDENTICAL move sequences are NOT incorrectly merged", () => {
  // Rematch on the same day with identical moves (Scholar's Mate) at different times & links
  const rematch1 = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.12"]
[UTCTime "14:00:00"]
[White "PlayerA"]
[Black "PlayerB"]
[Result "1-0"]
[Link "https://www.chess.com/game/live/1000001"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`;

  const rematch2 = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.12"]
[UTCTime "14:04:00"]
[White "PlayerA"]
[Black "PlayerB"]
[Result "1-0"]
[Link "https://www.chess.com/game/live/1000002"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`;

  assert.notEqual(
    generateGameContentHash(rematch1),
    generateGameContentHash(rematch2),
    "Rematches with identical moves at different times/links must NOT merge"
  );

  // Tournament Round 1 vs Round 2 with identical Berlin draw moves
  const round1 = `[Event "Spring Open"]
[Site "City Hall"]
[Date "2024.04.01"]
[Round "1"]
[White "PlayerA"]
[Black "PlayerB"]
[Result "1/2-1/2"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 1/2-1/2`;

  const round2 = `[Event "Spring Open"]
[Site "City Hall"]
[Date "2024.04.01"]
[Round "2"]
[White "PlayerA"]
[Black "PlayerB"]
[Result "1/2-1/2"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 1/2-1/2`;

  assert.notEqual(
    generateGameContentHash(round1),
    generateGameContentHash(round2),
    "Different rounds with identical moves must NOT merge"
  );
});

test("generateGameContentHash: comment containing fake [White] tag cannot spoof hash identity", () => {
  const normal = `[Event "Test"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 1-0`;

  const spoofedInComment = `[Event "Test"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 { [White "Evil"] } e5 1-0`;

  assert.equal(
    generateGameContentHash(normal),
    generateGameContentHash(spoofedInComment),
    "Header tags inside move comments must be stripped and ignored"
  );
});
