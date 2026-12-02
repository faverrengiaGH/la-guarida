"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import {
  CATALOG_PRODUCTS,
  PRODUCT_CATEGORIES,
  DIETARY_NEEDS,
  formatArs,
  formatPricePerKg,
  getEffectivePriceArs,
  type ProductCategory,
  type DietaryNeed,
  type CatalogProduct,
  type ProductWeightVariant,
} from "@/data/catalog";
import {
  CustomerDeliverySchema,
  parseStoredCartSafely,
  parseStoredCustomerSafely,
  sanitizeSearchQuery,
  buildSafeWhatsAppOrderUrl,
  type DeliveryMode,
  type ValidatedCartItem,
} from "@/lib/security";
import {
  LaGuaridaLogo,
  TextbookMascotSpot,
  ProductIllustration,
} from "./LaGuaridaLogo";

const CART_STORAGE_KEY = "la_guarida_cart_v1";
const CUSTOMER_STORAGE_KEY = "la_guarida_customer_v1";

/**
 * Returns a copy of a product's variants ordered from lowest size/weight to highest.
 */
function sortVariantsLowestFirst(
  variants: readonly ProductWeightVariant[]
): ProductWeightVariant[] {
  return [...variants].sort((a, b) => {
    if (a.weightKg !== undefined && b.weightKg !== undefined) {
      return a.weightKg - b.weightKg;
    }
    if (a.weightKg !== undefined) return -1;
    if (b.weightKg !== undefined) return 1;
    return a.priceArs - b.priceArs;
  });
}

/**
 * Always returns the lowest size/weight variant of a product as the default preselection.
 */
function getLowestVariant(product: CatalogProduct): ProductWeightVariant {
  return sortVariantsLowestFirst(product.variants)[0] ?? product.variants[0];
}

function buildDefaultSelectedVariants(
  products: readonly CatalogProduct[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const p of products) {
    map[p.id] = getLowestVariant(p).id;
  }
  return map;
}

function handleRadioArrowKey<T>(
  e: React.KeyboardEvent<HTMLButtonElement>,
  items: readonly T[],
  currentIndex: number,
  onSelect: (nextItem: T, nextIndex: number) => void,
  focusSibling = false
) {
  if (
    e.key !== "ArrowRight" &&
    e.key !== "ArrowDown" &&
    e.key !== "ArrowLeft" &&
    e.key !== "ArrowUp"
  ) {
    return;
  }
  e.preventDefault();
  const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
  const nextIdx = (currentIndex + dir + items.length) % items.length;
  const nextItem = items[nextIdx];
  if (!nextItem) return;
  onSelect(nextItem, nextIdx);
  if (focusSibling) {
    const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      'button[role="radio"]'
    );
    buttons?.[nextIdx]?.focus();
  }
}

