"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PRODUCT_CATEGORIES,
  DIETARY_NEEDS,
  formatArs,
  formatPricePerKg,
  type CatalogProduct,
  type ProductCategory,
  type AnimalType,
  type DietaryNeed,
  type ProductWeightVariant,
} from "@/data/catalog";
import type { OrderRecord, OrderStatus } from "@/lib/db";
import { LaGuaridaLogo, ProductIllustration } from "./LaGuaridaLogo";

export function AdminLoginGate({ isDemoMode = false }: { isDemoMode?: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitAuth = async (payload: { password?: string; demo?: boolean }) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Acceso denegado.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Error de conexión al verificar credenciales.");
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAuth({ password });
  };

  return (
    <div className="min-h-dvh flex flex-col text-[#26211D]">
      <header className="sticky top-0 z-20 border-b border-[#D8D0C1] bg-[#FCFBF8]">
        <div aria-hidden="true" className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#9F195B]" />
          <div className="flex-1 bg-[#528E88]" />
          <div className="flex-1 bg-[#E6B84D]" />
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <LaGuaridaLogo />
          <Link
            href="/tienda"
            className="text-sm font-bold text-[#285854] hover:underline"
          >
            Volver a la tienda
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 flex items-center justify-center p-4 scroll-mt-20"
      >
        <section
          aria-labelledby="admin-login-title"
          className="w-full max-w-md bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-6 sm:p-8"
        >
          <h1
            id="admin-login-title"
            className="font-display text-2xl font-bold text-[#26211D]"
          >
            Administración de La Guarida
          </h1>
          <p className="text-sm text-[#635A52] mt-1 leading-relaxed">
            Ingresá la contraseña para administrar productos, stock, precios y promociones.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-bold text-[#26211D] mb-1.5"
              >
                Contraseña
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresá la clave..."
                className="w-full bg-[#F6F2E8] text-base text-[#26211D] px-3.5 py-2.5 rounded-[6px] border border-[#B8B0A2] focus:border-[#528E88]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#9E2A2B] bg-[#F3E6EC] border border-[#9E2A2B]/30 rounded-[6px] px-3 py-2"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 text-sm cursor-pointer"
            >
              {loading ? "Verificando..." : "Ingresar"}
            </button>

            {isDemoMode && (
              <div className="pt-3 border-t border-[#D8D0C1] space-y-2.5">
                <p className="text-xs text-[#285854] font-semibold leading-relaxed">
                  Modo Demo de Portafolio activo: podés explorar el panel admin sin contraseña. Los cambios viven solo en tu navegador y no modifican la tienda pública.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void submitAuth({ demo: true })}
                  className="w-full py-2.5 px-4 rounded-[6px] border border-[#528E88] bg-[#E4EFEF] text-[#285854] font-bold text-sm hover:bg-[#D5E7E7] cursor-pointer transition-colors"
                >
                  Entrar como Admin Demo
                </button>
              </div>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}

async function compressImageFileToWebp(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("El archivo seleccionado no es una imagen.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("La imagen original no puede superar los 8 MB.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagen dañada o formato no soportado."));
      img.onload = () => {
        const maxDim = 360;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("No se pudo procesar la imagen."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/webp", 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const PROMO_PRESETS = [0, 5, 10, 15, 20, 25, 30, 40, 50] as const;

interface VariantDraft {
  id?: string;
  weightLabel: string;
  weightKg: string;
  priceArs: string;
  available: boolean;
}

/**
 * Separate Component rendered directly below the "Edición Rápida de Precios y Stock" card
 * to put an entire brand (or all brands) on promotion in one step.
 */
function BrandPromotionCard({
  products,
  allBrands,
  isDemoMode = false,
  onProductsUpdated,
  onError,
}: {
  products: CatalogProduct[];
  allBrands: string[];
  isDemoMode?: boolean;
  onProductsUpdated: (next: CatalogProduct[]) => void;
  onError: (msg: string) => void;
}) {
  const [promoBrand, setPromoBrand] = useState<string>(
    allBrands[0] ?? "Todas"
  );
  const [promoDiscount, setPromoDiscount] = useState<string>("15");
  const [applyingPromo, setApplyingPromo] = useState<boolean>(false);

  // Summarize which brands currently have active promotions
  const activeBrandPromos = useMemo(() => {
    const map = new Map<string, { count: number; maxDiscount: number }>();
    for (const p of products) {
      const d = p.discountPercent ?? 0;
      if (d > 0) {
        const prev = map.get(p.brand) ?? { count: 0, maxDiscount: 0 };
        map.set(p.brand, {
          count: prev.count + 1,
          maxDiscount: Math.max(prev.maxDiscount, d),
        });
      }
    }
    return Array.from(map.entries());
  }, [products]);

  const applyBrandPromotion = async (brandTarget: string, discountNum: number) => {
    if (!Number.isFinite(discountNum) || discountNum < 0 || discountNum > 90) {
      onError("Ingresá un porcentaje de promoción entre 0% y 90%.");
      return;
    }

    const cleanPct = Math.round(discountNum);
    if (isDemoMode) {
      onError("");
      onProductsUpdated(
        products.map((p) =>
          brandTarget === "Todas" || p.brand === brandTarget
            ? { ...p, discountPercent: cleanPct }
            : p
        )
      );
      return;
    }

    setApplyingPromo(true);
    onError("");
    try {
      const res = await fetch("/api/admin/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: brandTarget,
          discountPercent: Math.round(discountNum),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        updatedCount?: number;
        products?: CatalogProduct[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.products) {
        onError(data.error || "No se pudo aplicar la promoción por marca.");
        return;
      }
      onProductsUpdated(data.products);
    } catch {
      onError("Error de red al aplicar la promoción por marca.");
    } finally {
      setApplyingPromo(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void applyBrandPromotion(promoBrand, Number(promoDiscount));
  };

  return (
    <section
      aria-labelledby="brand-promo-heading"
      className="bg-[#FCFBF8] border border-[#528E88]/60 rounded-[14px] p-5 space-y-4"
    >
      <div className="pb-3 border-b-2 border-[#528E88]/30 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="brand-promo-heading"
            className="font-display text-lg font-bold text-[#26211D]"
          >
            Promoción Masiva por Marca (% OFF)
          </h2>
          <p className="text-xs text-[#635A52] mt-0.5">
            Poné todos los productos de una marca en promoción (descuenta directo del precio en cada tarjeta) o poné 0% para quitarla.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5">
          <label
            htmlFor="promo-brand-select"
            className="block text-xs font-bold text-[#26211D] mb-1"
          >
            Marca a promocionar
          </label>
          <select
            id="promo-brand-select"
            value={promoBrand}
            onChange={(e) => setPromoBrand(e.target.value)}
            className="w-full bg-[#F6F2E8] text-xs font-semibold text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
          >
            {allBrands.map((b) => {
              const cnt = products.filter((p) => p.brand === b).length;
              return (
                <option key={b} value={b}>
                  {b} ({cnt} prod.)
                </option>
              );
            })}
            <option value="Todas">Todas las marcas ({products.length} prod.)</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="promo-brand-pct"
            className="block text-xs font-bold text-[#26211D] mb-1"
          >
            Descuento (% OFF)
          </label>
          <input
            id="promo-brand-pct"
            type="number"
            min="0"
            max="90"
            step="1"
            required
            value={promoDiscount}
            onChange={(e) => setPromoDiscount(e.target.value)}
            className="w-full bg-[#F6F2E8] text-xs font-bold tabular-nums text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
          />
        </div>

        <div className="sm:col-span-4 flex items-center gap-2">
          <button
            type="submit"
            disabled={applyingPromo}
            className="btn-primary flex-1 py-2 px-3 text-xs cursor-pointer"
          >
            {applyingPromo
              ? "Aplicando..."
              : Number(promoDiscount) > 0
              ? `Activar -${promoDiscount}% OFF`
              : "Quitar Promo"}
          </button>
          <button
            type="button"
            disabled={applyingPromo}
            onClick={() => void applyBrandPromotion(promoBrand, 0)}
            className="px-2.5 py-2 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-xs font-semibold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
            title="Quitar promoción de la marca seleccionada"
          >
            0%
          </button>
        </div>
      </form>

      {/* Active Brand Promotions Summary Pills */}
      {activeBrandPromos.length > 0 && (
        <div className="pt-3 border-t border-[#D8D0C1] flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#285854]">
            Marcas con promo activa:
          </span>
          {activeBrandPromos.map(([brandName, info]) => (
            <span
              key={brandName}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#E4EFEF] border border-[#528E88] text-xs font-bold text-[#285854]"
            >
              <span>
                {brandName} (-{info.maxDiscount}% OFF · {info.count} prod.)
              </span>
              <button
                type="button"
                onClick={() => void applyBrandPromotion(brandName, 0)}
                className="ml-1 pl-1.5 border-l border-[#528E88] text-[#9E2A2B] hover:underline cursor-pointer"
              >
                Quitar
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function buildCustomerWhatsAppLink(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 7) return `tel:${rawPhone}`;
  const normalized = digits.startsWith("54")
    ? digits
    : `549${digits.replace(/^0+/, "").replace(/^15/, "")}`;
  return `https://wa.me/${normalized}`;
}

function formatOrderTimestamp(ts: number): string {
  try {
    return new Date(ts).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function OrdersLogCard({
  orders,
  isDemoMode = false,
  onOrdersUpdated,
  onError,
}: {
  orders: OrderRecord[];
  isDemoMode?: boolean;
  onOrdersUpdated: (next: OrderRecord[]) => void;
  onError: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "todos">("todos");
  const [refreshing, setRefreshing] = useState(false);

  const filteredOrders = useMemo(
    () =>
      statusFilter === "todos"
        ? orders
        : orders.filter((o) => o.status === statusFilter),
    [orders, statusFilter]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/orders");
      const data = (await res.json()) as {
        ok?: boolean;
        orders?: OrderRecord[];
        error?: string;
      };
      if (res.ok && data.ok && data.orders) {
        onOrdersUpdated(data.orders);
      } else {
        onError(data.error || "No se pudo actualizar el registro de pedidos.");
      }
    } catch {
      onError("Error de red al actualizar pedidos.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSetOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    onError("");
    if (isDemoMode) {
      onOrdersUpdated(
        orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      return;
    }
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        orders?: OrderRecord[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.orders) {
        onError(data.error || "No se pudo cambiar el estado del pedido.");
        return;
      }
      onOrdersUpdated(data.orders);
    } catch {
      onError("Error de red al cambiar el estado del pedido.");
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    onError("");
    if (isDemoMode) {
      onOrdersUpdated(orders.filter((o) => o.id !== orderId));
      return;
    }
    try {
      const res = await fetch(
        `/api/admin/orders?id=${encodeURIComponent(orderId)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        orders?: OrderRecord[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.orders) {
        onError(data.error || "No se pudo eliminar el pedido.");
        return;
      }
      onOrdersUpdated(data.orders);
    } catch {
      onError("Error de red al eliminar el pedido.");
    }
  };

  const pendingCount = orders.filter((o) => o.status === "pendiente").length;

  return (
    <section
      aria-labelledby="orders-log-heading"
      className="bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-5 space-y-4"
    >
      <div className="pb-3 border-b-2 border-[#528E88]/35 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="orders-log-heading"
            className="font-display text-lg font-bold text-[#26211D]"
          >
            Registro de Pedidos Confirmados ({orders.length})
          </h2>
          <p className="text-xs text-[#635A52] mt-0.5">
            Se guardan automáticamente cada vez que un cliente toca &ldquo;Mandar pedido por WhatsApp&rdquo;, incluso si cierra la ventana antes de enviar el mensaje.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="px-3 py-1.5 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-xs font-bold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
        >
          {refreshing ? "Actualizando..." : "Actualizar lista"}
        </button>
      </div>

      {/* Filter Pills by Order Status */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "todos", label: `Todos (${orders.length})` },
            { key: "pendiente", label: `Pendientes (${pendingCount})` },
            {
              key: "entregado",
              label: `Entregados (${orders.filter((o) => o.status === "entregado").length})`,
            },
            {
              key: "cancelado",
              label: `Cancelados (${orders.filter((o) => o.status === "cancelado").length})`,
            },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-[6px] text-xs border cursor-pointer transition-colors ${
                active
                  ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                  : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:bg-[#EFEAE0]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-[#D8D0C1] rounded-[10px] bg-[#F6F2E8]/50 p-4">
          <p className="font-display text-sm font-bold text-[#26211D]">
            No hay pedidos registrados en esta vista
          </p>
          <p className="text-xs text-[#635A52] mt-1">
            Cuando un cliente confirme un pedido en la tienda, aparecerá acá con su teléfono, dirección y detalle de bolsas.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#D8D0C1]">
          {filteredOrders.map((order) => {
            const statusBadgeClass =
              order.status === "entregado"
                ? "bg-[#E4EFEF] text-[#285854] border-[#528E88]"
                : order.status === "cancelado"
                ? "bg-[#F3E6EC] text-[#9E2A2B] border-[#9E2A2B]/40"
                : "bg-[#FFF6D6] text-[#5E4300] border-[#D4B24C]";

            return (
              <li key={order.id} className="py-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded border text-xs font-bold uppercase ${statusBadgeClass}`}
                      >
                        {order.status}
                      </span>
                      <span className="font-display text-sm font-bold text-[#26211D]">
                        {order.customerName}
                      </span>
                      <a
                        href={buildCustomerWhatsAppLink(order.customerPhone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-[#285854] underline underline-offset-2"
                        title="Abrir chat de WhatsApp con este cliente"
                      >
                        Tel / WhatsApp: {order.customerPhone}
                      </a>
                      <span className="text-xs text-[#635A52] tabular-nums">
                        · {formatOrderTimestamp(order.createdAt)}
                      </span>
                    </div>

                    <div className="text-xs text-[#26211D]">
                      {order.deliveryMode === "pickup" ? (
                        <strong className="text-[#285854]">
                          Retiro por el local (Santa Fe Capital)
                        </strong>
                      ) : (
                        <span>
                          <strong className="text-[#285854]">Envío a domicilio:</strong>{" "}
                          {order.customerAddress}
                        </span>
                      )}
                      {order.customerNotes && (
                        <span className="text-[#635A52]">
                          {" "}
                          · Nota: &ldquo;{order.customerNotes}&rdquo;
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick Status & Delete Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(["pendiente", "entregado", "cancelado"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={order.status === st}
                        onClick={() => void handleSetOrderStatus(order.id, st)}
                        className={`px-2 py-1 rounded border text-xs capitalize cursor-pointer ${
                          order.status === st
                            ? "bg-[#285854] text-[#FCFBF8] border-[#183835] font-bold"
                            : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:border-[#528E88]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => void handleDeleteOrder(order.id)}
                      aria-label={`Eliminar pedido de ${order.customerName}`}
                      className="px-2 py-1 rounded border border-[#9E2A2B]/40 text-xs font-bold text-[#9E2A2B] hover:bg-[#F3E6EC] cursor-pointer"
                    >
                      Borrar
                    </button>
                  </div>
                </div>

                {/* Itemized Order Snapshot */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F6F2E8] border border-[#D8D0C1] rounded-[8px] px-3 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {order.items.map((item) => (
                      <span
                        key={`${item.productId}::${item.variantId}`}
                        className="text-[#26211D]"
                      >
                        <strong className="tabular-nums">{item.quantity}x</strong>{" "}
                        {item.productName}{" "}
                        <span className="text-[#285854] font-semibold">
                          ({item.weightLabel})
                        </span>
                        {item.discountPercent > 0 && (
                          <span className="text-[#285854] font-bold">
                            {" "}
                            [-{item.discountPercent}%]
                          </span>
                        )}
                      </span>
                    ))}
                  </div>

                  <div className="font-bold tabular-nums text-[#26211D] shrink-0">
                    {order.totalUnits}{" "}
                    {order.totalUnits === 1 ? "bulto" : "bultos"} · Total:{" "}
                    <span className="text-[#285854]">
                      {formatArs(order.totalArs)}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function AdminDashboard({
  initialProducts,
  initialCategories = PRODUCT_CATEGORIES,
  initialShowPrices,
  initialOrders = [],
  isDemoMode = false,
}: {
  initialProducts: CatalogProduct[];
  initialCategories?: readonly ProductCategory[];
  initialShowPrices: boolean;
  initialOrders?: OrderRecord[];
  isDemoMode?: boolean;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<CatalogProduct[]>(initialProducts);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [categories, setCategories] = useState<ProductCategory[]>(() =>
    Array.from(
      new Set([...initialCategories, ...initialProducts.map((p) => p.category)])
    )
  );
  const [showPrices, setShowPrices] = useState<boolean>(initialShowPrices);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);

  // Inventory search, filter & pagination inside Admin (6 products per page)
  const ADMIN_PAGE_SIZE = 6;
  const [inventorySearch, setInventorySearch] = useState<string>("");
  const [inventoryCategoryFilter, setInventoryCategoryFilter] =
    useState<string>("Todas");
  const [inventoryBrandFilter, setInventoryBrandFilter] = useState<string>("Todas");
  const [inventoryPage, setInventoryPage] = useState<number>(1);

  // Category creation & deletion state
  const [newCategoryName, setNewCategoryName] = useState<string>("");
  const [creatingCategory, setCreatingCategory] = useState<boolean>(false);
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<string | null>(
    null
  );

  // Bulk percentage price adjustment state
  const [bulkBrand, setBulkBrand] = useState<string>("Todas");
  const [bulkPercent, setBulkPercent] = useState<string>("10");
  const [bulkApplying, setBulkApplying] = useState<boolean>(false);

  // Inline variant price edits: Record<`${productId}::${variantId}`, string>
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});

  // Product Form State (Supports both Create New & Edit Existing Product)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<ProductCategory>(
    initialCategories[0] ?? "Alimentos"
  );
  const [animal, setAnimal] = useState<AnimalType>("Gato");
  const [dietaryNeeds, setDietaryNeeds] = useState<DietaryNeed[]>([]);
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isBestSeller, setIsBestSeller] = useState<boolean>(false);
  const [discountPercent, setDiscountPercent] = useState<string>("0");
  const [variants, setVariants] = useState<VariantDraft[]>([
    { weightLabel: "3 kg", weightKg: "3", priceArs: "18500", available: true },
  ]);

  const allBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))),
    [products]
  );

  const filteredInventory = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return products.filter((p) => {
      if (
        inventoryCategoryFilter !== "Todas" &&
        p.category !== inventoryCategoryFilter
      ) {
        return false;
      }
      if (inventoryBrandFilter !== "Todas" && p.brand !== inventoryBrandFilter) {
        return false;
      }
      if (q.length > 0) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.animal}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, inventorySearch, inventoryCategoryFilter, inventoryBrandFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredInventory.length / ADMIN_PAGE_SIZE)
  );
  const safeCurrentPage = Math.min(inventoryPage, totalPages);
  const paginatedInventory = useMemo(() => {
    const start = (safeCurrentPage - 1) * ADMIN_PAGE_SIZE;
    return filteredInventory.slice(start, start + ADMIN_PAGE_SIZE);
  }, [filteredInventory, safeCurrentPage]);

  const resetFormToCreate = () => {
    setEditingProductId(null);
    setName("");
    setBrand("");
    setCategory(categories[0] ?? "Alimentos");
    setAnimal("Gato");
    setDietaryNeeds([]);
    setDescription("");
    setImageUrl("");
    setIsBestSeller(false);
    setDiscountPercent("0");
    setVariants([
      { weightLabel: "3 kg", weightKg: "3", priceArs: "18500", available: true },
    ]);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    if (isDemoMode) {
      if (!categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        setCategories((prev) => [...prev, trimmed]);
      }
      setCategory(trimmed);
      setNewCategoryName("");
      return;
    }

    setCreatingCategory(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        categories?: ProductCategory[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.categories) {
        setErrorMessage(data.error || "No se pudo crear la categoría.");
        return;
      }
      setCategories(data.categories);
      setCategory(trimmed);
      setNewCategoryName("");
    } catch {
      setErrorMessage("Error de red al crear la categoría.");
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleDeleteCategory = async (
    catName: string,
    forceDeleteProducts = false
  ) => {
    const count = products.filter((p) => p.category === catName).length;
    if (count > 0 && !forceDeleteProducts) {
      setConfirmDeleteCategory(catName);
      return;
    }

    if (isDemoMode) {
      setCategories((prev) => prev.filter((c) => c !== catName));
      if (forceDeleteProducts) {
        setProducts((prev) => prev.filter((p) => p.category !== catName));
      }
      setConfirmDeleteCategory(null);
      if (inventoryCategoryFilter === catName) setInventoryCategoryFilter("Todas");
      return;
    }

    setErrorMessage("");
    try {
      const url = `/api/admin/categories?name=${encodeURIComponent(catName)}${
        forceDeleteProducts ? "&deleteProducts=true" : ""
      }`;
      const res = await fetch(url, { method: "DELETE" });
      const data = (await res.json()) as {
        ok?: boolean;
        categories?: ProductCategory[];
        products?: CatalogProduct[];
        deletedProductsCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.categories || !data.products) {
        setErrorMessage(data.error || "No se pudo eliminar la categoría.");
        return;
      }

      setCategories(data.categories);
      setProducts(data.products);
      setConfirmDeleteCategory(null);

      if (inventoryCategoryFilter === catName) {
        setInventoryCategoryFilter("Todas");
      }
      if (category === catName) {
        setCategory(data.categories[0] ?? "Alimentos");
      }
    } catch {
      setErrorMessage("Error de red al eliminar la categoría.");
    }
  };

  const handleLoadProductIntoEditor = (product: CatalogProduct) => {
    setEditingProductId(product.id);
    setName(product.name);
    setBrand(product.brand);
    setCategory(product.category);
    setAnimal(product.animal);
    setDietaryNeeds([...product.dietaryNeeds]);
    setDescription(product.description);
    setImageUrl(product.imageUrl ?? "");
    setIsBestSeller(Boolean(product.isBestSeller));
    setDiscountPercent(String(product.discountPercent ?? 0));
    setVariants(
      product.variants.map((v) => ({
        id: v.id,
        weightLabel: v.weightLabel,
        weightKg: v.weightKg ? String(v.weightKg) : "",
        priceArs: String(v.priceArs),
        available: v.available,
      }))
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTogglePrices = async () => {
    const nextVal = !showPrices;
    setErrorMessage("");
    if (isDemoMode) {
      setShowPrices(nextVal);
      return;
    }
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showPrices: nextVal }),
      });
      if (!res.ok) {
        setErrorMessage("No se pudo actualizar la configuración de precios.");
        return;
      }
      setShowPrices(nextVal);
    } catch {
      setErrorMessage("Error de red al guardar configuración.");
    }
  };

  const handleBulkPriceAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(bulkPercent);
    if (!Number.isFinite(pct) || pct === 0) {
      setErrorMessage("Ingresá un porcentaje válido distinto de 0 (ej: 10 o -5).");
      return;
    }

    if (isDemoMode) {
      setErrorMessage("");
      const mult = 1 + pct / 100;
      setProducts((prev) =>
        prev.map((prod) =>
          bulkBrand === "Todas" || prod.brand === bulkBrand
            ? {
                ...prod,
                variants: prod.variants.map((v) => ({
                  ...v,
                  priceArs: Math.max(0, Math.round((v.priceArs * mult) / 50) * 50),
                })) as [ProductWeightVariant, ...ProductWeightVariant[]],
              }
            : prod
        )
      );
      setInlinePrices({});
      return;
    }

    setBulkApplying(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand: bulkBrand, percentage: pct }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        updatedCount?: number;
        products?: CatalogProduct[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.products) {
        setErrorMessage(data.error || "No se pudo aplicar el ajuste masivo.");
        return;
      }
      setProducts(data.products);
      setInlinePrices({});
    } catch {
      setErrorMessage("Error de red al aplicar ajuste masivo.");
    } finally {
      setBulkApplying(false);
    }
  };

  /**
   * Saves an inline quick-edit (price change or stock toggle) on an existing product row
   * without requiring the admin to re-fill the full form.
   */
  const handleQuickUpdateProductVariants = async (
    product: CatalogProduct,
    updatedVariants: readonly ProductWeightVariant[],
    overrides?: { isBestSeller?: boolean; discountPercent?: number }
  ) => {
    setErrorMessage("");
    if (isDemoMode) {
      const first = updatedVariants[0];
      if (!first) return;
      const nextProd: CatalogProduct = {
        ...product,
        isBestSeller: overrides?.isBestSeller ?? Boolean(product.isBestSeller),
        discountPercent: overrides?.discountPercent ?? (product.discountPercent ?? 0),
        variants: [first, ...updatedVariants.slice(1)],
      };
      setProducts((prev) => prev.map((p) => (p.id === product.id ? nextProd : p)));
      return;
    }
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: product.id,
          name: product.name,
          brand: product.brand,
          category: product.category,
          animal: product.animal,
          dietaryNeeds: product.dietaryNeeds,
          description: product.description,
          imageUrl: product.imageUrl ?? "",
          isBestSeller: overrides?.isBestSeller ?? Boolean(product.isBestSeller),
          discountPercent:
            overrides?.discountPercent ?? (product.discountPercent ?? 0),
          variants: updatedVariants,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        product?: CatalogProduct;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.product) {
        setErrorMessage(data.error || "No se pudo actualizar el producto.");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product! : p))
      );
    } catch {
      setErrorMessage("Error de red al actualizar el producto.");
    }
  };

  const handleToggleBestSeller = (product: CatalogProduct) => {
    void handleQuickUpdateProductVariants(product, product.variants, {
      isBestSeller: !product.isBestSeller,
    });
  };

  const handleQuickSetDiscount = (
    product: CatalogProduct,
    nextDiscount: number
  ) => {
    const cleanDiscount = Math.max(0, Math.min(90, Math.round(nextDiscount)));
    void handleQuickUpdateProductVariants(product, product.variants, {
      discountPercent: cleanDiscount,
    });
  };

  const handleToggleVariantStock = (
    product: CatalogProduct,
    variantId: string
  ) => {
    const target = product.variants.find((v) => v.id === variantId);
    if (!target) return;
    const updatedVariants = product.variants.map((v) =>
      v.id === variantId ? { ...v, available: !target.available } : v
    );
    void handleQuickUpdateProductVariants(product, updatedVariants);
  };

  const handleSaveInlineVariantPrice = (
    product: CatalogProduct,
    variantId: string
  ) => {
    const key = `${product.id}::${variantId}`;
    const draftVal = inlinePrices[key];
    if (draftVal === undefined) return;

    const newPrice = Math.round(Number(draftVal));
    if (!Number.isFinite(newPrice) || newPrice < 0) {
      setErrorMessage("Ingresá un precio válido mayor o igual a 0.");
      return;
    }

    const target = product.variants.find((v) => v.id === variantId);
    if (!target) return;

    const updatedVariants = product.variants.map((v) =>
      v.id === variantId ? { ...v, priceArs: newPrice } : v
    );

    setInlinePrices((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });

    void handleQuickUpdateProductVariants(product, updatedVariants);
  };

  const handleToggleDietary = (need: DietaryNeed) => {
    setDietaryNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need]
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage("");
    try {
      const compressedDataUrl = await compressImageFileToWebp(file);
      setImageUrl(compressedDataUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo procesar la imagen."
      );
    }
  };

  const handleAddVariantRow = () => {
    if (variants.length >= 10) return;
    setVariants((prev) => [
      ...prev,
      { weightLabel: "", weightKg: "", priceArs: "", available: true },
    ]);
  };

  const handleRemoveVariantRow = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleVariantChange = (
    idx: number,
    field: "weightLabel" | "weightKg" | "priceArs" | "available",
    value: string | boolean
  ) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSaving(true);

    try {
      const parsedVariants = variants.map((v) => {
        const kgNum = v.weightKg.trim().length > 0 ? Number(v.weightKg) : undefined;
        const priceNum = Number(v.priceArs);
        return {
          id: v.id,
          weightLabel: v.weightLabel,
          weightKg: kgNum && Number.isFinite(kgNum) && kgNum > 0 ? kgNum : undefined,
          priceArs: Number.isFinite(priceNum) ? Math.round(priceNum) : 0,
          available: v.available,
        };
      });

      const parsedDiscount = Math.max(
        0,
        Math.min(90, Math.round(Number(discountPercent) || 0))
      );

      if (isDemoMode) {
        const first = parsedVariants[0];
        if (!first) {
          setErrorMessage("Agregá al menos una presentación o peso.");
          setSaving(false);
          return;
        }
        const prodId = editingProductId ?? `demo-${Date.now()}`;
        const demoProduct: CatalogProduct = {
          id: prodId,
          name: name.trim(),
          brand: brand.trim(),
          category,
          animal,
          dietaryNeeds,
          description: description.trim(),
          imageUrl: imageUrl.trim() || undefined,
          isBestSeller,
          discountPercent: parsedDiscount,
          variants: [
            { ...first, id: first.id ?? `${prodId}-v1` },
            ...parsedVariants
              .slice(1)
              .map((v, idx) => ({ ...v, id: v.id ?? `${prodId}-v${idx + 2}` })),
          ],
        };
        setProducts((prev) =>
          editingProductId
            ? prev.map((p) => (p.id === editingProductId ? demoProduct : p))
            : [demoProduct, ...prev]
        );
        resetFormToCreate();
        setSaving(false);
        return;
      }

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingProductId ?? undefined,
          name,
          brand,
          category,
          animal,
          dietaryNeeds,
          description,
          imageUrl,
          isBestSeller,
          discountPercent: parsedDiscount,
          variants: parsedVariants,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        product?: CatalogProduct;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.product) {
        setErrorMessage(data.error || "No se pudo guardar el producto.");
        setSaving(false);
        return;
      }

      if (editingProductId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProductId ? data.product! : p))
        );
      } else {
        setProducts((prev) => [data.product!, ...prev]);
      }

      resetFormToCreate();
    } catch {
      setErrorMessage("Error de conexión al guardar el producto.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: CatalogProduct) => {
    setErrorMessage("");
    if (isDemoMode) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      if (editingProductId === product.id) resetFormToCreate();
      return;
    }
    try {
      const res = await fetch(
        `/api/admin/products?id=${encodeURIComponent(product.id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || "No se pudo eliminar el producto.");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      if (editingProductId === product.id) {
        resetFormToCreate();
      }
    } catch {
      setErrorMessage("Error de conexión al eliminar el producto.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="min-h-dvh flex flex-col text-[#26211D]">
      <header className="sticky top-0 z-20 bg-[#FCFBF8] border-b border-[#D8D0C1]">
        <div aria-hidden="true" className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#9F195B]" />
          <div className="flex-1 bg-[#528E88]" />
          <div className="flex-1 bg-[#E6B84D]" />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LaGuaridaLogo />
            <span className="text-xs font-bold px-2.5 py-1 rounded-[6px] bg-[#E4EFEF] text-[#285854]">
              Panel Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/tienda"
              className="text-sm font-bold text-[#285854] hover:underline"
            >
              Ver tienda
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-[6px] border border-[#B8B0A2] bg-[#F6F2E8] text-sm font-semibold text-[#26211D] hover:bg-[#EFEAE0] cursor-pointer"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 scroll-mt-20"
      >
        {isDemoMode && (
          <div
            role="note"
            className="bg-[#FFF6D6] border border-[#D4B24C] text-[#5E4300] px-4 py-3 rounded-[10px] text-xs sm:text-sm font-semibold leading-relaxed"
          >
            <strong>Modo Demo de Portafolio:</strong> podés probar todas las funciones del panel libremente (precios, stock, promociones, categorías y pedidos). Los cambios son locales a tu navegador y no alteran la tienda pública.
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="bg-[#F3E6EC] border border-[#9E2A2B] text-[#9E2A2B] px-4 py-3 rounded-[10px] text-xs sm:text-sm font-semibold flex items-center justify-between"
          >
            <span>⚠️ {errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage("")}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Top Operational Controls: 1. Global Price Visibility + 2. Bulk Brand % Price Adjuster */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* 1. Price Visibility & Ordering Mode */}
          <section
            aria-labelledby="price-setting-heading"
            className="lg:col-span-6 bg-[#FFF6D6] border border-[#D4B24C] rounded-[14px] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <h1
                id="price-setting-heading"
                className="font-display text-base sm:text-lg font-bold text-[#26211D]"
              >
                Precios en la Tienda:{" "}
                <span className="text-[#285854]">
                  {showPrices ? "VISIBLES (Orden por Precio)" : "OCULTOS (Orden A–Z)"}
                </span>
              </h1>
              <p className="text-xs text-[#635A52] mt-1 leading-relaxed">
                Cuando los precios están activos, los clientes pueden ordenar de menor a mayor precio o por $/kg. Si los ocultás, la tienda pasa a Modo Consulta y ordena los productos alfabéticamente (A–Z).
              </p>
            </div>

            <div>
              <button
                type="button"
                onClick={handleTogglePrices}
                className="btn-primary px-4 py-2 text-xs sm:text-sm cursor-pointer"
              >
                {showPrices
                  ? "Ocultar Precios (Pasar a Modo Consulta A–Z)"
                  : "Activar Precios al Público"}
              </button>
            </div>
          </section>

          {/* 2. Bulk Percentage Price Adjuster by Brand */}
          <section
            aria-labelledby="bulk-adjust-heading"
            className="lg:col-span-6 bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-5 flex flex-col justify-between gap-3"
          >
            <div>
              <h2
                id="bulk-adjust-heading"
                className="font-display text-base sm:text-lg font-bold text-[#26211D]"
              >
                Actualización Masiva de Precios por Marca (%)
              </h2>
              <p className="text-xs text-[#635A52] mt-0.5">
                Aumentá o descontá todos los tamaños de una marca en un paso (redondea automáticamente a múltiplos de $50).
              </p>
            </div>

            <form
              onSubmit={handleBulkPriceAdjust}
              className="flex flex-wrap items-end gap-2.5 pt-1"
            >
              <div className="flex-1 min-w-[140px] basis-[150px]">
                <label
                  htmlFor="bulk-brand"
                  className="block text-xs font-bold text-[#26211D] mb-1"
                >
                  Marca a actualizar
                </label>
                <select
                  id="bulk-brand"
                  value={bulkBrand}
                  onChange={(e) => setBulkBrand(e.target.value)}
                  className="w-full min-w-0 bg-[#F6F2E8] text-xs font-semibold text-[#26211D] px-2.5 py-2 rounded-[6px] border border-[#B8B0A2]"
                >
                  <option value="Todas">Todas las marcas ({products.length})</option>
                  {allBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-24 sm:w-28 shrink-0">
                <label
                  htmlFor="bulk-pct"
                  className="block text-xs font-bold text-[#26211D] mb-1"
                >
                  Porcentaje (%)
                </label>
                <input
                  id="bulk-pct"
                  type="number"
                  step="0.5"
                  min="-50"
                  max="200"
                  required
                  value={bulkPercent}
                  onChange={(e) => setBulkPercent(e.target.value)}
                  className="w-full bg-[#F6F2E8] text-xs font-bold tabular-nums text-[#26211D] px-2.5 py-2 rounded-[6px] border border-[#B8B0A2]"
                />
              </div>

              <button
                type="submit"
                disabled={bulkApplying}
                className="btn-primary w-full sm:w-auto px-3.5 py-2 text-xs cursor-pointer"
              >
                {bulkApplying ? "Aplicando..." : "Aplicar %"}
              </button>
            </form>
          </section>
        </div>

        {/* Category Management Section: Add Category, Filter by Type, or Delete Category */}
        <section
          aria-labelledby="category-mgmt-heading"
          className="bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-[#D8D0C1]">
            <div>
              <h2
                id="category-mgmt-heading"
                className="font-display text-base sm:text-lg font-bold text-[#26211D]"
              >
                Categorías de Productos ({categories.length})
              </h2>
              <p className="text-xs text-[#635A52] mt-0.5">
                Si una categoría tiene 0 productos, desaparece automáticamente de la tienda pública pero se conserva acá. También podés crear nuevas o eliminar una categoría por completo.
              </p>
            </div>

            <form
              onSubmit={handleAddCategory}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
            >
              <label htmlFor="new-category-input" className="sr-only">
                Nombre de la nueva categoría
              </label>
              <input
                id="new-category-input"
                type="text"
                maxLength={40}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nueva categoría (ej: Camas)..."
                className="min-w-0 w-full sm:w-56 bg-[#F6F2E8] text-base sm:text-xs font-semibold text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
              />
              <button
                type="submit"
                disabled={creatingCategory || newCategoryName.trim().length < 2}
                className="btn-primary w-full sm:w-auto px-3.5 py-2 text-xs shrink-0 cursor-pointer"
              >
                {creatingCategory ? "Creando..." : "Agregar categoría"}
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat).length;
              const isSelectedFilter = inventoryCategoryFilter === cat;
              const isConfirmingDelete = confirmDeleteCategory === cat;

              return (
                <div
                  key={cat}
                  className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border text-xs transition-colors ${
                    isSelectedFilter
                      ? "bg-[#F3E6EC] border-[#9F195B] text-[#26211D]"
                      : count === 0
                      ? "bg-[#F6F2E8]/70 border-dashed border-[#B8B0A2] text-[#635A52]"
                      : "bg-[#F6F2E8] border-[#D8D0C1] text-[#26211D]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setInventoryCategoryFilter((prev) =>
                        prev === cat ? "Todas" : cat
                      );
                      setInventoryPage(1);
                    }}
                    className="font-bold hover:text-[#285854] cursor-pointer inline-flex items-center gap-1.5"
                    title="Clic para filtrar el inventario por esta categoría"
                  >
                    <span>{cat}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs tabular-nums ${
                        count === 0
                          ? "bg-[#EFEAE0] text-[#635A52]"
                          : "bg-[#FCFBF8] text-[#285854] border border-[#D8D0C1]"
                      }`}
                    >
                      {count === 0 ? "0 · Oculta en tienda" : count}
                    </span>
                  </button>

                  {isConfirmingDelete ? (
                    <span className="inline-flex items-center gap-1 pl-1.5 border-l border-[#9E2A2B]/40">
                      <span className="text-[#9E2A2B] font-bold">
                        ¿Borrar con sus {count} prod.?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat, true)}
                        className="px-2 py-0.5 rounded bg-[#9E2A2B] text-[#FCFBF8] font-bold cursor-pointer"
                      >
                        Sí, eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCategory(null)}
                        className="px-1.5 py-0.5 rounded border border-[#B8B0A2] bg-[#FCFBF8] text-[#26211D] font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat, false)}
                      aria-label={`Eliminar categoría ${cat}`}
                      title={`Eliminar categoría ${cat}`}
                      className="ml-1 pl-1.5 border-l border-[#D8D0C1] text-[#9E2A2B] hover:underline font-semibold cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Main 12-Col Admin Grid: 5-Col Create/Edit Form + 7-Col Quick-Edit Inventory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Create or Edit Product Form */}
          <section
            aria-labelledby="form-product-heading"
            className="lg:col-span-5 bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-5"
          >
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#9F195B]/25">
              <h2
                id="form-product-heading"
                className="font-display text-lg font-bold text-[#26211D]"
              >
                {editingProductId ? "Editar Producto" : "Cargar Nuevo Producto"}
              </h2>
              {editingProductId && (
                <button
                  type="button"
                  onClick={resetFormToCreate}
                  className="text-sm font-bold text-[#285854] underline cursor-pointer"
                >
                  Cancelar edición
                </button>
              )}
            </div>

            <form onSubmit={handleSaveProductForm} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="prod-name"
                  className="block text-xs font-bold text-[#26211D] mb-1"
                >
                  Nombre del producto *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Excellent Gato Adulto Pollo"
                  className="w-full bg-[#F6F2E8] text-sm text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prod-brand"
                    className="block text-xs font-bold text-[#26211D] mb-1"
                  >
                    Marca *
                  </label>
                  <input
                    id="prod-brand"
                    type="text"
                    required
                    maxLength={60}
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Ej: Excellent"
                    className="w-full bg-[#F6F2E8] text-sm text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-category"
                    className="block text-xs font-bold text-[#26211D] mb-1"
                  >
                    Categoría *
                  </label>
                  <select
                    id="prod-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full bg-[#F6F2E8] text-sm text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Animal Selector */}
              <div>
                <span
                  id="prod-animal-label"
                  className="block text-xs font-bold text-[#26211D] mb-1"
                >
                  Mascota *
                </span>
                <div
                  role="group"
                  aria-labelledby="prod-animal-label"
                  className="grid grid-cols-3 gap-2"
                >
                  {(["Gato", "Perro", "Ambos"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={animal === a}
                      onClick={() => setAnimal(a)}
                      className={`py-1.5 rounded-[6px] text-xs border cursor-pointer ${
                        animal === a
                          ? "bg-[#E6B84D] text-[#26211D] border-[#9E770B] font-bold"
                          : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2]"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dietary Needs Checkboxes */}
              <div>
                <span
                  id="prod-dietary-label"
                  className="block text-xs font-bold text-[#26211D] mb-1.5"
                >
                  Etapa o Dieta Especial (opcional)
                </span>
                <div
                  role="group"
                  aria-labelledby="prod-dietary-label"
                  className="flex flex-wrap gap-1.5"
                >
                  {DIETARY_NEEDS.map((need) => {
                    const active = dietaryNeeds.includes(need);
                    return (
                      <button
                        key={need}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleToggleDietary(need)}
                        className={`px-2.5 py-1 rounded-[6px] text-xs border cursor-pointer ${
                          active
                            ? "bg-[#9F195B] text-[#FCFBF8] border-[#7A1145] font-bold"
                            : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2]"
                        }`}
                      >
                        {need}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="prod-desc"
                  className="block text-xs font-bold text-[#26211D] mb-1"
                >
                  Descripción breve *
                </label>
                <textarea
                  id="prod-desc"
                  rows={2}
                  required
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ej: Alimento balanceado completo para gatos adultos..."
                  className="w-full bg-[#F6F2E8] text-sm text-[#26211D] px-3 py-2 rounded-[6px] border border-[#B8B0A2]"
                />
              </div>

              {/* Best Seller Tick & Promotional Discount (%) */}
              <div className="p-3 rounded-[8px] bg-[#F6F2E8] border border-[#D8D0C1] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#26211D]">
                    <input
                      type="checkbox"
                      checked={isBestSeller}
                      onChange={(e) => setIsBestSeller(e.target.checked)}
                      className="w-4 h-4 accent-[#9F195B]"
                    />
                    <span>Marcar con pestaña &ldquo;Más Vendido&rdquo;</span>
                  </label>
                  {isBestSeller && (
                    <span className="px-2 py-0.5 rounded bg-[#9F195B] text-[#FCFBF8] text-xs font-bold">
                      Más vendido
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-[#D8D0C1] flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="prod-discount"
                    className="text-xs font-bold text-[#26211D]"
                  >
                    Promoción / Descuento directo (% OFF)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="prod-discount"
                      type="number"
                      min="0"
                      max="90"
                      step="1"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      className="w-16 bg-[#FCFBF8] text-xs font-bold tabular-nums text-[#26211D] px-2 py-1 rounded border border-[#B8B0A2]"
                    />
                    <span className="text-xs font-bold text-[#285854]">% OFF</span>
                  </div>
                </div>
              </div>

              {/* Image Upload with Automatic Irasutoya Preview Fallback */}
              <div className="pt-2 border-t border-[#D8D0C1]">
                <label
                  htmlFor="prod-image"
                  className="block text-xs font-bold text-[#26211D] mb-1"
                >
                  Foto del producto (opcional — si falta o falla se usa Irasutoya)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-[8px] bg-[#F6F2E8] border border-[#D8D0C1] flex items-center justify-center p-1 shrink-0">
                    <ProductIllustration
                      category={category}
                      animal={animal}
                      imageUrl={imageUrl}
                      productName={name || "Vista previa"}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input
                      id="prod-image"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="block w-full text-xs text-[#635A52] file:mr-2 file:py-1 file:px-2.5 file:rounded-[6px] file:border file:border-[#B8B0A2] file:text-xs file:font-semibold file:bg-[#F6F2E8] file:text-[#26211D] cursor-pointer"
                    />
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="text-xs text-[#285854] underline cursor-pointer"
                      >
                        Quitar foto y usar ilustración Irasutoya
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Package Weight Variants Builder */}
              <div className="pt-2 border-t border-[#D8D0C1] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#26211D]">
                    Presentaciones, Kilos, Precios y Stock *
                  </span>
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="text-xs font-bold text-[#285854] hover:underline cursor-pointer"
                  >
                    Agregar tamaño
                  </button>
                </div>

                {variants.map((v, idx) => {
                  const previewPerKg = formatPricePerKg(
                    Number(v.priceArs) || 0,
                    Number(v.weightKg) || undefined
                  );
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-[8px] bg-[#F6F2E8] border border-[#D8D0C1] space-y-2"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor={`var-label-${idx}`}
                            className="block text-xs text-[#635A52] mb-0.5"
                          >
                            Etiqueta *
                          </label>
                          <input
                            id={`var-label-${idx}`}
                            type="text"
                            required
                            maxLength={32}
                            value={v.weightLabel}
                            onChange={(e) =>
                              handleVariantChange(idx, "weightLabel", e.target.value)
                            }
                            placeholder="Ej: 3 kg"
                            className="w-full bg-[#FCFBF8] text-xs text-[#26211D] px-2 py-1.5 rounded border border-[#B8B0A2]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`var-kg-${idx}`}
                            className="block text-xs text-[#635A52] mb-0.5"
                          >
                            Kilos (p/ $/kg)
                          </label>
                          <input
                            id={`var-kg-${idx}`}
                            type="number"
                            step="0.01"
                            min="0"
                            value={v.weightKg}
                            onChange={(e) =>
                              handleVariantChange(idx, "weightKg", e.target.value)
                            }
                            placeholder="Ej: 3"
                            className="w-full bg-[#FCFBF8] text-xs text-[#26211D] px-2 py-1.5 rounded border border-[#B8B0A2]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`var-price-${idx}`}
                            className="block text-xs text-[#635A52] mb-0.5"
                          >
                            Precio ARS *
                          </label>
                          <input
                            id={`var-price-${idx}`}
                            type="number"
                            required
                            min="0"
                            step="1"
                            value={v.priceArs}
                            onChange={(e) =>
                              handleVariantChange(idx, "priceArs", e.target.value)
                            }
                            placeholder="18500"
                            className="w-full bg-[#FCFBF8] text-xs text-[#26211D] px-2 py-1.5 rounded border border-[#B8B0A2]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#635A52]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[#26211D]">
                          <input
                            type="checkbox"
                            checked={v.available}
                            onChange={(e) =>
                              handleVariantChange(idx, "available", e.target.checked)
                            }
                          />
                          <span>{v.available ? "En stock" : "Sin stock"}</span>
                        </label>
                        <span className="tabular-nums">
                          {previewPerKg ? previewPerKg : "Sin $/kg"}
                        </span>
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveVariantRow(idx)}
                            className="text-xs text-[#9E2A2B] font-semibold hover:underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="btn-primary w-full py-2.5 text-sm cursor-pointer"
              >
                {saving
                  ? "Guardando..."
                  : editingProductId
                  ? "Guardar cambios"
                  : "Guardar producto"}
              </button>
            </form>
          </section>

          {/* Right Column: 1. Quick-Edit Inventory Card + 2. Separate Brand Promotion Card Below */}
          <div className="lg:col-span-7 space-y-6">
            <section
              aria-labelledby="inventory-heading"
              className="bg-[#FCFBF8] border border-[#D8D0C1] rounded-[14px] p-5"
            >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b-2 border-[#9F195B]/25">
              <h2
                id="inventory-heading"
                className="font-display text-lg font-bold text-[#26211D]"
              >
                Edición Rápida de Precios y Stock ({filteredInventory.length} de{" "}
                {products.length})
              </h2>
              <span className="text-xs text-[#635A52]">
                Cambiá precios o stock directo en cada fila
              </span>
            </div>

            {/* Admin Inventory Search, Product Type (Category) Filter & Brand Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 my-2.5">
              <div className="sm:col-span-5">
                <label htmlFor="inv-search" className="sr-only">
                  Buscar en inventario
                </label>
                <input
                  id="inv-search"
                  type="search"
                  value={inventorySearch}
                  onChange={(e) => {
                    setInventorySearch(e.target.value);
                    setInventoryPage(1);
                  }}
                  placeholder="Buscar producto en inventario..."
                  className="w-full bg-[#F6F2E8] text-base sm:text-xs text-[#26211D] px-2.5 py-1.5 rounded-[6px] border border-[#B8B0A2]"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="inv-category" className="sr-only">
                  Filtrar inventario por tipo de producto (categoría)
                </label>
                <select
                  id="inv-category"
                  value={inventoryCategoryFilter}
                  onChange={(e) => {
                    setInventoryCategoryFilter(e.target.value);
                    setInventoryPage(1);
                  }}
                  className="w-full bg-[#F6F2E8] text-xs font-semibold text-[#26211D] px-2.5 py-1.5 rounded-[6px] border border-[#B8B0A2]"
                >
                  <option value="Todas">Todos los tipos ({products.length})</option>
                  {categories.map((cat) => {
                    const cnt = products.filter((p) => p.category === cat).length;
                    return (
                      <option key={cat} value={cat}>
                        {cat} ({cnt})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="inv-brand" className="sr-only">
                  Filtrar inventario por marca
                </label>
                <select
                  id="inv-brand"
                  value={inventoryBrandFilter}
                  onChange={(e) => {
                    setInventoryBrandFilter(e.target.value);
                    setInventoryPage(1);
                  }}
                  className="w-full bg-[#F6F2E8] text-xs font-semibold text-[#26211D] px-2.5 py-1.5 rounded-[6px] border border-[#B8B0A2]"
                >
                  <option value="Todas">Todas las marcas</option>
                  {allBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Product Type Filter Pills inside Inventory */}
            <div className="flex flex-wrap items-center gap-1.5 pb-3 mb-2 border-b border-[#D8D0C1]">
              {(["Todas", ...categories] as const).map((cat) => {
                const active = inventoryCategoryFilter === cat;
                const cnt =
                  cat === "Todas"
                    ? products.length
                    : products.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setInventoryCategoryFilter(cat);
                      setInventoryPage(1);
                    }}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded text-xs border cursor-pointer transition-colors ${
                      active
                        ? "bg-[#9F195B] text-[#FCFBF8] border-[#7A1145] font-bold"
                        : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold hover:border-[#9F195B]"
                    }`}
                  >
                    {cat === "Todas" ? "Todos" : cat}{" "}
                    <span className="tabular-nums opacity-85">({cnt})</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Back-Office Product Rows (No decorative thumbnails, dense inline variants) */}
            <ul className="divide-y divide-[#D8D0C1]">
              {paginatedInventory.map((product) => {
                const isBeingEdited = editingProductId === product.id;
                return (
                  <li
                    key={product.id}
                    className={`py-3.5 space-y-2.5 ${
                      isBeingEdited ? "bg-[#FFF6D6]/60 -mx-2 px-2 rounded-[6px]" : ""
                    }`}
                  >
                    {/* Line 1: Compact Title + Inline Metadata + Quick BestSeller/Promo & Edit/Delete */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <h3 className="font-display text-sm font-bold text-[#26211D]">
                          {product.name}
                        </h3>
                        <span className="text-xs font-semibold text-[#635A52]">
                          {product.brand} ·{" "}
                          <span className="text-[#285854]">{product.category}</span> ·{" "}
                          {product.animal}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleBestSeller(product)}
                          aria-pressed={Boolean(product.isBestSeller)}
                          title='Activar o quitar pestaña "Más Vendido"'
                          className={`px-2 py-1 rounded border text-xs font-bold cursor-pointer transition-colors ${
                            product.isBestSeller
                              ? "bg-[#9F195B] text-[#FCFBF8] border-[#7A1145]"
                              : "bg-[#F6F2E8] text-[#635A52] border-[#B8B0A2] hover:border-[#9F195B]"
                          }`}
                        >
                          Más vendido
                        </button>

                        <select
                          aria-label={`Descuento promocional para ${product.name}`}
                          value={String(product.discountPercent ?? 0)}
                          onChange={(e) =>
                            handleQuickSetDiscount(product, Number(e.target.value))
                          }
                          className={`px-1.5 py-1 rounded border text-xs font-bold tabular-nums cursor-pointer ${
                            (product.discountPercent ?? 0) > 0
                              ? "bg-[#E4EFEF] text-[#285854] border-[#528E88]"
                              : "bg-[#F6F2E8] text-[#635A52] border-[#B8B0A2]"
                          }`}
                        >
                          {PROMO_PRESETS.map((pct) => (
                            <option key={pct} value={String(pct)}>
                              {pct === 0 ? "Sin promo" : `-${pct}% OFF`}
                            </option>
                          ))}
                          {product.discountPercent &&
                            !PROMO_PRESETS.includes(
                              product.discountPercent as (typeof PROMO_PRESETS)[number]
                            ) && (
                              <option value={String(product.discountPercent)}>
                                -{product.discountPercent}% OFF
                              </option>
                            )}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleLoadProductIntoEditor(product)}
                          className="px-2 py-1 rounded border border-[#B8B0A2] bg-[#F6F2E8] text-xs font-bold text-[#26211D] hover:border-[#9F195B] cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          aria-label={`Eliminar ${product.name}`}
                          className="px-2 py-1 rounded border border-[#9E2A2B]/40 text-xs font-bold text-[#9E2A2B] hover:bg-[#F3E6EC] cursor-pointer"
                        >
                          Borrar
                        </button>
                      </div>
                    </div>

                    {/* Line 2: Compact Horizontal Strip of Variants (Weight + Inline $ Input + Stock Toggle) */}
                    <div className="flex flex-wrap items-center gap-2">
                      {product.variants.map((v) => {
                        const key = `${product.id}::${v.id}`;
                        const currentDraft =
                          inlinePrices[key] !== undefined
                            ? inlinePrices[key]!
                            : String(v.priceArs);
                        const isDirty =
                          inlinePrices[key] !== undefined &&
                          Number(inlinePrices[key]) !== v.priceArs;

                        return (
                          <div
                            key={v.id}
                            className={`px-2 py-1 rounded border inline-flex items-center gap-1.5 text-xs ${
                              v.available
                                ? "bg-[#F6F2E8] border-[#D8D0C1]"
                                : "bg-[#F3E6EC]/50 border-[#9E2A2B]/30"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleVariantStock(product, v.id)
                              }
                              title={
                                v.available
                                  ? "En stock (clic para marcar sin stock)"
                                  : "Sin stock (clic para activar stock)"
                              }
                              className={`px-1.5 py-0.2 rounded text-xs font-bold border cursor-pointer ${
                                v.available
                                  ? "bg-[#E4EFEF] text-[#285854] border-[#528E88]"
                                  : "bg-[#F3E6EC] text-[#9E2A2B] border-[#9E2A2B]"
                              }`}
                            >
                              {v.available ? "Stock" : "Agotado"}
                            </button>

                            <strong className="text-[#26211D] tabular-nums">
                              {v.weightLabel}
                            </strong>

                            <span className="text-[#635A52] font-bold">$</span>
                            <input
                              type="number"
                              min="0"
                              step="50"
                              aria-label={`Precio de ${product.name} ${v.weightLabel}`}
                              value={currentDraft}
                              onChange={(e) =>
                                setInlinePrices((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }))
                              }
                              className="w-20 bg-[#FCFBF8] text-xs font-bold tabular-nums text-[#26211D] px-1.5 py-0.5 rounded border border-[#B8B0A2]"
                            />
                            {isDirty && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSaveInlineVariantPrice(product, v.id)
                                }
                                className="btn-primary px-1.5 py-0.5 text-xs cursor-pointer"
                              >
                                OK
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Pagination Footer Bar */}
            {totalPages > 1 && (
              <nav
                aria-label="Paginación de inventario"
                className="pt-3 mt-2 border-t border-[#D8D0C1] flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="text-[#635A52] font-semibold tabular-nums">
                  Mostrando {(safeCurrentPage - 1) * ADMIN_PAGE_SIZE + 1}–
                  {Math.min(
                    safeCurrentPage * ADMIN_PAGE_SIZE,
                    filteredInventory.length
                  )}{" "}
                  de {filteredInventory.length} productos (Página {safeCurrentPage}{" "}
                  de {totalPages})
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeCurrentPage <= 1}
                    onClick={() =>
                      setInventoryPage((p) => Math.max(1, p - 1))
                    }
                    className="px-2.5 py-1 rounded border border-[#B8B0A2] bg-[#F6F2E8] font-bold text-[#26211D] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    ← Anterior
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (pageNum) => {
                      const active = pageNum === safeCurrentPage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          aria-current={active ? "page" : undefined}
                          onClick={() => setInventoryPage(pageNum)}
                          className={`px-2.5 py-1 rounded border tabular-nums cursor-pointer ${
                            active
                              ? "bg-[#9F195B] text-[#FCFBF8] border-[#7A1145] font-bold"
                              : "bg-[#F6F2E8] text-[#26211D] border-[#B8B0A2] font-semibold"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                  )}

                  <button
                    type="button"
                    disabled={safeCurrentPage >= totalPages}
                    onClick={() =>
                      setInventoryPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="px-2.5 py-1 rounded border border-[#B8B0A2] bg-[#F6F2E8] font-bold text-[#26211D] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Siguiente →
                  </button>
                </div>
              </nav>
            )}
            </section>

            {/* Separate Brand Promotion Component directly below Edición Rápida de Precios y Stock */}
            <BrandPromotionCard
              products={products}
              allBrands={allBrands}
              isDemoMode={isDemoMode}
              onProductsUpdated={(next) => setProducts(next)}
              onError={(msg) => setErrorMessage(msg)}
            />
          </div>
        </div>

        {/* Confirmed Orders Log Section */}
        <OrdersLogCard
          orders={orders}
          isDemoMode={isDemoMode}
          onOrdersUpdated={(next) => setOrders(next)}
          onError={(msg) => setErrorMessage(msg)}
        />
      </main>
    </div>
  );
}
