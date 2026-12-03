/**
 * Dual-Mode SQLite Database Layer (`src/lib/db.ts`)
 *
 * - Locally (`npm run dev`): Uses Node.js built-in `node:sqlite` (`DatabaseSync`)
 *   storing data in `./data/laguarida.sqlite` with zero external packages.
 * - Cloud 24/7 (Vercel + Turso Free Tier): When `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`
 *   are set, executes parameterized SQL over HTTPS against Turso's HTTP pipeline API.
 *
 * Security (`code-security` + `owasp-security`):
 * - Every query uses strict `?` positional parameters (Prepared Statements).
 * - Never concatenates user input into SQL strings.
 * - All product mutations are validated through strict Zod schemas before execution.
 */

import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  CATALOG_PRODUCTS,
  PRODUCT_CATEGORIES,
  DIETARY_NEEDS,
  getEffectivePriceArs,
  type CatalogProduct,
  type ProductCategory,
  type AnimalType,
  type DietaryNeed,
  type ProductWeightVariant,
} from "../data/catalog.ts";
import { SITE_CONFIG } from "../config/site.ts";
import {
  CartItemStructureSchema,
  CustomerDeliverySchema,
  sanitizeSingleLine,
  type DeliveryMode,
} from "./security.ts";

// ============================================================================
// 1. ZOD VALIDATION SCHEMAS FOR ADMIN PRODUCT MUTATIONS
// ============================================================================

const SAFE_ADMIN_TEXT_REGEX = /^[\p{L}\p{N}\s.,#\-()/°'"+%¡!¿?:]+$/u;

export const AdminVariantInputSchema = z.object({
  id: z
    .string()
    .max(64)
    .optional(),
  weightLabel: z
    .string()
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .min(1, "Indicá la presentación (ej: 3 kg, 15 kg, Talle M).")
        .max(32, "La presentación no puede superar los 32 caracteres.")
        .regex(SAFE_ADMIN_TEXT_REGEX, "Caracteres no válidos en la presentación.")
    ),
  weightKg: z
    .number()
    .positive("El peso en kg debe ser mayor a 0.")
    .max(500, "El peso no puede superar los 500 kg.")
    .optional()
    .nullable(),
  priceArs: z
    .number()
    .int("El precio debe ser un número entero.")
    .min(0, "El precio no puede ser negativo.")
    .max(50_000_000, "Precio fuera de rango."),
  available: z.boolean().optional().default(true),
});

/**
 * Validates optional product images:
 * Allows empty string (uses Irasutoya fallback), local `/...` asset paths,
 * `https://...` URLs, or compressed `data:image/(webp|png|jpeg);base64,...` up to 350 KB.
 */
export const SafeImageUrlSchema = z
  .string()
  .max(360_000, "La imagen comprimida supera el límite de 350 KB.")
  .optional()
  .nullable()
  .transform((val: string | null | undefined) => (val ? val.trim() : ""))
  .refine(
    (val: string) => {
      if (val.length === 0) return true;
      if (val.startsWith("/") && !val.startsWith("//") && !val.includes("..")) {
        return true;
      }
      if (/^https:\/\/[^\s<>"'`]+$/i.test(val)) {
        return true;
      }
      if (/^data:image\/(webp|png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/i.test(val)) {
        return true;
      }
      return false;
    },
    "Formato de imagen no válido. Subí una foto JPG/PNG/WebP o dejá vacío para usar la ilustración de Irasutoya."
  );

export const AdminCategoryNameSchema = z
  .string()
  .transform(sanitizeSingleLine)
  .pipe(
    z
      .string()
      .min(2, "El nombre de la categoría debe tener al menos 2 caracteres.")
      .max(40, "La categoría no puede superar los 40 caracteres.")
      .regex(SAFE_ADMIN_TEXT_REGEX, "La categoría contiene símbolos no permitidos.")
      .refine(
        (val) => val.toLowerCase() !== "todo" && val.toLowerCase() !== "todas",
        "El nombre 'Todo' / 'Todas' está reservado para el filtro general."
      )
  );

export const AdminProductInputSchema = z.object({
  id: z
    .string()
    .max(80)
    .regex(/^[a-z0-9-]+$/, "ID inválido.")
    .optional(),
  name: z
    .string()
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .min(3, "El nombre del producto debe tener al menos 3 caracteres.")
        .max(100, "El nombre no puede superar los 100 caracteres.")
        .regex(SAFE_ADMIN_TEXT_REGEX, "El nombre contiene símbolos no permitidos.")
    ),
  brand: z
    .string()
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .min(2, "Indicá la marca del producto.")
        .max(60, "La marca no puede superar los 60 caracteres.")
        .regex(SAFE_ADMIN_TEXT_REGEX, "La marca contiene símbolos no permitidos.")
    ),
  category: AdminCategoryNameSchema,
  animal: z.enum(["Gato", "Perro", "Ambos"]),
  dietaryNeeds: z
    .array(
      z.enum([
        "Adulto",
        "Cachorro / Kitten",
        "Senior (+7 años)",
        "Renal",
        "Urinario",
        "Control de Peso",
        "Hipoalergénico",
      ])
    )
    .max(7)
    .default([]),
  description: z
    .string()
    .optional()
    .default("")
    .transform((val) => sanitizeSingleLine(val ?? ""))
    .pipe(
      z
        .string()
        .max(240, "La descripción no puede superar los 240 caracteres.")
        .refine(
          (val) => val.length === 0 || SAFE_ADMIN_TEXT_REGEX.test(val),
          "La descripción contiene símbolos no permitidos."
        )
    ),
  imageUrl: SafeImageUrlSchema,
  isBestSeller: z.boolean().optional().default(false),
  discountPercent: z
    .number()
    .int("El descuento debe ser un porcentaje entero.")
    .min(0, "El descuento no puede ser negativo.")
    .max(90, "El descuento no puede superar el 90%.")
    .optional()
    .default(0),
  variants: z
    .array(AdminVariantInputSchema)
    .min(1, "Agregá al menos una presentación o peso.")
    .max(10, "Máximo 10 presentaciones por producto."),
});

