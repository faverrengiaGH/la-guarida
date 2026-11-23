import type { Metadata } from "next";
import { Zen_Maru_Gothic, Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/config/site";

const zenMaruGothic = Zen_Maru_Gothic({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${SITE_CONFIG.businessName} — ${SITE_CONFIG.tagline}`,
  description:
    "Catálogo online de alimentos para perros y gatos, dietas especiales (renal, urinario, senior), piedritas sanitarias, juguetes y accesorios en Santa Fe Capital. Armá tu pedido por WhatsApp sin crear cuenta.",
  keywords: [
    "Pet Shop Santa Fe",
    "Pet Shop Santa Fe Capital",
    "Delivery de alimento para perros Santa Fe",
    "Tienda de mascotas Santa Fe",
    "Alimento para gatos Santa Fe",
    "Alimento para perros Santa Fe",
    "La Guarida Santa Fe",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR" className={`${zenMaruGothic.variable} ${notoSansJp.variable}`}>
      <body>{children}</body>
    </html>
  );
}
