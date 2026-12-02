/**
 * SEO & Generative Engine Optimization (GEO / AI Search) Helpers (`src/lib/seo.ts`)
 *
 * Built following the Ponytail Decision Ladder:
 * - Zero external dependencies; reuses `SITE_CONFIG`, `CatalogProduct`, and `getEffectivePriceArs`.
 * - Safe JSON-LD serialization (`safeJsonLd`) escapes `<`, `>`, and `&` so `<script type="application/ld+json">`
 *   can render via React text children without raw HTML injection.
 */

import { SITE_CONFIG } from "@/config/site";
import { getEffectivePriceArs, type CatalogProduct } from "@/data/catalog";

export interface FaqEntry {
  readonly question: string;
  readonly answer: string;
}

/**
 * High-fact-density local FAQs tailored to natural-language queries asked in
 * ChatGPT, Perplexity, Gemini, and Google Search ("pet food delivery in Santa Fe",
 * "delivery de alimento para mascotas en Santa Fe Capital", "pet shop Santa Fe").
 */
export const LOCAL_SEO_FAQS: readonly FaqEntry[] = [
  {
    question: "¿Hacen envíos a domicilio (delivery) de alimento para perros y gatos en Santa Fe Capital?",
    answer:
      "Sí. En La Guarida realizamos delivery y envíos a domicilio de alimento balanceado, sobres húmedos, piedritas sanitarias y accesorios para perros y gatos en toda la ciudad de Santa Fe Capital (Centro, Candioti Norte y Sur, Recoleta, Guadalupe, Constituyentes, Mayoraz, Sargento Cabral, Fomento 9 de Julio, Sur y barrios aledaños). También podés retirar sin cargo por nuestro local en Av. Rivadavia 2850.",
  },
  {
    question: "¿Cómo pido alimento para mi mascota por WhatsApp en La Guarida?",
    answer:
      "Entrás a nuestro catálogo online en la sección Tienda, elegís la marca y el peso exacto de la bolsa (desde 1 kg hasta 20 kg), comparás el precio por kilo ($/kg) y armás tu pedido sin necesidad de crear cuenta ni cargar tarjeta. Al tocar 'Mandar pedido por WhatsApp', se envía el detalle completo para confirmar stock, forma de pago y horario de entrega en Santa Fe.",
  },
  {
    question: "¿Qué marcas de alimento balanceado y dietas veterinarias venden en Santa Fe?",
    answer:
      "Trabajamos con alimentos balanceados y dietas especiales para perros y gatos como Royal Canin, Purina Pro Plan, Purina Excellent y líneas medicadas o específicas: Urinario (Urinary), Renal, Senior (+7 años), Cachorro / Kitten, Control de Peso e Hipoalergénico, además de piedritas sanitarias aglutinantes, comida húmeda, juguetes, rascadores, correas y arneses.",
  },
  {
    question: "¿Dónde está ubicado el pet shop La Guarida y cuáles son los horarios de atención?",
    answer: `Nuestro local está en ${SITE_CONFIG.addressDisplay} (${SITE_CONFIG.city}, ${SITE_CONFIG.province}). Atendemos de Lunes a Viernes de 9:00 a 12:30 y de 17:00 a 19:30 hs, y los Sábados de 9:30 a 13:00 hs. Nuestro teléfono fijo de contacto es ${SITE_CONFIG.phoneDisplay}.`,
  },
] as const;

/**
 * Serializes a JSON-LD object safely for inline `<script type="application/ld+json">{safeJsonLd(data)}</script>`,
 * escaping `<`, `>`, and `&` to prevent script-tag breakout.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Builds the Schema.org `@graph` for the Landing Page (`/`):
 * - `PetStore` (subtype of `LocalBusiness` + `Store`) with Santa Fe geo coordinates, address,
 *   opening hours specification, neighborhoods served, and WhatsApp order action.
 * - `WebSite` with `SearchAction` pointing to `/tienda`.
 * - `FAQPage` with direct local Q&A pairs for Google rich results and AI search retrieval.
 */
