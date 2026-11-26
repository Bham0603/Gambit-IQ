import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeUsername, isValidChessUsername } from "@/lib/validations";

test("sanitizeUsername: strips invalid characters and lowercases input", () => {
  assert.equal(sanitizeUsername("  MagnusCarlsen  "), "magnuscarlsen");
  assert.equal(sanitizeUsername("Hikaru_Nakamura-99"), "hikaru_nakamura-99");
  assert.equal(sanitizeUsername("Player@Name!#$"), "playername");
});

test("isValidChessUsername: validates permissible platform usernames", () => {
  assert.equal(isValidChessUsername("hikaru"), true);
  assert.equal(isValidChessUsername("magnus-carlsen"), true);
  assert.equal(isValidChessUsername("user_123"), true);

  // Too short (< 3 chars)
  assert.equal(isValidChessUsername("a"), false);
  assert.equal(isValidChessUsername("ab"), false);

  // Too long (> 30 chars)
  assert.equal(isValidChessUsername("a".repeat(31)), false);

  // Empty or invalid characters only
  assert.equal(isValidChessUsername(""), false);
  assert.equal(isValidChessUsername("   "), false);
  assert.equal(isValidChessUsername("!@#$%^"), false);
});
