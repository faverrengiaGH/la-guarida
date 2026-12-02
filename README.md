# La Guarida — Tienda de Mascotas (Santa Fe Capital)

**English** | [Español](./README.es.md) · **Live Demo:** https://la-guarida-one.vercel.app/ *(public read-only `/admin` sandbox enabled)*

A design-engineered, local-first e-commerce catalog, WhatsApp order builder, and protected SQLite back-office for **La Guarida — Tienda de Mascotas** (`Av. Rivadavia 2850, Santa Fe Capital, Argentina`).

Built around a **Japanese Language Textbook (*Kyōkasho*)** visual system, **WCAG 2.2 AA+** accessibility, **zero-trust OWASP ASVS 5.0** validation, and **SEO + AI Search (GEO)** discoverability.

![La Guarida — Admin Panel & Kyōkasho Design System](./docs/screenshots/admin-panel.png)

---

## Table of Contents
1. [Project Status & Pre-Launch Roadmap](#1-project-status--pre-launch-roadmap)
2. [Problem & Product Scope](#2-problem--product-scope)
3. [Design & Engineering Workflow (CV / Portfolio Overview)](#3-design--engineering-workflow-cv--portfolio-overview)
4. [Visual Direction & Design Token Architecture](#4-visual-direction--design-token-architecture)
5. [System Architecture & Key Features](#5-system-architecture--key-features)
6. [Accessibility (WCAG 2.2 AA+) & Security Guarantees](#6-accessibility-wcag-22-aa--security-guarantees)
7. [SEO & AI Search (GEO) Architecture](#7-seo--ai-search-geo-architecture)
8. [Local Setup & Verification](#8-local-setup--verification)

---

## 1. Project Status & Pre-Launch Roadmap

**Current Status:** **Feature-Complete (Pre-Launch / Staging)**. All storefront, SQLite/Turso persistence, admin back-office, security, accessibility, and SEO/GEO features are implemented and verified locally (`npm run lint`, `test:security`, `test:a11y`, and `next build` all pass).

**Remaining Off-Site Launch Tasks:**
- [ ] Replace the placeholder WhatsApp mobile number in `src/config/site.ts` with the store's dedicated mobile line (fixed landline `0342 500-0000` and Google Business hours are already live).
- [ ] Load the shop's full supplier price list and custom product photos via `/admin`.
- [ ] Deploy to Vercel with production `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TURSO_DATABASE_URL`, and `NEXT_PUBLIC_SITE_URL`, then submit `/sitemap.xml` to Google Search Console and Bing Webmaster Tools (for ChatGPT Search indexing).

---

## 2. Problem & Product Scope

Local pet shops in Argentina often lose mobile customers to slow social-media DMs or bloated e-commerce checkouts that force account creation before showing bag weights or prices. Meanwhile, fluctuating supplier price lists require frequent bulk price updates or temporary *"consult price via WhatsApp"* modes.

**La Guarida** solves both sides:
- **Customers (`/`, `/tienda`)**: Browse by product type, pet (*Perro*, *Gato*, *Ambos*), package weight (`1 kg`–`20 kg`), brand, and veterinary diet (*Renal*, *Urinario*, *Senior*, *Hipoalergénico*), compare automatic **price-per-kilo (`$/kg`)**, switch bag sizes inside the cart drawer, choose **Home Delivery** or **Store Pickup (`Av. Rivadavia 2850`)**, and send a formatted WhatsApp order without creating an account.
- **Store Owner (`/admin`)**: Manage inventory, upload/compress WebP product photos, toggle stock per bag size, apply bulk brand percentage price adjustments or `% OFF` promotions, toggle global price visibility, manage dynamic categories, and track confirmed orders in SQLite.

---

## 2. Design & Engineering Workflow (CV / Portfolio Overview)

This project was built using a structured, 4-stage **Design Engineering Workflow** that bridges visual craft and production systems:

1. **Product Framing & Architectural Decisions (`PRODUCT.md` + `docs/decisions.md`)**
   - Scoped the MVP around real neighborhood buying habits in Santa Fe (*voseo* copy, Google Business hours, WhatsApp-first fulfillment, zero-friction checkout).
   - Documented technical trade-offs as Architecture Decision Records (ADRs) before writing abstractions.
2. **Design System & Token-First UI (`DESIGN.md` + `globals.css`)**
   - Defined a 3-tier CSS custom-property token architecture (Primitives → Semantic Roles → Layout/Scrollbars/Targets) and verified every foreground/background pair against WCAG 2.2 contrast ratios before building components.
   - Replaced generic template layouts with a *Kyōkasho* stationery aesthetic, Irasutoya spot illustrations, and native HTML primitives (`<dialog>`, `<details>`/`<summary>`, semantic `<fieldset>`/`<legend>`).
3. **Pragmatic Minimalism & Zero-Trust Engineering (`ponytail` + `Zod` + `node:sqlite`)**
   - Applied a minimalist decision ladder: zero external UI/icon/ORM bloat, built-in `node:sqlite` locally with a zero-dependency Turso HTTPS adapter for serverless deploys, and strict Zod validation at every trust boundary (forms, `localStorage`, admin APIs, JSON-LD).
4. **Automated Verification Gates (`test:a11y`, `test:security`, `lint`)**
   - Every change is gated by automated TypeScript checks (`tsc --noEmit`), 12 cybersecurity unit tests (SQLi, XSS, PHP/shell injection, `localStorage` tampering, HMAC-SHA256 session verification), and 15+ WCAG 2.2 AA/AAA contrast, DOM/ARIA, and anti-slop regression assertions.

---

## 3. Visual Direction & Design Token Architecture

Instead of a generic SaaS grid or nested card-in-card clutter, La Guarida uses an **Open Textbook (*Kyōkasho*)** aesthetic paired with commercial-free **Irasutoya** spot illustrations:

- **Surfaces & Subtle Texture**: Warm unbleached cream paper (`#F6F2E8` with a soft `#F1E6C8 → #EFE4C6` gradient), elevated stationery cards (`#FCFBF8`), and a subtle warm mustard paw-print margin watermark (`body::before`, concentrated on the outer margins below the sticky header).
- **Color Hierarchy**:
  - **Primary CTA (`#FFE89E` Butter CTA)**: Paired with `#26211D` Sumi Ink (`12.4:1` AAA contrast) and a `1.5px solid #9E770B` Ochre Border (WCAG 1.4.11 Non-Text Contrast).
  - **Active Filter / Weight Highlight (`#E6B84D` Mustard Active)**: `#26211D` text (`8.2:1` AAA) on active filters and selected bag-size pills.
  - **Teal Accents (`#285854` / `#528E88` / `#E4EFEF`)**: Highlighted text, prices per kilo, primary `"Mi Pedido"` button, and custom themed scrollbars (`scrollbar-color` + `prefers-contrast: more` support).
  - **Berry Brand Accent (`#9F195B`)**: Strictly reserved for the brand mark, active category tabs, and `"Más vendido"` badges.
- **Typography**: `Zen Maru Gothic` for headings + `Noto Sans JP` for body/UI, with `tabular-nums` on weights, quantities, and ARS prices, `line-height: 1.5`, and `16px` (`text-base`) mobile inputs to prevent forced iOS zoom.

---

## 4. System Architecture & Key Features

| Layer | Implementation | Key Files |
| :--- | :--- | :--- |
| **Landing & Local Hub** | SSR landing page with hero, category previews, Google Maps embed, official hours, and native `<details>` FAQ | [src/app/page.tsx](src/app/page.tsx), [src/config/site.ts](src/config/site.ts) |
| **Interactive Storefront** | Dynamic category tabs (auto-hiding empty categories), category-scoped pet/size/brand/diet filters, stable lowest-size-first sorting, and native `<dialog>` Cart Drawer with Delivery/Pickup toggle | [src/components/Storefront.tsx](src/components/Storefront.tsx), [src/app/tienda/page.tsx](src/app/tienda/page.tsx) |
| **Dual-Mode SQLite DB** | Node.js built-in `node:sqlite` (`./data/laguarida.sqlite`) locally + Turso HTTP pipeline adapter in production | [src/lib/db.ts](src/lib/db.ts) |
| **Protected Admin Panel** | HMAC-SHA256 `HttpOnly` auth, rate limiting, product/category CRUD, WebP photo compression, inline price/stock editing, bulk brand `%` adjustments, brand `% OFF` promotions, and Confirmed Orders Log | [src/components/AdminClient.tsx](src/components/AdminClient.tsx), [src/lib/admin-auth.ts](src/lib/admin-auth.ts), [src/app/api/admin/](src/app/api/admin/products/route.ts) |
| **SEO & AI Search (GEO)** | `PetStore`, `ItemList`, `Product`, `AggregateOffer`, and `FAQPage` JSON-LD, dynamic `/llms.txt`, `robots.ts`, `sitemap.ts`, and `1200×630` OpenGraph card | [src/lib/seo.ts](src/lib/seo.ts), [src/app/llms.txt/route.ts](src/app/llms.txt/route.ts), [src/app/opengraph-image.tsx](src/app/opengraph-image.tsx) |

---

## 5. Accessibility (WCAG 2.2 AA+) & Security Guarantees

### Accessibility (`src/lib/a11y.test.ts`)
- **Keyboard & Screen Readers**: WAI-ARIA `role="radiogroup"` / `role="radio"` with `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` navigation on bag weights, `aria-live="polite"` cart announcements, `aria-pressed` filter toggles, and skip-to-main-content link.
- **Sticky Focus Clearance & Touch Targets**: `scroll-padding-top` and `scroll-padding-bottom` prevent focused controls from hiding behind sticky bars; `8px` (`gap-2`) minimum spacing between interactive pills and pointer-aware `--target-size` (`44px` on `pointer: coarse`).
- **Motion & Contrast**: Full `prefers-reduced-motion: reduce` support and `prefers-contrast: more` scrollbar rules.

### Cybersecurity (`src/lib/security.ts`, `src/lib/admin-auth.ts`)
- **Zero-Trust Zod Validation**: Sanitizes control characters, caps field lengths, and enforces allowlists across checkout inputs, `localStorage` cart/customer payloads, and admin mutations.
- **Tamper-Proof WhatsApp Links**: Built exclusively via `URL` + `URLSearchParams`.
- **Auth, Demo Sandbox & Headers**: `crypto.scryptSync` + `crypto.timingSafeEqual` password check, HMAC-SHA256 `HttpOnly; SameSite=Strict` session cookie, login & order rate limiters, optional `NEXT_PUBLIC_DEMO_MODE=true` read-only server guard (lets portfolio visitors test `/admin` in a browser-local sandbox without mutating SQLite), and strict CSP / `X-Frame-Options: DENY` / `nosniff` headers in [next.config.ts](next.config.ts).

---

## 6. SEO & AI Search (GEO) Architecture

Designed for both local Google rankings and AI retrieval engines (ChatGPT Search, Perplexity, Gemini, Claude):
- **`/llms.txt`**: Dynamically reads SQLite in real time to serve a structured Markdown briefing of store details, Santa Fe neighborhoods served, live ARS prices, `$/kg`, and stock status.
- **`robots.ts` & `sitemap.ts`**: Explicitly welcomes `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Googlebot`, `Google-Extended`, and `Bingbot` on public routes while blocking `/admin` and `/api/`.
- **JSON-LD Knowledge Graph**: Safe inline `<script type="application/ld+json">` (`safeJsonLd` escaping without `dangerouslySetInnerHTML`) emitting live `Product` and `AggregateOffer` schemas per category.

---

## 7. Local Setup & Verification

```bash
# 1. Install dependencies
npm install

# 2. Optional: configure environment variables (see .env.example)
cp .env.example .env.local

# 3. Run automated verification suites
npm run lint           # TypeScript strict typecheck
npm run test:security  # 12 cybersecurity, Zod, HMAC & order schema tests
npm run test:a11y      # WCAG 2.2 contrast, ARIA, text-size & SEO checks

# 4. Start development server (http://localhost:3000)
npm run dev
```

*Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod, and Node.js `node:sqlite`.*
