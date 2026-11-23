# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + React 19 + TypeScript + Tailwind CSS + Zod (strict input & storage validation).

## Users

Local pet owners in Santa Fe Capital, Argentina (and nearby neighborhoods) browsing primarily on mobile devices with varying levels of technological familiarity. They are looking for specific dog and cat food brands/weights (including specialized dietary food like Renal, Urinary, Senior, or Puppy/Kitten), sanitary litter (*piedritas*), toys, and leashes/harnesses, and prefer ordering via WhatsApp rather than creating accounts or entering credit card details online.

## Product Purpose

Establish a fast, accessible, and trustworthy online catalog for **La Guarida Tienda de Mascotas** that lets local customers browse products by category, animal, brand, and specialized dietary need, build an itemized shopping list with specific package weights, and submit their order with delivery details directly through a pre-filled WhatsApp message.

## Positioning

A zero-friction, neighborhood-first digital catalog tailored to Santa Fe pet owners: no user registration, no dark-pattern marketing popups, instant scannability across brands and weights, and a configurable price visibility toggle (`showPrices`) that adapts smoothly between transparent pricing and direct WhatsApp price inquiries when supplier lists are updating.

## Operating Context

- Customers frequently know the exact food brand and package weight (`1.5 kg`, `3 kg`, `15 kg`, `20 kg`) their pet eats, or are filtering by a vet-recommended dietary condition (*Renal*, *Urinario*, *Senior*, *Control de Peso*).
- Orders conclude by launching a pre-filled WhatsApp deep link (`https://wa.me/<phone>?text=...`) containing the itemized product list, selected package weights, quantities, and the customer's delivery information (*Nombre*, *Teléfono de contacto*, *Dirección en Santa Fe Capital*, and optional delivery notes).

## Capabilities and Constraints

- **Catalog-First Storefront**: Combines a welcoming textbook-style header directly with the filterable product catalog on the home view—no separate marketing splash page.
- **Multi-Faceted Filtering**: Filter by primary category (*Alimentos*, *Piedritas*, *Húmedos*, *Juguetes*, *Correas y Arneses*, *Rascadores*), animal (*Perro*, *Gato*), brand (*Excellent*, *Royal Canin*, *Pro Plan*, etc.), and specialized dietary requirement.
- **Configurable Price Display (`showPrices: boolean`)**: Admin-controlled configuration flag that toggles price tags on product weight variants and estimated cart subtotals on or off across the entire site.
- **Unconfirmed Business Placeholders (Must Remain Configurable in `src/config/site.ts`)**:
  - Official WhatsApp phone number.
  - Confirmed product inventory, photos, and final descriptions.
  - Exact opening hours, delivery fee rules, and social media URLs.
- **Security Constraints**:
  - Zero raw string concatenation for URLs; all WhatsApp deep links use `URL` and `URLSearchParams`.
  - All user inputs (*Nombre*, *Teléfono*, *Dirección*, *Notas*, search queries) and `localStorage` cart payloads are validated and constrained through strict **Zod** schemas to prevent XSS, URL parameter smuggling, and prototype pollution.
  - Strict HTTP security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) enforced via `next.config.ts`.

## Brand Commitments

- **Name**: La Guarida — Tienda de Mascotas (Santa Fe Capital, Argentina).
- **Language & Voice**: Natural Argentine Spanish (*voseo*: *"Armá tu pedido"*, *"Elegí el peso"*, *"Te lo enviamos en Santa Fe"*). Friendly, helpful, direct, never corporate or robotic.
- **Visual Assets**:
  - Existing brand logo mark featuring the doghouse/den arch (*guarida*) with a negative-space paw and bone (`Slackey` display typeface confined strictly to the logo mark).
  - Commercial-free **Irasutoya** (`いらすとや`) Japanese spot illustrations used as warm wayfinding mascots on category headers and empty states.

## Product Principles

1. **Quick Browsing over Offers and Journeys**: Pet owners often know exactly what they want. Make Brand, Animal (*Perro*/*Gato*), Dietary need, Package Weight (`3 kg` / `15 kg`), and Price (when enabled) immediately scannable on the first screen. Never interrupt with pop-ups or multi-page checkout funnels.
2. **Only the Necessary over Lifetime Users**: A recurring customer returns because their pet needs food and the service is fast, not because of accounts or newsletters. Ask only for the delivery essentials (*Nombre*, *Teléfono*, *Dirección en Santa Fe*, optional *Notas*) right before launching WhatsApp.
3. **Ease of Browsing over Complex Design**: Use clean, high-density open catalog rows/grids, tactile weight-selection buttons, and straightforward filters. Never use carousels where a grid/list belongs, sliders where discrete buttons belong, or decorative animations that delay content.

## Accessibility & Inclusion

- Target **WCAG 2.2 Level AA+** (and AAA contrast on primary text and action buttons).
- Full keyboard navigation (`Tab`, `Arrow` keys on weight radio pills, `Escape` to close the native `<dialog>` cart drawer).
- Minimum `44×44px` touch targets on mobile interactive controls; `aria-live="polite"` announcements when adding items or updating cart quantities; full respect for `prefers-reduced-motion: reduce`.
