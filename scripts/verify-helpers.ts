/**
 * Reusable helpers for GambitIQ Phase 2 live verification.
 * Provides secret/email redaction, strict environment & test-email validation,
 * admin user provisioning/cleanup helpers, and an @supabase/ssr-compatible cookie jar.
 */
import type { CookieMethodsServer, CookieOptions } from "@supabase/ssr";

export interface ValidatedLiveEnv {
  supabaseUrl: string;
  publishableKey: string;
  secretKey: string;
  baseUrl: string;
}

export interface ResolvedTestEmails {
  mode: "explicit" | "plus-alias";
  emailA: string;
  emailB: string;
}

export interface TrackedTestUser {
  label: string;
  id: string;
}

export interface ProvisionedUserResult {
  id: string;
  emailConfirmed: boolean;
}

export interface AdminAuthProvisionApi {
  createUser(attributes: {
    email: string;
    password: string;
    email_confirm: boolean;
    user_metadata: { display_name: string };
  }): Promise<{
    data: { user: { id: string; email_confirmed_at?: string | null } | null };
    error: { message: string } | null;
  }>;
}

export interface AdminAuthCleanupApi {
  deleteUser(id: string): Promise<{ error: { message: string } | null }>;
  getUserById(id: string): Promise<{
    data: { user: { id: string } | null };
    error: { message: string; status?: number; code?: string } | null;
  }>;
}

export type CascadeTableName = "profiles" | "chess_games" | "linked_profiles" | "import_jobs";

export type CascadeRowCounter = (
  table: CascadeTableName,
  column: "id" | "user_id",
  userId: string
) => PromiseLike<{ count: number | null; error: { message: string } | null }>;

const PLACEHOLDER_PATTERNS = [
  "your-project",
  "placeholder",
  "your_key_here",
  "your-publishable-key",
  "your-anon-key",
  "your-secret-key",
  "your-email",
  "your_email",
  "sb_publishable_your",
  "sb_secret_your",
];

const DISALLOWED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "localhost",
  "invalid",
  "local",
]);

const DISALLOWED_EMAIL_SUFFIXES = [".example.com", ".example", ".test", ".invalid", ".local"];

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    PLACEHOLDER_PATTERNS.some((p) => lower.includes(p)) ||
    (lower.startsWith("<") && lower.endsWith(">"))
  );
}

function isDisallowedTestDomain(domain: string): boolean {
  const lower = domain.toLowerCase();
  return (
    DISALLOWED_EMAIL_DOMAINS.has(lower) ||
    DISALLOWED_EMAIL_SUFFIXES.some((suffix) => lower.endsWith(suffix))
  );
}

function parseAndValidateTestEmail(raw: string, envVarName: string): { local: string; domain: string; normalized: string } {
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderValue(trimmed)) {
    throw new Error(`BLOCKED: ${envVarName} contains a placeholder value instead of an owned email address.`);
  }

  const atIndex = trimmed.indexOf("@");
  const lastAtIndex = trimmed.lastIndexOf("@");
  if (atIndex <= 0 || atIndex !== lastAtIndex || !EMAIL_FORMAT_REGEX.test(trimmed)) {
    throw new Error(`BLOCKED: ${envVarName} must be a valid email address.`);
  }

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1).toLowerCase();

  if (local.length > 64 || trimmed.length > 254 || domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    throw new Error(`BLOCKED: ${envVarName} exceeds email length limits or has an invalid domain format.`);
  }

  if (isDisallowedTestDomain(domain)) {
    throw new Error(
      `BLOCKED: ${envVarName} cannot use reserved or placeholder domains (@example.com, .test, .local, etc.). Configure a real mailbox domain you control.`
    );
  }

  return {
    local,
    domain,
    normalized: `${local}@${domain}`,
  };
}

