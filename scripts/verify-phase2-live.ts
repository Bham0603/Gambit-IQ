/**
 * GambitIQ Phase 2 — Live Supabase & End-to-End Integration Verification Script
 *
 * Usage:
 *   1. Populate .env.local with:
 *      - NEXT_PUBLIC_SUPABASE_URL
 *      - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *      - SUPABASE_SECRET_KEY (server-only; required for admin test-user provisioning & guaranteed cleanup)
 *      - Test emails (Option A or Option B):
 *          Option A: VERIFY_TEST_EMAIL_A + VERIFY_TEST_EMAIL_B (two distinct owned addresses)
 *          Option B: VERIFY_TEST_EMAIL_BASE (owned address supporting plus-addressing)
 *   2. Ensure supabase/migrations/001_phase2_schema.sql has been applied.
 *   3. Run: npm run verify:live (uses existing Next.js dev server or temporarily starts one on BASE_URL).
 *
 * Note: Test users are provisioned directly via admin.createUser({ email_confirm: true }) to avoid
 *       public signUp() email bounce/SMTP limits; public signUp() email delivery is not tested here.
 * Security: Never logs credentials, email addresses, tokens, passwords, cookie values, or secret keys.
 */
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Database } from "../src/types/database";
import {
  type CascadeTableName,
  cleanupTestUsers,
  provisionConfirmedTestUser,
  redactSecrets,
  resolveVerifyTestEmails,
  SsrCookieJar,
  type TrackedTestUser,
  validateLiveEnv,
} from "./verify-helpers";

interface NextServerHandle {
  startedByScript: boolean;
  stop: () => Promise<void>;
}

function loadEnvLocal(): void {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const rawValue = trimmed.slice(eqIdx + 1).trim();
    const value =
      (rawValue.startsWith('"') && rawValue.endsWith('"')) ||
      (rawValue.startsWith("'") && rawValue.endsWith("'"))
        ? rawValue.slice(1, -1)
        : rawValue;

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function createSsrTestClient(
  supabaseUrl: string,
  publishableKey: string,
  jar: SsrCookieJar
): SupabaseClient<Database> {
  return createServerClient<Database>(supabaseUrl, publishableKey, {
    cookies: jar.toCookieMethods(),
  });
}

async function fetchJsonWithTimeout<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs = 25000
): Promise<{ status: number; ok: boolean; headers: Headers; json: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const text = await res.text();
    let json: T;
    try {
      json = JSON.parse(text) as T;
    } catch {
      throw new Error(`Expected JSON from ${url} (HTTP ${res.status}), received non-JSON body.`);
    }
    return { status: res.status, ok: res.ok, headers: res.headers, json };
  } finally {
    clearTimeout(timer);
  }
}

async function probeGambitIqServer(
  baseUrl: string
): Promise<"ready" | "unreachable" | "unexpected" | "compiling"> {
  try {
    const { status, json } = await fetchJsonWithTimeout<Record<string, unknown>>(
      `${baseUrl}/api/performance`,
      { method: "GET" },
      15000
    );
    if (
      status === 200 &&
      json.success === true &&
      (json.requiresAuth === true || typeof json.isDemoData === "boolean")
    ) {
      return "ready";
    }
    return "unexpected";
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return "compiling";
    }
    if (err instanceof Error && err.message.includes("non-JSON")) {
      return "unexpected";
    }
    return "unreachable";
  }
}

async function terminateProcessTree(child: ChildProcess): Promise<void> {
  if (!child.pid || child.exitCode !== null || child.killed) return;

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 3000);
    child.once("exit", () => {
      clearTimeout(timeout);
      resolve();
    });
  });
}