export type AdminProductInput = z.infer<typeof AdminProductInputSchema>;

// ============================================================================
// 2. DATABASE ENGINE (LOCAL `node:sqlite` + CLOUD TURSO HTTPS ADAPTER)
// ============================================================================

type SqlParam = string | number | null;

interface SqliteStatement {
  all: (...args: SqlParam[]) => unknown[];
  run: (...args: SqlParam[]) => unknown;
}

interface SqliteDb {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

let localDbInstance: SqliteDb | null = null;
let localSqliteUnavailable = false;
let initialized = false;

function getTursoConfig(): { httpUrl: string; authToken: string } | null {
  const rawUrl = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!rawUrl || !authToken) return null;
  const httpUrl = rawUrl.replace(/^libsql:\/\//i, "https://");
  return { httpUrl, authToken };
}

async function getLocalDb(): Promise<SqliteDb | null> {
  if (localSqliteUnavailable) return null;
  if (localDbInstance) return localDbInstance;
  try {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const { DatabaseSync } = await import("node:sqlite");
    const dbPath = path.join(dataDir, "laguarida.sqlite");
    const db = new DatabaseSync(dbPath) as unknown as SqliteDb;
    db.exec("PRAGMA journal_mode = WAL;");
    localDbInstance = db;
    return localDbInstance;
  } catch {
    // Vercel serverless (/var/task is read-only, or Node runtime lacks unflagged node:sqlite)
    localSqliteUnavailable = true;
    return null;
  }
}

function getSeedCatalogFallback(): {
  products: CatalogProduct[];
  categories: ProductCategory[];
  showPrices: boolean;
} {
  const products = CATALOG_PRODUCTS.map((p) => {
    if (p.id === "excellent-perro-adulto-mediano") {
      return { ...p, isBestSeller: true, discountPercent: 10 };
    }
    return { ...p };
  });
  return {
    products,
    categories: [...PRODUCT_CATEGORIES],
    showPrices: SITE_CONFIG.showPrices,
  };
}

function getSeedOrdersFallback(): OrderRecord[] {
  const sampleTime = Date.now() - 25 * 60 * 1000;
  return [
    {
      id: `ped-${sampleTime}-demo`,
      createdAt: sampleTime,
      status: "pendiente",
      deliveryMode: "delivery",
      customerName: "Mariana Sosa (Pedido de Ejemplo)",
      customerPhone: "342 514-8820",
      customerAddress: "Bv. Gálvez 1650, Depto 3B (Candioti Sur)",
      customerNotes: "Entregar después de las 17.30 hs, tocar timbre 3B",
      items: [
        {
          productId: "excellent-gato-adulto-pollo",
          variantId: "exc-cat-ad-3kg",
          productName: "Excellent Gato Adulto Pollo y Arroz",
          weightLabel: "3 kg",
          quantity: 1,
          unitPriceArs: 18500,
          discountPercent: 0,
          lineSubtotalArs: 18500,
        },
        {
          productId: "piedritas-sanitarias-aglutinantes",
          variantId: "pied-10kg",
          productName: "Piedritas Sanitarias Bentonita Aglutinante Premium",
          weightLabel: "10 kg",
          quantity: 2,
          unitPriceArs: 14900,
          discountPercent: 0,
          lineSubtotalArs: 29800,
        },
      ],
      totalUnits: 3,
      totalArs: 48300,
      pricesShown: true,
    },
  ];
}

async function executeQuery<T extends Record<string, unknown>>(
  sql: string,
  params: SqlParam[] = []
): Promise<T[]> {
  const turso = getTursoConfig();
  if (turso) {
    const args = params.map((p) => {
      if (p === null) return { type: "null" };
      if (typeof p === "number") {
        return Number.isInteger(p)
          ? { type: "integer", value: String(p) }
          : { type: "float", value: p };
      }
      return { type: "text", value: String(p) };
    });

    const res = await fetch(`${turso.httpUrl}/v2/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${turso.authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requests: [
          { type: "execute", stmt: { sql, args } },
          { type: "close" },
        ],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Turso HTTP error: ${res.status}`);
    }

    const data = (await res.json()) as {
      results?: Array<{
        response?: {
          result?: {
            cols?: Array<{ name: string }>;
            rows?: Array<Array<{ type: string; value?: string | number }>>;
          };
        };
      }>;
    };

    const result = data.results?.[0]?.response?.result;
    if (!result?.cols || !result?.rows) return [];
    const cols = result.cols.map((c) => c.name);
    return result.rows.map((row) => {
      const obj: Record<string, unknown> = {};
      row.forEach((cell, idx) => {
        const colName = cols[idx] ?? `col_${idx}`;
        if (cell.type === "null") obj[colName] = null;
        else if (cell.type === "integer") obj[colName] = Number(cell.value);
        else if (cell.type === "float") obj[colName] = Number(cell.value);
        else obj[colName] = cell.value;
      });
      return obj as T;
    });
  }

