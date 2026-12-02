import React from "react";
import { SITE_CONFIG } from "@/config/site";
import { isServerAdminAuthenticated } from "@/lib/admin-auth";
import { getOrdersFromDb, getStorefrontCatalogData } from "@/lib/db";
import { AdminLoginGate, AdminDashboard } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const isAuthenticated = await isServerAdminAuthenticated();
  const isDemoMode = SITE_CONFIG.isDemoMode;

  // Server-side Authentication Gate:
  // If the visitor does not have a valid HMAC-signed HttpOnly session cookie,
  // the AdminDashboard and inventory mutation UI are never rendered or sent to the client.
  if (!isAuthenticated) {
    return <AdminLoginGate isDemoMode={isDemoMode} />;
  }

  const [{ products, categories, showPrices }, orders] = await Promise.all([
    getStorefrontCatalogData(),
    getOrdersFromDb(),
  ]);

  return (
    <AdminDashboard
      initialProducts={products}
      initialCategories={categories}
      initialShowPrices={showPrices}
      initialOrders={orders}
      isDemoMode={isDemoMode}
    />
  );
}
