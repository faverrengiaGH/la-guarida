import { NextRequest, NextResponse } from "next/server";
import { withAdminAuth } from "@/lib/admin-auth";
import { setShowPricesInDb } from "@/lib/db";

export async function PATCH(req: NextRequest) {
  return withAdminAuth("Solicitud inválida.", async () => {
    let body: { showPrices?: unknown };
    try {
      body = (await req.json()) as { showPrices?: unknown };
    } catch {
      throw new Error("Solicitud inválida.");
    }
    const showPrices = await setShowPricesInDb(Boolean(body?.showPrices));
    return NextResponse.json({ ok: true, showPrices });
  });
}