function safeDecodeCookieValue(raw: string): string {
  if (!raw.includes("%")) return raw;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Redacts credentials, tokens, emails, and known sensitive strings from logs and error text.
 */
export function redactSecrets(text: string, knownSecrets: Array<string | undefined | null> = []): string {
  let output = text;

  for (const secret of knownSecrets) {
    const trimmed = secret?.trim();
    if (trimmed && trimmed.length >= 6) {
      output = output.split(trimmed).join("[REDACTED]");
    }
  }

  output = output
    .replace(/sb_secret_[A-Za-z0-9._-]+/g, "[REDACTED_SECRET_KEY]")
    .replace(/sb_publishable_[A-Za-z0-9._-]+/g, "[REDACTED_PUBLISHABLE_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "[REDACTED_JWT]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]");

  return output;
}

/**
 * Validates required environment variables strictly before creating any test accounts or rows.
 * Rejects missing server-only SUPABASE_SECRET_KEY, placeholder values, or NEXT_PUBLIC_ secret leaks.
 */
export function validateLiveEnv(env: Record<string, string | undefined>): ValidatedLiveEnv {
  if (env.NEXT_PUBLIC_SUPABASE_SECRET_KEY?.trim() || env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    throw new Error(
      "SECURITY ERROR: Secret or service-role key must NEVER be configured in a NEXT_PUBLIC_* variable. Move it to server-only SUPABASE_SECRET_KEY in .env.local."
    );
  }

  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();
  const baseUrl = (env.BASE_URL || "http://localhost:3000").trim().replace(/\/+$/, "");

  if (!supabaseUrl || isPlaceholderValue(supabaseUrl)) {
    throw new Error(
      "BLOCKED: Missing or placeholder NEXT_PUBLIC_SUPABASE_URL in environment / .env.local."
    );
  }

  let parsedSupabaseUrl: URL;
  try {
    parsedSupabaseUrl = new URL(supabaseUrl);
  } catch {
    throw new Error("BLOCKED: NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }
  if (!["http:", "https:"].includes(parsedSupabaseUrl.protocol)) {
    throw new Error("BLOCKED: NEXT_PUBLIC_SUPABASE_URL must use http or https.");
  }

  if (!publishableKey || isPlaceholderValue(publishableKey)) {
    throw new Error(
      "BLOCKED: Missing or placeholder NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in environment / .env.local."
    );
  }

  if (publishableKey.startsWith("sb_secret_")) {
    throw new Error(
      "SECURITY ERROR: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY appears to contain a secret key. Replace it with the publishable key."
    );
  }

  if (!secretKey || isPlaceholderValue(secretKey)) {
    throw new Error(
      "BLOCKED: Missing valid server-only SUPABASE_SECRET_KEY. Admin user provisioning and cleanup require admin privileges. Set SUPABASE_SECRET_KEY in .env.local (never NEXT_PUBLIC_*) before running live verification."
    );
  }

  if (secretKey.startsWith("sb_publishable_") || secretKey === publishableKey) {
    throw new Error(
      "BLOCKED: SUPABASE_SECRET_KEY is not a valid server secret key (matches publishable key format/value)."
    );
  }

  try {
    const parsedBase = new URL(baseUrl);
    if (!["http:", "https:"].includes(parsedBase.protocol)) {
      throw new Error("Invalid protocol");
    }
  } catch {
    throw new Error("BLOCKED: BASE_URL must be a valid http or https URL.");
  }

  return {
    supabaseUrl,
    publishableKey,
    secretKey,
    baseUrl,
  };
}

/**
 * Resolves two valid, distinct owned test email addresses from either:
 *   Option A: VERIFY_TEST_EMAIL_A + VERIFY_TEST_EMAIL_B
 *   Option B: VERIFY_TEST_EMAIL_BASE (generates unique plus-addressed aliases)
 * Never uses placeholder domains or prints the raw email addresses in errors.
 */
export function resolveVerifyTestEmails(
  env: Record<string, string | undefined>,
  runId: string
): ResolvedTestEmails {
  const rawA = env.VERIFY_TEST_EMAIL_A?.trim();
  const rawB = env.VERIFY_TEST_EMAIL_B?.trim();
  const rawBase = env.VERIFY_TEST_EMAIL_BASE?.trim();

  if (rawA || rawB) {
    if (!rawA || !rawB) {
      throw new Error(
        "BLOCKED: Option A requires BOTH VERIFY_TEST_EMAIL_A and VERIFY_TEST_EMAIL_B to be set (or remove the partial setting and use VERIFY_TEST_EMAIL_BASE)."
      );
    }

    const parsedA = parseAndValidateTestEmail(rawA, "VERIFY_TEST_EMAIL_A");
    const parsedB = parseAndValidateTestEmail(rawB, "VERIFY_TEST_EMAIL_B");

    if (parsedA.normalized.toLowerCase() === parsedB.normalized.toLowerCase()) {
      throw new Error(
        "BLOCKED: VERIFY_TEST_EMAIL_A and VERIFY_TEST_EMAIL_B must be two distinct email addresses."
      );
    }

    return {
      mode: "explicit",
      emailA: parsedA.normalized,
      emailB: parsedB.normalized,
    };
  }

  if (rawBase) {
    const parsedBase = parseAndValidateTestEmail(rawBase, "VERIFY_TEST_EMAIL_BASE");
    const cleanRunId = runId.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 20) || "run";
    const sep = parsedBase.local.includes("+") ? "-" : "+";
    const localA = `${parsedBase.local}${sep}gambit-a-${cleanRunId}`;
    const localB = `${parsedBase.local}${sep}gambit-b-${cleanRunId}`;

    if (localA.length > 64 || localB.length > 64) {
      throw new Error(
        "BLOCKED: VERIFY_TEST_EMAIL_BASE local part is too long to append unique plus-address verification tags within 64 characters. Use Option A (VERIFY_TEST_EMAIL_A and VERIFY_TEST_EMAIL_B) instead."
      );
    }

    const emailA = `${localA}@${parsedBase.domain}`;
    const emailB = `${localB}@${parsedBase.domain}`;

    if (emailA.length > 254 || emailB.length > 254) {
      throw new Error(
        "BLOCKED: Generated alias from VERIFY_TEST_EMAIL_BASE exceeds 254 characters. Use Option A instead."
      );
    }

    return {
      mode: "plus-alias",
      emailA,
      emailB,
    };
  }

  throw new Error(
    "BLOCKED: Test email configuration is missing. Configure either Option A (VERIFY_TEST_EMAIL_A and VERIFY_TEST_EMAIL_B set to two distinct email addresses you control) or Option B (VERIFY_TEST_EMAIL_BASE set to an email whose mailbox supports plus addressing) in .env.local before running live verification."
  );
}

/**
 * Provisions a temporary, already-confirmed test user strictly via the Supabase Admin API.
 * Immediately invokes onUserCreated before validating confirmation fields so cleanup always tracks any created user.
 */
export async function provisionConfirmedTestUser(
  adminAuth: AdminAuthProvisionApi,
  params: {
    label: string;
    email: string;
    password: string;
    displayName: string;
    knownSecrets?: string[];
  },
  onUserCreated: (tracked: TrackedTestUser) => void
): Promise<ProvisionedUserResult> {
  const { label, email, password, displayName, knownSecrets = [] } = params;

  const res = await adminAuth.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      display_name: displayName,
    },
  });

  if (res.data.user?.id) {
    onUserCreated({ label, id: res.data.user.id });
  }

  if (res.error || !res.data.user) {
    const safeMsg = redactSecrets(res.error?.message || "No user returned", [
      ...knownSecrets,
      email,
      password,
    ]);
    throw new Error(`Admin provisioning failed for ${label}: ${safeMsg}`);
  }

  return {
    id: res.data.user.id,
    emailConfirmed: Boolean(res.data.user.email_confirmed_at),
  };
}

