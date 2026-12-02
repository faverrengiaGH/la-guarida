/**
 * Centralized Product Catalog & Taxonomy (RAG Section 4 & Section 7)
 *
 * Illustrative inventory structured so new brands, categories, dietary tags,
 * and weight variants (with automatic price-per-kilo calculation) can be added
 * without modifying component code.
 */

export type DefaultProductCategory =
  | "Alimentos"
  | "Piedritas"
  | "Húmedos"
  | "Juguetes"
  | "Correas y Arneses"
  | "Rascadores";

/**
 * ProductCategory allows default seeded categories as well as custom categories
 * created dynamically from the Admin Panel.
 */
export type ProductCategory = DefaultProductCategory | (string & {});

export type AnimalType = "Gato" | "Perro" | "Ambos";

export type DietaryNeed =
  | "Adulto"
  | "Cachorro / Kitten"
  | "Senior (+7 años)"
  | "Renal"
  | "Urinario"
  | "Control de Peso"
  | "Hipoalergénico";

export interface ProductWeightVariant {
  readonly id: string;
  readonly weightLabel: string;
  /** Numeric weight in kilograms for automatic $/kg calculation (omit for non-weight items like leashes/toys) */
  readonly weightKg?: number;
  /** Price in ARS integers (only displayed when SITE_CONFIG.showPrices is true) */
  readonly priceArs: number;
  readonly available: boolean;
}

export interface CatalogProduct {
  readonly id: string;
  readonly name: string;
  readonly brand: string;
  readonly category: ProductCategory;
  readonly animal: AnimalType;
  readonly dietaryNeeds: readonly DietaryNeed[];
  readonly description: string;
  /** Optional custom product image URL; falls back to the category's Irasutoya illustration if omitted or if loading fails */
  readonly imageUrl?: string;
  /** Shows a Logo Berry (#9F195B) "Más vendido" tab over the product card illustration */
  readonly isBestSeller?: boolean;
  /** Optional promotional percentage discount (1–90) deducted directly from each variant's priceArs */
  readonly discountPercent?: number;
  readonly variants: readonly [ProductWeightVariant, ...ProductWeightVariant[]];
}

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  "Alimentos",
  "Piedritas",
  "Húmedos",
  "Juguetes",
  "Correas y Arneses",
  "Rascadores",
] as const;

export const DIETARY_NEEDS: readonly DietaryNeed[] = [
  "Adulto",
  "Cachorro / Kitten",
  "Senior (+7 años)",
  "Renal",
  "Urinario",
  "Control de Peso",
  "Hipoalergénico",
] as const;

