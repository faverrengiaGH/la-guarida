/**
 * Centralized Site & Business Configuration (RAG Section 5.3 & Section 13)
 *
 * All unconfirmed business details live here as a single source of truth.
 * Never hardcode phone numbers, price visibility rules, or addresses in components.
 */

export interface HoursRow {
  readonly days: string;
  readonly hours: string;
}

export interface SiteConfig {
  readonly siteUrl: string;
  readonly isDemoMode: boolean;
  readonly businessName: string;
  readonly tagline: string;
  readonly city: string;
  readonly province: string;
  readonly postalCode: string;
  readonly streetAddress: string;
  readonly countryCode: string;
  readonly geo: {
    readonly latitude: number;
    readonly longitude: number;
  };
  /**
   * International WhatsApp number in digits only (Argentina format: 549 + area code + number).
   * Placeholder until confirmed by the shop owner.
   */
  readonly whatsappNumber: string;
  readonly whatsappDisplay: string;
  readonly phoneDisplay: string;
  readonly phoneE164: string;
  readonly addressDisplay: string;
  readonly googleMapsShareUrl: string;
  readonly googleMapsEmbedUrl: string;
  readonly hoursDisplay: string;
  readonly hoursSchedule: readonly HoursRow[];
  readonly deliveryNote: string;
  readonly neighborhoodsServed: readonly string[];
  /**
   * Global toggle for displaying product prices and estimated cart subtotals.
   * Set to `false` when supplier price lists are being updated to switch the entire
   * storefront into "Consultar precio por WhatsApp" mode.
   */
  readonly showPrices: boolean;
  readonly priceUpdatedLabel: string;
}

export const SITE_CONFIG: SiteConfig = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://laguaridapetshop.com.ar").replace(/\/+$/, ""),
  isDemoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  businessName: "La Guarida",
  tagline: "Tienda de Mascotas y Delivery de Alimento Balanceado en Santa Fe Capital",
  city: "Santa Fe Capital",
  province: "Santa Fe, Argentina",
  postalCode: "S3000",
  streetAddress: "Av. Rivadavia 2850",
  countryCode: "AR",
  geo: {
    latitude: -31.6420,
    longitude: -60.7020,
  },
  // Placeholder WhatsApp number until mobile line is confirmed; fixed phone from Google Business is 0342 500-0000
  whatsappNumber: "5493425000000",
  whatsappDisplay: "0342 500-0000",
  phoneDisplay: "0342 500-0000",
  phoneE164: "+54-342-500-0000",
  addressDisplay: "Av. Rivadavia 2850, S3000 Santa Fe",
  googleMapsShareUrl: "https://www.google.com/maps?q=Santa+Fe+Capital,+Argentina",
  googleMapsEmbedUrl:
    "https://www.google.com/maps?q=Santa+Fe+Capital,+Argentina&hl=es-419&z=14&output=embed",
  hoursDisplay: "Lunes a Viernes de 9:00 a 12:30 y 17:00 a 19:30 hs · Sábados de 9:30 a 13:00 hs · Domingos cerrado",
  hoursSchedule: [
    { days: "Lunes a Viernes", hours: "9:00 a 12:30 y 17:00 a 19:30 hs" },
    { days: "Sábados", hours: "9:30 a 13:00 hs" },
    { days: "Domingos", hours: "Cerrado" },
  ],
  deliveryNote: "Envíos a domicilio en Santa Fe Capital. Coordinamos horario y forma de pago por WhatsApp.",
  neighborhoodsServed: [
    "Centro",
    "Candioti Norte",
    "Candioti Sur",
    "Recoleta",
    "Constituyentes",
    "Guadalupe",
    "Sargento Cabral",
    "Sur",
    "Roma",
    "Fomento 9 de Julio",
    "Mayoraz",
    "María Selva",
    "7 Jefes",
    "Ciudad de Santa Fe",
  ],
  showPrices: true,
  priceUpdatedLabel: "Precios orientativos sujetos a confirmación por WhatsApp",
} as const;
