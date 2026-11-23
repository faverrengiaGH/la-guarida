/**
 * Cybersecurity & Input Validation Layer (`code-security` + `owasp-security`)
 *
 * Defends against:
 * 1. XSS & Control-Character Smuggling in customer checkout fields.
 * 2. URL Parameter Injection when building the `https://wa.me/` deep link.
 * 3. Untrusted `localStorage` Deserialization & Prototype Pollution.
 */

import { z } from "zod";
import { CATALOG_PRODUCTS, formatArs } from "../data/catalog.ts";

/**
 * Strips ASCII control characters (0x00-0x1F, 0x7F) and normalizes internal whitespace.
 * Prevents CRLF / newline injection inside single-line form fields.
 */
export function sanitizeSingleLine(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Allows natural Argentine Spanish letters, numbers, common address punctuation
 * (periods, commas, hyphens, slashes, #), and rejects angle brackets, SQL comment sequences,
 * shell metacharacters (`$`, `` ` ``, `;`, `|`, `&`), and script payloads.
 */
const SAFE_TEXT_REGEX = /^[\p{L}\p{N}\s.,#\-()/°'"]+$/u;

/**
 * Phone allowlist: digits, spaces, plus, hyphen, parentheses. At least 7 digits required.
 */
const SAFE_PHONE_REGEX = /^[0-9+\-()\s]{7,25}$/;

export const CustomerDeliverySchema = z.object({
  fullName: z
    .string()
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .min(2, "Ingresá tu nombre (mínimo 2 caracteres).")
        .max(80, "El nombre no puede superar los 80 caracteres.")
        .regex(
          SAFE_TEXT_REGEX,
          "El nombre contiene caracteres no permitidos (evitá símbolos especiales)."
        )
    ),
  phone: z
    .string()
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .regex(SAFE_PHONE_REGEX, "Ingresá un teléfono válido (solo números, espacios o guiones).")
        .refine(
          (val) => (val.match(/\d/g) ?? []).length >= 7,
          "El teléfono debe incluir al menos 7 dígitos."
        )
    ),
  address: z
    .string()
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .min(5, "Ingresá la calle y altura de entrega en Santa Fe Capital.")
        .max(120, "La dirección no puede superar los 120 caracteres.")
        .regex(
          SAFE_TEXT_REGEX,
          "La dirección contiene caracteres no permitidos."
        )
    ),
  notes: z
    .string()
    .optional()
    .default("")
    .transform((val) => sanitizeSingleLine(val ?? ""))
    .pipe(
      z
        .string()
        .max(160, "Las indicaciones no pueden superar los 160 caracteres.")
        .refine(
          (val) => val.length === 0 || SAFE_TEXT_REGEX.test(val),
          "Las indicaciones contienen símbolos no permitidos."
        )
    ),
});

export type CustomerDeliveryInput = z.infer<typeof CustomerDeliverySchema>;

/**
 * Cart Item Validation Schema (Zero Trust on `localStorage` payloads)
 * Cross-checks every productId and variantId against the immutable CATALOG_PRODUCTS dictionary.
 */
const VALID_VARIANTS_MAP = new Map<
  string,
  { productName: string; weightLabel: string; priceArs: number }
>();

for (const product of CATALOG_PRODUCTS) {
  for (const variant of product.variants) {
    VALID_VARIANTS_MAP.set(`${product.id}::${variant.id}`, {
      productName: product.name,
      weightLabel: variant.weightLabel,
      priceArs: variant.priceArs,
    });
  }
}

export const CartItemSchema = z
  .object({
    productId: z.string().max(64),
    variantId: z.string().max(64),
    quantity: z.number().int().min(1).max(50),
  })
  .strict()
  .refine(
    (item) => VALID_VARIANTS_MAP.has(`${item.productId}::${item.variantId}`),
    "El producto o peso seleccionado no existe en el catálogo oficial."
  );

export const StoredCartSchema = z.array(CartItemSchema).max(40);

export type ValidatedCartItem = z.infer<typeof CartItemSchema>;

/**
 * Safely parses untrusted JSON from `localStorage`, returning an empty array
 * if tampered with, malformed, or containing unknown product/variant IDs.
 */
export function parseStoredCartSafely(rawJson: string | null): ValidatedCartItem[] {
  if (!rawJson || rawJson.length > 16_384) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const result = StoredCartSchema.safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

/**
 * Sanitizes search input so it can never exceed 60 chars or carry control characters.
 */
export function sanitizeSearchQuery(raw: string): string {
  return sanitizeSingleLine(raw).slice(0, 60);
}

/**
 * Builds a tamper-proof WhatsApp order URL (`https://wa.me/<digits>?text=...`)
 * using strict Zod validation and the standard `URL` API (zero raw URL concatenation).
 */
export function buildSafeWhatsAppOrderUrl(params: {
  whatsappNumber: string;
  items: readonly ValidatedCartItem[];
  customer: CustomerDeliveryInput;
  showPrices: boolean;
}): { url: string; messagePreview: string } {
  const cleanBizPhone = params.whatsappNumber.replace(/\D/g, "");
  if (cleanBizPhone.length < 8 || cleanBizPhone.length > 15) {
    throw new Error("Número de WhatsApp del comercio inválido en la configuración.");
  }

  const parsedCart = StoredCartSchema.parse(params.items);
  if (parsedCart.length === 0) {
    throw new Error("El pedido debe contener al menos un producto.");
  }

  const validCustomer = CustomerDeliverySchema.parse(params.customer);

  const lines: string[] = [
    "¡Hola La Guarida! Quiero realizar el siguiente pedido:",
    "",
  ];

  let totalUnits = 0;
  let estimatedSubtotalArs = 0;

  for (const item of parsedCart) {
    const meta = VALID_VARIANTS_MAP.get(`${item.productId}::${item.variantId}`);
    if (!meta) continue;
    totalUnits += item.quantity;
    const lineSubtotal = meta.priceArs * item.quantity;
    estimatedSubtotalArs += lineSubtotal;

    if (params.showPrices) {
      lines.push(
        `• ${item.quantity}x ${meta.productName} — ${meta.weightLabel} (${formatArs(lineSubtotal)})`
      );
    } else {
      lines.push(`• ${item.quantity}x ${meta.productName} — ${meta.weightLabel}`);
    }
  }

  lines.push("");
  lines.push(`Total de bultos: ${totalUnits} ${totalUnits === 1 ? "unidad" : "unidades"}`);
  if (params.showPrices) {
    lines.push(`Subtotal estimado: ${formatArs(estimatedSubtotalArs)}`);
    lines.push("(Sujeto a confirmación de stock y precio actual)");
  } else {
    lines.push("Por favor confírmenme el precio total y disponibilidad.");
  }

  lines.push("");
  lines.push("Datos para el envío (Santa Fe Capital):");
  lines.push(`Nombre: ${validCustomer.fullName}`);
  lines.push(`Teléfono: ${validCustomer.phone}`);
  lines.push(`Dirección: ${validCustomer.address}`);
  if (validCustomer.notes.length > 0) {
    lines.push(`Indicaciones: ${validCustomer.notes}`);
  }

  const messagePreview = lines.join("\n");

  const waUrl = new URL(`https://wa.me/${cleanBizPhone}`);
  waUrl.searchParams.set("text", messagePreview);

  return {
    url: waUrl.toString(),
    messagePreview,
  };
}
