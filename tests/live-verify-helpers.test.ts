import test from "node:test";
import assert from "node:assert/strict";
import { createServerClient } from "@supabase/ssr";
import {
  type AdminAuthCleanupApi,
  type AdminAuthProvisionApi,
  cleanupTestUsers,
  provisionConfirmedTestUser,
  redactSecrets,
  resolveVerifyTestEmails,
  SsrCookieJar,
  type TrackedTestUser,
  validateLiveEnv,
} from "../scripts/verify-helpers";

test("validateLiveEnv: requires server-only SUPABASE_SECRET_KEY and rejects leaks or placeholders", () => {
  assert.throws(
    () =>
      validateLiveEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_valid_mock_key",
      }),
    /Missing valid server-only SUPABASE_SECRET_KEY/
  );

  assert.throws(
    () =>
      validateLiveEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_valid_mock_key",
        SUPABASE_SECRET_KEY: "sb_secret_valid_mock_key",
        NEXT_PUBLIC_SUPABASE_SECRET_KEY: "sb_secret_valid_mock_key",
      }),
    /NEXT_PUBLIC_\* variable/
  );

  assert.throws(
    () =>
      validateLiveEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_valid_mock_key",
        SUPABASE_SECRET_KEY: "sb_publishable_valid_mock_key",
      }),
    /not a valid server secret key/
  );

  const valid = validateLiveEnv({
    NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co/",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_valid_mock_key",
    SUPABASE_SECRET_KEY: "sb_secret_valid_mock_key",
    BASE_URL: "http://localhost:3000/",
  });

  assert.equal(valid.supabaseUrl, "https://demo.supabase.co/");
  assert.equal(valid.baseUrl, "http://localhost:3000");
});

test("resolveVerifyTestEmails: supports Option A explicit distinct owned emails and masks errors", () => {
  const res = resolveVerifyTestEmails(
    {
      VERIFY_TEST_EMAIL_A: "alice@owneddomain.io",
      VERIFY_TEST_EMAIL_B: "bob@owneddomain.io",
    },
    "run123"
  );
  assert.deepEqual(res, {
    mode: "explicit",
    emailA: "alice@owneddomain.io",
    emailB: "bob@owneddomain.io",
  });

  // Reject missing second address
  assert.throws(
    () =>
      resolveVerifyTestEmails(
        { VERIFY_TEST_EMAIL_A: "alice@owneddomain.io" },
        "run123"
      ),
    /Option A requires BOTH/
  );

  // Reject identical addresses case-insensitively without echoing the email
  assert.throws(
    () =>
      resolveVerifyTestEmails(
        {
          VERIFY_TEST_EMAIL_A: "Alice@OwnedDomain.io",
          VERIFY_TEST_EMAIL_B: "alice@owneddomain.io",
        },
        "run123"
      ),
    (err: Error) => {
      assert.match(err.message, /two distinct email addresses/);
      assert.equal(err.message.toLowerCase().includes("owneddomain"), false);
      return true;
    }
  );
});

test("resolveVerifyTestEmails: supports Option B plus-addressing and rejects disallowed/placeholder domains", () => {
  const fromPlainBase = resolveVerifyTestEmails(
    { VERIFY_TEST_EMAIL_BASE: "owner@myclub.org" },
    "abc-123"
  );
  assert.equal(fromPlainBase.mode, "plus-alias");
  assert.equal(fromPlainBase.emailA, "owner+gambit-a-abc-123@myclub.org");
  assert.equal(fromPlainBase.emailB, "owner+gambit-b-abc-123@myclub.org");
  assert.notEqual(fromPlainBase.emailA, fromPlainBase.emailB);

  // Handles base address that already includes a +tag without creating double +
  const fromTaggedBase = resolveVerifyTestEmails(
    { VERIFY_TEST_EMAIL_BASE: "owner+gambitiq@myclub.org" },
    "abc-123"
  );
  assert.equal(fromTaggedBase.emailA, "owner+gambitiq-gambit-a-abc-123@myclub.org");
  assert.equal(fromTaggedBase.emailB, "owner+gambitiq-gambit-b-abc-123@myclub.org");

  // Reject @example.com and reserved/test domains
  for (const badEmail of [
    "user@example.com",
    "user@sub.example.com",
    "user@domain.test",
    "user@localhost",
    "your-email@realmail.org",
  ]) {
    assert.throws(
      () => resolveVerifyTestEmails({ VERIFY_TEST_EMAIL_BASE: badEmail }, "run1"),
      (err: Error) => {
        assert.match(err.message, /BLOCKED:/);
        assert.equal(err.message.includes(badEmail), false);
        return true;
      }
    );
  }

  // Require at least Option A or Option B
  assert.throws(
    () => resolveVerifyTestEmails({}, "run1"),
    /Test email configuration is missing/
  );
});

