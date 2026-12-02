import { NextRequest, NextResponse } from "next/server";
import { withAdminAuth } from "@/lib/admin-auth";
import { createCategoryInDb, deleteCategoryFromDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  return withAdminAuth("No se pudo crear la categoría.", async () => {
    let body: { name?: unknown };
    try {
      body = (await req.json()) as { name?: unknown };
    } catch {
      throw new Error("JSON inválido.");
    }
    const categories = await createCategoryInDb(body.name);
    return NextResponse.json({ ok: true, categories }, { status: 201 });
  });
}

export async function DELETE(req: NextRequest) {
  return withAdminAuth("No se pudo eliminar la categoría.", async () => {
    const name = req.nextUrl.searchParams.get("name") ?? "";
    const deleteProducts = req.nextUrl.searchParams.get("deleteProducts") === "true";
    const result = await deleteCategoryFromDb(name, deleteProducts);
    return NextResponse.json({ ok: true, ...result });
  });
}
