"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { SITE_CONFIG } from "@/config/site";
import {
  CATALOG_PRODUCTS,
  PRODUCT_CATEGORIES,
  DIETARY_NEEDS,
  ALL_BRANDS,
  formatArs,
  formatPricePerKg,
  type ProductCategory,
  type DietaryNeed,
  type CatalogProduct,
} from "@/data/catalog";
import {
  CustomerDeliverySchema,
  parseStoredCartSafely,
  sanitizeSearchQuery,
  buildSafeWhatsAppOrderUrl,
  type ValidatedCartItem,
} from "@/lib/security";
import { LaGuaridaLogo, TextbookMascotSpot } from "./LaGuaridaLogo";

const CART_STORAGE_KEY = "la_guarida_cart_v1";

export function Storefront() {
  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | "Todo">("Todo");
  const [selectedAnimal, setSelectedAnimal] = useState<"Todos" | "Gato" | "Perro">("Todos");
  const [selectedBrand, setSelectedBrand] = useState<string>("Todas");
  const [selectedDietary, setSelectedDietary] = useState<DietaryNeed | "Todas">("Todas");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Active weight variant selected per product card: Record<productId, variantId>
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of CATALOG_PRODUCTS) {
      initial[p.id] = p.variants[0].id;
    }
    return initial;
  });

  // Cart & live Price-Mode preview toggle (initialized from SITE_CONFIG.showPrices)
  const [showPrices, setShowPrices] = useState<boolean>(SITE_CONFIG.showPrices);
  const [cart, setCart] = useState<ValidatedCartItem[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  // Checkout form fields
  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Native <dialog> ref for Cart & WhatsApp Order Drawer
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  // Load and validate cart from localStorage on mount (Zero Trust validation)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      const valid = parseStoredCartSafely(raw);
      setCart(valid);
    } catch {
      setCart([]);
    }
  }, []);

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
    return CATALOG_PRODUCTS.filter((product) => {
      if (selectedCategory !== "Todo" && product.category !== selectedCategory) {
        return false;
      }
      if (
        selectedAnimal !== "Todos" &&
        product.animal !== "Ambos" &&
        product.animal !== selectedAnimal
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
  }, [selectedCategory, selectedAnimal, selectedBrand, selectedDietary, cleanQuery]);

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

  /**
   * Switches a cart item's package weight directly inside the cart drawer so the user
   * can compare prices and calculate their total purchase on the fly.
   * If the target weight variant is already in the cart, merges quantities cleanly.
   */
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
        const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
        const variant = product?.variants.find((v) => v.id === item.variantId);
        if (!product || !variant) return null;
        totalUnits += item.quantity;
        totalArs += variant.priceArs * item.quantity;
        return {
          ...item,
          product,
          variant,
          lineSubtotal: variant.priceArs * item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { totalUnits, totalArs, detailed };
  }, [cart]);

  const handleSendWhatsAppOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const parsed = CustomerDeliverySchema.safeParse({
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
      const { url } = buildSafeWhatsAppOrderUrl({
        whatsappNumber: SITE_CONFIG.whatsappNumber,
        items: cart,
        customer: parsed.data,
        showPrices,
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
    (selectedBrand !== "Todas" ? 1 : 0) +
    (selectedDietary !== "Todas" ? 1 : 0) +
    (cleanQuery.length > 0 ? 1 : 0);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Screen-Reader Live Region for Cart Updates */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Top Storefront Navigation Bar */}
      <header className="sticky top-0 z-20 bg-[#F6F2E8]/95 backdrop-blur-sm border-b border-[#D8D0C1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <LaGuaridaLogo />

          {/* Search Input */}
          <div className="flex-1 max-w-md min-w-[240px] order-3 sm:order-2 w-full sm:w-auto">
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
                placeholder="Buscar alimento, marca (Excellent, Renal), piedritas..."
                className="w-full bg-[#FCFBF8] text-[#26211D] placeholder:text-[#635A52] text-sm px-3.5 py-2 rounded-[6px] border border-[#B8B0A2] focus:border-[#9E770B]"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#635A52] hover:text-[#26211D] px-1.5 py-0.5"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          {/* Right Controls: Price-Mode Preview Switch + Order Cart Button */}
          <div className="flex items-center gap-3 order-2 sm:order-3">
            <button
              type="button"
              onClick={() => setShowPrices((prev) => !prev)}
              aria-pressed={showPrices}
              title="Simulador de configuración (SITE_CONFIG.showPrices)"
              className="text-xs px-3 py-2 rounded-[6px] border border-[#B8B0A2] bg-[#FCFBF8] text-[#635A52] hover:text-[#26211D] cursor-pointer"
            >
              Precios: <strong className="text-[#26211D]">{showPrices ? "Visibles" : "Modo Consulta"}</strong>
            </button>

            <button
              type="button"
              onClick={openOrderDrawer}
              className="btn-primary px-4 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Mi Pedido</span>
              <span className="tabular-nums bg-[#E6B84D] text-[#26211D] border border-[#9E770B] text-xs font-bold px-2 py-0.5 rounded-[4px]">
                {cartSummary.totalUnits}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* Welcome Banner using Approved Warm Butter/Mustard Tone (#FFF6D6 / #D4B24C) */}
        <section
          aria-label="Bienvenida y guía rápida de compra"
          className="bg-[#FFF6D6] border border-[#D4B24C] rounded-[14px] p-6 mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        >
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <TextbookMascotSpot />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#26211D] leading-snug">
                ¡Hola! Armá el pedido para tu mascota y te lo llevamos en Santa Fe Capital
              </h1>
              <p className="text-sm sm:text-base text-[#635A52] mt-1.5 max-w-2xl leading-relaxed">
                Elegí la marca y el peso de la bolsa en las tarjetas de abajo. No necesitás crear cuenta ni cargar tarjeta: enviás tu lista en un clic y coordinamos todo por WhatsApp.
              </p>
            </div>
          </div>

          <div className="shrink-0 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-[#D4B24C] flex md:flex-col items-center md:items-end justify-between gap-2 text-xs text-[#5E4300]">
            <span className="font-bold bg-[#FFE89E] border border-[#9E770B] px-3 py-1.5 rounded-[6px] text-[#26211D]">
              Envíos en Santa Fe Capital
            </span>
            <span className="font-medium">Atención directa por WhatsApp</span>
          </div>
        </section>

        {/* Primary Category Index Tabs (Mustard #E6B84D active highlight instead of black) */}
        <nav aria-label="Categorías de productos" className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {(["Todo", ...PRODUCT_CATEGORIES] as const).map((cat) => {
              const isActive = selectedCategory === cat;
              const count =
                cat === "Todo"
                  ? CATALOG_PRODUCTS.length
                  : CATALOG_PRODUCTS.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={isActive}
                  className={`px-3.5 py-2 rounded-[6px] text-sm border transition-colors cursor-pointer min-h-[40px] ${
                    isActive
                      ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                      : "bg-[#FCFBF8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
                  }`}
                >
                  {cat}{" "}
                  <span className="tabular-nums text-xs ml-1 opacity-80">
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main 12-Column Storefront Grid: 3-Col Left Filter Sidebar + 9-Col Product Card Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Filter Column (Consistent 24px spacing rhythm & Mustard active pills) */}
          <aside
            aria-label="Filtros de catálogo"
            className="lg:col-span-3 lg:border-r lg:border-[#D8D0C1] lg:pr-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#D8D0C1]">
              <h2 className="font-display text-lg font-bold text-[#26211D]">
                Filtrar catálogo
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-[#5E4300] underline underline-offset-2 hover:text-[#26211D] cursor-pointer"
                >
                  Limpiar ({activeFilterCount})
                </button>
              )}
            </div>

            {/* Filter 1: Animal (Gato / Perro) */}
            <fieldset className="space-y-2.5 pb-5 border-b border-[#D8D0C1]">
              <legend className="text-xs font-bold text-[#26211D] mb-2">
                Mascota
              </legend>
              <div className="grid grid-cols-3 gap-1.5">
                {(["Todos", "Gato", "Perro"] as const).map((animal) => {
                  const active = selectedAnimal === animal;
                  return (
                    <button
                      key={animal}
                      type="button"
                      onClick={() => setSelectedAnimal(animal)}
                      aria-pressed={active}
                      className={`px-2.5 py-2 rounded-[6px] text-xs border text-center cursor-pointer transition-colors ${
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
            </fieldset>

            {/* Filter 2: Brand Navigation */}
            <fieldset className="space-y-2 pb-5 border-b border-[#D8D0C1]">
              <legend className="text-xs font-bold text-[#26211D] mb-2">
                Marca
              </legend>
              <div className="flex flex-wrap lg:flex-col gap-1.5">
                {(["Todas", ...ALL_BRANDS] as const).map((brand) => {
                  const active = selectedBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => setSelectedBrand(brand)}
                      aria-pressed={active}
                      className={`text-left px-3 py-2 rounded-[6px] text-xs border cursor-pointer transition-colors ${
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

            {/* Filter 3: Specialized Nutritional Requirement */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-bold text-[#26211D] mb-2">
                Necesidad o Etapa Especial
              </legend>
              <div className="flex flex-wrap lg:flex-col gap-1.5">
                {(["Todas", ...DIETARY_NEEDS] as const).map((need) => {
                  const active = selectedDietary === need;
                  return (
                    <button
                      key={need}
                      type="button"
                      onClick={() => setSelectedDietary(need)}
                      aria-pressed={active}
                      className={`text-left px-3 py-2 rounded-[6px] text-xs border cursor-pointer transition-colors ${
                        active
                          ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                          : "bg-transparent text-[#26211D] border-transparent font-medium hover:bg-[#EFEAE0]"
                      }`}
                    >
                      {need === "Todas" ? "Todas las etapas / dietas" : need}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </aside>

          {/* Right Product Catalog Column: 3-Column Equal-Height Product Card Grid */}
          <section aria-label="Catálogo de productos" className="lg:col-span-9">
            {/* Section Header aligned with Sidebar Header */}
            <div className="pb-3 mb-5 border-b border-[#D8D0C1] flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#26211D]">
                  {selectedCategory === "Todo" ? "Catálogo Completo" : selectedCategory}
                </h2>
                <p className="text-xs text-[#635A52] mt-0.5">
                  Mostrando{" "}
                  <strong className="tabular-nums text-[#26211D]">
                    {filteredProducts.length}
                  </strong>{" "}
                  {filteredProducts.length === 1 ? "producto disponible" : "productos disponibles"}
                  {showPrices ? ` · ${SITE_CONFIG.priceUpdatedLabel}` : " · Consultá precios por WhatsApp"}
                </p>
              </div>

              {/* Active Filter Dismissal Chips */}
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedAnimal !== "Todos" && (
                    <button
                      type="button"
                      onClick={() => setSelectedAnimal("Todos")}
                      className="text-xs px-2.5 py-1 rounded-[6px] bg-[#FFF6D6] border border-[#D4B24C] text-[#26211D] font-semibold cursor-pointer"
                    >
                      {selectedAnimal} ×
                    </button>
                  )}
                  {selectedBrand !== "Todas" && (
                    <button
                      type="button"
                      onClick={() => setSelectedBrand("Todas")}
                      className="text-xs px-2.5 py-1 rounded-[6px] bg-[#FFF6D6] border border-[#D4B24C] text-[#26211D] font-semibold cursor-pointer"
                    >
                      {selectedBrand} ×
                    </button>
                  )}
                  {selectedDietary !== "Todas" && (
                    <button
                      type="button"
                      onClick={() => setSelectedDietary("Todas")}
                      className="text-xs px-2.5 py-1 rounded-[6px] bg-[#FFF6D6] border border-[#D4B24C] text-[#26211D] font-semibold cursor-pointer"
                    >
                      {selectedDietary} ×
                    </button>
                  )}
                </div>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center border border-[#D8D0C1] rounded-[10px] bg-[#FCFBF8] p-6">
                <p className="font-display text-lg font-bold text-[#26211D]">
                  No encontramos productos con esos filtros
                </p>
                <p className="text-sm text-[#635A52] mt-1 max-w-md mx-auto">
                  Probá limpiar los filtros o escribinos directo por WhatsApp para consultar si tenemos ese alimento en el local.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-primary mt-4 px-4 py-2 text-sm cursor-pointer"
                >
                  Ver todos los productos
                </button>
              </div>
            ) : (
              /* 3-Column Equal-Height Product Card Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
                {filteredProducts.map((product) => {
                  const activeVariantId =
                    selectedVariants[product.id] ?? product.variants[0].id;
                  const activeVariant =
                    product.variants.find((v) => v.id === activeVariantId) ??
                    product.variants[0];
                  const pricePerKg = formatPricePerKg(
                    activeVariant.priceArs,
                    activeVariant.weightKg
                  );
                  const isJustAdded =
                    recentlyAddedId === `${product.id}::${activeVariant.id}`;

                  return (
                    <article
                      key={product.id}
                      className="bg-[#FCFBF8] border border-[#D8D0C1] rounded-[10px] p-5 flex flex-col justify-between h-full"
                    >
                      {/* Top + Middle Card Content */}
                      <div>
                        {/* Product Visual Slot (Flush top zone divided by 1px hairline—no nested box) */}
                        <div
                          aria-hidden="true"
                          className="h-36 pb-4 mb-4 border-b border-[#D8D0C1] flex flex-col items-center justify-center text-center select-none"
                        >
                          <svg
                            viewBox="0 0 64 64"
                            className="w-14 h-14 mb-1.5 text-[#528E88]"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <rect
                              x="14"
                              y="10"
                              width="36"
                              height="46"
                              rx="5"
                              fill="#F6F2E8"
                              stroke="#B8B0A2"
                              strokeWidth="2"
                            />
                            <path
                              d="M14 18H50"
                              stroke="#D8D0C1"
                              strokeWidth="2"
                            />
                            <circle cx="32" cy="34" r="9" fill="#FFF6D6" stroke="#D4B24C" strokeWidth="1.5" />
                            <circle cx="32" cy="36" r="3" fill="#9F195B" />
                            <circle cx="28.5" cy="31.5" r="1.3" fill="#9F195B" />
                            <circle cx="32" cy="30.5" r="1.3" fill="#9F195B" />
                            <circle cx="35.5" cy="31.5" r="1.3" fill="#9F195B" />
                          </svg>
                          <span className="font-display text-xs font-bold text-[#26211D]">
                            {product.brand}
                          </span>
                          <span className="text-xs text-[#635A52] tabular-nums">
                            Presentación {activeVariant.weightLabel}
                          </span>
                        </div>

                        {/* Animal & Dietary Tags Row */}
                        <div className="flex items-center gap-1.5 flex-wrap mb-2">
                          <span className="text-xs px-2 py-0.5 rounded-[6px] font-semibold bg-[#E4EFEF] text-[#285854]">
                            {product.animal}
                          </span>
                          {product.dietaryNeeds.map((need) => (
                            <span
                              key={need}
                              className={`text-xs px-2 py-0.5 rounded-[6px] font-semibold ${
                                need === "Renal" || need === "Urinario"
                                  ? "bg-[#F3E6EC] text-[#5C1936]"
                                  : "bg-[#FFF6D6] text-[#5E4300]"
                              }`}
                            >
                              {need}
                            </span>
                          ))}
                        </div>

                        {/* Product Name & Description */}
                        <h3 className="font-display text-base font-bold text-[#26211D] leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#635A52] mt-1.5 leading-relaxed">
                          {product.description}
                        </p>
                      </div>

                      {/* Bottom Pinned Controls: Weight Selector + Price / Per-Kilo Division + Add CTA */}
                      <div className="mt-5 pt-4 border-t border-[#D8D0C1] space-y-3">
                        {/* Weight Radio Pill Group */}
                        <div>
                          <span className="block text-xs font-semibold text-[#635A52] mb-1.5">
                            Elegir tamaño:
                          </span>
                          <div
                            role="radiogroup"
                            aria-label={`Presentaciones de ${product.name}`}
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            {product.variants.map((variant) => {
                              const isSelected = variant.id === activeVariant.id;
                              return (
                                <button
                                  key={variant.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  onClick={() =>
                                    setSelectedVariants((prev) => ({
                                      ...prev,
                                      [product.id]: variant.id,
                                    }))
                                  }
                                  className={`px-2.5 py-1.5 rounded-[6px] text-xs tabular-nums border transition-colors cursor-pointer min-h-[34px] ${
                                    isSelected
                                      ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                                      : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
                                  }`}
                                >
                                  {variant.weightLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Price + Per-Kilo Division Row */}
                        <div className="flex items-center justify-between pt-1">
                          {showPrices ? (
                            <div className="flex items-baseline flex-wrap gap-y-0.5">
                              <span className="text-base font-bold tabular-nums text-[#26211D]">
                                {formatArs(activeVariant.priceArs)}
                              </span>
                              {pricePerKg && (
                                <span
                                  title="Precio calculado por kilogramo"
                                  className="text-xs font-semibold tabular-nums text-[#635A52] border-l border-[#B8B0A2] pl-2.5 ml-2.5"
                                >
                                  {pricePerKg}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[#635A52] italic">
                              Consultar precio por WhatsApp
                            </span>
                          )}
                        </div>

                        {/* Full-Width Add to Cart Action */}
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          className="btn-primary w-full py-2.5 text-sm cursor-pointer min-h-[42px]"
                        >
                          {isJustAdded ? "✓ Agregado al pedido" : "+ Agregar al pedido"}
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
        <div className="sm:hidden sticky bottom-0 z-20 bg-[#FFF6D6] text-[#26211D] px-4 py-3 border-t-2 border-[#9E770B] flex items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-bold tabular-nums">
              Tu pedido: {cartSummary.totalUnits}{" "}
              {cartSummary.totalUnits === 1 ? "producto" : "productos"}
            </span>
            {showPrices && (
              <span className="block tabular-nums text-[#5E4300] font-bold">
                Estimado: {formatArs(cartSummary.totalArs)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openOrderDrawer}
            className="btn-primary px-3.5 py-2 text-xs cursor-pointer"
          >
            Ver y Enviar →
          </button>
        </div>
      )}

      {/* Storefront Footer */}
      <footer className="border-t border-[#D8D0C1] mt-12 py-6 bg-[#FCFBF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#635A52]">
          <div>
            <strong className="text-[#26211D]">{SITE_CONFIG.businessName}</strong> ·{" "}
            {SITE_CONFIG.addressDisplay}
          </div>
          <div>{SITE_CONFIG.hoursDisplay}</div>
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
            <div className="flex items-center justify-between pb-4 border-b border-[#D8D0C1]">
              <div>
                <h2 id="drawer-title" className="font-display text-xl font-bold text-[#26211D]">
                  Tu Pedido ({cartSummary.totalUnits}{" "}
                  {cartSummary.totalUnits === 1 ? "unidad" : "unidades"})
                </h2>
                <p className="text-xs text-[#635A52] mt-0.5">
                  Podés cambiar el tamaño de bolsa o cantidad para comparar precios
                </p>
              </div>
              <button
                type="button"
                onClick={closeOrderDrawer}
                className="px-3 py-1.5 rounded-[6px] border border-[#B8B0A2] text-xs font-semibold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer min-h-[36px]"
              >
                Cerrar ×
              </button>
            </div>

            {cartSummary.detailed.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-display text-base font-bold text-[#26211D]">
                  Todavía no agregaste productos a tu lista
                </p>
                <p className="text-xs text-[#635A52] mt-1">
                  Elegí los alimentos o accesorios del catálogo para armar tu pedido por WhatsApp.
                </p>
              </div>
            ) : (
              <>
                {/* Horizontal Ledger Cart Rows with In-Cart Horizontal Bag Size Switcher */}
                <ul className="divide-y divide-[#D8D0C1] border-b border-[#D8D0C1] my-2">
                  {cartSummary.detailed.map((entry) => {
                    const unitPerKg = formatPricePerKg(
                      entry.variant.priceArs,
                      entry.variant.weightKg
                    );
                    return (
                      <li
                        key={`${entry.productId}::${entry.variantId}`}
                        className="py-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-sm font-bold text-[#26211D] leading-snug">
                              {entry.product.name}
                            </div>
                            {showPrices && (
                              <div className="flex items-baseline flex-wrap text-xs text-[#635A52] mt-0.5 tabular-nums">
                                <strong className="text-[#26211D]">
                                  {formatArs(entry.variant.priceArs)} c/u
                                </strong>
                                {unitPerKg && (
                                  <span className="border-l border-[#B8B0A2] pl-2 ml-2">
                                    {unitPerKg}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Quantity Stepper */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleStepQuantity(entry.productId, entry.variantId, -1)
                              }
                              aria-label={`Quitar una unidad de ${entry.product.name} ${entry.variant.weightLabel}`}
                              className="w-8 h-8 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-sm font-bold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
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
                              className="w-8 h-8 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-sm font-bold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Horizontal Bag Size Switcher Inside the Cart Row */}
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                          <div
                            role="radiogroup"
                            aria-label={`Cambiar tamaño de ${entry.product.name} en el pedido`}
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            {entry.product.variants.map((v) => {
                              const isCurrent = v.id === entry.variant.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isCurrent}
                                  onClick={() =>
                                    handleSwitchCartVariant(
                                      entry.productId,
                                      entry.variant.id,
                                      v.id
                                    )
                                  }
                                  className={`px-2 py-1 rounded-[6px] text-xs tabular-nums border cursor-pointer transition-colors ${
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
                            <span className="text-xs font-bold tabular-nums text-[#26211D]">
                              Subtotal: {formatArs(entry.lineSubtotal)}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Cart Subtotal / Quote Summary Line (Flat divider, no nested card) */}
                <div className="py-3 border-b border-[#D8D0C1] my-3 text-xs space-y-1.5">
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
                      <strong className="tabular-nums text-[#26211D]">
                        {formatArs(cartSummary.totalArs)}
                      </strong>
                    </div>
                  ) : (
                    <p className="text-[#5E4300] font-semibold pt-1">
                      Te confirmamos el precio actualizado y stock al recibir tu WhatsApp.
                    </p>
                  )}
                </div>

                {/* Delivery Form */}
                <form onSubmit={handleSendWhatsAppOrder} noValidate className="space-y-3.5 mt-4">
                  <h3 className="font-display text-base font-bold text-[#26211D]">
                    Datos para el envío en Santa Fe Capital
                  </h3>

                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-xs font-semibold text-[#26211D] mb-1"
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
                      <p id="err-fullName" className="text-xs text-[#9E2A2B] font-medium mt-1">
                        {formErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-xs font-semibold text-[#26211D] mb-1"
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
                      <p id="err-phone" className="text-xs text-[#9E2A2B] font-medium mt-1">
                        {formErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-address"
                      className="block text-xs font-semibold text-[#26211D] mb-1"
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
                      <p id="err-address" className="text-xs text-[#9E2A2B] font-medium mt-1">
                        {formErrors.address}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-notes"
                      className="block text-xs font-semibold text-[#26211D] mb-1"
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
                      <p id="err-notes" className="text-xs text-[#9E2A2B] font-medium mt-1">
                        {formErrors.notes}
                      </p>
                    )}
                  </div>

                  {formErrors.form && (
                    <p className="text-xs text-[#9E2A2B] font-medium">{formErrors.form}</p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="btn-primary w-full py-3 text-sm cursor-pointer"
                    >
                      Enviar pedido por WhatsApp →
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
