/**
 * Cybersecurity & Input Validation Layer (`code-security` + `owasp-security`)
 *
 * Defends against:
 * 1. XSS & Control-Character Smuggling in customer checkout fields.
 * 2. URL Parameter Injection when building the `https://wa.me/` deep link.
 * 3. Untrusted `localStorage` Deserialization & Prototype Pollution.
 */

import { z } from "zod";
import {
  CATALOG_PRODUCTS,
  formatArs,
  getEffectivePriceArs,
  type CatalogProduct,
} from "../data/catalog.ts";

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

export const DeliveryModeSchema = z.enum(["delivery", "pickup"]);
export type DeliveryMode = z.infer<typeof DeliveryModeSchema>;

export const CustomerDeliverySchema = z
  .object({
    deliveryMode: DeliveryModeSchema.optional().default("delivery"),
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
      .optional()
      .default("")
      .transform((val) => sanitizeSingleLine(val ?? ""))
      .pipe(
        z
          .string()
          .max(120, "La dirección no puede superar los 120 caracteres.")
          .refine(
            (val) => val.length === 0 || SAFE_TEXT_REGEX.test(val),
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
  })
  .superRefine((data, ctx) => {
    if (data.deliveryMode === "delivery" && data.address.length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["address"],
        message: "Ingresá la calle y altura de entrega en Santa Fe Capital.",
      });
    }
  });

export type CustomerDeliveryInput = z.input<typeof CustomerDeliverySchema>;

/**
 * Safely parses remembered customer details from `localStorage` so repeat monthly
 * shoppers do not need to re-type their name, phone, and address.
 */
export function parseStoredCustomerSafely(rawJson: string | null): {
  deliveryMode: DeliveryMode;
  fullName: string;
  phone: string;
  address: string;
} | null {
  if (!rawJson || rawJson.length > 2048) return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const deliveryMode: DeliveryMode =
      parsed.deliveryMode === "pickup" ? "pickup" : "delivery";
    const fullName =
      typeof parsed.fullName === "string"
        ? sanitizeSingleLine(parsed.fullName).slice(0, 80)
        : "";
    const phone =
      typeof parsed.phone === "string"
        ? sanitizeSingleLine(parsed.phone).slice(0, 25)
        : "";
    const address =
      typeof parsed.address === "string"
        ? sanitizeSingleLine(parsed.address).slice(0, 120)
        : "";

    if (
      (fullName && !SAFE_TEXT_REGEX.test(fullName)) ||
      (phone && !SAFE_PHONE_REGEX.test(phone)) ||
      (address && !SAFE_TEXT_REGEX.test(address))
    ) {
      return null;
    }
    return { deliveryMode, fullName, phone, address };
  } catch {
    return null;
  }
}

/**
 * Cart Item Validation Schema (Zero Trust on `localStorage` payloads)
 * Cross-checks every productId and variantId against the immutable CATALOG_PRODUCTS dictionary.
 */
function buildVariantsMap(catalog: readonly CatalogProduct[]) {
  const map = new Map<
    string,
    {
      productName: string;
      weightLabel: string;
      priceArs: number;
      discountPercent: number;
    }
  >();
  for (const product of catalog) {
    const discountPercent = product.discountPercent ?? 0;
    for (const variant of product.variants) {
      map.set(`${product.id}::${variant.id}`, {
        productName: product.name,
        weightLabel: variant.weightLabel,
        priceArs: getEffectivePriceArs(variant.priceArs, discountPercent),
        discountPercent,
      });
    }
  }
  return map;
}

export const CartItemStructureSchema = z
  .object({
    productId: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/i),
    variantId: z.string().min(1).max(80).regex(/^[a-z0-9-._]+$/i),
    quantity: z.number().int().min(1).max(50),
  })
  .strict();

export type ValidatedCartItem = z.infer<typeof CartItemStructureSchema>;

/**
 * Safely parses untrusted JSON from `localStorage`, returning an empty array
 * if tampered with, malformed, or containing unknown product/variant IDs.
 */
export function parseStoredCartSafely(
  rawJson: string | null,
  catalog: readonly CatalogProduct[] = CATALOG_PRODUCTS
): ValidatedCartItem[] {
  if (!rawJson || rawJson.length > 16_384) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const arrayResult = z.array(CartItemStructureSchema).max(40).safeParse(parsed);
    if (!arrayResult.success) return [];

    const validMap = buildVariantsMap(catalog);
    const allExist = arrayResult.data.every((item) =>
      validMap.has(`${item.productId}::${item.variantId}`)
    );
    return allExist ? arrayResult.data : [];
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
  catalog?: readonly CatalogProduct[];
}): { url: string; messagePreview: string } {
  const cleanBizPhone = params.whatsappNumber.replace(/\D/g, "");
  if (cleanBizPhone.length < 8 || cleanBizPhone.length > 15) {
    throw new Error("Número de WhatsApp del comercio inválido en la configuración.");
  }

  const parsedCart = z.array(CartItemStructureSchema).max(40).parse(params.items);
  if (parsedCart.length === 0) {
    throw new Error("El pedido debe contener al menos un producto.");
  }

  const validMap = buildVariantsMap(params.catalog ?? CATALOG_PRODUCTS);
  const validCustomer = CustomerDeliverySchema.parse(params.customer);

  const lines: string[] = [
    "¡Hola La Guarida! Quiero realizar el siguiente pedido:",
    "",
  ];

  let totalUnits = 0;
  let estimatedSubtotalArs = 0;

  for (const item of parsedCart) {
    const meta = validMap.get(`${item.productId}::${item.variantId}`);
    if (!meta) continue;
    totalUnits += item.quantity;
    const lineSubtotal = meta.priceArs * item.quantity;
    estimatedSubtotalArs += lineSubtotal;

    if (params.showPrices) {
      const promoTag =
        meta.discountPercent > 0 ? ` [Promo -${meta.discountPercent}%]` : "";
      lines.push(
        `• ${item.quantity}x ${meta.productName} — ${meta.weightLabel}${promoTag} (${formatArs(lineSubtotal)})`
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
  if (validCustomer.deliveryMode === "pickup") {
    lines.push("Modalidad de entrega: Retiro por el local (Av. Rivadavia 2850, Santa Fe)");
    lines.push(`Nombre: ${validCustomer.fullName}`);
    lines.push(`Teléfono: ${validCustomer.phone}`);
  } else {
    lines.push("Datos para el envío (Santa Fe Capital):");
    lines.push(`Nombre: ${validCustomer.fullName}`);
    lines.push(`Teléfono: ${validCustomer.phone}`);
    lines.push(`Dirección: ${validCustomer.address}`);
  }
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
