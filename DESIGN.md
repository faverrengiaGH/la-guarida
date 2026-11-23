---
name: La Guarida Tienda de Mascotas
description: Japanese language-textbook editorial design system with warm cream paper surfaces, Kyōkasho rounded typography, mustard highlights, 3-column product cards, and horizontal cart rows.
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
  display:
    fontFamily: "'Zen Maru Gothic', 'Plus Jakarta Sans', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "'Zen Maru Gothic', 'Plus Jakarta Sans', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "'Zen Maru Gothic', 'Plus Jakarta Sans', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "'Noto Sans JP', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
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
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.butter-cta}"
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.mustard-active}"
    textColor: "{colors.sumi-ink}"
  pill-selected:
    backgroundColor: "{colors.mustard-active}"
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.sm}"
    padding: "6px 12px"
  badge-sage:
    backgroundColor: "{colors.sage-tint}"
    textColor: "{colors.sage-deep}"
    rounded: "{rounded.sm}"
    padding: "3px 8px"
---

# Design System: La Guarida Tienda de Mascotas

## Overview

**Creative North Star: "The Friendly Japanese Language Textbook (Kyōkasho Storefront)"**

La Guarida pairs warm unbleached paper surfaces (`#F6F2E8`) and elevated stationery cards (`#FCFBF8`) with rounded Kyōkasho headings (`Zen Maru Gothic`), a warm butter-yellow welcome banner (`#FFF6D6`), and warm mustard active highlights (`#E6B84D`) that avoid harsh black blocks.

The storefront uses a disciplined 12-column CSS Grid where the product catalog displays as a 3-column grid of equal-height product cards (showing product imagery, dietary tags, weight selector pills, total price alongside a price-per-kilo `$ / kg` division, and a full-width add button), while the native `<dialog>` cart drawer uses horizontal ledger rows with an inline bag-size switcher so customers can compare package sizes and prices directly inside their cart.

**Key Characteristics:**
- Cohesive warm paper and yellow/mustard hierarchy (`#F6F2E8` canvas, `#FFF6D6` banner, `#FFE89E` primary CTA, `#E6B84D` active mustard highlight) paired with `#26211D` Sumi Ink (`8.2:1` to `14.6:1` WCAG AAA contrast).
- 3-column equal-height Product Cards with pinned bottom action bars and `$ / kg` unit price comparison.
- Horizontal cart rows featuring inline package weight switching for real-time price and weight calculation.

## Colors

A warm Japanese stationery palette where light butter and mustard tones carry deep charcoal ink (`#26211D`) for high contrast without heavy black surface blocks.

### Primary
- **Butter CTA** (`#FFE89E`): Primary action fill for *"+ Agregar al pedido"* buttons (`12.4:1` AAA contrast with `#26211D` text), framed by an **Ochre Border** (`#9E770B`).
- **Mustard Active** (`#E6B84D`): Active highlight fill for selected category tabs, active sidebar filters, and selected package weight pills (`8.2:1` AAA contrast with `#26211D` text).
- **Butter Banner** (`#FFF6D6`): Soft warm fill for the welcome callout banner, bordered by **Mustard Border** (`#D4B24C`).
- **Ochre Border** (`#9E770B`): Structural `1.5px` border for primary buttons and active mustard pills.

### Secondary
- **Sage Tint** (`#E4EFEF`) & **Sage Deep** (`#285854`): Used for read-only animal and dietary tags (`6.5:1` AA+ contrast).

### Tertiary
- **Berry Logo** (`#9F195B`): Official La Guarida brand mark color.
- **Azuki Tint** (`#F3E6EC`) & **Azuki Deep** (`#5C1936`): Highlight badge for specialized veterinary diets (*Renal*, *Urinario*).

### Neutral
- **Cream Paper** (`#F6F2E8`): Global page background.
- **Warm Card** (`#FCFBF8`): Surface for product cards, inputs, and the slide-over order drawer.
- **Border Sand** (`#D8D0C1`) & **Border Strong** (`#B8B0A2`): Structural grid borders and control outlines.
- **Sumi Ink** (`#26211D`) & **Ink Muted** (`#635A52`): Primary and secondary text.

### Named Rules
**The Mustard Highlight Rule.** Active tabs, filter pills, and weight selectors use **Mustard Active** (`#E6B84D`) with **Sumi Ink** (`#26211D`) text and an **Ochre Border** (`#9E770B`) instead of solid black fills.

## Typography

**Display Font:** `Zen Maru Gothic` (with `Plus Jakarta Sans`, `system-ui` fallback)
**Body Font:** `Noto Sans JP` (with `system-ui`, `sans-serif` fallback)

### Hierarchy
- **Display** (`700`, `1.5rem`, `1.25` line-height): Main welcome banner headline.
- **Headline** (`700`, `1.25rem`, `1.3` line-height): Catalog section header and cart drawer header.
- **Title** (`700`, `1.125rem`, `1.35` line-height): Sidebar section headings.
- **Body** (`400`, `1rem`, `1.55` line-height): Product card titles (`700`), descriptions, and form inputs.
- **Label** (`600`, `0.875rem`, `1.25` line-height): Buttons, navigation tabs, and prices.
- **Caption** (`500`, `0.75rem`, `1.35` line-height): Badges, weight pills, and `$ / kg` price-per-kilo readouts.

## Layout

- **12-Column Storefront Grid**: `max-w-7xl` container with `24px` (`gap-6`) grid spacing: `3` columns for the filter sidebar and `9` columns for the `3`-column Product Card grid (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5`).
- **Equal-Height Product Cards**: Every card stretches to full row height (`h-full flex flex-col justify-between p-5`), aligning all weight selectors, price/per-kg bars, and add buttons horizontally across the row.
- **Horizontal Cart Ledger**: The native `<dialog>` cart drawer uses horizontal rows (`divide-y divide-[#D8D0C1]`) with inline bag-size radio pills so users can switch sizes directly inside the cart.

## Elevation & Depth

Surfaces use crisp `1px` borders (`#D8D0C1`) on `#FCFBF8` cards against `#F6F2E8` paper, with a `1px` tactile bottom lip (`0 1px 0 #9E770B`) on primary buttons.

## Shapes

- `6px` (`rounded.sm`) on buttons, weight pills, badges, and inputs.
- `10px` (`rounded.md`) on product cards.
- `14px` (`rounded.lg`) on the welcome banner.

## Components

### Buttons
- **Primary:** `#FFE89E` background, `#26211D` bold text, `1.5px solid #9E770B` border, `0 1px 0 #9E770B` shadow lip.
- **Active Filter / Weight Pill:** `#E6B84D` (**Mustard Active**) background, `#26211D` bold text, `1.5px solid #9E770B` border.

### Cards / Containers
- **Product Card:** `#FCFBF8` background, `1px solid #D8D0C1` border, `10px` radius, `20px` (`p-5`) internal padding, top visual header separated by a `1px` divider, and bottom-pinned weight selector + price (`$ Total | $ / kg`) + full-width CTA.

## Do's and Don'ts

### Do:
- **Do** use the 3-column Product Card grid for the storefront catalog and horizontal rows for the cart drawer.
- **Do** display the price-per-kilo (`$ X.XXX / kg`) beside the package price separated by a vertical divider.
- **Do** use **Mustard Active** (`#E6B84D`) with dark text (`#26211D`) for selected pills and active tabs.

### Don't:
- **Don't** use solid black fills for active tabs, filter buttons, or weight selectors.
- **Don't** nest bordered sub-cards inside a Product Card; use a `1px` hairline divider (`border-b`) between card zones.
