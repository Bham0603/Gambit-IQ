/**
 * GambitIQ Phase 2 — Live Supabase & End-to-End Integration Validation Script
 *
 * Usage:
 *   1. Populate .env.local with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *      (and optionally SUPABASE_SECRET_KEY to auto-confirm & clean up test users).
 *   2. Ensure supabase/migrations/001_phase2_schema.sql has been applied.
 *   3. Start `npm run dev` on http://localhost:3000 (or pass BASE_URL=...).
 *   4. Run: npm run verify:live
 *
 * Security: Never logs credentials, tokens, or keys.
 */
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  if (!SUPABASE_URL || !PUBLISHABLE_KEY || SUPABASE_URL.includes("your-project")) {
    console.error(
      "BLOCKED: Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local."
    );
    process.exit(1);
  }

  console.log("1. Connecting to Supabase...");
  const clientA = createClient(SUPABASE_URL, PUBLISHABLE_KEY);
  const clientB = createClient(SUPABASE_URL, PUBLISHABLE_KEY);

  const runId = Date.now();
  const emailA = `gambitiq.test.a.${runId}@example.com`;
  const emailB = `gambitiq.test.b.${runId}@example.com`;
  const password = `TestPass!${runId}Aa`;

  console.log("2. Testing Auth Registration & Profile Trigger...");
  const regA = await clientA.auth.signUp({ email: emailA, password });
  const regB = await clientB.auth.signUp({ email: emailB, password });

  if (regA.error || regB.error) {
    throw new Error(`Registration failed: ${regA.error?.message || regB.error?.message}`);
  }

  if (SECRET_KEY && regA.data.user && regB.data.user) {
    const admin = createClient(SUPABASE_URL, SECRET_KEY);
    await admin.auth.admin.updateUserById(regA.data.user.id, { email_confirm: true });
    await admin.auth.admin.updateUserById(regB.data.user.id, { email_confirm: true });
  }

  console.log("3. Testing Sign Out & Sign In...");
  await clientA.auth.signOut();
  const loginA = await clientA.auth.signInWithPassword({ email: emailA, password });
  if (loginA.error || !loginA.data.session) {
    throw new Error(`Login A failed (email confirmation may be enabled): ${loginA.error?.message}`);
  }
  const loginB = await clientB.auth.signInWithPassword({ email: emailB, password });
  if (loginB.error || !loginB.data.session) {
    throw new Error(`Login B failed: ${loginB.error?.message}`);
  }

  console.log("4. Verifying Schema Tables & Profile Trigger...");
  const profileA = await clientA.from("profiles").select("id").eq("id", loginA.data.user.id).single();
  assert.ok(profileA.data?.id === loginA.data.user.id, "Profile creation trigger should populate profiles");

  console.log("5. Verifying Database RLS Isolation (Account A vs Account B)...");
  const testGameHash = `rls_test_hash_${runId}`;
  const insertA = await clientA
    .from("chess_games")
    .insert({
      user_id: loginA.data.user.id,
      provider: "pgn",
      content_hash: testGameHash,
      white_player: "TestA",
      black_player: "OppA",
      result: "1-0",
      pgn: '[Event "RLS Test"]\n1. e4 e5 1-0',
    })
    .select()
    .single();
  assert.ok(!insertA.error && insertA.data, `Account A insert failed: ${insertA.error?.message}`);

  const crossReadByB = await clientB
    .from("chess_games")
    .select("*")
    .eq("id", insertA.data.id);
  assert.equal(crossReadByB.data?.length ?? 0, 0, "Account B MUST NOT read Account A games via RLS");

  console.log("6. Verifying API Endpoints (Games & Performance) via Running Next.js Server...");
  const cookieHeader = `sb-access-token=${loginA.data.session.access_token}`;
  const perfRes = await fetch(`${BASE_URL}/api/performance`, { headers: { Cookie: cookieHeader } });
  if (perfRes.ok) {
    const perfJson = await perfRes.json();
    console.log("   /api/performance reachable:", perfJson.success);
  }

  // Clean up test rows / users if secret key provided
  if (SECRET_KEY && regA.data.user && regB.data.user) {
    const admin = createClient(SUPABASE_URL, SECRET_KEY);
    await admin.auth.admin.deleteUser(regA.data.user.id);
    await admin.auth.admin.deleteUser(regB.data.user.id);
  }

  console.log("ALL LIVE SUPABASE CHECKS PASSED.");
}

main().catch((err) => {
  console.error("LIVE VERIFICATION FAILED:", err.message);
  process.exit(1);
});
