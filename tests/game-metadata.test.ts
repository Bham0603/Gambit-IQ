import test from "node:test";
import assert from "node:assert/strict";
import { parseGameSpeed, hasClockData } from "@/lib/analytics/game-metadata";
import { resolvePlayerPerspective, parseRatingNumber } from "@/lib/chess/game-normalizer";

test("parseGameSpeed: accurately classifies time controls into speed categories", () => {
  // Bullet
  assert.equal(parseGameSpeed("60"), "bullet");
  assert.equal(parseGameSpeed("60+1"), "bullet");
  assert.equal(parseGameSpeed("120"), "bullet");
  assert.equal(parseGameSpeed("bullet"), "bullet");

  // Blitz
  assert.equal(parseGameSpeed("180"), "blitz");
  assert.equal(parseGameSpeed("180+2"), "blitz"); // 180 + 80 = 260s < 600s
  assert.equal(parseGameSpeed("300"), "blitz");
  assert.equal(parseGameSpeed("300+0"), "blitz");
  assert.equal(parseGameSpeed("blitz"), "blitz");

  // Rapid
  assert.equal(parseGameSpeed("600"), "rapid");
  assert.equal(parseGameSpeed("900+10"), "rapid");
  assert.equal(parseGameSpeed("1800"), "rapid");
  assert.equal(parseGameSpeed("rapid"), "rapid");

  // Classical / Daily
  assert.equal(parseGameSpeed("3600"), "classical");
  assert.equal(parseGameSpeed("classical"), "classical");
  assert.equal(parseGameSpeed("1/86400"), "classical");

  // Unknown / Null
  assert.equal(parseGameSpeed(null), null);
  assert.equal(parseGameSpeed(""), null);
});

test("resolvePlayerPerspective: resolves color and outcome correctly", () => {
  // White win
  const res1 = resolvePlayerPerspective("Grandmaster", "Novice", "1-0", "Grandmaster");
  assert.deepEqual(res1, { playerColor: "white", playerResult: "win" });

  // White loss
  const res2 = resolvePlayerPerspective("Grandmaster", "Novice", "0-1", "Grandmaster");
  assert.deepEqual(res2, { playerColor: "white", playerResult: "loss" });

  // Black win
  const res3 = resolvePlayerPerspective("WhitePlayer", "Grandmaster", "0-1", "Grandmaster");
  assert.deepEqual(res3, { playerColor: "black", playerResult: "win" });

  // Draw
  const res4 = resolvePlayerPerspective("PlayerA", "PlayerB", "1/2-1/2", "PlayerB");
  assert.deepEqual(res4, { playerColor: "black", playerResult: "draw" });

  // Case insensitive username matching
  const res5 = resolvePlayerPerspective("Hikaru", "Magnus", "1-0", "hIkArU");
  assert.deepEqual(res5, { playerColor: "white", playerResult: "win" });

  // User not in the game (does not guess)
  const res6 = resolvePlayerPerspective("Alice", "Bob", "1-0", "Charlie");
  assert.deepEqual(res6, { playerColor: null, playerResult: null });

  // No target username given
  const res7 = resolvePlayerPerspective("Alice", "Bob", "1-0", null);
  assert.deepEqual(res7, { playerColor: null, playerResult: null });
});

test("hasClockData: detects move clock timestamps", () => {
  const pgnWithClk = "1. e4 { [%clk 0:02:59] } 1... e5 { [%clk 0:02:55] } 2. Nf3";
  const pgnWithoutClk = "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6";

  assert.equal(hasClockData(pgnWithClk), true);
  assert.equal(hasClockData(pgnWithoutClk), false);
});

test("parseRatingNumber: extracts numeric ratings from string or number values", () => {
  assert.equal(parseRatingNumber("2450"), 2450);
  assert.equal(parseRatingNumber(1850), 1850);
  assert.equal(parseRatingNumber("?"), null);
  assert.equal(parseRatingNumber("unknown"), null);
  assert.equal(parseRatingNumber(null), null);
});
