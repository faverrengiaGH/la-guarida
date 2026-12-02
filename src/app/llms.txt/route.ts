import { NextResponse } from "next/server";
import { getStorefrontCatalogData } from "@/lib/db";
import { buildLlmsTxtContent } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const { products, categories, showPrices } = await getStorefrontCatalogData();
  const body = buildLlmsTxtContent(products, categories, showPrices);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      "X-Robots-Tag": "all",
    },
  });
}