async function ensureNextServer(baseUrl: string, knownSecrets: string[]): Promise<NextServerHandle> {
  let initialState = await probeGambitIqServer(baseUrl);
  if (initialState === "compiling") {
    console.log(`   Existing Next.js server at ${baseUrl} is warming up; retrying probe...`);
    initialState = await probeGambitIqServer(baseUrl);
  }

  if (initialState === "ready") {
    console.log(`   Using existing Next.js server at ${baseUrl}`);
    return {
      startedByScript: false,
      stop: async () => {},
    };
  }

  if (initialState === "unexpected" || initialState === "compiling") {
    throw new Error(
      `Server at ${baseUrl} responded unexpectedly or timed out compiling (${initialState}). Ensure GambitIQ dev server is healthy or pass BASE_URL=http://localhost:<free-port>.`
    );
  }

  const parsedUrl = new URL(baseUrl);
  const isLocalHost = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1";
  if (!isLocalHost) {
    throw new Error(`Target Next.js server at ${baseUrl} is unreachable.`);
  }

  const port = parsedUrl.port || (parsedUrl.protocol === "https:" ? "443" : "80");
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(nextBin)) {
    throw new Error(
      "Next.js binary not found in node_modules. Run `npm install` or start `npm run dev` manually."
    );
  }

  console.log(`   No server listening at ${baseUrl}; starting Next.js dev server on port ${port}...`);
  const logs: string[] = [];
  // Strip admin secret credentials and test email vars from child Next.js server process
  const nextChildEnv = { ...process.env };
  delete nextChildEnv.SUPABASE_SECRET_KEY;
  delete nextChildEnv.SUPABASE_SERVICE_ROLE_KEY;
  delete nextChildEnv.VERIFY_TEST_EMAIL_A;
  delete nextChildEnv.VERIFY_TEST_EMAIL_B;
  delete nextChildEnv.VERIFY_TEST_EMAIL_BASE;

  const child = spawn(process.execPath, [nextBin, "dev", "-p", port], {
    cwd: process.cwd(),
    env: nextChildEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });

  const appendLog = (chunk: Buffer) => {
    const cleaned = redactSecrets(chunk.toString("utf8").trim(), knownSecrets);
    if (cleaned) {
      logs.push(cleaned);
      if (logs.length > 20) logs.shift();
    }
  };
  child.stdout?.on("data", appendLog);
  child.stderr?.on("data", appendLog);

  const deadline = Date.now() + 60000;
  try {
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        const tail = logs.slice(-5).join(" | ");
        throw new Error(
          `Next.js dev server exited early (code ${child.exitCode})${tail ? `: ${tail}` : ""}`
        );
      }
      const probe = await probeGambitIqServer(baseUrl);
      if (probe === "ready") {
        console.log(`   Next.js dev server is ready at ${baseUrl}`);
        return {
          startedByScript: true,
          stop: async () => {
            await terminateProcessTree(child);
          },
        };
      }
      await new Promise((r) => setTimeout(r, 750));
    }

    throw new Error(`Timed out waiting for Next.js dev server to become ready at ${baseUrl}.`);
  } catch (err) {
    await terminateProcessTree(child);
    throw err;
  }
}

