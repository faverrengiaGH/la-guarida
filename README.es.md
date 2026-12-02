# La Guarida — Tienda de Mascotas (Santa Fe Capital)

[English](./README.md) | **Español** · **Demo en Vivo:** https://la-guarida-one.vercel.app/ *(sandbox `/admin` en modo lectura habilitado)*

Catálogo digital, armador de pedidos por WhatsApp y panel de administración con SQLite para **La Guarida — Tienda de Mascotas** (`Av. Rivadavia 2850, Santa Fe Capital, Argentina`).

Diseñado y construido con una estética editorial inspirada en **libros de texto japoneses (*Kyōkasho*)**, accesibilidad **WCAG 2.2 AA+**, validación **Zero-Trust (OWASP ASVS 5.0)** y optimización para **SEO tradicional y buscadores con IA (GEO)**.

![La Guarida — Panel de Administración y Sistema Visual Kyōkasho](./docs/screenshots/admin-panel.png)

---

## Índice
1. [Estado del Proyecto y Hoja de Ruta Pre-Lanzamiento](#1-estado-del-proyecto-y-hoja-de-ruta-pre-lanzamiento)
2. [Problema y Alcance del Producto](#2-problema-y-alcance-del-producto)
3. [Flujo de Trabajo de Diseño e Ingeniería (CV / Entrevistas)](#3-flujo-de-trabajo-de-diseño-e-ingeniería-cv--entrevistas)
4. [Dirección Visual y Arquitectura de Tokens](#4-dirección-visual-y-arquitectura-de-tokens)
5. [Arquitectura del Sistema y Funcionalidades Clave](#5-arquitectura-del-sistema-y-funcionalidades-clave)
6. [Garantías de Accesibilidad (WCAG 2.2 AA+) y Ciberseguridad](#6-garantías-de-accesibilidad-wcag-22-aa-y-ciberseguridad)
7. [Arquitectura de SEO y Búsqueda con IA (GEO)](#7-arquitectura-de-seo-y-búsqueda-con-ia-geo)
8. [Instalación Local y Verificación](#8-instalación-local-y-verificación)

---

## 1. Estado del Proyecto y Hoja de Ruta Pre-Lanzamiento

**Estado actual:** **Funcionalidades completas (Pre-lanzamiento / Staging)**. Toda la tienda, persistencia SQLite/Turso, panel de administración, seguridad, accesibilidad y SEO/GEO están implementados y verificados (`npm run lint`, `test:security`, `test:a11y` y `next build` pasan sin errores).

**Tareas pendientes fuera del código antes de salir a producción:**
- [ ] Reemplazar el número de celular placeholder de WhatsApp en `src/config/site.ts` por la línea móvil definitiva del local (el teléfono fijo `0342 500-0000` y los horarios de Google Business ya están cargados).
- [ ] Cargar la lista completa de precios actuales y fotos del inventario desde `/admin`.
- [ ] Desplegar en Vercel con las variables de producción (`ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TURSO_DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`) y enviar `/sitemap.xml` a Google Search Console y Bing Webmaster Tools (indexación para ChatGPT Search).

---

## 2. Problema y Alcance del Producto

Los pet shops locales suelen perder ventas móviles por depender únicamente de mensajes sueltos en redes sociales o usar carritos complejos que obligan al cliente a registrarse antes de ver precios por kilo. Al mismo tiempo, las listas de precios de proveedores cambian con frecuencia y requieren ajustes masivos rápidos o modos temporales de *"consultar precio por WhatsApp"*.

**La Guarida** resuelve ambos frentes:
- **Clientes (`/`, `/tienda`)**: Filtran por categoría, mascota (*Perro*, *Gato*, *Ambos*), peso/tamaño (`1 kg`–`20 kg`), marca y dieta veterinaria (*Renal*, *Urinario*, *Senior*, *Hipoalergénico*), comparan el **precio por kilo (`$/kg`)** calculado automáticamente, cambian tamaños dentro del carrito, eligen **Envío a domicilio** o **Retiro por Av. Rivadavia 2850**, y envían el pedido armado por WhatsApp sin crear cuenta.
- **Dueño del Local (`/admin`)**: Gestiona productos y categorías dinámicas, sube fotos comprimidas a WebP, actualiza precios y stock en línea, aplica aumentos o promociones `% OFF` masivas por marca, activa/oculta precios globalmente y consulta el **Registro de Pedidos Confirmados** en SQLite.

---

## 2. Flujo de Trabajo de Diseño e Ingeniería (CV / Entrevistas)

El proyecto se desarrolló con un **flujo de trabajo estructurado en 4 etapas** que une criterio visual e ingeniería de software:

1. **Definición de Producto y Decisiones Arquitectónicas (`PRODUCT.md` + `docs/decisions.md`)**
   - Alcance centrado en hábitos reales de compra en Santa Fe (*voseo* natural, horarios reales de Google Business, cierre por WhatsApp sin fricción).
   - Registro explícito de compromisos técnicos mediante Architecture Decision Records (ADRs).
2. **Sistema de Diseño y UI basada en Tokens (`DESIGN.md` + `globals.css`)**
   - Arquitectura de CSS Custom Properties en 3 niveles (Primitivos → Roles Semánticos → Layout/Scrollbars/Targets), validando cada par de contraste contra WCAG 2.2 antes de maquetar componentes.
   - Estética de papelería *Kyōkasho* con ilustraciones *Irasutoya* y primitivas nativas de la plataforma web (`<dialog>`, `<details>`/`<summary>`, `<fieldset>`/`<legend>`).
3. **Minimalismo Pragmático e Ingeniería Zero-Trust (`ponytail` + `Zod` + `node:sqlite`)**
   - Aplicación de una regla estricta anti-sobreingeniería: cero dependencias innecesarias de UI, íconos u ORM; uso de `node:sqlite` nativo en local con adaptador HTTPS a Turso para despliegues serverless, y validación Zod en cada frontera de confianza.
4. **Compuertas Automatizadas de Calidad (`test:a11y`, `test:security`, `lint`)**
   - Cada cambio se verifica con chequeo estricto de TypeScript (`tsc --noEmit`), 12 pruebas unitarias de ciberseguridad (SQLi, XSS, inyección PHP/shell, manipulación de `localStorage`, firmas HMAC-SHA256) y 15+ aserciones de contraste WCAG 2.2 AA/AAA, DOM/ARIA y SEO.

---

## 3. Dirección Visual y Arquitectura de Tokens

En lugar de una plantilla genérica o tarjetas anidadas, La Guarida adopta una estética de **Libro de Texto / Papelería (*Kyōkasho*)**:

- **Superficies y Textura**: Papel crema cálido (`#F6F2E8` con degradado suave `#F1E6C8 → #EFE4C6`), tarjetas `#FCFBF8` y una marca de agua sutil de huellitas en tono mostaza (`#D49B1A`) concentrada en los márgenes laterales por debajo del encabezado.
- **Jerarquía de Color**:
  - **Botón Principal (`#FFE89E` Manteca)**: Texto `#26211D` (`12.4:1` contraste AAA) y borde `1.5px solid #9E770B` (WCAG 1.4.11).
  - **Filtros y Tamaños Activos (`#E6B84D` Mostaza)**: Texto `#26211D` (`8.2:1` AAA) en filtros activos y selectores de peso.
  - **Acentos Teal (`#285854` / `#528E88` / `#E4EFEF`)**: Textos destacados, lecturas `$/kg`, botón `"Mi Pedido"` y barra de scroll temática (`scrollbar-color` con soporte `prefers-contrast: more`).
  - **Acento Berry (`#9F195B`)**: Reservado exclusivamente para el logo, la cinta tricolor del header, la pestaña de categoría activa y las etiquetas `"Más vendido"`.
- **Tipografía**: `Zen Maru Gothic` en títulos y `Noto Sans JP` en cuerpo/controles, con `tabular-nums` en pesos y precios, `line-height: 1.5` y tamaño mínimo `16px` (`text-base`) en inputs móviles para evitar zoom forzado en iOS.

---

## 4. Arquitectura del Sistema y Funcionalidades Clave

| Capa | Implementación | Archivos Clave |
| :--- | :--- | :--- |
| **Inicio y Mapa Local** | Página SSR con categorías destacadas, mapa de Google Maps, horarios oficiales y FAQ nativo con `<details>` | [src/app/page.tsx](src/app/page.tsx), [src/config/site.ts](src/config/site.ts) |
| **Tienda Interactiva** | Pestañas dinámicas (ocultan categorías vacías), filtros por mascota/peso/marca/dieta, orden estable por menor peso y drawer `<dialog>` con Envío/Retiro | [src/components/Storefront.tsx](src/components/Storefront.tsx), [src/app/tienda/page.tsx](src/app/tienda/page.tsx) |
| **Base SQLite Dual-Mode** | `node:sqlite` nativo (`./data/laguarida.sqlite`) en local + adaptador HTTP a Turso en la nube | [src/lib/db.ts](src/lib/db.ts) |
| **Panel Admin Protegido** | Login HMAC-SHA256 `HttpOnly` con rate-limit, CRUD de productos/categorías, compresión WebP, edición inline, promociones por marca y Registro de Pedidos | [src/components/AdminClient.tsx](src/components/AdminClient.tsx), [src/lib/admin-auth.ts](src/lib/admin-auth.ts), [src/app/api/admin/](src/app/api/admin/products/route.ts) |
| **SEO y Búsqueda IA (GEO)** | JSON-LD (`PetStore`, `ItemList`, `Product`, `AggregateOffer`, `FAQPage`), `/llms.txt` en vivo, `robots.ts`, `sitemap.ts` y tarjeta OpenGraph `1200×630` | [src/lib/seo.ts](src/lib/seo.ts), [src/app/llms.txt/route.ts](src/app/llms.txt/route.ts), [src/app/opengraph-image.tsx](src/app/opengraph-image.tsx) |

---

## 5. Garantías de Accesibilidad (WCAG 2.2 AA+) y Ciberseguridad

### Accesibilidad (`src/lib/a11y.test.ts`)
- **Teclado y Lectores de Pantalla**: Grupos `role="radiogroup"` / `role="radio"` con navegación por flechas en selectores de peso, región `aria-live="polite"` para confirmaciones del carrito, `aria-pressed` en filtros y enlace *Saltar al contenido principal*.
- **Espaciado y Foco**: `scroll-padding-top` y `scroll-padding-bottom` para evitar que barras sticky tapen elementos enfocados; separación mínima de `8px` (`gap-2`) entre botones y área táctil adaptativa (`44px` en `pointer: coarse`).
- **Movimiento y Contraste**: Soporte completo para `prefers-reduced-motion: reduce` y `prefers-contrast: more`.

### Ciberseguridad (`src/lib/security.ts`, `src/lib/admin-auth.ts`)
- **Validación Zero-Trust con Zod**: Limpieza de caracteres de control, límites de longitud y listas blancas estrictas en checkout, `localStorage` y mutaciones del admin.
- **Enlaces WhatsApp Seguros**: Construidos únicamente mediante `URL` y `URLSearchParams`.
- **Autenticación, Modo Demo y Cabeceras HTTP**: Verificación de contraseña en tiempo constante (`crypto.scryptSync` + `crypto.timingSafeEqual`), cookies `HttpOnly; SameSite=Strict` firmadas con HMAC-SHA256, rate-limiting, modo opcional `NEXT_PUBLIC_DEMO_MODE=true` (permite a reclutadores probar `/admin` en un sandbox local del navegador sin modificar SQLite) y cabeceras `CSP`, `X-Frame-Options: DENY` y `nosniff` en [next.config.ts](next.config.ts).

---

## 6. Arquitectura de SEO y Búsqueda con IA (GEO)

Preparado tanto para Google Search/Maps como para motores de respuesta con IA (ChatGPT Search, Perplexity, Gemini, Claude):
- **`/llms.txt`**: Endpoint dinámico conectado a SQLite que expone en Markdown limpio la dirección, barrios de envío en Santa Fe, precios en ARS, `$/kg` y stock en tiempo real.
- **`robots.ts` y `sitemap.ts`**: Habilita explícitamente a `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Googlebot`, `Google-Extended` y `Bingbot` sobre las rutas públicas, bloqueando `/admin` y `/api/`.
- **Grafo JSON-LD**: Emisión segura de datos estructurados (`safeJsonLd` sin `dangerouslySetInnerHTML`).

---

## 7. Instalación Local y Verificación

```bash
# 1. Instalar dependencias
npm install

# 2. Opcional: configurar variables de entorno (ver .env.example)
cp .env.example .env.local

# 3. Ejecutar pruebas automatizadas y chequeo de tipos
npm run lint           # TypeScript (tsc --noEmit)
npm run test:security  # 12 pruebas de ciberseguridad, Zod, HMAC y pedidos
npm run test:a11y      # Contraste WCAG 2.2, ARIA, tamaños de texto y SEO

# 4. Iniciar servidor de desarrollo (http://localhost:3000)
npm run dev
```

*Desarrollado con Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod y `node:sqlite`.*
