/**
 * Centralized Site & Business Configuration (RAG Section 5.3 & Section 13)
 *
 * All unconfirmed business details live here as a single source of truth.
 * Never hardcode phone numbers, price visibility rules, or addresses in components.
 */

export interface SiteConfig {
  readonly businessName: string;
  readonly tagline: string;
  readonly city: string;
  readonly province: string;
  /**
   * International WhatsApp number in digits only (Argentina format: 549 + area code + number).
   * Placeholder until confirmed by the shop owner.
   */
  readonly whatsappNumber: string;
  readonly whatsappDisplay: string;
  readonly addressDisplay: string;
  readonly hoursDisplay: string;
  readonly deliveryNote: string;
  /**
   * Global toggle for displaying product prices and estimated cart subtotals.
   * Set to `false` when supplier price lists are being updated to switch the entire
   * storefront into "Consultar precio por WhatsApp" mode.
   */
  readonly showPrices: boolean;
  readonly priceUpdatedLabel: string;
}

export const SITE_CONFIG: SiteConfig = {
  businessName: "La Guarida",
  tagline: "Tienda de Mascotas en Santa Fe Capital",
  city: "Santa Fe Capital",
  province: "Santa Fe, Argentina",
  // Placeholder phone from brand tote-bag mockup (0342 15500000 -> 5493425000000); keep configurable
  whatsappNumber: "5493425000000",
  whatsappDisplay: "0342 15-500-0000 (A confirmar)",
  addressDisplay: "Francia y Tucumán 3456, Santa Fe Capital (A confirmar)",
  hoursDisplay: "Lunes a Sábados de 9:00 a 13:00 y 16:30 a 20:30 hs (A confirmar)",
  deliveryNote: "Envíos a domicilio en Santa Fe Capital. Coordinamos horario y forma de pago por WhatsApp.",
  showPrices: true,
  priceUpdatedLabel: "Precios orientativos sujetos a confirmación por WhatsApp",
} as const;
