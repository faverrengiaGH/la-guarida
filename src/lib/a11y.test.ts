/**
 * Automated WCAG 2.2 AA+ Contrast & Semantic Accessibility Test Suite (`src/lib/a11y.test.ts`)
 * Run via: `node --experimental-strip-types src/lib/a11y.test.ts`
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const transform = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(hexToRgb(fgHex));
  const l2 = relativeLuminance(hexToRgb(bgHex));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// 1. Verify WCAG 2.2 AA (4.5:1+) & AAA (7.0:1+) across all semantic color token pairings
const COLOR_PAIRINGS: Array<{
  label: string;
  fg: string;
  bg: string;
  minRatio: number;
}> = [
  { label: "Primary Ink on Cream Paper", fg: "#26211D", bg: "#F6F2E8", minRatio: 12.0 },
  { label: "Primary Ink on Warm Card", fg: "#26211D", bg: "#FCFBF8", minRatio: 13.0 },
  { label: "Secondary Muted Ink on Cream Paper", fg: "#635A52", bg: "#F6F2E8", minRatio: 5.5 },
  { label: "Secondary Muted Ink on Warm Card", fg: "#635A52", bg: "#FCFBF8", minRatio: 6.0 },
  { label: "Primary Button Text on Butter CTA", fg: "#26211D", bg: "#FFE89E", minRatio: 11.0 },
  { label: "Active Highlight Text on Mustard", fg: "#26211D", bg: "#E6B84D", minRatio: 8.5 },
  { label: "Banner Note Text on Butter Banner", fg: "#5E4300", bg: "#FFF6D6", minRatio: 7.0 },
  { label: "Logo Berry on Cream Paper", fg: "#9F195B", bg: "#F6F2E8", minRatio: 6.0 },
  { label: "Logo Berry on Warm Card", fg: "#9F195B", bg: "#FCFBF8", minRatio: 6.5 },
  { label: "Warm Card Text on Logo Berry Tab/Badge", fg: "#FCFBF8", bg: "#9F195B", minRatio: 6.5 },
  { label: "Error Status Text on Azuki Tint", fg: "#9E2A2B", bg: "#F3E6EC", minRatio: 5.5 },
  { label: "Sage Deep Status Text on Sage Tint", fg: "#285854", bg: "#E4EFEF", minRatio: 6.5 },
  { label: "Teal Highlight Text on Cream Paper", fg: "#285854", bg: "#F6F2E8", minRatio: 7.0 },
  { label: "Teal Highlight Text on Warm Card", fg: "#285854", bg: "#FCFBF8", minRatio: 7.5 },
  { label: "Warm Card Text on Teal Mi Pedido Tab", fg: "#FCFBF8", bg: "#285854", minRatio: 7.5 },
];

for (const pair of COLOR_PAIRINGS) {
  const ratio = contrastRatio(pair.fg, pair.bg);
  assert.equal(
    ratio >= pair.minRatio,
    true,
    `WCAG contrast failure on "${pair.label}" (${pair.fg} on ${pair.bg}): got ${ratio.toFixed(2)}:1, expected >= ${pair.minRatio}:1`
  );
}

// 2. Verify Skip-to-Main-Content Link & Landmark IDs across all pages
const rootDir = process.cwd();
const layoutSrc = fs.readFileSync(path.join(rootDir, "src/app/layout.tsx"), "utf8");
const globalsCss = fs.readFileSync(path.join(rootDir, "src/app/globals.css"), "utf8");
const landingSrc = fs.readFileSync(path.join(rootDir, "src/app/page.tsx"), "utf8");
const storefrontSrc = fs.readFileSync(path.join(rootDir, "src/components/Storefront.tsx"), "utf8");
const adminSrc = fs.readFileSync(path.join(rootDir, "src/components/AdminClient.tsx"), "utf8");
const logoSrc = fs.readFileSync(path.join(rootDir, "src/components/LaGuaridaLogo.tsx"), "utf8");

assert.equal(
  layoutSrc.includes('href="#main-content"') && layoutSrc.includes('lang="es-AR"'),
  true,
  "RootLayout must include lang='es-AR' and skip-to-main-content link"
);
assert.equal(
  globalsCss.includes("prefers-reduced-motion: reduce") &&
    globalsCss.includes(":focus-visible") &&
    globalsCss.includes("overscroll-behavior: contain"),
  true,
  "globals.css must enforce :focus-visible, prefers-reduced-motion, and dialog overscroll-behavior: contain"
);
assert.equal(landingSrc.includes('id="main-content"'), true, "Landing page must have <main id='main-content'>");
assert.equal(storefrontSrc.includes('id="main-content"'), true, "Storefront must have <main id='main-content'>");
assert.equal(adminSrc.includes('id="main-content"'), true, "Admin page must have <main id='main-content'>");

// 3. Verify all <img> tags have alt, width, and height attributes
for (const [fileName, source] of [
  ["src/app/page.tsx", landingSrc],
  ["src/components/LaGuaridaLogo.tsx", logoSrc],
] as const) {
  const imgMatches = source.match(/<img[\s\S]*?\/>/g) ?? [];
  assert.equal(imgMatches.length > 0, true, `${fileName} should contain <img> elements`);
  for (const tag of imgMatches) {
    assert.equal(tag.includes("alt="), true, `${fileName} has <img> missing alt: ${tag}`);
    assert.equal(tag.includes("width="), true, `${fileName} has <img> missing width: ${tag}`);
    assert.equal(tag.includes("height="), true, `${fileName} has <img> missing height: ${tag}`);
  }
}

// 4. Verify WAI-ARIA RadioGroup keyboard arrow navigation and live regions in Storefront
assert.equal(
  storefrontSrc.includes('aria-live="polite"') &&
    storefrontSrc.includes('role="radiogroup"') &&
    storefrontSrc.includes("ArrowRight") &&
    storefrontSrc.includes("ArrowLeft"),
  true,
  "Storefront must provide aria-live region and keyboard ArrowLeft/ArrowRight navigation on weight radio groups"
);

// 5. Verify no orphaned <label> tags without htmlFor or wrapped input in AdminClient.tsx
const labelTags = adminSrc.match(/<label[\s\S]*?>/g) ?? [];
for (const lbl of labelTags) {
  const hasHtmlFor = lbl.includes("htmlFor=");
  const isWrappingCheckbox = lbl.includes("inline-flex items-center");
  assert.equal(
    hasHtmlFor || isWrappingCheckbox,
    true,
    `Orphaned <label> without htmlFor or wrapped input in AdminClient.tsx: ${lbl}`
  );
}

// 6. Text Size Accessibility Audit across every page (/, /tienda, /admin)
//    - 6a. No micro-text (< 12px / 0.75rem) or arbitrary sub-scale font classes
//    - 6b. No viewport zoom lock (user-scalable=no or maximumScale: 1)
//    - 6c. Mobile text inputs use text-base (16px) to prevent forced iOS viewport zoom
//    - 6d. Product card descriptions, weight pills, and category cards use >= 14px (text-sm)
const ALL_UI_FILES = [
  ["src/app/layout.tsx", layoutSrc],
  ["src/app/globals.css", globalsCss],
  ["src/app/page.tsx", landingSrc],
  ["src/components/Storefront.tsx", storefrontSrc],
  ["src/components/AdminClient.tsx", adminSrc],
  ["src/components/LaGuaridaLogo.tsx", logoSrc],
] as const;

for (const [fileName, source] of ALL_UI_FILES) {
  const illegalMicroText = source.match(
    /text-\[(?:[0-9]|1[01])px\]|text-\[0\.[0-6][0-9]*rem\]|text-2xs|font-size:\s*(?:[0-9]|1[01])px/g
  );
  assert.equal(
    illegalMicroText,
    null,
    `${fileName} contains sub-12px micro-text which violates WCAG readability: ${illegalMicroText?.join(", ")}`
  );
}

assert.equal(
  layoutSrc.includes("userScalable: false") || layoutSrc.includes("maximumScale: 1"),
  false,
  "Viewport must never disable user text zooming (WCAG 1.4.4 Resize Text)"
);

assert.equal(
  storefrontSrc.includes('id="catalog-search"') &&
    storefrontSrc.includes("text-base sm:text-sm"),
  true,
  "Storefront search input must use text-base (16px) on mobile to prevent iOS forced auto-zoom"
);

assert.equal(
  landingSrc.includes("text-sm text-[#635A52] mt-1.5 leading-relaxed") &&
    storefrontSrc.includes("text-sm font-bold text-[#285854] flex items-center gap-1.5 flex-wrap"),
  true,
  "Category descriptions and product card metadata must be at least 14px (text-sm) across all pages"
);

// 7. Spacing & Readability Accessibility Checks (WCAG 1.4.12 Text Spacing, 2.4.11 Focus Not Obscured, 2.5.8 Target Size)
assert.equal(
  globalsCss.includes("line-height: 1.5") &&
    globalsCss.includes("scroll-padding-top") &&
    globalsCss.includes("scroll-padding-bottom") &&
    globalsCss.includes("--target-size"),
  true,
  "globals.css must enforce line-height: 1.5, scroll-padding-top/bottom for sticky bars, and --target-size tokens"
);

assert.equal(
  adminSrc.includes("font-display text-sm font-bold text-[#26211D] truncate"),
  false,
  "Admin product headings must wrap naturally and never truncate with text-overflow: ellipsis"
);

// 8. SEO & AI Search (GEO) Verification Checks
const seoSrc = fs.readFileSync(path.join(rootDir, "src/lib/seo.ts"), "utf8");
const robotsSrc = fs.readFileSync(path.join(rootDir, "src/app/robots.ts"), "utf8");
const sitemapSrc = fs.readFileSync(path.join(rootDir, "src/app/sitemap.ts"), "utf8");
const llmsRouteSrc = fs.readFileSync(path.join(rootDir, "src/app/llms.txt/route.ts"), "utf8");
const tiendaPageSrc = fs.readFileSync(path.join(rootDir, "src/app/tienda/page.tsx"), "utf8");

assert.equal(
  robotsSrc.includes("OAI-SearchBot") &&
    robotsSrc.includes("ChatGPT-User") &&
    robotsSrc.includes("PerplexityBot") &&
    robotsSrc.includes("ClaudeBot") &&
    robotsSrc.includes('"/admin"'),
  true,
  "robots.ts must explicitly allow AI search bots (OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot) and disallow /admin"
);

assert.equal(
  sitemapSrc.includes("/llms.txt") &&
    sitemapSrc.includes("/tienda?categoria=") &&
    llmsRouteSrc.includes("buildLlmsTxtContent"),
  true,
  "sitemap.ts and /llms.txt must dynamically index active categories and live SQLite catalog inventory"
);

assert.equal(
  landingSrc.includes('type="application/ld+json"') &&
    landingSrc.includes("<details") &&
    tiendaPageSrc.includes("generateMetadata") &&
    tiendaPageSrc.includes('type="application/ld+json"') &&
    !seoSrc.includes("dangerouslySetInnerHTML") &&
    !landingSrc.includes("dangerouslySetInnerHTML") &&
    !tiendaPageSrc.includes("dangerouslySetInnerHTML"),
  true,
  "Landing and Storefront pages must emit safe JSON-LD without dangerouslySetInnerHTML"
);

assert.equal(
  storefrontSrc.includes("text-[#9F195B]") ||
    landingSrc.includes("text-[#9F195B]") ||
    adminSrc.includes("text-[#9F195B]"),
  false,
  "All highlighted text across Storefront, Landing, and Admin must use Teal (#285854) instead of purple (#9F195B)"
);

assert.equal(
  logoSrc.includes("rounded-full") ||
    landingSrc.includes("rounded-full") ||
    storefrontSrc.includes("radial-gradient"),
  false,
  "No AI status dots (rounded-full) or CAD dot-grid backgrounds (radial-gradient) allowed"
);

console.log(
  `✓ All ${COLOR_PAIRINGS.length} WCAG 2.2 AA/AAA contrast pairings, 5 DOM/ARIA checks, and 6 multi-page Text Size, Teal Color & Anti-Slop checks passed.`
);
