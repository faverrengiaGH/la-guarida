import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import { createOrderInDb, CreateOrderInputSchema } from "@/lib/db";

// Lightweight per-IP rate limiter for public order capture (max 15 orders per 10 min)
const orderRateMap = new Map<string, { count: number; resetAt: number }>();
const MAX_ORDERS_PER_WINDOW = 15;
const ORDER_WINDOW_MS = 10 * 60 * 1000;

function checkOrderRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = orderRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    orderRateMap.set(ip, { count: 1, resetAt: now + ORDER_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ORDERS_PER_WINDOW) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-client";

  if (!checkOrderRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "Demasiados pedidos enviados recientemente." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  try {
    if (SITE_CONFIG.isDemoMode) {
      CreateOrderInputSchema.parse(body);
      return NextResponse.json(
        { ok: true, demo: true, orderId: "demo-order" },
        { status: 201 }
      );
    }
    const order = await createOrderInDb(body);
    return NextResponse.json({ ok: true, orderId: order.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo registrar el pedido.",
      },
      { status: 400 }
    );
  }
}
