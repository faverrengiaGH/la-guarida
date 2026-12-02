# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Zod + Dual-Mode SQLite (`node:sqlite` locally + Turso HTTPS adapter in cloud).

## Users

1. **Customers**: Local pet owners in Santa Fe Capital, Argentina (and nearby neighborhoods) browsing primarily on mobile devices. They look for specific dog and cat food brands/weights (including specialized dietary food like Renal, Urinary, Senior, or Puppy/Kitten), sanitary litter (*piedritas*), wet food, toys, and leashes/harnesses, and prefer ordering via WhatsApp rather than creating accounts or entering credit card details online.
2. **Store Owner / Staff (`/admin`)**: Needs a fast, password-protected back office to adjust supplier prices in bulk by brand, activate `% OFF` promotions, toggle stock per bag size, manage categories, and review incoming confirmed orders.

## Product Purpose

Establish a fast, accessible, and trustworthy online catalog for **La Guarida — Tienda de Mascotas** that lets local customers browse products by category, animal, brand, size, and specialized dietary need, build an itemized shopping list with specific package weights, choose home delivery or store pickup (`Av. Rivadavia 2850`), and submit their order directly through a pre-filled WhatsApp message—while logging confirmed orders in SQLite for the shop owner.

## Positioning

A zero-friction, neighborhood-first digital catalog tailored to Santa Fe pet owners: no user registration, no dark-pattern marketing popups, instant scannability across brands, weights, and `$/kg`, and a configurable price visibility toggle (`showPrices`) that adapts smoothly between transparent pricing and direct WhatsApp price inquiries when supplier lists are updating.

## Operating Context

- **Landing Page (`/`)**: Introduces the store, featured categories, Google Maps embed, official hours, phone, and an answer-first FAQ section for both visitors and AI search engines.
- **Catalog Storefront (`/tienda`)**: Defaults each card to its lowest weight/size variant, calculates `$/kg`, keeps card positions stable when toggling sizes, and remembers repeat customers' delivery/pickup details in `localStorage`.
- **WhatsApp Fulfillment + Order Log**: Submitting the order form opens `https://wa.me/<phone>?text=...` synchronously and asynchronously records a verified price/item snapshot in SQLite (`POST /api/orders`) so the shop owner can track pending/delivered/cancelled orders in `/admin`.

## Capabilities and Constraints

- **Dynamic Categories & Auto-Hiding**: Categories are managed in SQLite; any category with `0` products stays visible in `/admin` and automatically hides from public browsing.
- **Category-Scoped Filtering**:
  - `Marca` and `Etapa o Dieta Especial` filters appear exclusively when `Alimentos` is selected.
  - `Tamaño / Peso` dynamically lists only sizes available in the active category and auto-selects that size on matching cards.
  - `Piedritas` and `Rascadores` are scoped to `Gato`; all other categories support `Gato`, `Perro`, and `Ambos`.
- **Configurable Price Display (`showPrices: boolean`)**: Stored in SQLite `site_settings`; toggles prices and estimated cart subtotals on/off across the entire storefront (switching sort to A–Z when hidden).
- **Unconfirmed Business Placeholders (Must Remain Configurable in `src/config/site.ts`)**:
  - Official WhatsApp mobile number (`whatsappNumber`, currently placeholder while landline `0342 500-0000` is confirmed).
  - Final store inventory and supplier prices (managed via `/admin`).
- **Security Constraints**:
  - Zero raw string concatenation for URLs; all WhatsApp deep links use `URL` and `URLSearchParams`.
  - All user inputs, `localStorage` cart/customer payloads, and admin mutations are validated through strict **Zod** schemas (`src/lib/security.ts`, `src/lib/db.ts`).
  - `/admin` and `/api/admin/*` are gated by `scryptSync` + `timingSafeEqual` password verification, rate limiting, and HMAC-SHA256 `HttpOnly; SameSite=Strict` cookies (`src/lib/admin-auth.ts`).
  - Strict HTTP security headers enforced via `next.config.ts`.

## Brand Commitments

- **Name**: La Guarida — Tienda de Mascotas (Santa Fe Capital, Argentina).
- **Physical Address**: Av. Rivadavia 2850, S3000 Santa Fe (`https://www.google.com/maps?q=Santa+Fe+Capital,+Argentina`).
- **Official Opening Hours (Google Business)**: Lunes a Viernes de 9:00 a 12:30 y 17:00 a 19:30 hs · Sábados de 9:30 a 13:00 hs · Domingos cerrado.
- **Official Store Phone (Google Business)**: `0342 500-0000`.
- **Language & Voice**: Natural Argentine Spanish (*voseo*: *"Armá tu pedido"*, *"Elegí el peso"*, *"Te lo enviamos en Santa Fe"*). Friendly, helpful, direct, never corporate or robotic.
- **Visual Assets**:
  - Official brand logo mark featuring the doghouse/den arch (*guarida*) with a negative-space paw and bone.
  - Commercial-free **Irasutoya** (`いらすとや`) Japanese spot illustrations used as warm wayfinding mascots, with optional admin-uploaded WebP photos.

## Accessibility & Inclusion

- Target **WCAG 2.2 Level AA+** (and AAA contrast on primary text and action buttons).
- Full keyboard navigation (`Tab`, `Arrow` keys on weight radio pills, `Escape` to close the native `<dialog>` cart drawer), `scroll-padding` clearance for sticky bars, and `16px` mobile inputs.
- Pointer-aware touch targets (`44×44px` on coarse pointers), `aria-live="polite"` cart announcements, `prefers-reduced-motion: reduce`, and `prefers-contrast: more` scrollbar support.
