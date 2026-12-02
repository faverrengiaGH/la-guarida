# La Guarida

[English](./README.md) | **Español** · **Demo en Vivo:** https://la-guarida-one.vercel.app/

Catálogo online, armador de pedidos por WhatsApp y panel de administración para **La Guarida**, una tienda de mascotas en Santa Fe Capital, Argentina.

Desarrollado con Next.js 15, React 19, TypeScript, Tailwind CSS v4, Zod y SQLite (`node:sqlite` en local, Turso HTTP API en producción).

---

## Capturas

### Página de Inicio (`/`)
![Página de inicio de La Guarida](./docs/screenshots/landing.png)

### Tienda y Catálogo (`/tienda`)
![Catálogo de la tienda La Guarida](./docs/screenshots/storefront.png)

### Panel de Administración (`/admin` — Sandbox local en modo demo)
![Panel de administración de La Guarida](./docs/screenshots/admin-panel.png)

---

## Por qué existe

En Argentina, la mayoría de los pet shops locales toman pedidos por WhatsApp. El cliente suele saber qué marca y peso compra (`1 kg`, `3 kg`, `15 kg`), así que pedirle crear una cuenta o cargar tarjeta en la web solo frena la venta desde el celular. Del lado del local, las listas de precios cambian seguido y hace falta poder actualizar porcentajes por marca de golpe o pasar temporalmente a *"consultar precio por WhatsApp"*.

- **Para clientes (`/`, `/tienda`)**: Filtros por categoría, mascota, peso de bolsa, marca y dieta veterinaria (*Renal*, *Urinario*, *Senior*), cálculo automático de precio por kilo (`$/kg`), cambio de tamaño dentro del carrito, elección entre envío a domicilio o retiro en local, y envío del pedido armado por WhatsApp.
- **Para el dueño (`/admin`)**: Alta y edición de productos y categorías, carga de fotos comprimidas a WebP, edición rápida de stock y precios, aumentos o promociones `% OFF` masivas por marca, encendido/apagado global de precios y registro de pedidos confirmados en SQLite.

---

## Estado del Proyecto

**Funcionalidades completas (demo pre-lanzamiento).** Toda la tienda, el panel admin, las pruebas de seguridad, accesibilidad y SEO están implementados. En el demo público de Vercel está activo `NEXT_PUBLIC_DEMO_MODE=true` y los datos de contacto reales se reemplazaron por datos ficticios de Santa Fe por privacidad.

**Pendiente para el lanzamiento privado:**
- [ ] Reemplazar el teléfono y dirección de ejemplo en `src/config/site.ts` por los datos reales del local.
- [ ] Cargar la lista de precios definitiva y fotos del inventario desde `/admin`.
- [ ] Desplegar con `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TURSO_DATABASE_URL` y `NEXT_PUBLIC_SITE_URL` de producción, y enviar `/sitemap.xml` a Google Search Console y Bing Webmaster Tools.

---

## Cómo se construyó (Flujo de trabajo)

1. **Alcance y decisiones ([PRODUCT.md](./PRODUCT.md), [docs/decisions.md](./docs/decisions.md))**: Se priorizó el cierre por WhatsApp y SQLite dual (`node:sqlite` + Turso) en lugar de pasarelas de pago o Postgres para mantener costos en cero.
2. **Sistema visual ([DESIGN.md](./DESIGN.md), [globals.css](./src/app/globals.css))**: Paleta cálida en papel crema (`#F6F2E8`) con `Zen Maru Gothic` + `Noto Sans JP`, ilustraciones *Irasutoya* y variables CSS verificadas para contraste WCAG 2.2 AA/AAA.
3. **Implementación**: Primitivas nativas (`<dialog>`, `<details>`/`<summary>`, `<fieldset>`), validación Zod en formularios y `localStorage` ([security.ts](./src/lib/security.ts)), autenticación `scryptSync` + cookies `HttpOnly` firmadas con HMAC-SHA256 ([admin-auth.ts](./src/lib/admin-auth.ts)), y datos estructurados JSON-LD + `/llms.txt` ([seo.ts](./src/lib/seo.ts)).
4. **Verificación**: Pruebas automatizadas en `src/lib/security.test.ts` (12 tests de inyección, manipulación de almacenamiento, HMAC y pedidos) y `src/lib/a11y.test.ts` (15 pares de contraste WCAG, navegación por teclado ARIA, tamaños de texto y SEO).

---

## Instalación local

```bash
npm install
cp .env.example .env.local   # opcional en desarrollo local

npm run lint                 # chequeo de TypeScript
npm run test:security        # pruebas de seguridad y validación
npm run test:a11y            # contraste, ARIA y SEO

npm run dev                  # http://localhost:3000
```

Con `NEXT_PUBLIC_DEMO_MODE=true` (como en el demo público de Vercel), las escrituras en `/api/admin/*` y `/api/orders` quedan bloqueadas en el servidor y `/admin` funciona como sandbox local en el navegador para poder probar todo sin alterar el catálogo público.

## Licencia

[MIT](./LICENSE)
