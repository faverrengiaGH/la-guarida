import { NextRequest, NextResponse } from "next/server";
import { withAdminAuth } from "@/lib/admin-auth";
import {
  deleteOrderFromDb,
  getOrdersFromDb,
  updateOrderStatusInDb,
} from "@/lib/db";

export async function GET() {
  return withAdminAuth(
    "No se pudo obtener el registro de pedidos.",
    async () => {
      const orders = await getOrdersFromDb();
      return NextResponse.json({ ok: true, orders });
    },
    { isMutation: false }
  );
}

export async function PATCH(req: NextRequest) {
  return withAdminAuth("No se pudo actualizar el estado del pedido.", async () => {
    let body: { id?: unknown; status?: unknown };
    try {
      body = (await req.json()) as { id?: unknown; status?: unknown };
    } catch {
      throw new Error("JSON inválido.");
    }
    const orders = await updateOrderStatusInDb(body.id, body.status);
    return NextResponse.json({ ok: true, orders });
  });
}

export async function DELETE(req: NextRequest) {
  return withAdminAuth("No se pudo eliminar el pedido.", async () => {
    const id = req.nextUrl.searchParams.get("id") ?? "";
    const orders = await deleteOrderFromDb(id);
    return NextResponse.json({ ok: true, orders });
  });
}