  // Local Node.js built-in SQLite (`node:sqlite`)
  const db = await getLocalDb();
  if (!db) {
    throw new Error("LOCAL_SQLITE_UNAVAILABLE");
  }
  const stmt = db.prepare(sql);
  const trimmed = sql.trim().toUpperCase();
  if (trimmed.startsWith("SELECT")) {
    return stmt.all(...params) as T[];
  }
  stmt.run(...params);
  return [];
}

async function isDatabaseAvailable(): Promise<boolean> {
  if (getTursoConfig()) return true;
  if (SITE_CONFIG.isDemoMode || process.env.VERCEL === "1") return false;
  return (await getLocalDb()) !== null;
}

async function ensureSchemaAndSeed(): Promise<void> {
  if (initialized) return;

  await executeQuery(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  await executeQuery(`
    CREATE TABLE IF NOT EXISTS categories (
      name TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL
    )
  `);

  await executeQuery(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      animal TEXT NOT NULL,
      dietary_needs_json TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      discount_percent INTEGER NOT NULL DEFAULT 0,
      variants_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);

  await executeQuery(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pendiente',
      delivery_mode TEXT NOT NULL DEFAULT 'delivery',
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_address TEXT NOT NULL DEFAULT '',
      customer_notes TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL,
      total_units INTEGER NOT NULL,
      total_ars INTEGER NOT NULL,
      prices_shown INTEGER NOT NULL DEFAULT 1
    )
  `);

  // Safe schema migration for existing SQLite databases created before is_best_seller / discount_percent
  try {
    await executeQuery(
      "ALTER TABLE products ADD COLUMN is_best_seller INTEGER NOT NULL DEFAULT 0"
    );
  } catch {
    // Column already exists
  }
  try {
    await executeQuery(
      "ALTER TABLE products ADD COLUMN discount_percent INTEGER NOT NULL DEFAULT 0"
    );
  } catch {
    // Column already exists
  }

  // Seed default show_prices setting if absent
  const existingSetting = await executeQuery<{ value: string }>(
    "SELECT value FROM site_settings WHERE key = ?",
    ["show_prices"]
  );
  if (existingSetting.length === 0) {
    await executeQuery(
      "INSERT INTO site_settings (key, value) VALUES (?, ?)",
      ["show_prices", SITE_CONFIG.showPrices ? "true" : "false"]
    );
  }

  // Seed initial product categories once
  const categoriesSeeded = await executeQuery<{ value: string }>(
    "SELECT value FROM site_settings WHERE key = ?",
    ["categories_seeded"]
  );
  if (categoriesSeeded.length === 0) {
    let catTime = Date.now() - PRODUCT_CATEGORIES.length * 1000;
    for (const cat of PRODUCT_CATEGORIES) {
      catTime += 1000;
      await executeQuery(
        "INSERT OR IGNORE INTO categories (name, created_at) VALUES (?, ?)",
        [cat, catTime]
      );
    }
    await executeQuery(
      "INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)",
      ["categories_seeded", "true"]
    );
  }

  // Seed initial catalog products if table is empty
  const countRows = await executeQuery<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM products"
  );
  const count = Number(countRows[0]?.cnt ?? 0);
  if (count === 0) {
    let timestamp = Date.now() - CATALOG_PRODUCTS.length * 1000;
    for (const prod of CATALOG_PRODUCTS) {
      timestamp += 1000;
      await executeQuery(
        `INSERT INTO products (
          id, name, brand, category, animal, dietary_needs_json,
          description, image_url, is_best_seller, discount_percent, variants_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prod.id,
          prod.name,
          prod.brand,
          prod.category,
          prod.animal,
          JSON.stringify(prod.dietaryNeeds),
          prod.description,
          prod.imageUrl ?? null,
          prod.isBestSeller ? 1 : 0,
          prod.discountPercent ?? 0,
          JSON.stringify(prod.variants),
          timestamp,
        ]
      );
    }
  }

  // One-time seed of default bestseller & promo flags on existing database rows
  const promoSeeded = await executeQuery<{ value: string }>(
    "SELECT value FROM site_settings WHERE key = ?",
    ["promo_bestseller_seeded"]
  );
  if (promoSeeded.length === 0) {
    await executeQuery(
      "UPDATE products SET is_best_seller = 1 WHERE id IN (?, ?)",
      ["excellent-gato-adulto-pollo", "excellent-perro-adulto-mediano"]
    );
    await executeQuery(
      "UPDATE products SET discount_percent = 10 WHERE id = ?",
      ["excellent-perro-adulto-mediano"]
    );
    await executeQuery(
      "INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)",
      ["promo_bestseller_seeded", "true"]
    );
  }

  // One-time seed of a sample confirmed order so /admin demonstrates the Order Log out of the box
  const sampleOrderSeeded = await executeQuery<{ value: string }>(
    "SELECT value FROM site_settings WHERE key = ?",
    ["sample_order_seeded"]
  );
  if (sampleOrderSeeded.length === 0) {
    const sampleTime = Date.now() - 25 * 60 * 1000;
    const sampleItems: OrderSnapshotItem[] = [
      {
        productId: "excellent-gato-adulto-pollo",
        variantId: "exc-cat-ad-7.5kg",
        productName: "Excellent Gato Adulto Pollo y Arroz",
        weightLabel: "3 kg",
        quantity: 1,
        unitPriceArs: 18500,
        discountPercent: 0,
        lineSubtotalArs: 18500,
      },
      {
        productId: "piedritas-sanitarias-aglutinantes",
        variantId: "pied-10kg",
        productName: "Piedritas Sanitarias Bentonita Aglutinante Premium",
        weightLabel: "10 kg",
        quantity: 2,
        unitPriceArs: 14900,
        discountPercent: 0,
        lineSubtotalArs: 29800,
      },
    ];
    await executeQuery(
      `INSERT OR IGNORE INTO orders (
        id, created_at, status, delivery_mode, customer_name, customer_phone,
        customer_address, customer_notes, items_json, total_units, total_ars, prices_shown
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `ped-${sampleTime}-demo`,
        sampleTime,
        "pendiente",
        "delivery",
        "Mariana Sosa (Pedido de Ejemplo)",
        "342 514-8820",
        "Bv. Gálvez 1650, Depto 3B (Candioti Sur)",
        "Entregar después de las 17.30 hs, tocar timbre 3B",
        JSON.stringify(sampleItems),
        3,
        48300,
        1,
      ]
    );
    await executeQuery(
      "INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)",
      ["sample_order_seeded", "true"]
    );
  }

  initialized = true;
}

// ============================================================================
// 3. PUBLIC & ADMIN DATA ACCESS METHODS
// ============================================================================

interface ProductRow extends Record<string, unknown> {
  id: string;
  name: string;
  brand: string;
  category: string;
  animal: string;
  dietary_needs_json: string;
  description: string;
  image_url: string | null;
  is_best_seller?: number;
  discount_percent?: number;
  variants_json: string;
  created_at: number;
}

function rowToCatalogProduct(row: ProductRow): CatalogProduct | null {
  try {
    const parsedCat = AdminCategoryNameSchema.safeParse(row.category);
    const category: ProductCategory = parsedCat.success
      ? parsedCat.data
      : "Alimentos";
    const animal: AnimalType =
      row.animal === "Gato" || row.animal === "Perro" || row.animal === "Ambos"
        ? row.animal
        : "Ambos";

    const rawDietary = JSON.parse(row.dietary_needs_json) as unknown;
    const dietaryNeeds: DietaryNeed[] = Array.isArray(rawDietary)
      ? rawDietary.filter((d): d is DietaryNeed =>
          DIETARY_NEEDS.includes(d as DietaryNeed)
        )
      : [];

    const rawVariants = JSON.parse(row.variants_json) as unknown;
    if (!Array.isArray(rawVariants) || rawVariants.length === 0) {
      return null;
    }

    const variants: ProductWeightVariant[] = rawVariants.map((v, idx) => {
      const obj = v as Record<string, unknown>;
      return {
        id: typeof obj.id === "string" && obj.id.length > 0 ? obj.id : `${row.id}-v${idx + 1}`,
        weightLabel: typeof obj.weightLabel === "string" ? obj.weightLabel : "1 u",
        weightKg:
          typeof obj.weightKg === "number" && obj.weightKg > 0
            ? obj.weightKg
            : undefined,
        priceArs: typeof obj.priceArs === "number" ? Math.round(obj.priceArs) : 0,
        available: obj.available !== false,
      };
    });

    const firstVariant = variants[0];
    if (!firstVariant) return null;

    const isBestSeller = Number(row.is_best_seller ?? 0) === 1;
    const rawDiscount = Number(row.discount_percent ?? 0);
    const discountPercent =
      Number.isFinite(rawDiscount) && rawDiscount > 0
        ? Math.min(90, Math.round(rawDiscount))
        : 0;

    return {
      id: row.id,
      name: row.name,
      brand: row.brand,
      category,
      animal,
      dietaryNeeds,
      description: row.description,
      imageUrl: row.image_url ?? undefined,
      isBestSeller,
      discountPercent,
      variants: [firstVariant, ...variants.slice(1)],
    };
  } catch {
    return null;
  }
}

export async function getStorefrontCatalogData(): Promise<{
  products: CatalogProduct[];
  categories: ProductCategory[];
  showPrices: boolean;
}> {
  if (!(await isDatabaseAvailable())) {
    return getSeedCatalogFallback();
  }

  await ensureSchemaAndSeed();

  const rows = await executeQuery<ProductRow>(
    "SELECT * FROM products ORDER BY created_at ASC"
  );
  const products = rows
    .map(rowToCatalogProduct)
    .filter((p): p is CatalogProduct => p !== null);

  const categoryRows = await executeQuery<{ name: string }>(
    "SELECT name FROM categories ORDER BY created_at ASC"
  );
  const categorySet = new Set<string>(categoryRows.map((c) => c.name));
  // Ensure any category referenced by existing products is also represented
  for (const p of products) {
    categorySet.add(p.category);
  }
  const categories = Array.from(categorySet);

  const settingRows = await executeQuery<{ value: string }>(
    "SELECT value FROM site_settings WHERE key = ?",
    ["show_prices"]
  );
  const showPrices = settingRows[0]?.value !== "false";

  return { products, categories, showPrices };
}

export async function createCategoryInDb(
  rawName: unknown
): Promise<ProductCategory[]> {
  await ensureSchemaAndSeed();

  const cleanName = AdminCategoryNameSchema.parse(rawName);
  const existing = await executeQuery<{ name: string }>(
    "SELECT name FROM categories"
  );
  const duplicate = existing.some(
    (c) => c.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`La categoría "${cleanName}" ya existe.`);
  }

  await executeQuery(
    "INSERT INTO categories (name, created_at) VALUES (?, ?)",
    [cleanName, Date.now()]
  );

  const refreshed = await getStorefrontCatalogData();
  return refreshed.categories;
}

export async function deleteCategoryFromDb(
  rawName: unknown,
  deleteProducts = false
): Promise<{
  categories: ProductCategory[];
  products: CatalogProduct[];
  deletedProductsCount: number;
}> {
  await ensureSchemaAndSeed();

  const cleanName = AdminCategoryNameSchema.parse(rawName);

  const matchingRows = await executeQuery<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM products WHERE category = ?",
    [cleanName]
  );
  const productCount = Number(matchingRows[0]?.cnt ?? 0);

  if (productCount > 0 && !deleteProducts) {
    throw new Error(
      `La categoría "${cleanName}" tiene ${productCount} ${
        productCount === 1 ? "producto asociado" : "productos asociados"
      }. Confirmá si querés eliminar la categoría junto con sus productos.`
    );
  }

  if (productCount > 0 && deleteProducts) {
    await executeQuery("DELETE FROM products WHERE category = ?", [cleanName]);
  }

  await executeQuery("DELETE FROM categories WHERE name = ?", [cleanName]);

  const refreshed = await getStorefrontCatalogData();
  return {
    categories: refreshed.categories,
    products: refreshed.products,
    deletedProductsCount: productCount,
  };
}

function generateSlugId(name: string, brand: string): string {
  const base = `${brand}-${name}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "producto"}-${suffix}`;
}

export async function createOrUpdateProductInDb(
  rawInput: unknown
): Promise<CatalogProduct> {
  await ensureSchemaAndSeed();

  const valid = AdminProductInputSchema.parse(rawInput);
  const productId = valid.id && valid.id.length > 0
    ? valid.id
    : generateSlugId(valid.name, valid.brand);

  const normalizedVariants: ProductWeightVariant[] = valid.variants.map((v, idx) => ({
    id: v.id && v.id.length > 0 ? v.id : `${productId}-v${idx + 1}`,
    weightLabel: v.weightLabel,
    weightKg: v.weightKg && v.weightKg > 0 ? v.weightKg : undefined,
    priceArs: v.priceArs,
    available: v.available ?? true,
  }));

  // Preserve original created_at timestamp when updating an existing product
  const existingRows = await executeQuery<{ created_at: number }>(
    "SELECT created_at FROM products WHERE id = ?",
    [productId]
  );
  const createdAt = existingRows[0]?.created_at ?? Date.now();

  await executeQuery(
    "INSERT OR IGNORE INTO categories (name, created_at) VALUES (?, ?)",
    [valid.category, Date.now()]
  );

  await executeQuery(
    `INSERT OR REPLACE INTO products (
      id, name, brand, category, animal, dietary_needs_json,
      description, image_url, is_best_seller, discount_percent, variants_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      productId,
      valid.name,
      valid.brand,
      valid.category,
      valid.animal,
      JSON.stringify(valid.dietaryNeeds),
      valid.description,
      valid.imageUrl && valid.imageUrl.length > 0 ? valid.imageUrl : null,
      valid.isBestSeller ? 1 : 0,
      valid.discountPercent ?? 0,
      JSON.stringify(normalizedVariants),
      createdAt,
    ]
  );

  const first = normalizedVariants[0]!;
  return {
    id: productId,
    name: valid.name,
    brand: valid.brand,
    category: valid.category,
    animal: valid.animal,
    dietaryNeeds: valid.dietaryNeeds,
    description: valid.description,
    imageUrl: valid.imageUrl && valid.imageUrl.length > 0 ? valid.imageUrl : undefined,
    isBestSeller: valid.isBestSeller ?? false,
    discountPercent: valid.discountPercent ?? 0,
    variants: [first, ...normalizedVariants.slice(1)],
  };
}

