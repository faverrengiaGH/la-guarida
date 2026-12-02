---
name: La Guarida Tienda de Mascotas
description: Japanese language-textbook (Kyōkasho) editorial design system with warm cream paper surfaces, mustard paw-print margin watermark, Zen Maru Gothic rounded typography, mustard active highlights, 3-column product cards, and horizontal cart rows.
colors:
  cream-paper: "#F6F2E8"
  warm-card: "#FCFBF8"
  border-sand: "#D8D0C1"
  border-strong: "#B8B0A2"
  sumi-ink: "#26211D"
  ink-muted: "#635A52"
  butter-banner: "#FFF6D6"
  butter-cta: "#FFE89E"
  mustard-active: "#E6B84D"
  mustard-border: "#D4B24C"
  ochre-border: "#9E770B"
  ochre-deep: "#5E4300"
  sage-base: "#528E88"
  sage-tint: "#E4EFEF"
  sage-deep: "#285854"
  berry-logo: "#9F195B"
  azuki-tint: "#F3E6EC"
  azuki-deep: "#5C1936"
  status-error: "#9E2A2B"
typography:
  hero:
    fontFamily: "'Zen Maru Gothic', sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.2
  display:
    fontFamily: "'Zen Maru Gothic', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "'Zen Maru Gothic', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "'Zen Maru Gothic', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "'Noto Sans JP', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Noto Sans JP', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.25
  caption:
    fontFamily: "'Noto Sans JP', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.35
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
---

# Design System: La Guarida Tienda de Mascotas

## Overview

**Creative North Star: "The Friendly Japanese Language Textbook (Kyōkasho Storefront)"**

La Guarida pairs warm unbleached paper surfaces (`#F6F2E8` with a soft vertical gradient `#F1E6C8 → #EFE4C6` and a subtle `#D49B1A` mustard paw-print margin watermark below the sticky header) and elevated stationery cards (`#FCFBF8`) with rounded Kyōkasho headings (`Zen Maru Gothic`), a warm butter-yellow guidance banner (`#FFF6D6`), Teal semantic accents (`#285854` / `#528E88`), and warm mustard active highlights (`#E6B84D`).

The storefront uses a 12-column CSS Grid (`3` columns for category-scoped filters, `9` columns for a `3`-column grid of equal-height product cards showing illustration/photo, brand/pet/diet metadata, weight selector pills, price alongside `$/kg`, and a full-width add button), while the native `<dialog>` cart drawer uses horizontal ledger rows with an inline bag-size switcher.

## Color Roles & Strict Boundaries

### Primary Actions & Highlights
- **Butter CTA** (`#FFE89E`): Primary action fill for *"Agregar al pedido"* and *"Mandar pedido por WhatsApp"* (`12.4:1` AAA contrast with `#26211D` text), framed by an **Ochre Border** (`#9E770B`).
- **Mustard Active** (`#E6B84D`): Active highlight fill for selected pet/brand/size filters and selected package weight pills (`8.2:1` AAA contrast with `#26211D` text).
- **Butter Banner** (`#FFF6D6`): Warm callout fill for guidance and price-visibility cards, bordered by **Mustard Border** (`#D4B24C`).

### Teal & Berry Accents
- **Sage Deep / Teal** (`#285854`) & **Sage Tint** (`#E4EFEF`): Highlighted text, `$/kg` readouts, promotional savings tags, `"Mi Pedido"` header button, and custom themed scrollbars (`--scrollbar-thumb: #528E88`, `--scrollbar-track: #EFE5CC`, adapting under `prefers-contrast: more`).
- **Berry Logo** (`#9F195B`): Strictly reserved for the brand mark, the 3-color header ribbon (`#9F195B` · `#528E88` · `#E6B84D`), active category tab fills, and `"Más vendido"` badges. Never used for highlighted body text.

### Neutral Surfaces & Ink
- **Cream Paper** (`#F6F2E8`) & **Warm Card** (`#FCFBF8`): Background canvas and elevated cards/inputs.
- **Border Sand** (`#D8D0C1`) & **Border Strong** (`#B8B0A2`): Structural dividers and control outlines.
- **Sumi Ink** (`#26211D`) & **Ink Muted** (`#635A52`): Primary and secondary text.

## Typography & Spacing

- **Display Font:** `Zen Maru Gothic` (`font-display`)
- **Body Font:** `Noto Sans JP` (`line-height: 1.5`, `overflow-wrap: break-word`)
- **Minimum Readability Sizes**: `16px` (`text-base`) on mobile text/search/checkout inputs to prevent iOS auto-zoom; `>= 14px` (`text-sm`) on category descriptions, filter buttons, weight pills, and card metadata; zero heading truncation (`truncate` prohibited on headings).
- **Target & Gap Rules**: Minimum `8px` (`gap-2`) clearance between adjacent interactive pills/buttons; `--target-size: 24px` (`44px` on `@media (pointer: coarse)`); `scroll-padding-top` and `scroll-padding-bottom` on `html` for sticky bar clearance.

## Components & Anti-Slop Rules

- **Product Card**: `#FCFBF8` background, `1px solid #D8D0C1` border (`hover:border-[#528E88]`), `10px` radius, `20px` (`p-5`) padding. Illustrations sit directly on the card surface without nested boxes, CAD dot-grids, or internal horizontal divider lines.
- **No AI Tells**: No decorative `rounded-full` status dots on headings or brand marks, no underlined arrow symbols, and no ALL-CAPS tracked-out eyebrows.
