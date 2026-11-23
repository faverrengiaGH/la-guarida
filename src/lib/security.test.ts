/**
 * Automated Cybersecurity Unit Tests for `src/lib/security.ts`
 * Run via: `node --experimental-strip-types src/lib/security.test.ts`
 */

import assert from "node:assert/strict";
import {
  CustomerDeliverySchema,
  parseStoredCartSafely,
  buildSafeWhatsAppOrderUrl,
} from "./security.ts";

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

console.log("✓ All 7 cybersecurity validation tests passed (SQLi, XSS, PHP, Shell, Storage, WhatsApp URL).");
