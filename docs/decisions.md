# Architecture & Design Engineering Decision Records (ADRs)

This log documents the key product, design-system, accessibility, and cybersecurity decisions made while building **La Guarida Tienda de Mascotas**.

---

## ADR-001: Static-First Architecture & Config-Driven Price Toggle (Avoiding v1 Scope Creep)
- **Context**: Product prices in Argentina fluctuate with supplier adjustments, and orders are fulfilled via WhatsApp. We evaluated adding a full database + automated email notification pipeline + admin authentication dashboard in v1.
- **Decision**: Keep v1 static-first with centralized, strongly-typed catalog data (`src/data/catalog.ts`) and a single configuration flag (`showPrices: boolean` in `src/config/site.ts`).
- **Consequences**:
  - Eliminates "phantom order" database/email spam caused by users clicking the WhatsApp link without sending the message inside WhatsApp.
  - Zero database hosting costs or backend authentication attack surface in v1.
  - All pricing-aware UI regions (`ProductRow`, `OrderDrawer`) gracefully support both `showPrices: true` (tabular price + estimated subtotal) and `showPrices: false` (*"Consultar precio por WhatsApp"*).

---

## ADR-002: Japanese Language Textbook ("Kyōkasho") Aesthetic & Open Ledger Rows
- **Context**: The original store print kit used high-saturation colors (`#9F195B`, `#509FA0`, `#FFD666` with `1.89:1` failing text contrast) and the novelty font `Slackey`. Meanwhile, generic AI-generated e-commerce sites suffer from "card-in-card" clutter and ALL-CAPS eyebrow labels.
- **Decision**:
  1. Confine `Slackey` strictly to the brand logo mark.
  2. Adopt a **Kyōkasho (Japanese Language Textbook)** typographic and spatial system using `Zen Maru Gothic` (headings) and `Noto Sans JP` (body/UI), supporting both Argentine Spanish and Japanese characters.
  3. Replace boxed product cards with **Open Ledger Rows** separated by `1px solid #D8D0C1` hairlines directly on warm cream paper (`#F6F2E8`).
  4. Use `#FFE89E` (Butter Yellow) as the primary action fill, paired with `#26211D` (Sumi Ink, `12.4:1` WCAG AAA contrast) and a `1.5px solid #9E770B` border to satisfy WCAG 1.4.11 Non-Text Contrast.

---

## ADR-003: Zero-Trust Client Input Validation & Secure WhatsApp URL Construction
- **Context**: Even in a client-side WhatsApp order builder, untrusted input enters through 4 checkout fields (*Nombre*, *Teléfono*, *Dirección*, *Notas*), the search bar, URL query filters, and `localStorage` cart persistence.
- **Decision**:
  1. Validate and sanitize all checkout form inputs and `localStorage` cart state through strict **Zod** schemas (`src/lib/security.ts`).
  2. Strip control characters (`\r`, `\n`, null bytes), cap string lengths, validate phone numbers against an explicit digit/symbol allowlist, and verify every cart item's `productId` and `weightId` against the immutable catalog.
  3. Construct the `https://wa.me/` deep link exclusively using the native `URL` and `URLSearchParams` APIs—never raw string concatenation.
  4. Enforce strict HTTP security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) in `next.config.ts`.