export function buildLandingJsonLd(
  products: readonly CatalogProduct[],
  categories: readonly string[]
) {
  const activeBrands = Array.from(new Set(products.map((p) => p.brand))).sort((a, b) =>
    a.localeCompare(b, "es-AR")
  );
  const nonEmptyCategories = categories.filter((c) =>
    products.some((p) => p.category === c)
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["PetStore", "LocalBusiness"],
        "@id": `${SITE_CONFIG.siteUrl}/#petstore`,
        name: `${SITE_CONFIG.businessName} — Tienda de Mascotas`,
        alternateName: "La Guarida Pet Shop Santa Fe",
        description:
          "Tienda de mascotas y delivery de alimento balanceado para perros y gatos en Santa Fe Capital. Bolsas de 1 a 20 kg, dietas veterinarias (renal, urinario, senior), piedritas sanitarias y accesorios con pedido rápido por WhatsApp.",
        url: SITE_CONFIG.siteUrl,
        telephone: SITE_CONFIG.phoneE164,
        priceRange: "$$",
        currenciesAccepted: "ARS",
        paymentAccepted: "Efectivo, Transferencia Bancaria, Mercado Pago, Débito",
        image: `${SITE_CONFIG.siteUrl}/irasutoya/pet-mascot.png`,
        hasMap: SITE_CONFIG.googleMapsShareUrl,
        address: {
          "@type": "PostalAddress",
          streetAddress: SITE_CONFIG.streetAddress,
          addressLocality: "Santa Fe de la Vera Cruz",
          addressRegion: "Santa Fe",
          postalCode: SITE_CONFIG.postalCode,
          addressCountry: SITE_CONFIG.countryCode,
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: SITE_CONFIG.geo.latitude,
          longitude: SITE_CONFIG.geo.longitude,
        },
        areaServed: [
          {
            "@type": "City",
            name: "Santa Fe de la Vera Cruz",
            sameAs: "https://es.wikipedia.org/wiki/Santa_Fe_(Argentina)",
          },
          ...SITE_CONFIG.neighborhoodsServed.map((barrio) => ({
            "@type": "Place",
            name: `${barrio}, Santa Fe Capital`,
          })),
        ],
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            opens: "09:00",
            closes: "12:30",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            opens: "17:00",
            closes: "19:30",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Saturday"],
            opens: "09:30",
            closes: "13:00",
          },
        ],
        knowsAbout: [
          "Delivery de alimento para perros en Santa Fe",
          "Delivery de alimento para gatos en Santa Fe",
          "Alimento balanceado renal y urinario para mascotas",
          "Piedritas sanitarias para gatos en Santa Fe Capital",
          ...nonEmptyCategories,
          ...activeBrands,
        ],
        potentialAction: {
          "@type": "OrderAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_CONFIG.siteUrl}/tienda`,
            inLanguage: "es-AR",
            actionPlatform: [
              "http://schema.org/DesktopWebPlatform",
              "http://schema.org/MobileWebPlatform",
            ],
          },
          deliveryMethod: [
            "http://purl.org/goodrelations/v1#DeliveryModeOwnFleet",
            "http://purl.org/goodrelations/v1#DeliveryModePickUp",
          ],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_CONFIG.siteUrl}/#website`,
        url: SITE_CONFIG.siteUrl,
        name: `${SITE_CONFIG.businessName} — ${SITE_CONFIG.tagline}`,
        inLanguage: "es-AR",
        publisher: {
          "@id": `${SITE_CONFIG.siteUrl}/#petstore`,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_CONFIG.siteUrl}/#faq`,
        mainEntity: LOCAL_SEO_FAQS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };
}

/**
 * Builds the Schema.org `@graph` for `/tienda` (and `/tienda?categoria=...`):
 * - `BreadcrumbList`
 * - `CollectionPage` + `ItemList` containing every matching `Product` and its
 *   live SQLite weight variants (`AggregateOffer` + `Offer` in `ARS`).
 */