export async function deleteProductFromDb(productId: string): Promise<void> {
  await ensureSchemaAndSeed();

  const cleanId = productId.trim();
  if (!/^[a-z0-9-]+$/i.test(cleanId) || cleanId.length > 80) {
    throw new Error("ID de producto inválido.");
  }

  await executeQuery("DELETE FROM products WHERE id = ?", [cleanId]);
}

export const BulkPriceAdjustmentSchema = z.object({
  brand: z.string().min(1).max(60).transform(sanitizeSingleLine),
  percentage: z
    .number()
    .min(-50, "El descuento no puede superar el -50%.")
    .max(200, "El aumento no puede superar el +200%.")
    .refine((n) => n !== 0, "Ingresá un porcentaje distinto de 0."),
});

/**
 * Applies a percentage price increase/decrease to all variants of a specific brand
 * (or all brands when brand === "Todas"), rounding to the nearest $50 ARS.
 */
export async function applyBulkPriceAdjustmentInDb(rawInput: unknown): Promise<{
  updatedCount: number;
  products: CatalogProduct[];
}> {
  await ensureSchemaAndSeed();

  const { brand, percentage } = BulkPriceAdjustmentSchema.parse(rawInput);
  const { products } = await getStorefrontCatalogData();
  const multiplier = 1 + percentage / 100;
  let updatedCount = 0;

  for (const prod of products) {
    if (brand !== "Todas" && prod.brand !== brand) {
      continue;
    }
    const updatedVariants = prod.variants.map((v) => {
      const rawNew = v.priceArs * multiplier;
      // Round cleanly to nearest $50 ARS for natural storefront pricing
      const rounded = Math.max(0, Math.round(rawNew / 50) * 50);
      return { ...v, priceArs: rounded };
    });

    await executeQuery(
      "UPDATE products SET variants_json = ? WHERE id = ?",
      [JSON.stringify(updatedVariants), prod.id]
    );
    updatedCount += 1;
  }

  const refreshed = await getStorefrontCatalogData();
  return { updatedCount, products: refreshed.products };
}

