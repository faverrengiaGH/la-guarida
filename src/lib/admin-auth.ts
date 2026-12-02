/**
 * OWASP ASVS 5.0 Cryptographic Admin Authentication & Rate Limiting (`src/lib/admin-auth.ts`)
 *
 * Security Guarantees:
 * 1. Never exposes admin credentials or secrets to client JavaScript.
 * 2. Uses `crypto.scryptSync` + `crypto.timingSafeEqual` to prevent timing side-channel attacks.
 * 3. Protects `/api/admin/auth` with an in-memory brute-force rate limiter (5 attempts / 10 min).
 * 4. Issues an HMAC-SHA256 signed `HttpOnly; SameSite=Strict` session cookie (`lg_admin_session`)
 *    that is verified on the server before `/admin` renders or any `/api/admin/*` route executes.
 */

import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "lg_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

// Brute-force rate limiter store: Map<clientIdentifier, { count: number; resetAt: number }>
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

let warnedDefaultSecrets = false;

function warnIfProductionDefaults(): void {
  if (
    process.env.NODE_ENV === "production" &&
    !warnedDefaultSecrets &&
    (!process.env.ADMIN_PASSWORD?.trim() || !process.env.ADMIN_SESSION_SECRET?.trim())
  ) {
    warnedDefaultSecrets = true;
    console.warn(
      "[SECURITY WARNING] ADMIN_PASSWORD or ADMIN_SESSION_SECRET is not set in production environment variables."
    );
  }
}

function getAdminPassword(): string | null {
  warnIfProductionDefaults();
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (configured) return configured;
  // Fail closed in production so the public repository's dev fallback is never accepted online
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return "LaGuarida2026!";
}

function getSessionSecret(): string {
  warnIfProductionDefaults();
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    "la-guarida-santa-fe-hmac-secret-key-2026-x9f195b"
  );
}

/**
 * Checks and records brute-force login attempts per client IP.
 */
export function checkLoginRateLimit(clientKey: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = loginAttempts.get(clientKey);

  if (!entry || now > entry.resetAt) {
    loginAttempts.set(clientKey, { count: 0, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLoginAttempt(clientKey: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginAttempts(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

/**
 * Constant-time password verification using `crypto.scryptSync` and `crypto.timingSafeEqual`.
 */
export function verifyAdminPasswordConstantTime(candidatePassword: string): boolean {
  if (typeof candidatePassword !== "string" || candidatePassword.length === 0 || candidatePassword.length > 128) {
    return false;
  }
  const expectedPassword = getAdminPassword();
  if (!expectedPassword) {
    return false;
  }
  const salt = "la-guarida-admin-salt-v1";
  const candidateHash = crypto.scryptSync(candidatePassword, salt, 32);
  const expectedHash = crypto.scryptSync(expectedPassword, salt, 32);
  return crypto.timingSafeEqual(candidateHash, expectedHash);
}

/**
 * Creates an HMAC-SHA256 signed session token: `<issuedAt>.<expiresAt>.<nonce>.<signatureHex>`
 */
export function createAdminSessionToken(): { token: string; expiresAt: number } {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${issuedAt}.${expiresAt}.${nonce}`;
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");

  return {
    token: `${payload}.${signature}`,
    expiresAt,
  };
}

/**
 * Verifies an HMAC-SHA256 signed session token in constant time and checks expiration.
 */
export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;

  const [issuedAtStr, expiresAtStr, nonce, providedSigHex] = parts;
  if (!issuedAtStr || !expiresAtStr || !nonce || !providedSigHex) return false;

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const payload = `${issuedAtStr}.${expiresAtStr}.${nonce}`;
  const expectedSigHex = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");

  if (providedSigHex.length !== expectedSigHex.length) return false;

  try {
    const a = Buffer.from(providedSigHex, "hex");
    const b = Buffer.from(expectedSigHex, "hex");
    if (a.length !== b.length || a.length === 0) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Server-side helper to check if the current request carries a valid signed `HttpOnly` admin cookie.
 */
export async function isServerAdminAuthenticated(): Promise<boolean> {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME);
  return verifyAdminSessionToken(sessionCookie?.value);
}

/**
 * Shared guard & error boundary for `/api/admin/*` routes.
 * Enforces signed HttpOnly session cookie auth and formats Zod / Error responses consistently.
 */
export async function withAdminAuth(
  fallbackError: string,
  handler: () => Promise<Response>,
  options?: { isMutation?: boolean }
): Promise<Response> {
  if (!(await isServerAdminAuthenticated())) {
    return Response.json(
      { error: "No autorizado. Iniciá sesión como administrador." },
      { status: 401 }
    );
  }
  if (options?.isMutation !== false && process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return Response.json(
      {
        error:
          "Modo Demo de Portafolio: las escrituras en el servidor están deshabilitadas para proteger el catálogo público.",
      },
      { status: 403 }
    );
  }
  try {
    return await handler();
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "issues" in err &&
      Array.isArray((err as { issues: Array<{ message?: string }> }).issues)
    ) {
      const firstMsg = (err as { issues: Array<{ message?: string }> }).issues[0]?.message;
      return Response.json({ error: firstMsg || fallbackError }, { status: 400 });
    }
    return Response.json(
      { error: err instanceof Error ? err.message : fallbackError },
      { status: 400 }
    );
  }
}
