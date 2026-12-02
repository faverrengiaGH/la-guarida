import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  clearLoginAttempts,
  verifyAdminPasswordConstantTime,
  createAdminSessionToken,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-client";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const wantsDemoLogin =
    SITE_CONFIG.isDemoMode &&
    Boolean((body as { demo?: unknown })?.demo === true);

  if (!wantsDemoLogin) {
    const rateLimit = checkLoginRateLimit(clientIp);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: `Demasiados intentos fallidos. Esperá ${rateLimit.retryAfterSeconds} segundos antes de volver a intentar.`,
        },
        { status: 429 }
      );
    }

    const password =
      typeof (body as { password?: unknown })?.password === "string"
        ? (body as { password: string }).password
        : "";

    const isValid = verifyAdminPasswordConstantTime(password);
    if (!isValid) {
      recordFailedLoginAttempt(clientIp);
      return NextResponse.json(
        { error: "Contraseña de administrador incorrecta." },
        { status: 401 }
      );
    }

    clearLoginAttempts(clientIp);
  }

  const { token, expiresAt } = createAdminSessionToken();

  const res = NextResponse.json({ ok: true, expiresAt });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