export const BulkBrandPromotionSchema = z.object({
  brand: z.string().min(1).max(60).transform(sanitizeSingleLine),
  discountPercent: z
    .number()
    .int("El descuento debe ser un porcentaje entero.")
    .min(0, "El descuento no puede ser negativo.")
    .max(90, "El descuento no puede superar el 90%."),
});

/**
 * Sets or clears a promotional percentage discount (0-90%) across all products
 * of a selected brand (or all brands when brand === "Todas").
 */
export async function applyBulkBrandPromotionInDb(rawInput: unknown): Promise<{
  updatedCount: number;
  products: CatalogProduct[];
}> {
  await ensureSchemaAndSeed();

  const { brand, discountPercent } = BulkBrandPromotionSchema.parse(rawInput);

  if (brand === "Todas") {
    await executeQuery("UPDATE products SET discount_percent = ?", [
      discountPercent,
    ]);
  } else {
    await executeQuery(
      "UPDATE products SET discount_percent = ? WHERE brand = ?",
      [discountPercent, brand]
    );
  }

  const refreshed = await getStorefrontCatalogData();
  const updatedCount =
    brand === "Todas"
      ? refreshed.products.length
      : refreshed.products.filter((p) => p.brand === brand).length;

  return { updatedCount, products: refreshed.products };
}

