import { NextRequest, NextResponse } from "next/server";
import { withAdminAuth } from "@/lib/admin-auth";
import {
  createOrUpdateProductInDb,
  deleteProductFromDb,
  getStorefrontCatalogData,
  applyBulkPriceAdjustmentInDb,
  applyBulkBrandPromotionInDb,
} from "@/lib/db";

async function readJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new Error("JSON inválido.");
  }
}

export async function GET() {
  return withAdminAuth(
    "No se pudo obtener el catálogo.",
    async () => {
      const data = await getStorefrontCatalogData();
      return NextResponse.json(data);
    },
    { isMutation: false }
  );
}

export async function POST(req: NextRequest) {
  return withAdminAuth(
    "Error al guardar el producto en la base de datos.",
    async () => {
      const product = await createOrUpdateProductInDb(await readJsonBody(req));
      return NextResponse.json({ ok: true, product }, { status: 201 });
    }
  );
}

export async function DELETE(req: NextRequest) {
  return withAdminAuth("No se pudo eliminar el producto.", async () => {
    await deleteProductFromDb(req.nextUrl.searchParams.get("id") ?? "");
    return NextResponse.json({ ok: true });
  });
}

export async function PATCH(req: NextRequest) {
  return withAdminAuth(
    "No se pudo aplicar el ajuste masivo de precios.",
    async () => {
      const result = await applyBulkPriceAdjustmentInDb(await readJsonBody(req));
      return NextResponse.json({ ok: true, ...result });
    }
  );
}

export async function PUT(req: NextRequest) {
  return withAdminAuth(
    "No se pudo aplicar la promoción por marca.",
    async () => {
      const result = await applyBulkBrandPromotionInDb(await readJsonBody(req));
      return NextResponse.json({ ok: true, ...result });
    }
  );
}
