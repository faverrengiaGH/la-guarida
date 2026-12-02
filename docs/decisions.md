# Architecture & Design Engineering Decision Records (ADRs)

This log documents the key product, design-system, accessibility, and cybersecurity decisions made while building **La Guarida — Tienda de Mascotas**.

---

## ADR-001: Dual-Mode SQLite (`node:sqlite` + Turso HTTPS) Over Heavy ORMs
- **Context**: The store needed dynamic inventory, bulk supplier price updates, custom categories, and a confirmed orders log without adding complex Postgres/ORM infrastructure or breaking zero-config local development.
- **Decision**: Build a lightweight, parameterized SQL adapter (`src/lib/db.ts`) using Node.js built-in `node:sqlite` (`DatabaseSync`) for local development (`./data/laguarida.sqlite`) and a zero-dependency `fetch` pipeline adapter for Turso Cloud SQLite when `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set.
- **Consequences**:
  - Zero external database client dependencies and instant local startup.
  - Same-file Zod schemas validate every mutation before executing positional `?` SQL queries.

---

## ADR-002: Japanese Language Textbook ("Kyōkasho") Aesthetic & Clean Product Cards
- **Context**: The original print kit used high-saturation colors (`#FFD666` with `1.89:1` failing text contrast) and `Slackey`. Generic AI-generated storefronts also suffer from nested card-in-card clutter, CAD dot-grid backgrounds, and decorative status dots.
- **Decision**:
  1. Confine `Slackey` strictly to the brand mark and pair `Zen Maru Gothic` + `Noto Sans JP` across warm unbleached cream surfaces (`#F6F2E8`) with a subtle mustard paw-print margin watermark.
  2. Replace nested image boxes and internal card dividers with clean `#FCFBF8` product cards where Irasutoya illustrations sit directly on the card surface.
  3. Enforce `#FFE89E` (Butter CTA) + `#26211D` (`12.4:1` AAA) and `#E6B84D` (Mustard Active) for selected pills, reserving `#9F195B` (Berry) for the logo, active category tabs, and `"Más vendido"` badges while using Teal (`#285854`) for highlighted text.

---

## ADR-003: Zero-Trust Validation, HMAC Admin Auth & Tamper-Proof WhatsApp URLs
- **Context**: Untrusted input enters through checkout fields, `localStorage` cart/customer profiles, search queries, and `/api/admin/*` endpoints.
- **Decision**:
  1. Validate all checkout fields and `localStorage` payloads via strict **Zod** allowlists (`src/lib/security.ts`), stripping ASCII control characters and rejecting HTML/SQL/shell metacharacters.
  2. Construct `https://wa.me/` deep links exclusively via `URL` and `URLSearchParams`.
  3. Gate `/admin` and `/api/admin/*` with `crypto.scryptSync` + `crypto.timingSafeEqual` password verification, per-IP login rate limiting, and HMAC-SHA256 `HttpOnly; SameSite=Strict` cookies (`withAdminAuth` in `src/lib/admin-auth.ts`).
  4. Enforce strict HTTP security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) in `next.config.ts`.

---

## ADR-004: Non-Blocking Confirmed Orders Log & Delivery/Pickup Toggle
- **Context**: While WhatsApp is the primary communication channel, customers occasionally close the WhatsApp tab before hitting send, or choose store pickup (`Av. Rivadavia 2850`) instead of home delivery.
- **Decision**:
  1. Add an `"Envío a domicilio"` vs. `"Retiro por Av. Rivadavia 2850"` toggle in the Cart Drawer and persist validated repeat-customer details in `localStorage`.
  2. Open the WhatsApp URL synchronously on submit (preventing mobile popup blockers) while firing a non-blocking `POST /api/orders` (`keepalive: true`) that computes and stores an immutable price/item snapshot in SQLite (`orders` table) for `/admin`.

---

## ADR-005: SEO & Generative Engine Optimization (GEO / AI Search)
- **Context**: Local customers increasingly ask AI search assistants (ChatGPT Search, Perplexity, Gemini) as well as Google for pet food delivery in Santa Fe Capital.
- **Decision**:
  1. Serve a live SQLite-backed `/llms.txt` briefing alongside AI-crawler-welcoming `robots.ts` (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`) and dynamic `sitemap.ts`.
  2. Emit safe inline Schema.org JSON-LD (`PetStore`, `ItemList`, `Product`, `AggregateOffer`, `FAQPage`) via React text children (`safeJsonLd` escaping `<`, `>`, `&` without `dangerouslySetInnerHTML`) and a native `<details>`/`<summary>` FAQ section on `/`.

---

## ADR-006: Ponytail Pragmatic Minimalism
- **Context**: Feature iterations risk accumulating duplicate API boilerplate, unused exports, and unnecessary client dependencies.
- **Decision**: Apply the 7-rung Ponytail Decision Ladder (`withAdminAuth` shared API guard, `resolveTiendaState` shared loader, `handleRadioArrowKey` shared keyboard helper, native `<dialog>` and `<details>` primitives) while preserving all security, accessibility, and test guardrails.
