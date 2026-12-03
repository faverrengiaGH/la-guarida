/**
 * Automated Cybersecurity Unit Tests for `src/lib/security.ts`
 * Run via: `node --experimental-strip-types src/lib/security.test.ts`
 */

import assert from "node:assert/strict";
import {
  CustomerDeliverySchema,
  parseStoredCartSafely,
  parseStoredCustomerSafely,
  buildSafeWhatsAppOrderUrl,
} from "./security.ts";
import {
  verifyAdminPasswordConstantTime,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "./admin-auth.ts";
import {
  AdminProductInputSchema,
  AdminCategoryNameSchema,
  CreateOrderInputSchema,
  OrderStatusSchema,
} from "./db.ts";

// 1. Valid Argentine Spanish customer input passes cleanly
const validCustomer = CustomerDeliverySchema.safeParse({
  fullName: "Juan José Pérez Ñandú",
  phone: "342 512-3456",
  address: "Bv. Gálvez 1234, Piso 2 (Timbre B)",
  notes: "Entregar después de las 17.30 hs",
});
assert.equal(validCustomer.success, true, "Valid Argentine Spanish input should pass");

// 2. SQL Injection payload in Name field is rejected by strict character allowlist
const sqliAttempt = CustomerDeliverySchema.safeParse({
  fullName: "Robert'); DROP TABLE orders;--",
  phone: "3425123456",
  address: "San Martín 2100",
  notes: "",
});
assert.equal(sqliAttempt.success, false, "SQL injection symbols (;--) must be rejected");

// 3. PHP / XSS / HTML tag payload in Address or Name is rejected
const xssAttempt = CustomerDeliverySchema.safeParse({
  fullName: "<script>alert(1)</script>",
  phone: "3425123456",
  address: "<?php system('whoami'); ?>",
  notes: "",
});
assert.equal(xssAttempt.success, false, "HTML/PHP angle brackets and semicolons must be rejected");

// 4. Shell metacharacter injection ($(), backticks, pipes) is rejected
const shellAttempt = CustomerDeliverySchema.safeParse({
  fullName: "Juan $(whoami) `id` | cat /etc/passwd",
  phone: "3425123456",
  address: "Bv. Gálvez 1234",
  notes: "",
});
assert.equal(shellAttempt.success, false, "Shell metacharacters must be rejected");

// 5. Tampered localStorage cart with fake product IDs or negative quantities is rejected safely
const tamperedCart = parseStoredCartSafely(
  JSON.stringify([
    { productId: "fake-sql-injection", variantId: "1kg", quantity: 1 },
    { productId: "excellent-gato-adulto-pollo", variantId: "exc-cat-ad-3kg", quantity: -999 },
  ])
);
assert.deepEqual(tamperedCart, [], "Tampered localStorage cart must return empty array");

// 6. Valid localStorage cart passes
const validCart = parseStoredCartSafely(
  JSON.stringify([
    { productId: "excellent-gato-adulto-pollo", variantId: "exc-cat-ad-3kg", quantity: 2 },
  ])
);
assert.equal(validCart.length, 1, "Valid catalog item must pass storage validation");

// 7. WhatsApp URL builder properly URL-encodes parameters and prevents parameter smuggling
const { url, messagePreview } = buildSafeWhatsAppOrderUrl({
  whatsappNumber: "5493425000000",
  items: validCart,
  customer: validCustomer.data!,
  showPrices: true,
});
assert.equal(url.startsWith("https://wa.me/5493425000000?text="), true);
assert.equal(messagePreview.includes("2x Excellent Gato Adulto Pollo y Arroz — 3 kg"), true);

// 8. Admin authentication: constant-time password check & HMAC-SHA256 session token tamper check
assert.equal(verifyAdminPasswordConstantTime("wrong-password"), false);
assert.equal(verifyAdminPasswordConstantTime("LaGuarida2026!"), true);
const { token } = createAdminSessionToken();
assert.equal(verifyAdminSessionToken(token), true, "Valid signed session token must pass");
assert.equal(
  verifyAdminSessionToken(token.slice(0, -4) + "dead"),
  false,
  "Tampered HMAC signature must be rejected"
);

// 9. Admin Product Schema rejects SQL injection / script tags / javascript: image URLs
const maliciousProduct = AdminProductInputSchema.safeParse({
  name: "Alimento <script>alert(1)</script>",
  brand: "Excellent",
  category: "Alimentos",
  animal: "Gato",
  dietaryNeeds: ["Adulto"],
  description: "Descripción válida",
  imageUrl: "javascript:alert(1)",
  variants: [{ weightLabel: "3 kg", weightKg: 3, priceArs: 18500 }],
});
assert.equal(maliciousProduct.success, false, "Malicious admin product payload must be rejected");
assert.equal(
  AdminProductInputSchema.safeParse({
    name: "Alimento Perro Adulto",
    brand: "Excellent",
    category: "Alimentos",
    animal: "Perro",
    dietaryNeeds: ["Adulto"],
    description: "",
    variants: [{ weightLabel: "3 kg", weightKg: 3, priceArs: 18500 }],
  }).success,
  true,
  "Admin product with empty optional description must pass"
);

// 10. Admin Category Name Schema allows valid custom categories and rejects XSS/SQLi/reserved names
assert.equal(AdminCategoryNameSchema.safeParse("Camas y Cuchas").success, true);
assert.equal(AdminCategoryNameSchema.safeParse("Todo").success, false);
assert.equal(AdminCategoryNameSchema.safeParse("Juguetes'; DROP TABLE categories;--").success, false);

// 11. Pickup mode ("Retiro por el local") passes without requiring a home street address,
//     and parseStoredCustomerSafely rejects XSS payloads while preserving valid repeat-customer profiles.
const pickupCustomer = CustomerDeliverySchema.safeParse({
  deliveryMode: "pickup",
  fullName: "María Gómez",
  phone: "342 488-9900",
  address: "",
  notes: "Paso hoy a las 18 hs",
});
assert.equal(pickupCustomer.success, true, "Pickup order without street address must pass");
const pickupWa = buildSafeWhatsAppOrderUrl({
  whatsappNumber: "5493425000000",
  items: validCart,
  customer: pickupCustomer.data!,
  showPrices: true,
});
assert.equal(
  pickupWa.messagePreview.includes("Retiro por el local (Santa Fe Capital)"),
  true,
  "Pickup WhatsApp message must specify store pickup in Santa Fe Capital"
);
assert.equal(
  parseStoredCustomerSafely(JSON.stringify({ fullName: "<script>", phone: "3425000000" })),
  null,
  "Tampered stored customer profile must be rejected"
);
assert.equal(
  parseStoredCustomerSafely(
    JSON.stringify({ deliveryMode: "pickup", fullName: "María Gómez", phone: "342 488-9900", address: "" })
  )?.deliveryMode,
  "pickup",
  "Valid stored customer profile must round-trip cleanly"
);

// 12. Confirmed Order Log Schema validates customer + cart items and rejects empty carts / invalid statuses
assert.equal(
  CreateOrderInputSchema.safeParse({
    customer: {
      deliveryMode: "delivery",
      fullName: "Carlos López",
      phone: "342 511-2233",
      address: "San Jerónimo 2500",
      notes: "",
    },
    items: [{ productId: "excellent-gato-adulto-pollo", variantId: "exc-cat-ad-3kg", quantity: 1 }],
  }).success,
  true,
  "Valid confirmed order payload must pass"
);
assert.equal(
  CreateOrderInputSchema.safeParse({
    customer: {
      deliveryMode: "delivery",
      fullName: "Carlos López",
      phone: "342 511-2233",
      address: "San Jerónimo 2500",
    },
    items: [],
  }).success,
  false,
  "Empty cart order payload must be rejected"
);
assert.equal(OrderStatusSchema.safeParse("entregado").success, true);
assert.equal(OrderStatusSchema.safeParse("hacked").success, false);

console.log("✓ All 12 cybersecurity & admin auth tests passed (SQLi, XSS, PHP, Shell, Storage, WhatsApp Delivery/Pickup URL, HMAC Session, Admin Product, Category & Confirmed Order Schemas).");
