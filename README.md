# La Guarida — Tienda de Mascotas (Santa Fe Capital)

A Design-Engineered digital catalog and WhatsApp order builder for **La Guarida Tienda de Mascotas** in Santa Fe Capital, Argentina. Built with a **Japanese Language Textbook (*Kyōkasho*)** editorial design system, native HTML accessibility primitives, and zero-trust client security validation.

---

## 1. Visual Direction & Design System (`DESIGN.md`)

Instead of a generic SaaS template or nested card-in-card layout, La Guarida follows an **Open Textbook Ledger** aesthetic inspired by Japanese language textbooks (*Genki*, *Marugoto*) and **Irasutoya** spot illustrations:

- **3-Tier Color Token Architecture (Palette B1)**:
  - **Surfaces**: Warm unbleached cream paper (`#F6F2E8`) and elevated stationery (`#FCFBF8`) with hairline dividers (`#D8D0C1`).
  - **Ink**: Deep Sumi Charcoal (`#26211D`, `14.6:1` WCAG AAA contrast on Cream Paper) and Muted Ink (`#635A52`, `5.7:1` AA+).
  - **Primary Action (`#FFE89E` Butter CTA)**: Paired with `#26211D` Sumi Ink text (`12.4:1` AAA) and a `1.5px solid #9E770B` Ochre Border to satisfy **WCAG 1.4.11 Non-Text Contrast**.
  - **Semantic Tags**: Soft Sage Tint (`#E4EFEF`) with Deep Sage Ink (`#285854`, `6.5:1` AA+) and Azuki Tint (`#F3E6EC` / `#5C1936`) for specialized veterinary diets (*Renal*, *Urinario*).
- **Bilingual-Ready Typography**:
  - **Display & Headings**: `Zen Maru Gothic` (supports Argentine Spanish diacritics and full Japanese Hiragana/Katakana/Kanji).
  - **Body & Controls**: `Noto Sans JP` with `font-variant-numeric: tabular-nums` on package weights (`1.5 kg`, `3 kg`, `15 kg`), quantities, and prices.

Full design system tokens and rules live in [DESIGN.md](./DESIGN.md) and [.impeccable/design.json](./.impeccable/design.json). Product context lives in [PRODUCT.md](./PRODUCT.md), and architectural trade-offs are recorded in [docs/decisions.md](./docs/decisions.md).

---

## 2. Accessibility (WCAG 2.2 AA+)

- **Native `<dialog>` Order Drawer**: Uses the browser's native modal `<dialog>` API (`showModal()`) for automatic top-layer focus management, `Escape` key dismissal, and `::backdrop` dimming.
- **Semantic Controls**:
  - Package weight selectors use `role="radiogroup"` and `role="radio"` with `aria-checked`.
  - Filter groups use semantic `<fieldset>` and `<legend>` elements with `aria-pressed` toggle states.
  - Screen-reader live region (`aria-live="polite"`) announces cart additions and quantity updates without interrupting keyboard focus.
- **Reduced Motion**: Respects `prefers-reduced-motion: reduce` globally.

---

## 3. Cybersecurity Architecture (`src/lib/security.ts`)

1. **Zero-Trust Input Validation (Zod)**:
   - All checkout fields (*Nombre*, *Teléfono*, *Dirección*, *Indicaciones*) strip ASCII control characters (`0x00–0x1F`, `0x7F`) to prevent CRLF/newline injection and enforce strict character allowlists that reject SQL injection syntax (`;`, `--`), HTML/PHP tags (`<`, `>`), and shell metacharacters (`$`, `` ` ``, `|`).
2. **Untrusted `localStorage` Validation**:
   - Cart persistence parses untrusted JSON through `StoredCartSchema`, cross-checking every `productId` and `variantId` against the immutable `CATALOG_PRODUCTS` dictionary and clamping quantities to integers between `1` and `50`.
3. **Tamper-Proof WhatsApp Deep Link Builder**:
   - Uses native `URL` and `URLSearchParams` (`https://wa.me/<digits>?text=...`) rather than raw string concatenation to prevent query-parameter smuggling.
4. **Defense-in-Depth HTTP Security Headers (`next.config.ts`)**:
   - Enforces `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

---

## 4. Local Setup & Verification

```bash
# Install dependencies
npm install

# Run automated cybersecurity validation tests (SQLi, XSS, PHP, Shell, Storage, URL encoding)
npm run test:security

# Start development server
npm run dev
```