test("provisionConfirmedTestUser: calls Admin createUser with email_confirm=true, tracks ID immediately, and redacts errors", async () => {
  const tracked: TrackedTestUser[] = [];
  const calls: Array<Record<string, unknown>> = [];

  const mockAdmin: AdminAuthProvisionApi = {
    async createUser(attrs) {
      calls.push(attrs);
      return {
        data: { user: { id: "uuid-user-a", email_confirmed_at: "2026-11-27T00:00:00Z" } },
        error: null,
      };
    },
  };

  const created = await provisionConfirmedTestUser(
    mockAdmin,
    {
      label: "User A",
      email: "owner+gambit-a@myclub.org",
      password: "UniquePasswordA!99",
      displayName: "GambitIQ Test A",
    },
    (user) => tracked.push(user)
  );

  assert.deepEqual(created, { id: "uuid-user-a", emailConfirmed: true });
  assert.deepEqual(tracked, [{ label: "User A", id: "uuid-user-a" }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].email_confirm, true);
  assert.deepEqual(calls[0].user_metadata, { display_name: "GambitIQ Test A" });

  // Error path: ensure email and password are redacted if Admin API returns an error message containing them
  const failingAdmin: AdminAuthProvisionApi = {
    async createUser() {
      return {
        data: { user: null },
        error: { message: "Failed creating owner+gambit-b@myclub.org with secret UniquePasswordB!88" },
      };
    },
  };

  await assert.rejects(
    () =>
      provisionConfirmedTestUser(
        failingAdmin,
        {
          label: "User B",
          email: "owner+gambit-b@myclub.org",
          password: "UniquePasswordB!88",
          displayName: "GambitIQ Test B",
        },
        (user) => tracked.push(user)
      ),
    (err: Error) => {
      assert.match(err.message, /Admin provisioning failed for User B/);
      assert.equal(err.message.includes("owner+gambit-b@myclub.org"), false);
      assert.equal(err.message.includes("UniquePasswordB!88"), false);
      return true;
    }
  );
});

test("cleanupTestUsers: verifies deletion and cascade checks across all four tables", async () => {
  const deletedIds: string[] = [];
  const mockCleanupApi: AdminAuthCleanupApi = {
    async deleteUser(id) {
      deletedIds.push(id);
      return { error: null };
    },
    async getUserById() {
      return { data: { user: null }, error: { message: "User not found", status: 404 } };
    },
  };

  const checkedTables: string[] = [];
  const errors = await cleanupTestUsers(
    mockCleanupApi,
    async (table, column) => {
      checkedTables.push(`${table}.${column}`);
      return { count: 0, error: null };
    },
    [
      { label: "User A", id: "id-a" },
      { label: "User B", id: "id-b" },
    ]
  );

  assert.deepEqual(deletedIds, ["id-a", "id-b"]);
  assert.deepEqual(errors, []);
  assert.deepEqual(checkedTables, [
    "profiles.id",
    "chess_games.user_id",
    "linked_profiles.user_id",
    "import_jobs.user_id",
    "profiles.id",
    "chess_games.user_id",
    "linked_profiles.user_id",
    "import_jobs.user_id",
  ]);

  // Reports orphaned cascade rows cleanly
  const orphanErrors = await cleanupTestUsers(
    mockCleanupApi,
    async (table) => ({ count: table === "chess_games" ? 1 : 0, error: null }),
    [{ label: "User A", id: "id-a" }]
  );
  assert.equal(orphanErrors.length, 1);
  assert.match(orphanErrors[0], /Orphaned rows remain in chess_games/);
});

test("redactSecrets: masks secret keys, publishable keys, bearer tokens, JWTs, emails, and tracked values", () => {
  const input =
    "Auth failed for alice@myclub.org with Bearer header.token.sig and sb_secret_supersecret123 and sb_publishable_pub123 and secretPass99!";
  const redacted = redactSecrets(input, ["secretPass99!"]);

  assert.equal(redacted.includes("alice@myclub.org"), false);
  assert.equal(redacted.includes("supersecret123"), false);
  assert.equal(redacted.includes("pub123"), false);
  assert.equal(redacted.includes("header.token.sig"), false);
  assert.equal(redacted.includes("secretPass99!"), false);
  assert.ok(redacted.includes("[REDACTED_EMAIL]"));
  assert.ok(redacted.includes("[REDACTED_SECRET_KEY]"));
  assert.ok(redacted.includes("[REDACTED_PUBLISHABLE_KEY]"));
});

test("SsrCookieJar: handles multi-chunk cookies, deletions, Cookie header round-trip, and Set-Cookie updates", () => {
  const jar = new SsrCookieJar();

  jar.setAll([
    { name: "sb-proj-auth-token.0", value: "base64-chunk0==" },
    { name: "sb-proj-auth-token.1", value: "chunk1+/" },
  ]);

  assert.deepEqual(jar.getCookieNames(), ["sb-proj-auth-token.0", "sb-proj-auth-token.1"]);

  const header = jar.toCookieHeader();
  assert.equal(
    header,
    "sb-proj-auth-token.0=base64-chunk0%3D%3D; sb-proj-auth-token.1=chunk1%2B%2F"
  );

  const restored = SsrCookieJar.fromCookieHeader(header);
  assert.deepEqual(restored.getAll(), [
    { name: "sb-proj-auth-token.0", value: "base64-chunk0==" },
    { name: "sb-proj-auth-token.1", value: "chunk1+/" },
  ]);

  // Set-Cookie deletion removes chunk 1 and updates chunk 0
  restored.applySetCookieHeaders([
    "sb-proj-auth-token.0=base64-refreshed%3D; Path=/; HttpOnly",
    "sb-proj-auth-token.1=; Path=/; Max-Age=0",
  ]);
  assert.deepEqual(restored.getAll(), [
    { name: "sb-proj-auth-token.0", value: "base64-refreshed=" },
  ]);

  // Direct maxAge=0 deletion via setAll
  restored.setAll([{ name: "sb-proj-auth-token.0", value: "", options: { maxAge: 0 } }]);
  assert.deepEqual(restored.getAll(), []);
});

test("SsrCookieJar: integrates cleanly with @supabase/ssr createServerClient cookie interface", async () => {
  const jar = new SsrCookieJar();
  const ssrClient = createServerClient(
    "https://demo.supabase.co",
    "sb_publishable_valid_mock_key",
    {
      cookies: jar.toCookieMethods(),
    }
  );

  const { data } = await ssrClient.auth.getSession();
  assert.equal(data.session, null);
  assert.deepEqual(jar.getCookieNames(), []);
});