export function Storefront({
  initialCategory = "Todo",
  catalogProducts = CATALOG_PRODUCTS,
  categories = PRODUCT_CATEGORIES,
  showPrices = SITE_CONFIG.showPrices,
}: {
  initialCategory?: ProductCategory | "Todo";
  catalogProducts?: readonly CatalogProduct[];
  categories?: readonly ProductCategory[];
  showPrices?: boolean;
}) {
  // Only show categories in storefront browsing that currently have at least 1 product
  const browsableCategories = useMemo(() => {
    const allKnown = Array.from(
      new Set([...categories, ...catalogProducts.map((p) => p.category)])
    );
    return allKnown.filter((cat) =>
      catalogProducts.some((p) => p.category === cat)
    );
  }, [categories, catalogProducts]);

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | "Todo">(
    initialCategory
  );

  useEffect(() => {
    if (
      initialCategory !== "Todo" &&
      !browsableCategories.includes(initialCategory)
    ) {
      setSelectedCategory("Todo");
    } else {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory, browsableCategories]);

  const [selectedAnimal, setSelectedAnimal] = useState<
    "Todos" | "Gato" | "Perro" | "Ambos"
  >("Todos");
  const [selectedSize, setSelectedSize] = useState<string>("Todos");
  const [selectedBrand, setSelectedBrand] = useState<string>("Todas");
  const [selectedDietary, setSelectedDietary] = useState<DietaryNeed | "Todas">("Todas");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [priceSortOrder, setPriceSortOrder] = useState<
    "price-asc" | "price-desc" | "per-kg-asc" | "alpha-asc"
  >("price-asc");

  // Active weight variant selected per product card: always preselects lowest size first
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() =>
    buildDefaultSelectedVariants(catalogProducts)
  );

  // 1. Products belonging to the currently selected category
  const categoryScopedProducts = useMemo(() => {
    if (selectedCategory === "Todo") return catalogProducts;
    return catalogProducts.filter((p) => p.category === selectedCategory);
  }, [catalogProducts, selectedCategory]);

  // 2. Animals available in the currently selected category:
  //    Only "Piedritas" and "Rascadores" are cat-exclusive;
  //    "Juguetes", "Correas y Arneses", "Alimentos", "Húmedos", and "Todo" support Gato, Perro, and Ambos.
  const isCatExclusiveCategory =
    selectedCategory === "Piedritas" || selectedCategory === "Rascadores";

  const availableAnimals = useMemo((): Array<"Gato" | "Perro" | "Ambos"> => {
    if (isCatExclusiveCategory) {
      return ["Gato"];
    }
    return ["Gato", "Perro", "Ambos"];
  }, [isCatExclusiveCategory]);

  // 3. Products matching BOTH the selected category and selected animal
  const categoryAndAnimalScopedProducts = useMemo(() => {
    if (selectedAnimal === "Todos") return categoryScopedProducts;
    if (selectedAnimal === "Ambos") {
      return categoryScopedProducts.filter((p) => p.animal === "Ambos");
    }
    return categoryScopedProducts.filter(
      (p) => p.animal === "Ambos" || p.animal === selectedAnimal
    );
  }, [categoryScopedProducts, selectedAnimal]);

  // 4. Dynamic sizes: ONLY shown when a specific product category is selected,
  //    and strictly scoped to the sizes that exist in that category (+ animal).
  const availableSizes = useMemo(() => {
    if (selectedCategory === "Todo") {
      return [];
    }
    const sizeMap = new Map<string, number>();
    for (const p of categoryAndAnimalScopedProducts) {
      for (const v of p.variants) {
        const existing = sizeMap.get(v.weightLabel);
        const sortWeight =
          v.weightKg !== undefined ? v.weightKg : 10_000 + v.priceArs;
        if (existing === undefined || sortWeight < existing) {
          sizeMap.set(v.weightLabel, sortWeight);
        }
      }
    }
    return Array.from(sizeMap.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([label]) => label);
  }, [selectedCategory, categoryAndAnimalScopedProducts]);

  // 5. Brand & Special Diet filters ONLY show up when Food ("Alimentos") is selected
  const isFoodSelected = selectedCategory === "Alimentos";

  const availableBrands = useMemo(() => {
    if (!isFoodSelected) return [];
    return Array.from(
      new Set(categoryAndAnimalScopedProducts.map((p) => p.brand))
    );
  }, [isFoodSelected, categoryAndAnimalScopedProducts]);

  const availableDietaryNeeds = useMemo(() => {
    if (!isFoodSelected) return [];
    return DIETARY_NEEDS.filter((need) =>
      categoryAndAnimalScopedProducts.some((p) =>
        p.dietaryNeeds.includes(need)
      )
    );
  }, [isFoodSelected, categoryAndAnimalScopedProducts]);

  // When a Size filter is chosen, automatically preselect that size on every matching product
  // (or revert to the lowest size when "Todos" is selected)
  const handleSelectSizeFilter = (nextSize: string) => {
    setSelectedSize(nextSize);
    setSelectedVariants((prev) => {
      const updated: Record<string, string> = { ...prev };
      for (const p of catalogProducts) {
        if (nextSize === "Todos") {
          updated[p.id] = getLowestVariant(p).id;
        } else {
          const matchingVar = p.variants.find((v) => v.weightLabel === nextSize);
          if (matchingVar) {
            updated[p.id] = matchingVar.id;
          }
        }
      }
      return updated;
    });
  };

  // Automatically clear any active filter that does not belong to the newly selected category or animal
  useEffect(() => {
    if (
      selectedAnimal !== "Todos" &&
      !availableAnimals.includes(selectedAnimal)
    ) {
      setSelectedAnimal("Todos");
    }
    if (selectedSize !== "Todos" && !availableSizes.includes(selectedSize)) {
      setSelectedSize("Todos");
      setSelectedVariants(buildDefaultSelectedVariants(catalogProducts));
    }
    if (
      selectedBrand !== "Todas" &&
      (!isFoodSelected || !availableBrands.includes(selectedBrand))
    ) {
      setSelectedBrand("Todas");
    }
    if (
      selectedDietary !== "Todas" &&
      (!isFoodSelected || !availableDietaryNeeds.includes(selectedDietary))
    ) {
      setSelectedDietary("Todas");
    }
  }, [
    selectedAnimal,
    availableAnimals,
    selectedSize,
    availableSizes,
    selectedBrand,
    availableBrands,
    selectedDietary,
    availableDietaryNeeds,
    isFoodSelected,
    catalogProducts,
  ]);

  // Cart state
  const [cart, setCart] = useState<ValidatedCartItem[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  // Checkout form fields
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("delivery");
  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Native <dialog> ref for Cart & WhatsApp Order Drawer
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      const valid = parseStoredCartSafely(raw, catalogProducts);
      setCart(valid);

      const savedCustomer = parseStoredCustomerSafely(
        window.localStorage.getItem(CUSTOMER_STORAGE_KEY)
      );
      if (savedCustomer) {
        setDeliveryMode(savedCustomer.deliveryMode);
        setFullName(savedCustomer.fullName);
        setPhone(savedCustomer.phone);
        setAddress(savedCustomer.address);
      }
    } catch {
      setCart([]);
    }
  }, [catalogProducts]);

  const updateCart = (next: ValidatedCartItem[]) => {
    setCart(next);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const cleanQuery = useMemo(() => sanitizeSearchQuery(searchQuery).toLowerCase(), [searchQuery]);

  const filteredProducts = useMemo(() => {
    const matching = categoryAndAnimalScopedProducts.filter((product) => {
      if (
        selectedSize !== "Todos" &&
        !product.variants.some((v) => v.weightLabel === selectedSize)
      ) {
        return false;
      }
      if (selectedBrand !== "Todas" && product.brand !== selectedBrand) {
        return false;
      }
      if (
        selectedDietary !== "Todas" &&
        !product.dietaryNeeds.includes(selectedDietary)
      ) {
        return false;
      }
      if (cleanQuery.length > 0) {
        const haystack = [
          product.name,
          product.brand,
          product.category,
          product.animal,
          product.description,
          ...product.dietaryNeeds,
          ...product.variants.map((v) => v.weightLabel),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(cleanQuery)) {
          return false;
        }
      }
      return true;
    });

    // Stable Sort Order:
    // - Never re-sorts when the user clicks size pills on individual product cards.
    // - Only updates placement when filters or sort order change:
    //   uses the filtered size variant when selectedSize !== "Todos", or the lowest size variant by default.
    return [...matching].sort((a, b) => {
      if (!showPrices || priceSortOrder === "alpha-asc") {
        return a.name.localeCompare(b.name, "es-AR");
      }

      const varA =
        selectedSize !== "Todos"
          ? a.variants.find((v) => v.weightLabel === selectedSize) ??
            getLowestVariant(a)
          : getLowestVariant(a);
      const varB =
        selectedSize !== "Todos"
          ? b.variants.find((v) => v.weightLabel === selectedSize) ??
            getLowestVariant(b)
          : getLowestVariant(b);

      const priceA = getEffectivePriceArs(varA.priceArs, a.discountPercent);
      const priceB = getEffectivePriceArs(varB.priceArs, b.discountPercent);

      if (priceSortOrder === "price-asc") {
        return priceA - priceB || a.name.localeCompare(b.name, "es-AR");
      }
      if (priceSortOrder === "price-desc") {
        return priceB - priceA || a.name.localeCompare(b.name, "es-AR");
      }
      // per-kg-asc
      const kgA =
        varA.weightKg && varA.weightKg > 0 ? priceA / varA.weightKg : priceA;
      const kgB =
        varB.weightKg && varB.weightKg > 0 ? priceB / varB.weightKg : priceB;
      return kgA - kgB || a.name.localeCompare(b.name, "es-AR");
    });
  }, [
    categoryAndAnimalScopedProducts,
    selectedSize,
    selectedBrand,
    selectedDietary,
    cleanQuery,
    showPrices,
    priceSortOrder,
  ]);

  const handleAddToCart = (product: CatalogProduct) => {
    const activeVariantId = selectedVariants[product.id] ?? product.variants[0].id;
    const variant =
      product.variants.find((v) => v.id === activeVariantId) ?? product.variants[0];

    const existingIndex = cart.findIndex(
      (item) => item.productId === product.id && item.variantId === variant.id
    );

    let nextCart: ValidatedCartItem[];
    if (existingIndex >= 0) {
      nextCart = cart.map((item, idx) =>
        idx === existingIndex
          ? { ...item, quantity: Math.min(50, item.quantity + 1) }
          : item
      );
    } else {
      nextCart = [
        ...cart,
        { productId: product.id, variantId: variant.id, quantity: 1 },
      ];
    }

    updateCart(nextCart);
    setLiveAnnouncement(
      `Agregado al pedido: ${product.name} (${variant.weightLabel}). Total en pedido: ${nextCart.reduce((acc, i) => acc + i.quantity, 0)} unidades.`
    );
    setRecentlyAddedId(`${product.id}::${variant.id}`);
    window.setTimeout(() => setRecentlyAddedId(null), 1100);
  };

  const handleStepQuantity = (productId: string, variantId: string, delta: number) => {
    const nextCart = cart
      .map((item) => {
        if (item.productId === productId && item.variantId === variantId) {
          const nextQty = item.quantity + delta;
          return nextQty > 0 ? { ...item, quantity: Math.min(50, nextQty) } : null;
        }
        return item;
      })
      .filter((item): item is ValidatedCartItem => item !== null);

    updateCart(nextCart);
  };

  const handleSwitchCartVariant = (
    productId: string,
    oldVariantId: string,
    newVariantId: string
  ) => {
    if (oldVariantId === newVariantId) return;

    const currentItem = cart.find(
      (item) => item.productId === productId && item.variantId === oldVariantId
    );
    if (!currentItem) return;

    const targetAlreadyExists = cart.some(
      (item) => item.productId === productId && item.variantId === newVariantId
    );

    let nextCart: ValidatedCartItem[];
    if (targetAlreadyExists) {
      nextCart = cart
        .map((item) => {
          if (item.productId === productId && item.variantId === oldVariantId) {
            return null;
          }
          if (item.productId === productId && item.variantId === newVariantId) {
            return {
              ...item,
              quantity: Math.min(50, item.quantity + currentItem.quantity),
            };
          }
          return item;
        })
        .filter((item): item is ValidatedCartItem => item !== null);
    } else {
      nextCart = cart.map((item) =>
        item.productId === productId && item.variantId === oldVariantId
          ? { ...item, variantId: newVariantId }
          : item
      );
    }

    updateCart(nextCart);
  };

  const resetFilters = () => {
    setSelectedCategory("Todo");
    setSelectedAnimal("Todos");
    setSelectedBrand("Todas");
    setSelectedDietary("Todas");
    setSearchQuery("");
    handleSelectSizeFilter("Todos");
  };

  const openOrderDrawer = () => {
    setFormErrors({});
    dialogRef.current?.showModal();
  };

  const closeOrderDrawer = () => {
    dialogRef.current?.close();
  };

  const cartSummary = useMemo(() => {
    let totalUnits = 0;
    let totalArs = 0;
    const detailed = cart
      .map((item) => {
        const product = catalogProducts.find((p) => p.id === item.productId);
        const variant = product?.variants.find((v) => v.id === item.variantId);
        if (!product || !variant) return null;
        const unitPriceArs = getEffectivePriceArs(
          variant.priceArs,
          product.discountPercent
        );
        totalUnits += item.quantity;
        totalArs += unitPriceArs * item.quantity;
        return {
          ...item,
          product,
          variant,
          unitPriceArs,
          lineSubtotal: unitPriceArs * item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { totalUnits, totalArs, detailed };
  }, [cart, catalogProducts]);

  const handleSendWhatsAppOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const parsed = CustomerDeliverySchema.safeParse({
      deliveryMode,
      fullName,
      phone,
      address,
      notes,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setFormErrors(fieldErrors);
      return;
    }

    try {
      window.localStorage.setItem(
        CUSTOMER_STORAGE_KEY,
        JSON.stringify({
          deliveryMode: parsed.data.deliveryMode,
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          address: parsed.data.address,
        })
      );
    } catch {
      // Ignore storage quota errors
    }

    try {
      const { url } = buildSafeWhatsAppOrderUrl({
        whatsappNumber: SITE_CONFIG.whatsappNumber,
        items: cart,
        customer: parsed.data,
        showPrices,
        catalog: catalogProducts,
      });

      // Log confirmed order asynchronously in SQLite without blocking the synchronous window.open
      void fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: parsed.data,
          items: cart,
        }),
        keepalive: true,
      }).catch(() => {
        // Never block the customer's WhatsApp order flow if background logging fails
      });

      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setFormErrors({
        form:
          err instanceof Error
            ? err.message
            : "No se pudo generar el enlace de WhatsApp.",
      });
    }
  };

  const activeFilterCount =
    (selectedCategory !== "Todo" ? 1 : 0) +
    (selectedAnimal !== "Todos" ? 1 : 0) +
    (selectedSize !== "Todos" ? 1 : 0) +
    (selectedBrand !== "Todas" ? 1 : 0) +
    (selectedDietary !== "Todas" ? 1 : 0) +
    (cleanQuery.length > 0 ? 1 : 0);

  const secondaryFilterCount =
    (selectedSize !== "Todos" ? 1 : 0) +
    (selectedBrand !== "Todas" ? 1 : 0) +
    (selectedDietary !== "Todas" ? 1 : 0);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Screen-Reader Live Region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Top Storefront Sticky Navigation Bar with 3-Color Brand Ribbon */}
      <header className="sticky top-0 z-20 bg-[#FCFBF8]/95 backdrop-blur-sm border-b border-[#D8D0C1]">
        <div aria-hidden="true" className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#9F195B]" />
          <div className="flex-1 bg-[#528E88]" />
          <div className="flex-1 bg-[#E6B84D]" />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LaGuaridaLogo />
            <Link
              href="/#ubicacion"
              className="hidden md:inline-block text-sm font-bold text-[#285854] hover:underline pl-2 border-l border-[#D8D0C1]"
            >
              Mapa y Ubicación
            </Link>
          </div>

          {/* Search Input */}
          <div className="flex-1 max-w-md min-w-[200px] order-3 sm:order-2 w-full sm:w-auto">
            <label htmlFor="catalog-search" className="sr-only">
              Buscar productos por nombre, marca o dieta especial
            </label>
            <div className="relative">
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                maxLength={60}
                placeholder="Buscar por marca, producto o dieta..."
                className="w-full bg-[#FCFBF8] text-[#26211D] placeholder:text-[#635A52] text-base sm:text-sm px-3.5 py-2 rounded-[6px] border border-[#B8B0A2] focus:border-[#528E88]"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#285854] font-semibold hover:text-[#26211D] px-1.5 py-0.5 cursor-pointer"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          {/* Right Controls: Optional Demo Admin Link (Demo Mode only) + Order Cart Button ("Mi Pedido") */}
          <div className="flex items-center gap-2 order-2 sm:order-3">
            {SITE_CONFIG.isDemoMode && (
              <Link
                href="/admin"
                className="px-3 py-2 rounded-[6px] border border-[#528E88] bg-[#E4EFEF]/70 text-sm font-bold text-[#285854] hover:bg-[#E4EFEF] transition-colors inline-flex items-center"
              >
                Demo Admin
              </Link>
            )}
            <button
              type="button"
              onClick={openOrderDrawer}
              className="bg-[#285854] hover:bg-[#1E4642] text-[#FCFBF8] border-[1.5px] border-[#183835] shadow-[0_1px_0_#183835] rounded-[6px] font-bold px-3.5 py-2 text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>Mi Pedido</span>
              <span className="tabular-nums bg-[#E4EFEF] text-[#285854] text-xs font-bold px-2 py-0.5 rounded-[4px]">
                {cartSummary.totalUnits}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 scroll-mt-20"
      >
        {/* Welcome How-To Banner (Compact guidance callout, separated from the official Store Header below) */}
        <section
          aria-label="Guía rápida de compra"
          className="bg-[#FFF6D6] border border-[#D4B24C] rounded-[14px] p-5 sm:p-7 mb-8 sm:mb-10"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              <TextbookMascotSpot className="w-16 h-16 sm:w-20 sm:h-16" />
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#26211D] leading-snug">
                  Armá el pedido para tu mascota
                </h2>
                <p className="text-sm text-[#635A52] mt-1.5 max-w-xl leading-relaxed">
                  Elegí la marca y el peso de cada bolsa. Sin cuentas ni tarjetas: confirmamos stock y coordinamos el envío por WhatsApp.
                </p>
              </div>
            </div>

            <ol
              aria-label="Pasos para comprar"
              className="hidden md:block shrink-0 md:pl-6 md:border-l border-[#D4B24C] space-y-1.5 text-sm text-[#5E4300]"
            >
              <li className="flex items-baseline gap-2">
                <span className="font-display font-bold text-[#285854]">1.</span>
                <span>Elegí producto y tamaño</span>
              </li>
              <li className="flex items-baseline gap-2">
                <span className="font-display font-bold text-[#285854]">2.</span>
                <span>Revisá tu lista en Mi Pedido</span>
              </li>
              <li className="flex items-baseline gap-2">
                <span className="font-display font-bold text-[#285854]">3.</span>
                <span>Mandanos el pedido por WhatsApp</span>
              </li>
            </ol>
          </div>
        </section>

        {/* Official Store Title & Primary Category Navigation Block */}
        <div className="pb-6 mb-7 sm:mb-8 border-b border-[#D8D0C1] space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#26211D]">
                Catálogo de la Tienda
              </h1>
              <p className="text-sm text-[#635A52] mt-1">
                Elegí una categoría para explorar los productos y filtrar por mascota, peso o marca.
              </p>
            </div>
            <span className="text-sm font-bold text-[#285854] tabular-nums">
              {catalogProducts.length}{" "}
              {catalogProducts.length === 1
                ? "producto disponible"
                : "productos disponibles"}
            </span>
          </div>

          {/* Primary Category Index Tabs — Only non-empty categories appear in public browsing */}
          <nav aria-label="Categorías de productos">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {(["Todo", ...browsableCategories] as const).map((cat) => {
                const isActive = selectedCategory === cat;
                const count =
                  cat === "Todo"
                    ? catalogProducts.length
                    : catalogProducts.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    aria-pressed={isActive}
                    className={`px-3.5 py-2 sm:px-4 sm:py-2 rounded-[6px] text-sm border transition-colors cursor-pointer min-h-[40px] ${
                      isActive
                        ? "bg-[#9F195B] text-[#FCFBF8] border-[#7A1145] font-bold"
                        : "bg-[#FCFBF8] text-[#26211D] border-[#B8B0A2] font-semibold hover:border-[#9F195B]"
                    }`}
                  >
                    {cat}{" "}
                    <span className="tabular-nums text-xs ml-0.5 opacity-85">
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* MOBILE & TABLET QUICK-FILTER BAR (Visible < 1024px so phones see products immediately!) */}
        <div className="lg:hidden mb-6 space-y-3">
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            {/* Quick Animal Toggle (Only shows animal options available in the selected category) */}
            {availableAnimals.length > 1 ? (
              <div
                role="group"
                aria-label="Filtrar por mascota"
                className="inline-flex items-center gap-2 flex-wrap"
              >
                {(["Todos", ...availableAnimals] as const).map((animal) => {
                  const active = selectedAnimal === animal;
                  return (
                    <button
                      key={animal}
                      type="button"
                      onClick={() => setSelectedAnimal(animal)}
                      aria-pressed={active}
                      className={`px-3.5 py-2 rounded-[6px] text-sm border cursor-pointer min-h-[40px] ${
                        active
                          ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                          : "bg-[#FCFBF8] text-[#26211D] border-[#B8B0A2] font-semibold"
                      }`}
                    >
                      {animal}
                    </button>
                  );
                })}
              </div>
            ) : (
              availableAnimals[0] && (
                <span className="text-sm font-semibold text-[#635A52]">
                  Mascota: <strong className="text-[#26211D]">{availableAnimals[0]}</strong>
                </span>
              )
            )}

            {/* Expandable Size / Brand / Dietary Filter Button for Mobile (Only shown when secondary filters exist for this category) */}
            {(availableSizes.length > 1 || isFoodSelected) && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-expanded={mobileFiltersOpen}
                className={`px-3.5 py-2 rounded-[6px] text-sm font-bold border cursor-pointer min-h-[40px] inline-flex items-center gap-2 ${
                  secondaryFilterCount > 0 || mobileFiltersOpen
                    ? "bg-[#E4EFEF] text-[#285854] border-[#528E88]"
                    : "bg-[#FCFBF8] text-[#26211D] border-[#B8B0A2]"
                }`}
              >
                <span>
                  {isFoodSelected ? "Tamaño, Marca y Dieta" : "Filtrar por Tamaño"}
                </span>
                {secondaryFilterCount > 0 && (
                  <span className="bg-[#285854] text-[#FCFBF8] px-1.5 py-0.2 rounded text-xs tabular-nums">
                    {secondaryFilterCount}
                  </span>
                )}
                <span aria-hidden="true">{mobileFiltersOpen ? "▲" : "▼"}</span>
              </button>
            )}
          </div>

          {/* Collapsible Mobile Filter Sheet */}
          {mobileFiltersOpen && (availableSizes.length > 1 || isFoodSelected) && (
            <div className="p-5 rounded-[10px] bg-[#FCFBF8] border border-[#528E88]/40 space-y-5">
              {availableSizes.length > 1 && (
                <div>
                  <div className="text-sm font-bold text-[#285854] mb-2.5">
                    Tamaño / Peso (autoselecciona el tamaño)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(["Todos", ...availableSizes] as const).map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleSelectSizeFilter(size)}
                          aria-pressed={active}
                          className={`px-3 py-1.5 min-h-[38px] rounded-[6px] text-sm tabular-nums border cursor-pointer ${
                            active
                              ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                              : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2]"
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isFoodSelected && availableBrands.length > 0 && (
                <div>
                  <div className="text-sm font-bold text-[#285854] mb-2.5">Marca</div>
                  <div className="flex flex-wrap gap-2">
                    {(["Todas", ...availableBrands] as const).map((brand) => {
                      const active = selectedBrand === brand;
                      return (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => setSelectedBrand(brand)}
                          aria-pressed={active}
                          className={`px-3 py-1.5 min-h-[38px] rounded-[6px] text-sm border cursor-pointer ${
                            active
                              ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                              : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2]"
                          }`}
                        >
                          {brand}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isFoodSelected && availableDietaryNeeds.length > 0 && (
                <div>
                  <div className="text-sm font-bold text-[#285854] mb-2.5">
                    Etapa o Dieta Especial
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(["Todas", ...availableDietaryNeeds] as const).map((need) => {
                      const active = selectedDietary === need;
                      return (
                        <button
                          key={need}
                          type="button"
                          onClick={() => setSelectedDietary(need)}
                          aria-pressed={active}
                          className={`px-3 py-1.5 min-h-[38px] rounded-[6px] text-sm border cursor-pointer ${
                            active
                              ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                              : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2]"
                          }`}
                        >
                          {need === "Todas" ? "Todas" : need}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Main 12-Column Storefront Grid: 3-Col Desktop Left Filter Sidebar + 9-Col Product Card Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Left Filter Column (Hidden on Mobile/Tablet where the Quick-Filter Bar is used) */}
          <aside
            aria-label="Filtros de catálogo"
            className="hidden lg:block lg:col-span-3 lg:border-r lg:border-[#D8D0C1] lg:pr-7 space-y-6"
          >
            <div className="flex items-center justify-between pb-3.5 border-b-2 border-[#528E88]/35">
              <h2 className="font-display text-lg font-bold text-[#26211D]">
                Filtros
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-sm font-bold text-[#285854] underline underline-offset-2 hover:text-[#26211D] cursor-pointer"
                >
                  Limpiar ({activeFilterCount})
                </button>
              )}
            </div>

            {/* Filter 1: Animal (Dynamically scoped to the selected category) */}
            <fieldset className="space-y-2.5 pb-5 border-b border-[#D8D0C1]">
              <legend className="text-sm font-bold text-[#285854] mb-1.5">
                Mascota
              </legend>
              {availableAnimals.length > 1 ? (
                <div className="grid grid-cols-2 gap-2">
                  {(["Todos", ...availableAnimals] as const).map((animal) => {
                    const active = selectedAnimal === animal;
                    return (
                      <button
                        key={animal}
                        type="button"
                        onClick={() => setSelectedAnimal(animal)}
                        aria-pressed={active}
                        className={`px-2.5 py-2 rounded-[6px] text-sm border text-center cursor-pointer transition-colors ${
                          active
                            ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                            : "bg-[#FCFBF8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
                        }`}
                      >
                        {animal}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#635A52]">
                  Categoría exclusiva para{" "}
                  <strong className="text-[#26211D]">
                    {availableAnimals[0] ?? "Todas las mascotas"}
                  </strong>
                </p>
              )}
            </fieldset>

            {selectedCategory === "Todo" && (
              <p className="text-sm text-[#635A52] leading-relaxed">
                Elegí un tipo de producto arriba (por ejemplo{" "}
                <strong className="text-[#285854]">Alimentos</strong>,{" "}
                <strong className="text-[#26211D]">Piedritas</strong> o{" "}
                <strong className="text-[#26211D]">Correas y Arneses</strong>) para habilitar sus filtros propios de tamaño, marca o dieta especial.
              </p>
            )}

            {/* Filter 2: Package Size / Weight (Only shown when a category with >1 distinct sizes is selected) */}
            {availableSizes.length > 1 && (
              <fieldset className="space-y-2.5 pb-5 border-b border-[#D8D0C1]">
                <legend className="text-sm font-bold text-[#285854] mb-1.5">
                  Tamaño / Peso ({selectedCategory})
                </legend>
                <div className="flex flex-wrap gap-2">
                  {(["Todos", ...availableSizes] as const).map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => handleSelectSizeFilter(size)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 min-h-[38px] rounded-[6px] text-sm tabular-nums border cursor-pointer transition-colors ${
                          active
                            ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                            : "bg-[#FCFBF8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Filter 3: Brand Navigation (ONLY shown when Food / "Alimentos" is selected) */}
            {isFoodSelected && availableBrands.length > 0 && (
              <fieldset className="space-y-2 pb-5 border-b border-[#D8D0C1]">
                <legend className="text-sm font-bold text-[#285854] mb-1.5">
                  Marca
                </legend>
                <div className="flex flex-col gap-1.5">
                  {(["Todas", ...availableBrands] as const).map((brand) => {
                    const active = selectedBrand === brand;
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => setSelectedBrand(brand)}
                        aria-pressed={active}
                        className={`text-left px-3 py-2 rounded-[6px] text-sm border cursor-pointer transition-colors ${
                          active
                            ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                            : "bg-transparent text-[#26211D] border-transparent font-medium hover:bg-[#EFEAE0]"
                        }`}
                      >
                        {brand}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Filter 4: Specialized Nutritional Requirement (ONLY shown when Food / "Alimentos" is selected) */}
            {isFoodSelected && availableDietaryNeeds.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-bold text-[#285854] mb-1.5">
                  Etapa o Dieta Especial
                </legend>
                <div className="flex flex-col gap-1.5">
                  {(["Todas", ...availableDietaryNeeds] as const).map((need) => {
                    const active = selectedDietary === need;
                    return (
                      <button
                        key={need}
                        type="button"
                        onClick={() => setSelectedDietary(need)}
                        aria-pressed={active}
                        className={`text-left px-3 py-2 rounded-[6px] text-sm border cursor-pointer transition-colors ${
                          active
                            ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                            : "bg-transparent text-[#26211D] border-transparent font-medium hover:bg-[#EFEAE0]"
                        }`}
                      >
                        {need === "Todas" ? "Todas las etapas" : need}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </aside>

          {/* Right Product Catalog Column: Responsive Vertical Portrait Product Card Grid */}
          <section aria-label="Catálogo de productos" className="lg:col-span-9">
            {/* Clean Results Count & Sort Bar (No duplicate competing heading or double underline) */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#635A52]">
                Mostrando{" "}
                <strong className="text-[#26211D]">
                  {selectedCategory === "Todo"
                    ? "todos los productos"
                    : selectedCategory}
                </strong>{" "}
                <span className="font-bold text-[#285854] tabular-nums">
                  ({filteredProducts.length}{" "}
                  {filteredProducts.length === 1 ? "resultado" : "resultados"})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {showPrices ? (
                  <div className="flex items-center gap-2 text-sm">
                    <label
                      htmlFor="catalog-sort"
                      className="font-semibold text-[#635A52]"
                    >
                      Ordenar por:
                    </label>
                    <select
                      id="catalog-sort"
                      value={priceSortOrder}
                      onChange={(e) =>
                        setPriceSortOrder(
                          e.target.value as
                            | "price-asc"
                            | "price-desc"
                            | "per-kg-asc"
                            | "alpha-asc"
                        )
                      }
                      className="bg-[#FCFBF8] text-sm font-bold text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2] focus:border-[#528E88]"
                    >
                      <option value="price-asc">Menor precio</option>
                      <option value="price-desc">Mayor precio</option>
                      <option value="per-kg-asc">Menor precio por kilo ($/kg)</option>
                      <option value="alpha-asc">Alfabético (A–Z)</option>
                    </select>
                  </div>
                ) : (
                  <span className="text-sm font-semibold text-[#635A52]">
                    Ordenado alfabéticamente (A–Z)
                  </span>
                )}
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center border border-[#D8D0C1] rounded-[10px] bg-[#FCFBF8] p-6">
                <p className="font-display text-lg font-bold text-[#26211D]">
                  No encontramos productos con esos filtros
                </p>
                <p className="text-sm text-[#635A52] mt-1.5 max-w-md mx-auto">
                  Probá limpiar los filtros o consultanos por WhatsApp si tenemos ese alimento en el local.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-primary mt-5 px-4 py-2.5 text-sm cursor-pointer"
                >
                  Ver todos los productos
                </button>
              </div>
            ) : (
              /* Responsive Grid: 1 col on phone (<640px), 2 cols on tablet (640-767px), 3 cols on md+ (>=768px) */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6 items-stretch">
                {filteredProducts.map((product) => {
                  const sortedVariants = sortVariantsLowestFirst(product.variants);
                  const lowestVar = sortedVariants[0] ?? product.variants[0];
                  const activeVariantId =
                    selectedVariants[product.id] ?? lowestVar.id;
                  const activeVariant =
                    sortedVariants.find((v) => v.id === activeVariantId) ??
                    lowestVar;
                  const discountPct = product.discountPercent ?? 0;
                  const hasPromo = discountPct > 0;
                  const effectivePriceArs = getEffectivePriceArs(
                    activeVariant.priceArs,
                    discountPct
                  );
                  const savedArs = Math.max(
                    0,
                    activeVariant.priceArs - effectivePriceArs
                  );
                  const pricePerKg = formatPricePerKg(
                    effectivePriceArs,
                    activeVariant.weightKg
                  );
                  const isJustAdded =
                    recentlyAddedId === `${product.id}::${activeVariant.id}`;

                  const metaItems = [
                    product.brand,
                    product.animal,
                    ...product.dietaryNeeds,
                  ];

                  return (
                    <article
                      key={product.id}
                      className="bg-[#FCFBF8] border border-[#D8D0C1] hover:border-[#528E88] rounded-[10px] p-5 flex flex-col justify-between h-full transition-colors"
                    >
                      {/* Top + Middle Card Content */}
                      <div>
                        {/* Clean Illustration Stage (No CAD dot-grid, no internal box borders) */}
                        <div className="relative h-32 sm:h-36 mb-4 flex flex-col items-center justify-center text-center select-none">
                          {product.isBestSeller && (
                            <span className="absolute top-0 left-0 z-10 bg-[#9F195B] text-[#FCFBF8] text-xs font-bold px-2.5 py-0.5 rounded-[5px] pointer-events-none">
                              Más vendido
                            </span>
                          )}

                          {showPrices && hasPromo && (
                            <span className="absolute top-0 right-0 z-10 bg-[#285854] text-[#FCFBF8] text-xs font-bold tabular-nums px-2 py-0.5 rounded-[5px] pointer-events-none">
                              -{discountPct}%
                            </span>
                          )}

                          <ProductIllustration
                            category={product.category}
                            animal={product.animal}
                            imageUrl={product.imageUrl}
                            productName={product.name}
                          />
                        </div>

                        {/* Brand, Pet & Diet Line */}
                        <p className="text-sm font-bold text-[#285854] flex items-center gap-1.5 flex-wrap">
                          <span>{product.brand}</span>
                          <span className="text-[#635A52] font-medium">
                            · {metaItems.slice(1).join(" · ")}
                          </span>
                        </p>

                        {/* Product Name */}
                        <h3 className="font-display text-base font-bold text-[#26211D] leading-snug mt-1.5">
                          {product.name}
                        </h3>
                      </div>

                      {/* Bottom Controls: Weight Pills, Price Readout & Add Action */}
                      <div className="mt-5 space-y-3.5">
                        {/* Clickable Weight Radio Pills with WAI-ARIA Arrow-Key Navigation */}
                        <div
                          role="radiogroup"
                          aria-label={`Presentaciones de ${product.name}`}
                          className="flex flex-wrap items-center gap-2"
                        >
                          {sortedVariants.map((variant, vIdx) => {
                            const isSelected = variant.id === activeVariant.id;
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                tabIndex={isSelected ? 0 : -1}
                                onClick={() =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [product.id]: variant.id,
                                  }))
                                }
                                onKeyDown={(e) =>
                                  handleRadioArrowKey(
                                    e,
                                    sortedVariants,
                                    vIdx,
                                    (nextVar) =>
                                      setSelectedVariants((prev) => ({
                                        ...prev,
                                        [product.id]: nextVar.id,
                                      })),
                                    true
                                  )
                                }
                                className={`px-3 py-1.5 rounded-[6px] text-sm tabular-nums border transition-colors cursor-pointer min-h-[38px] ${
                                  isSelected
                                    ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                                    : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:border-[#528E88]"
                                }`}
                              >
                                {variant.weightLabel}
                              </button>
                            );
                          })}
                        </div>

                        {/* Price + Promotional Savings + Per-Kilo Division Row */}
                        <div className="space-y-1.5">
                          {showPrices ? (
                            <>
                              {hasPromo && (
                                <div className="flex items-center flex-wrap gap-2 text-sm tabular-nums">
                                  <span className="line-through text-[#635A52]">
                                    {formatArs(activeVariant.priceArs)}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-[#E4EFEF] text-[#285854] font-bold text-xs">
                                    Ahorrás {formatArs(savedArs)}
                                  </span>
                                </div>
                              )}
                              <div className="flex items-baseline flex-wrap gap-y-0.5">
                                <span className="text-base font-bold tabular-nums text-[#26211D]">
                                  {formatArs(effectivePriceArs)}
                                </span>
                                {pricePerKg && (
                                  <span
                                    title="Precio calculado por kilogramo"
                                    className="text-sm font-semibold tabular-nums text-[#285854] border-l border-[#B8B0A2] pl-2 ml-2"
                                  >
                                    {pricePerKg}
                                  </span>
                                )}
                              </div>
                            </>
                          ) : (
                            <span className="text-sm text-[#635A52]">
                              Consultar precio por WhatsApp
                            </span>
                          )}
                        </div>

                        {/* Clickable Full-Width Add Action */}
                        <button
                          type="button"
                          disabled={!activeVariant.available}
                          onClick={() => handleAddToCart(product)}
                          className={`w-full py-2.5 text-sm min-h-[44px] rounded-[6px] font-bold ${
                            activeVariant.available
                              ? "btn-primary cursor-pointer"
                              : "bg-[#EFEAE0] text-[#635A52] border border-[#B8B0A2] cursor-not-allowed"
                          }`}
                        >
                          {!activeVariant.available
                            ? "Sin stock en este tamaño"
                            : isJustAdded
                            ? "Agregado al pedido"
                            : "Agregar al pedido"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Sticky Bottom Mobile Order Bar */}
      {cartSummary.totalUnits > 0 && (
        <div className="sm:hidden sticky bottom-0 z-20 bg-[#FCFBF8] text-[#26211D] px-4 py-3 border-t-2 border-[#528E88] flex items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-bold tabular-nums text-[#285854]">
              Tu pedido: {cartSummary.totalUnits}{" "}
              {cartSummary.totalUnits === 1 ? "producto" : "productos"}
            </span>
            {showPrices && (
              <span className="block tabular-nums text-[#26211D] font-bold">
                Estimado: {formatArs(cartSummary.totalArs)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openOrderDrawer}
            className="bg-[#285854] hover:bg-[#1E4642] text-[#FCFBF8] border-[1.5px] border-[#183835] shadow-[0_1px_0_#183835] rounded-[6px] font-bold px-3.5 py-2 text-sm cursor-pointer"
          >
            Ver pedido
          </button>
        </div>
      )}

      {/* Storefront Footer */}
      <footer className="border-t border-[#D8D0C1] mt-12 py-6 bg-[#FCFBF8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#635A52]">
          <div>
            <strong className="text-[#285854]">{SITE_CONFIG.businessName}</strong> ·{" "}
            {SITE_CONFIG.addressDisplay}
          </div>
          <div className="flex items-center gap-4">
            <Link href="/#ubicacion" className="font-bold text-[#285854] hover:underline">
              Ver mapa y horarios
            </Link>
            <span>{SITE_CONFIG.hoursDisplay}</span>
          </div>
        </div>
      </footer>

      {/* Native HTML <dialog> Order Cart & WhatsApp Checkout Drawer */}
      <dialog
        ref={dialogRef}
        aria-labelledby="drawer-title"
        className="order-drawer"
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeOrderDrawer();
          }
        }}
      >
        <div className="min-h-full flex flex-col justify-between p-5 sm:p-6">
          <div>
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 pb-4 border-b-2 border-[#528E88]/40">
              <div>
                <h2 id="drawer-title" className="font-display text-xl font-bold text-[#26211D]">
                  Tu Pedido ({cartSummary.totalUnits}{" "}
                  {cartSummary.totalUnits === 1 ? "unidad" : "unidades"})
                </h2>
                <p className="text-sm text-[#635A52] mt-0.5">
                  Podés cambiar el tamaño de bolsa o la cantidad desde acá
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {cartSummary.detailed.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateCart([])}
                    className="px-2.5 py-1.5 rounded-[6px] text-sm font-semibold text-[#9E2A2B] hover:bg-[#F3E6EC] cursor-pointer min-h-[38px]"
                  >
                    Vaciar lista
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeOrderDrawer}
                  className="px-3 py-1.5 rounded-[6px] border border-[#B8B0A2] text-sm font-semibold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer min-h-[38px]"
                >
                  Cerrar
                </button>
              </div>
            </div>

            {cartSummary.detailed.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-display text-base font-bold text-[#26211D]">
                  Tu lista está vacía
                </p>
                <p className="text-sm text-[#635A52] mt-1">
                  Agregá productos del catálogo para armar tu pedido.
                </p>
              </div>
            ) : (
              <>
                {/* Horizontal Ledger Cart Rows with In-Cart Horizontal Bag Size Switcher */}
                <ul className="divide-y divide-[#D8D0C1] border-b border-[#D8D0C1] my-2">
                  {cartSummary.detailed.map((entry) => {
                    const unitPerKg = formatPricePerKg(
                      entry.unitPriceArs,
                      entry.variant.weightKg
                    );
                    const hasEntryPromo = (entry.product.discountPercent ?? 0) > 0;
                    return (
                      <li
                        key={`${entry.productId}::${entry.variantId}`}
                        className="py-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-base font-bold text-[#26211D] leading-snug">
                              {entry.product.name}
                            </div>
                            {showPrices && (
                              <div className="flex items-baseline flex-wrap gap-x-1.5 text-sm text-[#635A52] mt-1 tabular-nums">
                                <strong className="text-[#26211D]">
                                  {formatArs(entry.unitPriceArs)} c/u
                                </strong>
                                {hasEntryPromo && (
                                  <span className="text-[#285854] font-bold">
                                    (-{entry.product.discountPercent}% OFF)
                                  </span>
                                )}
                                {unitPerKg && (
                                  <span className="border-l border-[#B8B0A2] pl-2 ml-0.5 text-[#285854] font-semibold">
                                    {unitPerKg}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Quantity Stepper */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleStepQuantity(entry.productId, entry.variantId, -1)
                              }
                              aria-label={`Quitar una unidad de ${entry.product.name} ${entry.variant.weightLabel}`}
                              className="min-w-[38px] min-h-[38px] px-2.5 py-1 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-sm font-bold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
                            >
                              −
                            </button>
                            <output
                              aria-label="Cantidad"
                              className="w-7 text-center text-sm font-bold tabular-nums text-[#26211D]"
                            >
                              {entry.quantity}
                            </output>
                            <button
                              type="button"
                              onClick={() =>
                                handleStepQuantity(entry.productId, entry.variantId, 1)
                              }
                              aria-label={`Sumar una unidad de ${entry.product.name} ${entry.variant.weightLabel}`}
                              className="min-w-[38px] min-h-[38px] px-2.5 py-1 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-sm font-bold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Horizontal Bag Size Switcher Inside the Cart Row */}
                        <div className="flex items-center justify-between gap-2.5 flex-wrap pt-0.5">
                          <div
                            role="radiogroup"
                            aria-label={`Cambiar tamaño de ${entry.product.name} en el pedido`}
                            className="flex flex-wrap items-center gap-2"
                          >
                            {entry.product.variants.map((v, vIdx) => {
                              const isCurrent = v.id === entry.variant.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isCurrent}
                                  tabIndex={isCurrent ? 0 : -1}
                                  onClick={() =>
                                    handleSwitchCartVariant(
                                      entry.productId,
                                      entry.variant.id,
                                      v.id
                                    )
                                  }
                                  onKeyDown={(e) =>
                                    handleRadioArrowKey(
                                      e,
                                      entry.product.variants,
                                      vIdx,
                                      (nextVar) =>
                                        handleSwitchCartVariant(
                                          entry.productId,
                                          entry.variant.id,
                                          nextVar.id
                                        )
                                    )
                                  }
                                  className={`px-3 py-1.5 min-h-[38px] rounded-[6px] text-sm tabular-nums border cursor-pointer transition-colors ${
                                    isCurrent
                                      ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                                      : "bg-[#F6F2E8] text-[#635A52] border-[#B8B0A2] font-medium hover:text-[#26211D]"
                                  }`}
                                >
                                  {v.weightLabel}
                                </button>
                              );
                            })}
                          </div>

                          {showPrices && entry.quantity > 1 && (
                            <span className="text-sm font-bold tabular-nums text-[#26211D]">
                              Subtotal: {formatArs(entry.lineSubtotal)}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Cart Subtotal / Quote Summary Line */}
                <div className="py-3.5 border-b border-[#D8D0C1] my-3 text-sm space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#635A52]">Total de bultos seleccionados:</span>
                    <strong className="tabular-nums text-[#26211D]">
                      {cartSummary.totalUnits}{" "}
                      {cartSummary.totalUnits === 1 ? "unidad" : "unidades"}
                    </strong>
                  </div>
                  {showPrices ? (
                    <div className="flex items-center justify-between text-base pt-1">
                      <span className="font-bold text-[#26211D]">Subtotal estimado:</span>
                      <strong className="tabular-nums text-[#285854]">
                        {formatArs(cartSummary.totalArs)}
                      </strong>
                    </div>
                  ) : (
                    <p className="text-[#285854] font-semibold pt-1">
                      Te confirmamos el precio actualizado y stock al recibir tu WhatsApp.
                    </p>
                  )}
                </div>

                {/* Delivery / Pickup Form */}
                <form onSubmit={handleSendWhatsAppOrder} noValidate className="space-y-4 mt-5">
                  <h3 className="font-display text-base font-bold text-[#26211D]">
                    Modalidad de entrega en Santa Fe Capital
                  </h3>

                  <div
                    role="group"
                    aria-label="Modalidad de entrega"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      aria-pressed={deliveryMode === "delivery"}
                      onClick={() => setDeliveryMode("delivery")}
                      className={`px-3 py-2.5 rounded-[6px] text-sm border text-center cursor-pointer min-h-[40px] ${
                        deliveryMode === "delivery"
                          ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                          : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
                      }`}
                    >
                      Envío a domicilio
                    </button>
                    <button
                      type="button"
                      aria-pressed={deliveryMode === "pickup"}
                      onClick={() => setDeliveryMode("pickup")}
                      className={`px-3 py-2.5 rounded-[6px] text-sm border text-center cursor-pointer min-h-[40px] ${
                        deliveryMode === "pickup"
                          ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                          : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
                      }`}
                    >
                      Retiro por el local ({SITE_CONFIG.streetAddress})
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-sm font-semibold text-[#26211D] mb-1"
                    >
                      Tu nombre y apellido *
                    </label>
                    <input
                      id="customer-name"
                      name="fullName"
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej: Juan Pérez"
                      aria-invalid={Boolean(formErrors.fullName)}
                      aria-describedby={formErrors.fullName ? "err-fullName" : undefined}
                      className="w-full bg-[#FCFBF8] text-base text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                    />
                    {formErrors.fullName && (
                      <p id="err-fullName" className="text-sm text-[#9E2A2B] font-medium mt-1">
                        {formErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-sm font-semibold text-[#26211D] mb-1"
                    >
                      Tu teléfono de contacto *
                    </label>
                    <input
                      id="customer-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={25}
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ej: 342 512-3456"
                      aria-invalid={Boolean(formErrors.phone)}
                      aria-describedby={formErrors.phone ? "err-phone" : undefined}
                      className="w-full bg-[#FCFBF8] text-base text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                    />
                    {formErrors.phone && (
                      <p id="err-phone" className="text-sm text-[#9E2A2B] font-medium mt-1">
                        {formErrors.phone}
                      </p>
                    )}
                  </div>

                  {deliveryMode === "delivery" ? (
                    <div>
                      <label
                        htmlFor="customer-address"
                        className="block text-sm font-semibold text-[#26211D] mb-1"
                      >
                        Dirección de entrega en Santa Fe *
                      </label>
                      <input
                        id="customer-address"
                        name="address"
                        type="text"
                        required
                        maxLength={120}
                        autoComplete="street-address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Ej: Bv. Gálvez 1234, timbre 2"
                        aria-invalid={Boolean(formErrors.address)}
                        aria-describedby={formErrors.address ? "err-address" : undefined}
                        className="w-full bg-[#FCFBF8] text-base text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                      />
                      {formErrors.address && (
                        <p id="err-address" className="text-sm text-[#9E2A2B] font-medium mt-1">
                          {formErrors.address}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-[#285854] font-semibold bg-[#E4EFEF] border border-[#528E88]/40 rounded-[6px] px-3.5 py-2.5">
                      Retirás por nuestro local en {SITE_CONFIG.addressDisplay}. Te confirmamos por WhatsApp apenas esté separado tu pedido.
                    </p>
                  )}

                  <div>
                    <label
                      htmlFor="customer-notes"
                      className="block text-sm font-semibold text-[#26211D] mb-1"
                    >
                      Indicaciones opcionales (horarios, timbre)
                    </label>
                    <input
                      id="customer-notes"
                      name="notes"
                      type="text"
                      maxLength={160}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ej: Entregar después de las 17 hs"
                      aria-invalid={Boolean(formErrors.notes)}
                      aria-describedby={formErrors.notes ? "err-notes" : undefined}
                      className="w-full bg-[#FCFBF8] text-base text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                    />
                    {formErrors.notes && (
                      <p id="err-notes" className="text-sm text-[#9E2A2B] font-medium mt-1">
                        {formErrors.notes}
                      </p>
                    )}
                  </div>

                  {formErrors.form && (
                    <p className="text-sm text-[#9E2A2B] font-medium">{formErrors.form}</p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="btn-primary w-full py-3 text-sm cursor-pointer"
                    >
                      Mandar pedido por WhatsApp
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