export async function setShowPricesInDb(showPrices: boolean): Promise<boolean> {
  await ensureSchemaAndSeed();

  await executeQuery(
    "INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)",
    ["show_prices", showPrices ? "true" : "false"]
  );
  return showPrices;
}

// ============================================================================
// 4. CONFIRMED ORDERS LOG (PUBLIC CAPTURE & ADMIN MANAGEMENT)
// ============================================================================

export type OrderStatus = "pendiente" | "entregado" | "cancelado";

export const OrderStatusSchema = z.enum(["pendiente", "entregado", "cancelado"]);

export interface OrderSnapshotItem {
  readonly productId: string;
  readonly variantId: string;
  readonly productName: string;
  readonly weightLabel: string;
  readonly quantity: number;
  readonly unitPriceArs: number;
  readonly discountPercent: number;
  readonly lineSubtotalArs: number;
}

export interface OrderRecord {
  readonly id: string;
  readonly createdAt: number;
  readonly status: OrderStatus;
  readonly deliveryMode: DeliveryMode;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerAddress: string;
  readonly customerNotes: string;
  readonly items: readonly OrderSnapshotItem[];
  readonly totalUnits: number;
  readonly totalArs: number;
  readonly pricesShown: boolean;
}

export const CreateOrderInputSchema = z.object({
  customer: CustomerDeliverySchema,
  items: z.array(CartItemStructureSchema).min(1).max(40),
});