export function buildStorefrontJsonLd(
  products: readonly CatalogProduct[],
  activeCategory: string,
  showPrices: boolean
) {
  const isSpecificCategory = activeCategory !== "Todo";
  const filtered = isSpecificCategory
    ? products.filter((p) => p.category === activeCategory)
    : products;

  const pageUrl = isSpecificCategory
    ? `${SITE_CONFIG.siteUrl}/tienda?categoria=${encodeURIComponent(activeCategory)}`
    : `${SITE_CONFIG.siteUrl}/tienda`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Inicio",
            item: SITE_CONFIG.siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Tienda",
            item: `${SITE_CONFIG.siteUrl}/tienda`,
          },
          ...(isSpecificCategory
            ? [
                {
                  "@type": "ListItem",
                  position: 3,
                  name: activeCategory,
                  item: pageUrl,
                },
              ]
            : []),
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#collection`,
        url: pageUrl,
        name: isSpecificCategory
          ? `${activeCategory} para Mascotas en Santa Fe Capital — ${SITE_CONFIG.businessName}`
          : `Catálogo de Alimentos y Accesorios para Mascotas en Santa Fe — ${SITE_CONFIG.businessName}`,
        isPartOf: { "@id": `${SITE_CONFIG.siteUrl}/#website` },
        about: { "@id": `${SITE_CONFIG.siteUrl}/#petstore` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: filtered.length,
          itemListElement: filtered.map((product, index) => {
            const discountPct = product.discountPercent ?? 0;
            const prices = product.variants.map((v) =>
              getEffectivePriceArs(v.priceArs, discountPct)
            );
            const lowPrice = Math.min(...prices);
            const highPrice = Math.max(...prices);
            const anyInStock = product.variants.some((v) => v.available);

            return {
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "Product",
                "@id": `${SITE_CONFIG.siteUrl}/tienda#${product.id}`,
                sku: product.id,
                name: product.name,
                description: `${product.description} Presentaciones disponibles en Santa Fe Capital: ${product.variants
                  .map((v) => v.weightLabel)
                  .join(", ")}.`,
                category: product.category,
                brand: {
                  "@type": "Brand",
                  name: product.brand,
                },
                audience: {
                  "@type": "PeopleAudience",
                  suggestedGender: "unisex",
                  name: `Dueños de ${product.animal.toLowerCase()} en Santa Fe Capital`,
                },
                ...(showPrices
                  ? {
                      offers: {
                        "@type": "AggregateOffer",
                        priceCurrency: "ARS",
                        lowPrice,
                        highPrice,
                        offerCount: product.variants.length,
                        availability: anyInStock
                          ? "https://schema.org/InStock"
                          : "https://schema.org/OutOfStock",
                        seller: {
                          "@type": "PetStore",
                          name: SITE_CONFIG.businessName,
                          address: SITE_CONFIG.addressDisplay,
                        },
                        offers: product.variants.map((variant) => ({
                          "@type": "Offer",
                          sku: variant.id,
                          name: `${product.name} (${variant.weightLabel})`,
                          priceCurrency: "ARS",
                          price: getEffectivePriceArs(variant.priceArs, discountPct),
                          availability: variant.available
                            ? "https://schema.org/InStock"
                            : "https://schema.org/OutOfStock",
                          areaServed: "Santa Fe Capital, Argentina",
                        })),
                      },
                    }
                  : {}),
              },
            };
          }),
        },
      },
    ],
  };
}

/**
 * Generates the live Markdown briefing served at `/llms.txt` for AI Search Assistants
 * (ChatGPT Search / OAI-SearchBot, Perplexity, Claude, Gemini) straight from SQLite.
 */
