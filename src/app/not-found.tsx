import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { LaGuaridaLogo } from "@/components/LaGuaridaLogo";

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col text-[#26211D]">
      <header className="sticky top-0 z-20 bg-[#FCFBF8]/95 backdrop-blur-sm border-b border-[#D8D0C1]">
        <div aria-hidden="true" className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#9F195B]" />
          <div className="flex-1 bg-[#528E88]" />
          <div className="flex-1 bg-[#E6B84D]" />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <LaGuaridaLogo />
          <Link href="/tienda" className="btn-primary px-4 py-2 text-sm">
            Abrir tienda
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12 flex items-center justify-center"
      >
        <section
          aria-labelledby="not-found-title"
          className="w-full bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-6 sm:p-8 text-center space-y-4"
        >
          <img
            src="/irasutoya/pet-mascot.png"
            alt="Perro y gato — Ilustración de Irasutoya"
            width={160}
            height={126}
            className="w-36 h-28 mx-auto object-contain select-none"
          />
          <h1
            id="not-found-title"
            className="font-display text-2xl sm:text-3xl font-bold text-[#26211D]"
          >
            No encontramos esta página
          </h1>
          <p className="text-sm sm:text-base text-[#635A52] leading-relaxed">
            La dirección que buscás no existe o cambió de lugar. Podés explorar nuestro catálogo de alimentos y accesorios en Santa Fe Capital o volver al inicio.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <Link href="/tienda" className="btn-primary px-6 py-3 text-sm text-center">
              Ir al catálogo de la tienda
            </Link>
            <Link
              href="/"
              className="px-5 py-3 rounded-[6px] border border-[#528E88] bg-[#E4EFEF]/70 text-[#285854] font-bold text-sm text-center hover:bg-[#E4EFEF] transition-colors"
            >
              Volver al inicio ({SITE_CONFIG.streetAddress})
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