interface OrderRow extends Record<string, unknown> {
  id: string;
  created_at: number;
  status: string;
  delivery_mode: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_notes: string;
  items_json: string;
  total_units: number;
  total_ars: number;
  prices_shown: number;
}

function rowToOrderRecord(row: OrderRow): OrderRecord | null {
  try {
    const rawItems = JSON.parse(row.items_json) as unknown;
    if (!Array.isArray(rawItems) || rawItems.length === 0) return null;

    const status: OrderStatus =
      row.status === "entregado" || row.status === "cancelado"
        ? row.status
        : "pendiente";
    const deliveryMode: DeliveryMode =
      row.delivery_mode === "pickup" ? "pickup" : "delivery";

    return {
      id: String(row.id),
      createdAt: Number(row.created_at),
      status,
      deliveryMode,
      customerName: String(row.customer_name),
      customerPhone: String(row.customer_phone),
      customerAddress: String(row.customer_address ?? ""),
      customerNotes: String(row.customer_notes ?? ""),
      items: rawItems as OrderSnapshotItem[],
      totalUnits: Number(row.total_units ?? 0),
      totalArs: Number(row.total_ars ?? 0),
      pricesShown: Number(row.prices_shown ?? 1) === 1,
    };
  } catch {
    return null;
  }
}

