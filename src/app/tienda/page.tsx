import type { Metadata } from "next";
import { Storefront } from "@/components/Storefront";
import { SITE_CONFIG } from "@/config/site";
import type { ProductCategory } from "@/data/catalog";
import { getStorefrontCatalogData } from "@/lib/db";
import { buildStorefrontJsonLd, safeJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

async function resolveTiendaState(searchParams: Promise<{ categoria?: string }>) {
  const [{ categoria }, data] = await Promise.all([
    searchParams,
    getStorefrontCatalogData(),
  ]);
  const rawCategory = (categoria ?? "").trim();
  const isSpecific =
    rawCategory.length > 0 &&
    data.categories.includes(rawCategory) &&
    data.products.some((p) => p.category === rawCategory);

  const validCategory: ProductCategory | "Todo" = isSpecific
    ? rawCategory
    : "Todo";

  return { ...data, isSpecific, validCategory };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}): Promise<Metadata> {
  const { products, isSpecific, validCategory } =
    await resolveTiendaState(searchParams);

  const title = isSpecific
    ? `${validCategory} para Perros y Gatos en Santa Fe Capital — Delivery`
    : "Catálogo Online y Delivery de Alimento para Mascotas en Santa Fe";

  const description = isSpecific
    ? `Comprá ${validCategory.toLowerCase()} para tu mascota en Santa Fe Capital con envío a domicilio o retiro en ${SITE_CONFIG.streetAddress}. Compará tamaños, precios y pedí directo por WhatsApp en La Guarida.`
    : `Catálogo actualizado con ${products.length} productos para perros y gatos en Santa Fe Capital: bolsas de alimento balanceado de 1 a 20 kg (precio por kilo), dietas renales y urinarias, piedritas sanitarias y accesorios con delivery por WhatsApp.`;

  const canonicalPath = isSpecific
    ? `/tienda?categoria=${encodeURIComponent(validCategory)}`
    : "/tienda";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.businessName}`,
      description,
      url: `${SITE_CONFIG.siteUrl}${canonicalPath}`,
      type: "website",
      locale: "es_AR",
    },
  };
}

export default async function TiendaPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { products, categories, showPrices, validCategory } =
    await resolveTiendaState(searchParams);

  const storefrontJsonLd = buildStorefrontJsonLd(
    products,
    validCategory,
    showPrices
  );

  return (
    <>
      <script type="application/ld+json">
        {safeJsonLd(storefrontJsonLd)}
      </script>
      <Storefront
        initialCategory={validCategory}
        catalogProducts={products}
        categories={categories}
        showPrices={showPrices}
      />
    </>
  );
}
