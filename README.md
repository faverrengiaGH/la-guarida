# La Guarida

**English** | [Español](./README.es.md) · **Live Demo:** https://la-guarida-one.vercel.app/

Online catalog, WhatsApp order builder, and admin back-office built for **La Guarida**, a pet shop in Santa Fe Capital, Argentina.

Built with Next.js 15, React 19, TypeScript, Tailwind CSS v4, Zod, and SQLite (`node:sqlite` locally, Turso HTTP API in production).

---

## Screenshots

### Landing Page (`/`)
![La Guarida Landing Page](./docs/screenshots/landing.png)

### Storefront Catalog (`/tienda`)
![La Guarida Storefront Catalog](./docs/screenshots/storefront.png)

### Admin Back-Office (`/admin` — Browser-Local Sandbox in Demo Mode)
![La Guarida Admin Panel](./docs/screenshots/admin-panel.png)

---

## Why This Exists

Local pet shops in Argentina usually take orders over WhatsApp. Customers already know what brand and bag size they buy (`1 kg`, `3 kg`, `15 kg`), so forcing account registration or credit card checkouts just loses mobile sales. On the store side, frequent supplier price changes mean the owner needs a fast way to update prices by brand in bulk, or hide prices temporarily and switch to *"ask via WhatsApp"* mode.

- **For customers (`/`, `/tienda`)**: Filter by category, pet, bag weight, brand, or veterinary diet (*Renal*, *Urinario*, *Senior*), compare automatic price-per-kilo (`$/kg`), switch bag sizes inside the cart drawer, choose home delivery or store pickup, and open a pre-filled WhatsApp message with the order.
- **For the store owner (`/admin`)**: Manage products and dynamic categories, upload/compress WebP photos, edit stock and prices inline, run bulk brand `%` adjustments or `% OFF` promotions, toggle storewide price visibility, and review confirmed orders logged in SQLite.

---

## Project Status

**Feature-complete (pre-launch showcase).** All public storefront features, admin CRUD, security checks, accessibility checks, and SEO endpoints are implemented. On the public Vercel demo, `NEXT_PUBLIC_DEMO_MODE=true` is enabled and real store contact details are replaced with Santa Fe placeholder data for privacy.

**Pending before production launch (private deployment):**
- [ ] Replace demo phone/WhatsApp and placeholder address in `src/config/site.ts` with the store's live contact details.
- [ ] Upload the shop's real supplier price list and product photos in `/admin`.
- [ ] Deploy with production `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TURSO_DATABASE_URL`, and `NEXT_PUBLIC_SITE_URL`, then submit `/sitemap.xml` to Google Search Console and Bing Webmaster Tools.

---

## How It Was Built (Workflow)

1. **Scope & Trade-offs ([PRODUCT.md](./PRODUCT.md), [docs/decisions.md](./docs/decisions.md))**: Scoped around WhatsApp fulfillment and dual-mode SQLite instead of a payment gateway and Postgres, keeping hosting free and maintenance minimal.
2. **Design System ([DESIGN.md](./DESIGN.md), [globals.css](./src/app/globals.css))**: Warm cream paper palette (`#F6F2E8`) with `Zen Maru Gothic` + `Noto Sans JP`, Irasutoya spot illustrations, and CSS custom properties verified for WCAG 2.2 AA/AAA contrast.
3. **Implementation**: Built with native web primitives (`<dialog>`, `<details>`/`<summary>`, `<fieldset>`), Zod schemas at all input/storage boundaries ([security.ts](./src/lib/security.ts)), `scryptSync` + HMAC-SHA256 `HttpOnly` auth ([admin-auth.ts](./src/lib/admin-auth.ts)), and dynamic Schema.org JSON-LD + `/llms.txt` ([seo.ts](./src/lib/seo.ts)).
4. **Verification**: Automated checks in `src/lib/security.test.ts` (12 tests covering injection payloads, `localStorage` tampering, HMAC tokens, and order schemas) and `src/lib/a11y.test.ts` (15 WCAG contrast pairs, ARIA keyboard navigation, text sizes, and SEO checks).

---

## Running Locally

```bash
npm install
cp .env.example .env.local   # optional; defaults work locally in dev

npm run lint                 # TypeScript check
npm run test:security        # security & validation suite
npm run test:a11y            # contrast, ARIA & SEO suite

npm run dev                  # http://localhost:3000
```

When `NEXT_PUBLIC_DEMO_MODE=true` is set (as on the public Vercel demo), server-side writes to `/api/admin/*` and `/api/orders` are disabled and `/admin` runs in a browser-local sandbox so visitors can test every control without affecting the shared catalog.

## License

[MIT](./LICENSE)