export async function createOrderInDb(rawInput: unknown): Promise<OrderRecord> {
  await ensureSchemaAndSeed();

  const { customer, items } = CreateOrderInputSchema.parse(rawInput);
  const { products, showPrices } = await getStorefrontCatalogData();

  const variantLookup = new Map<
    string,
    {
      productName: string;
      weightLabel: string;
      unitPriceArs: number;
      discountPercent: number;
    }
  >();

  for (const product of products) {
    const discountPercent = product.discountPercent ?? 0;
    for (const variant of product.variants) {
      variantLookup.set(`${product.id}::${variant.id}`, {
        productName: product.name,
        weightLabel: variant.weightLabel,
        unitPriceArs: getEffectivePriceArs(variant.priceArs, discountPercent),
        discountPercent,
      });
    }
  }

  const snapshotItems: OrderSnapshotItem[] = [];
  let totalUnits = 0;
  let totalArs = 0;

  for (const item of items) {
    const meta = variantLookup.get(`${item.productId}::${item.variantId}`);
    if (!meta) continue;
    const lineSubtotalArs = meta.unitPriceArs * item.quantity;
    totalUnits += item.quantity;
    totalArs += lineSubtotalArs;
    snapshotItems.push({
      productId: item.productId,
      variantId: item.variantId,
      productName: meta.productName,
      weightLabel: meta.weightLabel,
      quantity: item.quantity,
      unitPriceArs: meta.unitPriceArs,
      discountPercent: meta.discountPercent,
      lineSubtotalArs,
    });
  }

  if (snapshotItems.length === 0) {
    throw new Error("Los productos seleccionados ya no están disponibles.");
  }

  const createdAt = Date.now();
  const suffix = Math.random().toString(36).slice(2, 6);
  const id = `ped-${createdAt}-${suffix}`;

  await executeQuery(
    `INSERT INTO orders (
      id, created_at, status, delivery_mode, customer_name, customer_phone,
      customer_address, customer_notes, items_json, total_units, total_ars, prices_shown
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      createdAt,
      "pendiente",
      customer.deliveryMode,
      customer.fullName,
      customer.phone,
      customer.deliveryMode === "pickup" ? "" : customer.address,
      customer.notes,
      JSON.stringify(snapshotItems),
      totalUnits,
      totalArs,
      showPrices ? 1 : 0,
    ]
  );

  return {
    id,
    createdAt,
    status: "pendiente",
    deliveryMode: customer.deliveryMode,
    customerName: customer.fullName,
    customerPhone: customer.phone,
    customerAddress: customer.deliveryMode === "pickup" ? "" : customer.address,
    customerNotes: customer.notes,
    items: snapshotItems,
    totalUnits,
    totalArs,
    pricesShown: showPrices,
  };
}

export async function getOrdersFromDb(): Promise<OrderRecord[]> {
  if (!(await isDatabaseAvailable())) {
    return getSeedOrdersFallback();
  }

  await ensureSchemaAndSeed();

  const rows = await executeQuery<OrderRow>(
    "SELECT * FROM orders ORDER BY created_at DESC LIMIT 200"
  );
  return rows
    .map(rowToOrderRecord)
    .filter((o): o is OrderRecord => o !== null);
}

export async function updateOrderStatusInDb(
  rawId: unknown,
  rawStatus: unknown
): Promise<OrderRecord[]> {
  await ensureSchemaAndSeed();

  const cleanId = typeof rawId === "string" ? rawId.trim() : "";
  if (!/^ped-[0-9]+-[a-z0-9]+$/i.test(cleanId)) {
    throw new Error("ID de pedido inválido.");
  }
  const status = OrderStatusSchema.parse(rawStatus);

  await executeQuery("UPDATE orders SET status = ? WHERE id = ?", [
    status,
    cleanId,
  ]);

  return getOrdersFromDb();
}

export async function deleteOrderFromDb(rawId: unknown): Promise<OrderRecord[]> {
  await ensureSchemaAndSeed();

  const cleanId = typeof rawId === "string" ? rawId.trim() : "";
  if (!/^ped-[0-9]+-[a-z0-9]+$/i.test(cleanId)) {
    throw new Error("ID de pedido inválido.");
  }

  await executeQuery("DELETE FROM orders WHERE id = ?", [cleanId]);
  return getOrdersFromDb();
}
