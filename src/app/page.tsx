import React from "react";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { getStorefrontCatalogData } from "@/lib/db";
import { LaGuaridaLogo } from "@/components/LaGuaridaLogo";
import { buildLandingJsonLd, LOCAL_SEO_FAQS, safeJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const { products, categories } = await getStorefrontCatalogData();
  const landingJsonLd = buildLandingJsonLd(products, categories);

  const FEATURED_CATEGORIES = [
    {
      title: "Alimentos Balanceados",
      categoryParam: "Alimentos",
      desc: "Bolsas de 1 a 20 kg para perro y gato, incluyendo líneas Renal, Urinario y Senior.",
      img: "/irasutoya/dog-food.png",
      count: products.filter((p) => p.category === "Alimentos").length,
    },
    {
      title: "Húmedos y Sobres",
      categoryParam: "Húmedos",
      desc: "Sobres y packs húmedos para sumar a su comida de todos los días.",
      img: "/irasutoya/wet-food.png",
      count: products.filter((p) => p.category === "Húmedos").length,
    },
    {
      title: "Piedritas Sanitarias",
      categoryParam: "Piedritas",
      desc: "Bentonita aglutinante y piedritas sanitarias en bolsas de 4 y 10 kg.",
      img: "/irasutoya/cat-litter.png",
      count: products.filter((p) => p.category === "Piedritas").length,
    },
    {
      title: "Correas y Arneses",
      categoryParam: "Correas y Arneses",
      desc: "Correas, collares y pecheras acolchadas en varios talles.",
      img: "/irasutoya/dog-leash.png",
      count: products.filter((p) => p.category === "Correas y Arneses").length,
    },
  ].filter((item) => item.count > 0);
  return (
    <div className="min-h-dvh flex flex-col text-[#26211D]">
      <script type="application/ld+json">
        {safeJsonLd(landingJsonLd)}
      </script>
      {/* Responsive Sticky Header Bar with 3-Color Brand Ribbon */}
      <header className="sticky top-0 z-20 bg-[#FCFBF8]/95 backdrop-blur-sm border-b border-[#D8D0C1]">
        <div aria-hidden="true" className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#9F195B]" />
          <div className="flex-1 bg-[#528E88]" />
          <div className="flex-1 bg-[#E6B84D]" />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <LaGuaridaLogo />

          <nav aria-label="Navegación principal" className="flex items-center gap-2 sm:gap-3">
            <a
              href="#ubicacion"
              className="hidden sm:inline-block text-sm font-semibold text-[#285854] hover:text-[#26211D] px-2 py-1.5 transition-colors"
            >
              Ubicación y horarios
            </a>
            {SITE_CONFIG.isDemoMode && (
              <Link
                href="/admin"
                className="px-3.5 py-2 rounded-[6px] border border-[#528E88] bg-[#E4EFEF]/70 text-sm font-bold text-[#285854] hover:bg-[#E4EFEF] transition-colors inline-flex items-center"
              >
                Demo Admin
              </Link>
            )}
            <Link
              href="/tienda"
              className="btn-primary px-4 sm:px-5 py-2 text-sm inline-flex items-center"
            >
              Abrir tienda
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12 sm:space-y-16 scroll-mt-20"
      >
        {/* Hero Section */}
        <section
          aria-labelledby="hero-heading"
          className="bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-6 sm:p-8 md:p-10"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
            {/* Left Copy & Primary CTA */}
            <div className="md:col-span-7 space-y-5">
              <h1
                id="hero-heading"
                className="font-display text-2xl sm:text-4xl font-bold text-[#26211D] leading-tight"
              >
                Alimento y accesorios para tu mascota, pedidos por WhatsApp
              </h1>

              <p className="text-sm sm:text-base text-[#635A52] leading-relaxed max-w-xl">
                Elegí la marca y el tamaño de bolsa que buscás. Armás tu lista en la web y nos mandás el mensaje directo para coordinar el envío en Santa Fe o retirar por el local.
              </p>

              {/* Mobile-First CTA Stack */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href="/tienda"
                  className="btn-primary px-6 py-3 text-sm sm:text-base text-center"
                >
                  Ver catálogo
                </Link>
                <a
                  href="#ubicacion"
                  className="px-5 py-3 rounded-[6px] border border-[#528E88] bg-[#E4EFEF]/70 text-[#285854] font-bold text-sm text-center hover:bg-[#E4EFEF] transition-colors"
                >
                  Dónde estamos
                </a>
              </div>
            </div>

            {/* Right Irasutoya Illustration (Sits directly on surface without nested box) */}
            <div className="md:col-span-5 flex flex-col items-center justify-center p-2">
              <img
                src="/irasutoya/pet-mascot.png"
                alt="Perro y gato — Ilustración de Irasutoya"
                width={224}
                height={176}
                className="w-44 h-36 sm:w-56 sm:h-44 object-contain select-none"
              />
              <p className="text-sm font-medium text-[#635A52] mt-3 text-center">
                {SITE_CONFIG.streetAddress}, Santa Fe · Envíos a domicilio
              </p>
            </div>
          </div>
        </section>

        {/* Quick Category Preview Grid */}
        <section aria-labelledby="categories-heading" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3.5 border-b border-[#D8D0C1]">
            <h2
              id="categories-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#26211D]"
            >
              Categorías
            </h2>
            <Link
              href="/tienda"
              className="text-sm font-bold text-[#285854] hover:underline underline-offset-4"
            >
              Ver todo el catálogo ({products.length})
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 items-stretch">
            {FEATURED_CATEGORIES.map((item) => (
              <Link
                key={item.title}
                href={`/tienda?categoria=${encodeURIComponent(item.categoryParam)}`}
                className="group h-full bg-[#FCFBF8] border border-[#D8D0C1] hover:border-[#528E88] rounded-[10px] p-5 sm:p-6 flex flex-row sm:flex-col items-center sm:items-stretch gap-4 sm:gap-5 transition-colors"
              >
                <div className="w-20 h-20 sm:w-full sm:h-28 flex items-center justify-center shrink-0">
                  <img
                    src={item.img}
                    alt={item.title}
                    width={96}
                    height={96}
                    loading="lazy"
                    className="w-16 h-16 sm:w-24 sm:h-24 object-contain group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#26211D] group-hover:text-[#285854] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#635A52] mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <span className="inline-block text-sm font-bold text-[#285854] pt-4 mt-auto group-hover:underline underline-offset-4">
                    Ver productos
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Store Location & Interactive Map Section (#ubicacion) */}
        <section
          id="ubicacion"
          aria-labelledby="location-heading"
          className="bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] overflow-hidden scroll-mt-20"
        >
          {/* Clean Header Strip (No fake status dot) */}
          <div className="bg-[#E4EFEF] border-b border-[#528E88]/30 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="location-heading"
              className="font-display text-lg sm:text-xl font-bold text-[#26211D]"
            >
              Dónde estamos
            </h2>
            <span className="text-sm font-semibold text-[#285854]">
              Retiro en local y envíos en Santa Fe
            </span>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Address, Hours, Delivery Zone & Direct CTAs */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div className="pb-4 border-b border-[#D8D0C1]">
                  <h3 className="text-sm font-bold text-[#285854]">
                    Dirección
                  </h3>
                  <p className="font-display text-base font-bold text-[#26211D] mt-1">
                    {SITE_CONFIG.addressDisplay}
                  </p>
                  <p className="text-sm text-[#635A52] mt-1">
                    {SITE_CONFIG.city} · Tel: {SITE_CONFIG.phoneDisplay}
                  </p>
                </div>

                <div className="pb-4 border-b border-[#D8D0C1]">
                  <h3 className="text-sm font-bold text-[#285854]">
                    Horarios
                  </h3>
                  <dl className="mt-2 space-y-2 text-sm">
                    {SITE_CONFIG.hoursSchedule.map((row) => (
                      <div
                        key={row.days}
                        className="flex items-baseline justify-between gap-3"
                      >
                        <dt className="font-semibold text-[#26211D]">{row.days}</dt>
                        <dd className="text-[#635A52] font-medium text-right">
                          {row.hours}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#285854]">
                    Envíos
                  </h3>
                  <p className="text-sm text-[#635A52] mt-1 leading-relaxed">
                    {SITE_CONFIG.deliveryNote}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row lg:flex-col gap-3">
                <Link
                  href="/tienda"
                  className="btn-primary w-full py-3 px-4 text-sm text-center"
                >
                  Ir a la tienda
                </Link>
                <a
                  href={SITE_CONFIG.googleMapsShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-[6px] border border-[#528E88] bg-[#E4EFEF]/60 text-sm font-bold text-[#285854] text-center hover:bg-[#E4EFEF] transition-colors"
                >
                  Ver en Google Maps
                </a>
              </div>
            </div>

            {/* Right Column: Interactive Google Map of Santa Fe Capital */}
            <div className="lg:col-span-7 min-h-[260px] sm:min-h-[320px] rounded-[10px] border border-[#B8B0A2] overflow-hidden bg-[#EFEAE0] flex flex-col">
              <iframe
                title={`Mapa de ubicación de La Guarida en ${SITE_CONFIG.streetAddress}, Santa Fe Capital`}
                src={SITE_CONFIG.googleMapsEmbedUrl}
                className="w-full flex-1 min-h-[260px] sm:min-h-[320px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>

        {/* Answer-First Local FAQ Section (Semantic HTML <details> for customers & AI Search / GEO citations) */}
        <section
          id="preguntas-frecuentes"
          aria-labelledby="faq-heading"
          className="space-y-5 scroll-mt-20"
        >
          <div className="pb-3.5 border-b border-[#D8D0C1] flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="faq-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#26211D]"
            >
              Preguntas frecuentes sobre envíos y pedidos en Santa Fe
            </h2>
            <span className="text-sm font-semibold text-[#285854]">
              Delivery en Santa Fe Capital y retiro en el local
            </span>
          </div>

          <div className="space-y-3">
            {LOCAL_SEO_FAQS.map((faq, idx) => (
              <details
                key={faq.question}
                open={idx === 0}
                className="group bg-[#FCFBF8] border border-[#D8D0C1] rounded-[10px] p-5 transition-colors open:border-[#528E88]"
              >
                <summary className="font-display text-base font-bold text-[#26211D] cursor-pointer list-none flex items-center justify-between gap-4">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="text-sm font-bold text-[#285854] shrink-0"
                  >
                    ▼
                  </span>
                </summary>
                <p className="text-sm text-[#635A52] mt-3 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D8D0C1] mt-10 py-6 bg-[#FCFBF8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#635A52]">
          <div>
            <strong className="text-[#285854]">{SITE_CONFIG.businessName}</strong> ·{" "}
            {SITE_CONFIG.addressDisplay}
          </div>
          <Link href="/tienda" className="font-bold text-[#285854] hover:underline">
            Abrir tienda
          </Link>
        </div>
      </footer>
    </div>
  );
}
