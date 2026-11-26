import test from "node:test";
import assert from "node:assert/strict";
import {
  splitMultiGamePgn,
  parsePgnHeaders,
  parseAndNormalizeGame,
  extractProviderGameId,
} from "@/lib/chess/pgn-parser";
import { processPgnUpload } from "@/lib/integrations/pgn-upload";

test("splitMultiGamePgn: cleanly splits multi-game PGN by [Event] tags", () => {
  const multiPgn = `[Event "FIDE World Championship 2024"]
[Site "Singapore"]
[Date "2024.11.25"]
[Round "1"]
[White "Gukesh D"]
[Black "Ding Liren"]
[Result "0-1"]

1. d4 Nf6 2. c4 e6 0-1

[Event "FIDE World Championship 2024"]
[Site "Singapore"]
[Date "2024.11.26"]
[Round "2"]
[White "Ding Liren"]
[Black "Gukesh D"]
[Result "1/2-1/2"]

1. e4 e5 2. Nf3 Nc6 1/2-1/2
`;

  const games = splitMultiGamePgn(multiPgn);
  assert.equal(games.length, 2, "Should parse exactly 2 games");
  assert.match(games[0], /Round "1"/);
  assert.match(games[1], /Round "2"/);
});

test("splitMultiGamePgn: handles multi-game PGNs WITHOUT [Event] tags", () => {
  const noEventPgn = `[Site "Local Club"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0

[Site "Local Club"]
[White "Charlie"]
[Black "Dana"]
[Result "0-1"]

1. d4 d5 2. c4 e6 0-1`;

  const games = splitMultiGamePgn(noEventPgn);
  assert.equal(games.length, 2, "Should split games without [Event] tags on move-to-header transitions");
  assert.match(games[0], /Alice/);
  assert.match(games[1], /Charlie/);
});

test("splitMultiGamePgn: handles headerless bare-move multi-game PGNs", () => {
  const barePgn = `1. e4 e5 2. Nf3 Nc6 1-0

1. d4 d5 2. c4 e6 0-1`;

  const games = splitMultiGamePgn(barePgn);
  assert.equal(games.length, 2, "Should split headerless games separated by result and blank line");
});

test("splitMultiGamePgn: handles single game PGN without corruption", () => {
  const singlePgn = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.01.15"]
[White "MagnusCarlsen"]
[Black "Hikaru"]
[Result "1-0"]

1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 1-0`;

  const games = splitMultiGamePgn(singlePgn);
  assert.equal(games.length, 1);
  assert.match(games[0], /MagnusCarlsen/);
});

test("splitMultiGamePgn: isolates malformed game with unclosed brace so subsequent games are unaffected", () => {
  const pgnWithMalformedFirst = `[Event "Broken Game"]
[White "Bad"]
[Black "Input"]
[Result "*"]

1. e4 { unclosed comment never closed!
2. Ke8?? *

[Event "Healthy Game"]
[White "GoodPlayer"]
[Black "Opponent"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`;

  const games = splitMultiGamePgn(pgnWithMalformedFirst);
  assert.equal(games.length, 2);

  const first = parseAndNormalizeGame(games[0], "pgn");
  const second = parseAndNormalizeGame(games[1], "pgn", "GoodPlayer");
  assert.equal(first.isValid, false);
  assert.equal(second.isValid, true);
  assert.equal(second.playerResult, "win");
  assert.equal(second.moveCount, 7);
});

test("parsePgnHeaders: extracts tags, supports escaped quotes, ignores tags inside comments", () => {
  const pgn = `[Event "Bob \\"The King\\" Invitational"]
[Site "https://lichess.org/abc12345"]
[Date "2024.02.10"]
[White "PlayerA"]
[Black "PlayerB"]
[Result "1-0"]
[TimeControl "180+2"]
[ECO "B90"]
[Opening "Sicilian Defense: Najdorf Variation"]

1. e4 { [White "Spoofed"] } c5 2. Nf3 d6 1-0`;

  const headers = parsePgnHeaders(pgn);
  assert.equal(headers.Event, 'Bob "The King" Invitational');
  assert.equal(headers.White, "PlayerA");
  assert.equal(headers.Black, "PlayerB");
  assert.equal(headers.TimeControl, "180+2");
  assert.equal(headers.ECO, "B90");
});

test("parseAndNormalizeGame: handles variations, comments, clock annotations, and missing metadata", () => {
  const richPgn = `1. e4 { [%clk 0:03:00] } 1... e5 (1... c5 2. Nf3 d6) 2. Nf3 { [%clk 0:02:58] solid } Nc6 1-0`;
  const game = parseAndNormalizeGame(richPgn, "pgn");

  assert.equal(game.isValid, true);
  assert.equal(game.moveCount, 4);
  assert.equal(game.clockDataAvailable, true);
  assert.equal(game.whitePlayer, "White");
  assert.equal(game.blackPlayer, "Black");
  assert.equal(game.playedAt, null);
});

test("parseAndNormalizeGame: detects illegal chess moves and flags isValid as false", () => {
  const illegalPgn = `[Event "Invalid Moves Game"]
[Site "Test"]
[Date "2024.01.01"]
[White "BadPlayer"]
[Black "GoodPlayer"]
[Result "*"]

1. e4 e5 2. Ke2 Ke7 3. Ke8?? *`;

  const game = parseAndNormalizeGame(illegalPgn, "pgn");
  assert.equal(game.isValid, false, "Illegal move should mark game as invalid");
  assert.ok(game.validationError, "Validation error message must be present");
});

test("processPgnUpload: mixed valid and invalid PGN preserves all valid games and counts skipped", () => {
  const mixedPgn = `[Event "Valid 1"]
[White "A"]
[Black "B"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0

[Event "Invalid 1"]
[White "C"]
[Black "D"]
[Result "*"]

1. e4 e5 2. Qa8?? *

[Event "Valid 2"]
[White "E"]
[Black "F"]
[Result "0-1"]

1. d4 d5 2. c4 e6 0-1`;

  const res = processPgnUpload(mixedPgn);
  assert.equal(res.success, true);
  assert.equal(res.totalParsed, 3);
  assert.equal(res.validCount, 2);
  assert.equal(res.skippedCount, 1);
  assert.equal(res.games[0].whitePlayer, "A");
  assert.equal(res.games[1].whitePlayer, "E");
});

test("extractProviderGameId: scopes IDs properly and ignores non-game URLs", () => {
  assert.equal(
    extractProviderGameId({}, "https://lichess.org/AbCd1234/black", "lichess"),
    "AbCd1234"
  );
  assert.equal(
    extractProviderGameId({}, "https://lichess.org/tournament/winter24", "lichess"),
    null
  );
  assert.equal(
    extractProviderGameId({}, "https://www.chess.com/game/live/9876543210", "chesscom"),
    "9876543210"
  );
});