/**
 * Deletes every tracked test user via the Admin API, verifies user deletion succeeded,
 * and confirms ON DELETE CASCADE cleared all associated rows from all four application tables.
 */
export async function cleanupTestUsers(
  adminAuth: AdminAuthCleanupApi,
  countCascadeRows: CascadeRowCounter,
  trackedUsers: TrackedTestUser[],
  knownSecrets: string[] = []
): Promise<string[]> {
  const cleanupErrors: string[] = [];

  for (const { label, id } of trackedUsers) {
    const { error: deleteErr } = await adminAuth.deleteUser(id);
    if (deleteErr) {
      cleanupErrors.push(
        `Failed to delete ${label} (${id}): ${redactSecrets(deleteErr.message, knownSecrets)}`
      );
      continue;
    }

    const { data: verifyData, error: verifyErr } = await adminAuth.getUserById(id);
    const isNotFound =
      Boolean(verifyErr) &&
      (verifyErr?.status === 404 ||
        verifyErr?.code === "user_not_found" ||
        /not found/i.test(verifyErr?.message || ""));

    if (verifyData?.user || !isNotFound) {
      cleanupErrors.push(
        `Deletion verification failed for ${label} (${id}): ${
          verifyErr ? redactSecrets(verifyErr.message, knownSecrets) : "user still exists"
        }`
      );
      continue;
    }

    const cascadeChecks: Array<{ table: CascadeTableName; column: "id" | "user_id" }> = [
      { table: "profiles", column: "id" },
      { table: "chess_games", column: "user_id" },
      { table: "linked_profiles", column: "user_id" },
      { table: "import_jobs", column: "user_id" },
    ];

    for (const { table, column } of cascadeChecks) {
      const { count, error: countErr } = await countCascadeRows(table, column, id);
      if (countErr) {
        cleanupErrors.push(
          `Cascade verification failed on ${table} for ${label} (${id}): ${redactSecrets(
            countErr.message,
            knownSecrets
          )}`
        );
      } else if ((count ?? 0) > 0) {
        cleanupErrors.push(
          `Orphaned rows remain in ${table} for ${label} (${id}): count=${count}`
        );
      }
    }
  }

  return cleanupErrors;
}