export const CATALOG_PRODUCTS: readonly CatalogProduct[] = [
  {
    id: "excellent-gato-adulto-pollo",
    name: "Excellent Gato Adulto Pollo y Arroz",
    brand: "Excellent",
    category: "Alimentos",
    animal: "Gato",
    dietaryNeeds: ["Adulto"],
    description: "Fórmula completa con proteínas de alta digestibilidad y prebióticos para gatos adultos.",
    isBestSeller: true,
    variants: [
      { id: "exc-cat-ad-1kg", weightLabel: "1 kg", weightKg: 1, priceArs: 7400, available: true },
      { id: "exc-cat-ad-3kg", weightLabel: "3 kg", weightKg: 3, priceArs: 18500, available: true },
      { id: "exc-cat-ad-15kg", weightLabel: "15 kg", weightKg: 15, priceArs: 68900, available: true },
    ],
  },
  {
    id: "excellent-gato-kitten",
    name: "Excellent Gato Kitten Pollo y Arroz",
    brand: "Excellent",
    category: "Alimentos",
    animal: "Gato",
    dietaryNeeds: ["Cachorro / Kitten"],
    description: "Nutrición para gatitos en crecimiento hasta los 12 meses y hembras en gestación.",
    variants: [
      { id: "exc-cat-kit-1kg", weightLabel: "1 kg", weightKg: 1, priceArs: 8100, available: true },
      { id: "exc-cat-kit-7.5kg", weightLabel: "7.5 kg", weightKg: 7.5, priceArs: 42500, available: true },
      { id: "exc-cat-kit-15kg", weightLabel: "15 kg", weightKg: 15, priceArs: 72000, available: true },
    ],
  },
  {
    id: "excellent-gato-urinary",
    name: "Excellent Gato Adulto Urinary",
    brand: "Excellent",
    category: "Alimentos",
    animal: "Gato",
    dietaryNeeds: ["Adulto", "Urinario"],
    description: "Equilibrio mineral controlado para proteger el tracto urinario inferior felino.",
    variants: [
      { id: "exc-cat-uri-1kg", weightLabel: "1 kg", weightKg: 1, priceArs: 8900, available: true },
      { id: "exc-cat-uri-7.5kg", weightLabel: "7.5 kg", weightKg: 7.5, priceArs: 46800, available: true },
    ],
  },
  {
    id: "excellent-perro-adulto-mediano",
    name: "Excellent Perro Adulto Raza Mediana y Grande",
    brand: "Excellent",
    category: "Alimentos",
    animal: "Perro",
    dietaryNeeds: ["Adulto"],
    description: "Alimento balanceado con pollo y arroz para perros adultos de condición corporal normal.",
    isBestSeller: true,
    discountPercent: 10,
    variants: [
      { id: "exc-dog-ad-3kg", weightLabel: "3 kg", weightKg: 3, priceArs: 12900, available: true },
      { id: "exc-dog-ad-15kg", weightLabel: "15 kg", weightKg: 15, priceArs: 48500, available: true },
      { id: "exc-dog-ad-20kg", weightLabel: "20 kg", weightKg: 20, priceArs: 59800, available: true },
    ],
  },
  {
    id: "royal-canin-gato-renal",
    name: "Royal Canin Feline Renal Veterinary",
    brand: "Royal Canin",
    category: "Alimentos",
    animal: "Gato",
    dietaryNeeds: ["Adulto", "Senior (+7 años)", "Renal"],
    description: "Alimento dietético formulado con bajo nivel de fósforo y proteínas adaptadas para soporte renal.",
    variants: [
      { id: "rc-cat-ren-1.5kg", weightLabel: "1.5 kg", weightKg: 1.5, priceArs: 24900, available: true },
      { id: "rc-cat-ren-7.5kg", weightLabel: "7.5 kg", weightKg: 7.5, priceArs: 89000, available: true },
    ],
  },
  {
    id: "royal-canin-perro-senior-aging",
    name: "Royal Canin Medium Ageing +10 Senior",
    brand: "Royal Canin",
    category: "Alimentos",
    animal: "Perro",
    dietaryNeeds: ["Senior (+7 años)"],
    description: "Complejo de antioxidantes y ácidos grasos EPA/DHA para perros mayores de 10 años.",
    variants: [
      { id: "rc-dog-sen-3kg", weightLabel: "3 kg", weightKg: 3, priceArs: 26400, available: true },
      { id: "rc-dog-sen-15kg", weightLabel: "15 kg", weightKg: 15, priceArs: 94500, available: true },
    ],
  },
  {
    id: "pro-plan-perro-reduced-calorie",
    name: "Pro Plan Perro Adulto Reduced Calorie",
    brand: "Pro Plan",
    category: "Alimentos",
    animal: "Perro",
    dietaryNeeds: ["Adulto", "Control de Peso"],
    description: "20% menos calorías y alto contenido proteico para mantener la masa muscular durante el control de peso.",
    variants: [
      { id: "pp-dog-cal-3kg", weightLabel: "3 kg", weightKg: 3, priceArs: 23500, available: true },
      { id: "pp-dog-cal-15kg", weightLabel: "15 kg", weightKg: 15, priceArs: 84000, available: true },
    ],
  },
  {
    id: "pro-plan-gato-urinary",
    name: "Pro Plan Gato Urinary con OptiTract",
    brand: "Pro Plan",
    category: "Alimentos",
    animal: "Gato",
    dietaryNeeds: ["Adulto", "Urinario"],
    description: "Tecnología OptiTract que ayuda a disolver cálculos de estruvita y estimular el consumo de agua.",
    variants: [
      { id: "pp-cat-uri-1kg", weightLabel: "1 kg", weightKg: 1, priceArs: 14200, available: true },
      { id: "pp-cat-uri-3kg", weightLabel: "3 kg", weightKg: 3, priceArs: 36500, available: true },
      { id: "pp-cat-uri-7.5kg", weightLabel: "7.5 kg", weightKg: 7.5, priceArs: 74900, available: true },
    ],
  },
  {
    id: "humedo-pouch-royal-canin-instinctive",
    name: "Sobres Húmedos Royal Canin Feline Instinctive",
    brand: "Royal Canin",
    category: "Húmedos",
    animal: "Gato",
    dietaryNeeds: ["Adulto"],
    description: "Trozos en salsa que favorecen la hidratación diaria y salud urinaria de gatos adultos.",
    variants: [
      { id: "rc-pouch-1u", weightLabel: "1 sobre (85 g)", weightKg: 0.085, priceArs: 2400, available: true },
      { id: "rc-pouch-pack6", weightLabel: "Pack x6 (510 g)", weightKg: 0.51, priceArs: 13500, available: true },
    ],
  },
  {
    id: "piedritas-sanitarias-aglutinantes",
    name: "Piedritas Sanitarias Bentonita Aglutinante Premium",
    brand: "La Guarida Selección",
    category: "Piedritas",
    animal: "Gato",
    dietaryNeeds: [],
    description: "Bentonita natural de rápida aglomeración y control de olores sin polvo.",
    variants: [
      { id: "pied-4kg", weightLabel: "4 kg", weightKg: 4, priceArs: 6800, available: true },
      { id: "pied-10kg", weightLabel: "10 kg", weightKg: 10, priceArs: 14900, available: true },
    ],
  },
  {
    id: "arnes-pechero-acolchado-paseo",
    name: "Arnés Pechero Acolchado + Correa de Paseo",
    brand: "La Guarida Selección",
    category: "Correas y Arneses",
    animal: "Perro",
    dietaryNeeds: [],
    description: "Herrajes reforzados y malla respirable que distribuye la tracción sin presionar el cuello.",
    variants: [
      { id: "arnes-talle-s", weightLabel: "Talle S", priceArs: 15500, available: true },
      { id: "arnes-talle-m", weightLabel: "Talle M", priceArs: 17500, available: true },
      { id: "arnes-talle-l", weightLabel: "Talle L", priceArs: 19500, available: true },
    ],
  },
  {
    id: "rascador-torre-sisal-descanso",
    name: "Rascador Poste de Sisal Natural con Base",
    brand: "La Guarida Selección",
    category: "Rascadores",
    animal: "Gato",
    dietaryNeeds: [],
    description: "Poste recubierto en hilo sisal natural de alta resistencia para el cuidado de uñas.",
    variants: [
      { id: "rasc-compacto-50cm", weightLabel: "Compacto 50 cm", priceArs: 24000, available: true },
      { id: "rasc-doble-85cm", weightLabel: "Doble 85 cm", priceArs: 42000, available: true },
    ],
  },
  {
    id: "juguete-mordillo-cuerda-algodon",
    name: "Mordillo Soga de Algodón Trenzado Dental",
    brand: "La Guarida Selección",
    category: "Juguetes",
    animal: "Perro",
    dietaryNeeds: [],
    description: "Fibra de algodón trenzada resistente para juego interactivo y limpieza dental.",
    variants: [
      { id: "mord-mediano", weightLabel: "30 cm", priceArs: 5900, available: true },
    ],
  },
] as const;

export function formatArs(amount: number): string {
  return "$ " + Math.round(amount).toLocaleString("es-AR");
}

/**
 * Calculates the final ARS price after applying an optional percentage discount (1-90%).
 */
export function getEffectivePriceArs(
  basePriceArs: number,
  discountPercent?: number
): number {
  if (!discountPercent || discountPercent <= 0) {
    return Math.round(basePriceArs);
  }
  const clamped = Math.min(90, Math.max(0, discountPercent));
  return Math.max(0, Math.round(basePriceArs * (1 - clamped / 100)));
}

/**
 * Formats the price per kilogram (e.g. "$ 6.167 / kg") when a variant has a numeric weightKg.
 */
export function formatPricePerKg(priceArs: number, weightKg?: number): string | null {
  if (!weightKg || weightKg <= 0) {
    return null;
  }
  const perKg = Math.round(priceArs / weightKg);
  return `${formatArs(perKg)} / kg`;
}