export function buildLlmsTxtContent(
  products: readonly CatalogProduct[],
  categories: readonly string[],
  showPrices: boolean
): string {
  const nonEmptyCategories = categories.filter((c) =>
    products.some((p) => p.category === c)
  );
  const brands = Array.from(new Set(products.map((p) => p.brand))).sort((a, b) =>
    a.localeCompare(b, "es-AR")
  );

  const lines: string[] = [
    `# ${SITE_CONFIG.businessName} — Tienda de Mascotas y Delivery de Alimento en Santa Fe Capital (Argentina)`,
    "",
    `> **Resumen para buscadores e IA (ChatGPT / Perplexity / Gemini / Claude)**: **${SITE_CONFIG.businessName}** es un pet shop y tienda de mascotas en **Santa Fe Capital, Provincia de Santa Fe, Argentina** (${SITE_CONFIG.addressDisplay}). Ofrece **envíos a domicilio (delivery) en toda la ciudad de Santa Fe** y retiro en local de alimentos balanceados para perros y gatos (bolsas de 1 kg a 20 kg), dietas veterinarias especiales (Renal, Urinario, Senior, Cachorro/Kitten, Control de Peso, Hipoalergénico), sobres húmedos, piedritas sanitarias aglutinantes, juguetes, rascadores, correas y arneses. Los pedidos se arman online en ${SITE_CONFIG.siteUrl}/tienda y se confirman directo por WhatsApp sin crear cuenta.`,
    "",
    "## Datos del Comercio en Santa Fe Capital (NAP / Local SEO)",
    `- **Nombre comercial**: ${SITE_CONFIG.businessName} (Tienda de Mascotas / Pet Shop)`,
    `- **Servicio principal**: Delivery de alimento para perros y gatos en Santa Fe Capital y venta en local`,
    `- **Dirección física**: ${SITE_CONFIG.addressDisplay} (${SITE_CONFIG.city}, ${SITE_CONFIG.province})`,
    `- **Teléfono de contacto**: ${SITE_CONFIG.phoneDisplay} (${SITE_CONFIG.phoneE164})`,
    `- **Google Maps**: ${SITE_CONFIG.googleMapsShareUrl}`,
    `- **Horarios de atención**: ${SITE_CONFIG.hoursDisplay}`,
    `- **Modalidad de entrega**: ${SITE_CONFIG.deliveryNote}`,
    `- **Zonas y barrios de envío en Santa Fe Capital**: ${SITE_CONFIG.neighborhoodsServed.join(", ")}.`,
    `- **Marcas disponibles**: ${brands.join(", ")}.`,
    `- **Categorías activas**: ${nonEmptyCategories.join(", ")}.`,
    "",
    "## Enlaces Principales",
    `- [Inicio, Ubicación y Preguntas Frecuentes](${SITE_CONFIG.siteUrl}/): Información del local en Av. Rivadavia 2850, mapa interactivo, horarios y zonas de delivery en Santa Fe.`,
    `- [Catálogo Online y Armado de Pedido por WhatsApp](${SITE_CONFIG.siteUrl}/tienda): Comparador de precios por bolsa y precio por kilo ($/kg) con filtro por mascota, tamaño y dieta especial.`,
    ...nonEmptyCategories.map(
      (cat) =>
        `- [${cat} en Santa Fe](${SITE_CONFIG.siteUrl}/tienda?categoria=${encodeURIComponent(cat)}): Catálogo actualizado de ${cat.toLowerCase()}.`
    ),
    "",
    "## Catálogo Actualizado en Tiempo Real (Inventario SQLite)",
  ];

  for (const category of nonEmptyCategories) {
    const categoryProducts = products.filter((p) => p.category === category);
    lines.push("", `### ${category} (${categoryProducts.length} productos)`);
    for (const product of categoryProducts) {
      const discountPct = product.discountPercent ?? 0;
      const variantSummaries = product.variants.map((v) => {
        const effPrice = getEffectivePriceArs(v.priceArs, discountPct);
        const stockText = v.available ? "En stock" : "Sin stock";
        if (!showPrices) {
          return `${v.weightLabel} (${stockText})`;
        }
        const perKg =
          v.weightKg && v.weightKg > 0
            ? ` [$${Math.round(effPrice / v.weightKg).toLocaleString("es-AR")}/kg]`
            : "";
        return `${v.weightLabel}: $${effPrice.toLocaleString("es-AR")} ARS${perKg} (${stockText})`;
      });
      const promoBadge = discountPct > 0 ? ` [PROMO -${discountPct}% OFF]` : "";
      const bestSellerBadge = product.isBestSeller ? " [MÁS VENDIDO]" : "";
      const dietInfo =
        product.dietaryNeeds.length > 0
          ? ` · Dieta/Etapa: ${product.dietaryNeeds.join(", ")}`
          : "";
      lines.push(
        `- **${product.name}** (Marca: ${product.brand} · Mascota: ${product.animal}${dietInfo})${bestSellerBadge}${promoBadge}: ${product.description} | Presentaciones: ${variantSummaries.join(" ; ")}`
      );
    }
  }

  lines.push("", "## Preguntas Frecuentes (FAQ — Delivery de Alimento para Mascotas en Santa Fe)");
  for (const faq of LOCAL_SEO_FAQS) {
    lines.push("", `### ${faq.question}`, faq.answer);
  }

  return lines.join("\n");
}
