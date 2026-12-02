import React from "react";
import Link from "next/link";
import type { ProductCategory, AnimalType } from "@/data/catalog";

export function LaGuaridaLogo() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 sm:gap-3 select-none group"
    >
      <img
        src="/logo-la-guarida.png"
        alt="Logo La Guarida"
        width={42}
        height={42}
        className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0"
      />
      <div className="leading-tight">
        <span className="block font-display text-lg sm:text-xl font-bold tracking-tight text-[#26211D] group-hover:text-[#9F195B] transition-colors">
          La Guarida
        </span>
        <span className="block text-xs font-medium text-[#635A52]">
          Tienda de Mascotas
        </span>
      </div>
    </Link>
  );
}

/**
 * Official Irasutoya Dog & Cat Best Friends illustration (`/irasutoya/pet-mascot.png`)
 * Sits directly on the surface without a nested bordered cage.
 */
export function TextbookMascotSpot({ className = "w-20 h-16 sm:w-24 sm:h-20" }: { className?: string }) {
  return (
    <div className={`${className} flex items-center justify-center shrink-0 select-none`}>
      <img
        src="/irasutoya/pet-mascot.png"
        alt="Ilustración Irasutoya de perro y gato"
        width={112}
        height={96}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

/**
 * Maps each product category & animal to the downloaded official Irasutoya PNG assets
 * in `/public/irasutoya/`.
 */
export function getIrasutoyaAssetForProduct(
  category: ProductCategory,
  animal: AnimalType
): { src: string; alt: string } {
  switch (category) {
    case "Piedritas":
      return {
        src: "/irasutoya/cat-litter.png",
        alt: "Ilustración de bandeja y piedritas sanitarias",
      };
    case "Húmedos":
      return {
        src: "/irasutoya/wet-food.png",
        alt: "Ilustración de alimento húmedo para mascotas",
      };
    case "Rascadores":
      return {
        src: "/irasutoya/cat-tower.png",
        alt: "Ilustración de torre rascador para gatos",
      };
    case "Correas y Arneses":
      return {
        src: "/irasutoya/dog-leash.png",
        alt: "Ilustración de paseo con correa y arnés",
      };
    case "Juguetes":
      return {
        src: "/irasutoya/pet-toy.png",
        alt: "Ilustración de perro jugando con mordillo",
      };
    case "Alimentos":
    default:
      if (animal === "Gato") {
        return {
          src: "/irasutoya/wet-food.png",
          alt: "Ilustración de alimento para gatos",
        };
      }
      return {
        src: "/irasutoya/dog-food.png",
        alt: "Ilustración de bolsa de alimento para mascotas",
      };
  }
}

export function ProductIllustration({
  category,
  animal,
  imageUrl,
  productName,
}: {
  category: ProductCategory;
  animal: AnimalType;
  imageUrl?: string;
  productName?: string;
}) {
  const fallback = getIrasutoyaAssetForProduct(category, animal);
  const [imgFailed, setImgFailed] = React.useState(false);

  // Reset error state if imageUrl changes
  React.useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const trimmedUrl = imageUrl?.trim();
  const useCustomImage = Boolean(trimmedUrl && !imgFailed);

  return (
    <img
      src={useCustomImage ? trimmedUrl : fallback.src}
      alt={useCustomImage && productName ? productName : fallback.alt}
      width={112}
      height={112}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className="w-24 h-24 sm:w-28 sm:h-28 object-contain select-none"
    />
  );
}