async function countTableRowsForCleanup(
  adminClient: SupabaseClient<Database>,
  table: CascadeTableName,
  column: "id" | "user_id",
  userId: string
): Promise<{ count: number | null; error: { message: string } | null }> {
  if (table === "profiles" && column === "id") {
    return await adminClient
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("id", userId);
  }
  if (table === "chess_games") {
    return await adminClient
      .from("chess_games")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
  }
  if (table === "linked_profiles") {
    return await adminClient
      .from("linked_profiles")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
  }
  return await adminClient
    .from("import_jobs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
}

async function main(): Promise<void> {
  loadEnvLocal();

  const runId = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}`;
  let envConfig: ReturnType<typeof validateLiveEnv>;
  let resolvedEmails: ReturnType<typeof resolveVerifyTestEmails>;

  const knownSecrets: string[] = [
    process.env.VERIFY_TEST_EMAIL_A,
    process.env.VERIFY_TEST_EMAIL_B,
    process.env.VERIFY_TEST_EMAIL_BASE,
  ].filter((v): v is string => Boolean(v && v.trim()));

  try {
    envConfig = validateLiveEnv(process.env);
    resolvedEmails = resolveVerifyTestEmails(process.env, runId);
  } catch (err) {
    console.error(
      redactSecrets(
        err instanceof Error ? err.message : "Invalid live verification configuration.",
        knownSecrets
      )
    );
    process.exit(1);
  }

  const { supabaseUrl, publishableKey, secretKey, baseUrl } = envConfig;
  const { emailA, emailB, mode: emailMode } = resolvedEmails;
  knownSecrets.push(secretKey, publishableKey, emailA, emailB);

  console.log("1. Validating Supabase connectivity & admin secret key (read-only preflight)...");
  const adminClient = createClient<Database>(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error: adminPreflightErr } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1,
  });
  if (adminPreflightErr) {
    console.error(
      `BLOCKED: SUPABASE_SECRET_KEY failed admin API preflight before creating any test accounts: ${redactSecrets(
        adminPreflightErr.message,
        knownSecrets
      )}`
    );
    process.exit(1);
  }

  const trackedUsers: TrackedTestUser[] = [];
  let serverHandle: NextServerHandle | null = null;
  let primaryError: Error | null = null;

  try {
    const displayNameA = `GambitIQ Test A (${runId})`;
    const displayNameB = `GambitIQ Test B (${runId})`;
    const passwordA = `VerifyA!${crypto.randomUUID()}Aa1`;
    const passwordB = `VerifyB!${crypto.randomUUID()}Bb2`;
    assert.notEqual(passwordA, passwordB, "Test accounts must use distinct passwords");
    knownSecrets.push(passwordA, passwordB);

    console.log(
      `2. Provisioning two confirmed test accounts via Admin API (email mode: ${emailMode}; no emails sent)...`
    );

    const provisionedA = await provisionConfirmedTestUser(
      adminClient.auth.admin,
      {
        label: "User A",
        email: emailA,
        password: passwordA,
        displayName: displayNameA,
        knownSecrets,
      },
      (user) => trackedUsers.push(user)
    );
    assert.equal(provisionedA.emailConfirmed, true, "User A must be provisioned as email-confirmed");

    const provisionedB = await provisionConfirmedTestUser(
      adminClient.auth.admin,
      {
        label: "User B",
        email: emailB,
        password: passwordB,
        displayName: displayNameB,
        knownSecrets,
      },
      (user) => trackedUsers.push(user)
    );
    assert.equal(provisionedB.emailConfirmed, true, "User B must be provisioned as email-confirmed");

    const userAId = provisionedA.id;
    const userBId = provisionedB.id;
    assert.notEqual(userAId, userBId, "Provisioned test users must have distinct auth UUIDs");

    const jarA = new SsrCookieJar();
    const jarB = new SsrCookieJar();

    console.log("3. Testing public-client SSR password login, sign-out clearing, and cookie round-trip...");
    const signOutCheckClientA = createSsrTestClient(supabaseUrl, publishableKey, jarA);
    const initialLoginA = await signOutCheckClientA.auth.signInWithPassword({
      email: emailA,
      password: passwordA,
    });
    if (initialLoginA.error || !initialLoginA.data.session || initialLoginA.data.user?.id !== userAId) {
      throw new Error(
        `Initial login failed for User A: ${redactSecrets(
          initialLoginA.error?.message || "Missing session",
          knownSecrets
        )}`
      );
    }
    assert.ok(jarA.getCookieNames().length > 0, "SSR cookie jar must receive session cookies on login");

    const signOutClientA = createSsrTestClient(supabaseUrl, publishableKey, jarA);
    const { error: signOutErr } = await signOutClientA.auth.signOut();
    assert.ok(!signOutErr, `Sign out failed: ${signOutErr?.message}`);
    const remainingAuthCookies = jarA
      .getCookieNames()
      .filter((name) => name.includes("auth-token") && !name.includes("code-verifier"));
    assert.equal(
      remainingAuthCookies.length,
      0,
      `Sign out must clear SSR auth token cookies (found: ${remainingAuthCookies.join(", ")})`
    );

    jarA.clear();
    const ssrClientA = createSsrTestClient(supabaseUrl, publishableKey, jarA);
    const loginA = await ssrClientA.auth.signInWithPassword({
      email: emailA,
      password: passwordA,
    });
    if (loginA.error || !loginA.data.session || loginA.data.user?.id !== userAId) {
      throw new Error(
        `Login failed for User A: ${redactSecrets(loginA.error?.message || "Missing session", knownSecrets)}`
      );
    }

    const ssrClientB = createSsrTestClient(supabaseUrl, publishableKey, jarB);
    const loginB = await ssrClientB.auth.signInWithPassword({
      email: emailB,
      password: passwordB,
    });
    if (loginB.error || !loginB.data.session || loginB.data.user?.id !== userBId) {
      throw new Error(
        `Login failed for User B: ${redactSecrets(loginB.error?.message || "Missing session", knownSecrets)}`
      );
    }

    const cookieNamesA = jarA.getCookieNames();
    const cookieNamesB = jarB.getCookieNames();
    assert.ok(
      cookieNamesA.some((name) => name.startsWith("sb-") && name.includes("auth-token")),
      "User A cookie jar must hold standard @supabase/ssr auth cookies"
    );
    assert.ok(
      cookieNamesB.some((name) => name.startsWith("sb-") && name.includes("auth-token")),
      "User B cookie jar must hold standard @supabase/ssr auth cookies"
    );

    // Verify serialized HTTP Cookie headers reconstruct a working @supabase/ssr session
    const cookieHeaderA = jarA.toCookieHeader();
    const cookieHeaderB = jarB.toCookieHeader();
    knownSecrets.push(cookieHeaderA, cookieHeaderB);
    for (const c of [...jarA.getAll(), ...jarB.getAll()]) {
      if (c.value.length >= 8) knownSecrets.push(c.value);
    }

    const roundTripClientA = createSsrTestClient(
      supabaseUrl,
      publishableKey,
      SsrCookieJar.fromCookieHeader(cookieHeaderA)
    );
    const rtUserA = await roundTripClientA.auth.getUser();
    assert.ok(
      !rtUserA.error && rtUserA.data.user?.id === userAId,
      "Round-trip SSR cookie auth must validate User A"
    );

    const roundTripClientB = createSsrTestClient(
      supabaseUrl,
      publishableKey,
      SsrCookieJar.fromCookieHeader(cookieHeaderB)
    );
    const rtUserB = await roundTripClientB.auth.getUser();
    assert.ok(
      !rtUserB.error && rtUserB.data.user?.id === userBId,
      "Round-trip SSR cookie auth must validate User B"
    );

    console.log("4. Verifying profile creation trigger (public.handle_new_user) & profile RLS...");
    const profileClientA = createSsrTestClient(supabaseUrl, publishableKey, jarA);
    const profileClientB = createSsrTestClient(supabaseUrl, publishableKey, jarB);

    const profileA = await profileClientA
      .from("profiles")
      .select("id, display_name")
      .eq("id", userAId)
      .single();
    assert.ok(!profileA.error && profileA.data, `User A cannot read own profile: ${profileA.error?.message}`);
    assert.equal(profileA.data.id, userAId, "Profile A ID must match Supabase Auth User A ID");
    assert.equal(profileA.data.display_name, displayNameA, "Profile A display_name must match metadata");

    const profileB = await profileClientB
      .from("profiles")
      .select("id, display_name")
      .eq("id", userBId)
      .single();
    assert.ok(!profileB.error && profileB.data, `User B cannot read own profile: ${profileB.error?.message}`);
    assert.equal(profileB.data.id, userBId, "Profile B ID must match Supabase Auth User B ID");
    assert.equal(profileB.data.display_name, displayNameB, "Profile B display_name must match metadata");

    const crossReadProfile = await profileClientB.from("profiles").select("id").eq("id", userAId);
    assert.ok(!crossReadProfile.error);
    assert.equal(crossReadProfile.data?.length ?? 0, 0, "User B must not read User A profile via RLS");

    const crossUpdateProfile = await profileClientB
      .from("profiles")
      .update({ display_name: "UnauthorizedOverride" })
      .eq("id", userAId)
      .select("id");
    assert.equal(crossUpdateProfile.data?.length ?? 0, 0, "User B must not update User A profile via RLS");

    const ownUpdateProfile = await profileClientA
      .from("profiles")
      .update({ display_name: `${displayNameA}_verified` })
      .eq("id", userAId)
      .select("id, display_name")
      .single();
    assert.ok(
      !ownUpdateProfile.error && ownUpdateProfile.data?.display_name === `${displayNameA}_verified`,
      `Normal authenticated profile update failed: ${ownUpdateProfile.error?.message}`
    );

    console.log("5. Verifying database RLS isolation & normal authenticated CRUD (User A vs User B)...");
    const dbClientA = createSsrTestClient(supabaseUrl, publishableKey, jarA);
    const dbClientB = createSsrTestClient(supabaseUrl, publishableKey, jarB);

    const hashA1 = `verify_live_a1_${runId}`;
    const gameA1Insert = await dbClientA
      .from("chess_games")
      .insert({
        user_id: userAId,
        provider: "pgn",
        provider_game_id: `verify-pgn-a1-${runId}`,
        content_hash: hashA1,
        white_player: "VerifyWhiteA",
        black_player: "VerifyBlackOpp",
        white_rating: 1620,
        black_rating: 1585,
        result: "1-0",
        player_color: "white",
        player_result: "win",
        played_at: new Date().toISOString(),
        time_control: "600",
        game_speed: "rapid",
        opening: "Ruy Lopez",
        eco: "C60",
        pgn: `[Event "Live RLS Test ${runId}"]\n[White "VerifyWhiteA"]\n[Black "VerifyBlackOpp"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0`,
        source_metadata: { moveCount: 3, runId },
      })
      .select()
      .single();
    assert.ok(
      !gameA1Insert.error && gameA1Insert.data && gameA1Insert.data.user_id === userAId,
      `User A must insert own chess game: ${gameA1Insert.error?.message}`
    );
    const gameAId = gameA1Insert.data.id;

    const readOwnGameA = await dbClientA
      .from("chess_games")
      .select("*")
      .eq("id", gameAId)
      .single();
    assert.ok(
      !readOwnGameA.error && readOwnGameA.data?.id === gameAId && readOwnGameA.data.content_hash === hashA1,
      `User A must read own inserted game: ${readOwnGameA.error?.message}`
    );

    // Cross-user READ blocked
    const crossReadGameB = await dbClientB.from("chess_games").select("*").eq("id", gameAId);
    assert.ok(!crossReadGameB.error);
    assert.equal(crossReadGameB.data?.length ?? 0, 0, "User B MUST NOT read User A's chess game via RLS");

    // Cross-user UPDATE blocked
    const crossUpdateGameB = await dbClientB
      .from("chess_games")
      .update({ white_player: "TamperedByB" })
      .eq("id", gameAId)
      .select();
    assert.ok(
      Boolean(crossUpdateGameB.error) || (crossUpdateGameB.data?.length ?? 0) === 0,
      "User B MUST NOT update User A's chess game via RLS"
    );

    // Cross-user DELETE blocked
    const crossDeleteGameB = await dbClientB
      .from("chess_games")
      .delete()
      .eq("id", gameAId)
      .select();
    assert.ok(
      Boolean(crossDeleteGameB.error) || (crossDeleteGameB.data?.length ?? 0) === 0,
      "User B MUST NOT delete User A's chess game via RLS"
    );

    // Confirm User A's game remained unmodified and intact
    const intactCheckA = await dbClientA.from("chess_games").select("*").eq("id", gameAId).single();
    assert.ok(!intactCheckA.error && intactCheckA.data?.white_player === "VerifyWhiteA");

    // Cross-user INSERT spoofing User A's user_id MUST fail RLS WITH CHECK
    const spoofInsertB = await dbClientB
      .from("chess_games")
      .insert({
        user_id: userAId,
        provider: "pgn",
        content_hash: `verify_live_spoof_${runId}`,
        white_player: "Spoofer",
        black_player: "Victim",
        result: "0-1",
        pgn: `[Event "Spoof Test ${runId}"]\n1. d4 d5 0-1`,
      })
      .select();
    assert.ok(
      Boolean(spoofInsertB.error) && (spoofInsertB.data?.length ?? 0) === 0,
      "User B MUST NOT insert a game with User A's user_id via RLS WITH CHECK"
    );

    // Duplicate constraint sanity check for User A
    const dupInsertA = await dbClientA.from("chess_games").insert({
      user_id: userAId,
      provider: "pgn",
      content_hash: hashA1,
      white_player: "VerifyWhiteA",
      black_player: "VerifyBlackOpp",
      result: "1-0",
      pgn: `[Event "Dup Test ${runId}"]\n1. e4 e5 1-0`,
    });
    assert.ok(Boolean(dupInsertA.error), "Unique content_hash constraint must reject duplicate insert");

    // Normal authenticated UPDATE on User A's game
    const ownUpdateGameA = await dbClientA
      .from("chess_games")
      .update({ opening: "Ruy Lopez: Morphy Defense" })
      .eq("id", gameAId)
      .select("id, opening")
      .single();
    assert.ok(
      !ownUpdateGameA.error && ownUpdateGameA.data?.opening === "Ruy Lopez: Morphy Defense",
      `User A normal update failed: ${ownUpdateGameA.error?.message}`
    );

    // Normal authenticated INSERT -> READ -> DELETE for User B (leaves User B at 0 games for API isolation check)
    const tempGameBInsert = await dbClientB
      .from("chess_games")
      .insert({
        user_id: userBId,
        provider: "pgn",
        content_hash: `verify_live_b_tmp_${runId}`,
        white_player: "VerifyUserB",
        black_player: "VerifyOppB",
        result: "0-1",
        player_color: "white",
        player_result: "loss",
        pgn: `[Event "Temp B Test ${runId}"]\n1. e4 c5 0-1`,
      })
      .select("id, user_id")
      .single();
    assert.ok(
      !tempGameBInsert.error && tempGameBInsert.data?.user_id === userBId,
      `User B normal insert failed: ${tempGameBInsert.error?.message}`
    );
    const deleteOwnB = await dbClientB
      .from("chess_games")
      .delete()
      .eq("id", tempGameBInsert.data.id)
      .select("id");
    assert.ok(
      !deleteOwnB.error && deleteOwnB.data?.length === 1,
      `User B normal delete failed: ${deleteOwnB.error?.message}`
    );

    console.log("6. Verifying Next.js API integration (/api/games & /api/performance) with SSR cookies...");
    serverHandle = await ensureNextServer(baseUrl, knownSecrets);

    // 6a. Unauthenticated requests must NOT grant data access
    const unauthGames = await fetchJsonWithTimeout<{
      success: boolean;
      data: unknown[];
      total: number;
      isDemoData: boolean;
      requiresAuth?: boolean;
    }>(`${baseUrl}/api/games`);
    assert.equal(unauthGames.status, 200);
    assert.equal(unauthGames.json.requiresAuth, true, "/api/games without session must signal requiresAuth=true");
    assert.equal(unauthGames.json.isDemoData, false);
    assert.equal(unauthGames.json.total, 0);
    assert.equal(unauthGames.json.data.length, 0);

    const unauthGameDetail = await fetchJsonWithTimeout<{ success: boolean; error?: string }>(
      `${baseUrl}/api/games/${gameAId}`
    );
    assert.equal(unauthGameDetail.status, 401, "/api/games/[gameId] without session must return HTTP 401");
    assert.equal(unauthGameDetail.json.success, false);

    const unauthPerf = await fetchJsonWithTimeout<{
      success: boolean;
      stats: unknown;
      requiresAuth?: boolean;
      isDemoData: boolean;
    }>(`${baseUrl}/api/performance`);
    assert.equal(unauthPerf.status, 200);
    assert.equal(
      unauthPerf.json.requiresAuth,
      true,
      "/api/performance without session must signal requiresAuth=true"
    );
    assert.equal(unauthPerf.json.stats, null, "/api/performance without session must return stats=null");

    const unauthImport = await fetchJsonWithTimeout<{ success: boolean }>(
      `${baseUrl}/api/imports`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "pgn", pgn: "1. e4 e5 1-0" }),
      }
    );
    assert.equal(unauthImport.status, 401, "POST /api/imports without session must return HTTP 401");

    // 6b. Authenticated User A API calls via real @supabase/ssr Cookie header
    const authGamesA = await fetchJsonWithTimeout<{
      success: boolean;
      data: Array<{
        id: string;
        opponent: string;
        result: string;
        accuracy: number | null;
        isAnalyzed: boolean;
      }>;
      total: number;
      isDemoData: boolean;
      requiresAuth?: boolean;
    }>(`${baseUrl}/api/games`, {
      headers: { Cookie: jarA.toCookieHeader() },
    });
    jarA.applySetCookieHeaders(authGamesA.headers.getSetCookie());

    assert.equal(authGamesA.status, 200);
    assert.equal(authGamesA.json.success, true);
    assert.notEqual(authGamesA.json.requiresAuth, true, "Authenticated /api/games must NOT return requiresAuth=true");
    assert.equal(authGamesA.json.isDemoData, false);
    assert.equal(authGamesA.json.total, 1);
    assert.equal(authGamesA.json.data.length, 1);
    assert.equal(authGamesA.json.data[0].id, gameAId);
    assert.equal(authGamesA.json.data[0].opponent, "VerifyBlackOpp");
    assert.equal(authGamesA.json.data[0].result, "win");
    assert.equal(authGamesA.json.data[0].accuracy, null);
    assert.equal(authGamesA.json.data[0].isAnalyzed, false);

    const authGameDetailA = await fetchJsonWithTimeout<{
      success: boolean;
      data?: { id: string; user_id: string };
    }>(`${baseUrl}/api/games/${gameAId}`, {
      headers: { Cookie: jarA.toCookieHeader() },
    });
    assert.equal(authGameDetailA.status, 200);
    assert.equal(authGameDetailA.json.success, true);
    assert.equal(authGameDetailA.json.data?.id, gameAId);
    assert.equal(authGameDetailA.json.data?.user_id, userAId);

    const authPerfA = await fetchJsonWithTimeout<{
      success: boolean;
      isDemoData: boolean;
      requiresAuth?: boolean;
      analysisPending: boolean;
      stats: {
        totalGames: number;
        gamesAnalysed: number;
        wins: number;
        losses: number;
        draws: number;
        winRate: number;
        overallAccuracy: number | null;
        blunderRate: number | null;
      } | null;
    }>(`${baseUrl}/api/performance`, {
      headers: { Cookie: jarA.toCookieHeader() },
    });
    jarA.applySetCookieHeaders(authPerfA.headers.getSetCookie());

    assert.equal(authPerfA.status, 200);
    assert.equal(authPerfA.json.success, true);
    assert.notEqual(
      authPerfA.json.requiresAuth,
      true,
      "Authenticated /api/performance must NOT return requiresAuth=true"
    );
    assert.equal(authPerfA.json.isDemoData, false);
    assert.equal(authPerfA.json.analysisPending, true);
    assert.ok(authPerfA.json.stats, "Authenticated /api/performance must return non-null stats");
    assert.equal(authPerfA.json.stats.totalGames, 1);
    assert.equal(authPerfA.json.stats.wins, 1);
    assert.equal(authPerfA.json.stats.losses, 0);
    assert.equal(authPerfA.json.stats.draws, 0);
    assert.equal(authPerfA.json.stats.winRate, 100);
    assert.equal(authPerfA.json.stats.gamesAnalysed, 0);
    assert.equal(authPerfA.json.stats.overallAccuracy, null);
    assert.equal(authPerfA.json.stats.blunderRate, null);

    // 6c. Authenticated User B API calls must stay isolated from User A's data
    const authGamesB = await fetchJsonWithTimeout<{
      success: boolean;
      data: unknown[];
      total: number;
      isDemoData: boolean;
      requiresAuth?: boolean;
    }>(`${baseUrl}/api/games`, {
      headers: { Cookie: jarB.toCookieHeader() },
    });
    assert.equal(authGamesB.status, 200);
    assert.notEqual(authGamesB.json.requiresAuth, true);
    assert.equal(authGamesB.json.total, 0, "User B /api/games must NOT return User A's game");
    assert.equal(authGamesB.json.data.length, 0);

    const authGameDetailB = await fetchJsonWithTimeout<{ success: boolean }>(
      `${baseUrl}/api/games/${gameAId}`,
      { headers: { Cookie: jarB.toCookieHeader() } }
    );
    assert.equal(authGameDetailB.status, 404, "User B accessing User A's game ID must receive HTTP 404");

    const authPerfB = await fetchJsonWithTimeout<{
      success: boolean;
      requiresAuth?: boolean;
      stats: { totalGames: number; wins: number } | null;
    }>(`${baseUrl}/api/performance`, {
      headers: { Cookie: jarB.toCookieHeader() },
    });
    assert.equal(authPerfB.status, 200);
    assert.notEqual(authPerfB.json.requiresAuth, true);
    assert.ok(authPerfB.json.stats);
    assert.equal(authPerfB.json.stats.totalGames, 0);
    assert.equal(authPerfB.json.stats.wins, 0);

    console.log("7. Verifying test account & cascade cleanup...");
  } catch (err) {
    primaryError = err instanceof Error ? err : new Error(String(err));
  } finally {
    if (serverHandle) {
      await serverHandle.stop().catch((stopErr) => {
        console.error(
          "Warning: Failed stopping temporary Next.js server:",
          redactSecrets(stopErr instanceof Error ? stopErr.message : String(stopErr), knownSecrets)
        );
      });
    }

    if (trackedUsers.length > 0) {
      const cleanupErrors = await cleanupTestUsers(
        adminClient.auth.admin,
        (table, col, id) => countTableRowsForCleanup(adminClient, table, col, id),
        trackedUsers,
        knownSecrets
      );
      if (cleanupErrors.length > 0) {
        console.error("CLEANUP VERIFICATION FAILED:");
        for (const msg of cleanupErrors) {
          console.error(`  - ${msg}`);
        }
        process.exitCode = 1;
      } else {
        console.log(
          `   Cleanup verified: deleted ${trackedUsers.length} test user(s) and confirmed cascade removal across profiles, chess_games, linked_profiles, and import_jobs.`
        );
      }
    }
  }

  if (primaryError) {
    console.error("LIVE VERIFICATION FAILED:", redactSecrets(primaryError.message, knownSecrets));
    process.exit(1);
  }

  if (process.exitCode && process.exitCode !== 0) {
    process.exit(process.exitCode);
  }

  console.log("ALL PHASE 2 LIVE VERIFICATION CHECKS PASSED (admin-provisioned accounts).");
}

main().catch((err) => {
  console.error("LIVE VERIFICATION FAILED:", redactSecrets(err instanceof Error ? err.message : "Unknown error"));
  process.exit(1);
});