/**
 * In-memory cookie jar matching Next.js RequestCookies / ResponseCookies semantics
 * and @supabase/ssr's getAll/setAll CookieMethodsServer contract (including chunked cookies).
 */
export class SsrCookieJar {
  private readonly cookies = new Map<string, string>();

  getAll(): { name: string; value: string }[] {
    return Array.from(this.cookies.entries()).map(([name, value]) => ({ name, value }));
  }

  setAll(
    cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>
  ): void {
    const now = Date.now();
    for (const { name, value, options } of cookiesToSet) {
      const expiresAt = options?.expires ? new Date(options.expires).getTime() : null;
      const shouldDelete =
        options?.maxAge === 0 ||
        (typeof options?.maxAge === "number" && options.maxAge <= 0) ||
        value === "" ||
        (expiresAt !== null && Number.isFinite(expiresAt) && expiresAt <= now);

      if (shouldDelete) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  toCookieMethods(): CookieMethodsServer {
    return {
      getAll: () => this.getAll(),
      setAll: (cookiesToSet) => {
        this.setAll(cookiesToSet);
      },
    };
  }

  getCookieNames(): string[] {
    return Array.from(this.cookies.keys());
  }

  /**
   * Serializes stored cookies into a standard HTTP Cookie header compatible with Next.js RequestCookies.
   */
  toCookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
      .join("; ");
  }

  /**
   * Parses HTTP Set-Cookie headers returned by Next.js / proxy session refresh into the jar.
   */
  applySetCookieHeaders(setCookieHeaders: string[]): void {
    const now = Date.now();
    for (const rawHeader of setCookieHeaders) {
      const segments = rawHeader.split(";").map((s) => s.trim());
      const nameVal = segments[0];
      if (!nameVal) continue;
      const eqIdx = nameVal.indexOf("=");
      if (eqIdx <= 0) continue;

      const name = nameVal.slice(0, eqIdx).trim();
      const rawValue = nameVal.slice(eqIdx + 1).trim();
      const decodedValue = safeDecodeCookieValue(rawValue);

      let shouldDelete = decodedValue === "";
      for (let i = 1; i < segments.length; i += 1) {
        const attr = segments[i];
        const attrEq = attr.indexOf("=");
        const attrName = (attrEq === -1 ? attr : attr.slice(0, attrEq)).trim().toLowerCase();
        const attrVal = attrEq === -1 ? "" : attr.slice(attrEq + 1).trim();

        if (attrName === "max-age") {
          const parsedMaxAge = Number(attrVal);
          if (Number.isFinite(parsedMaxAge) && parsedMaxAge <= 0) {
            shouldDelete = true;
          }
        } else if (attrName === "expires") {
          const parsedExpires = Date.parse(attrVal);
          if (Number.isFinite(parsedExpires) && parsedExpires <= now) {
            shouldDelete = true;
          }
        }
      }

      if (shouldDelete) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, decodedValue);
      }
    }
  }

  clear(): void {
    this.cookies.clear();
  }

  /**
   * Reconstructs an SsrCookieJar from an HTTP Cookie header string (mirroring Next.js RequestCookies).
   */
  static fromCookieHeader(cookieHeader: string): SsrCookieJar {
    const jar = new SsrCookieJar();
    if (!cookieHeader.trim()) return jar;

    for (const part of cookieHeader.split(";")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx <= 0) continue;
      const name = trimmed.slice(0, eqIdx).trim();
      const rawValue = trimmed.slice(eqIdx + 1).trim();
      jar.cookies.set(name, safeDecodeCookieValue(rawValue));
    }

    return jar;
  }
}
