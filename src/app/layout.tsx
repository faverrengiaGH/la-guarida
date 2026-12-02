import type { Metadata, Viewport } from "next";
import { Zen_Maru_Gothic, Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/config/site";

export const viewport: Viewport = {
  themeColor: "#F6F2E8",
  width: "device-width",
  initialScale: 1,
};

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
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: `${SITE_CONFIG.businessName} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.businessName} Santa Fe`,
  },
  description:
    "Delivery y envíos a domicilio de alimento balanceado para perros y gatos en Santa Fe Capital (Av. Rivadavia 2850). Royal Canin, Pro Plan, Excellent, dietas especiales (renal, urinario, senior), piedritas sanitarias y accesorios. Armá tu pedido online por WhatsApp sin crear cuenta.",
  applicationName: SITE_CONFIG.businessName,
  alternates: {
    canonical: "/",
  },
  keywords: [
    "Pet Shop Santa Fe",
    "Pet Shop Santa Fe Capital",
    "Delivery de alimento para perros Santa Fe",
    "Delivery de alimento para gatos Santa Fe",
    "Delivery de alimento para mascotas Santa Fe",
    "Envíos de alimento balanceado Santa Fe Capital",
    "Tienda de mascotas Santa Fe",
    "Alimento balanceado Santa Fe",
    "Alimento renal urinario perros gatos Santa Fe",
    "Piedritas sanitarias gatos Santa Fe",
    "La Guarida Santa Fe",
    "La Guarida Av. Rivadavia 2850",
  ],
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: SITE_CONFIG.siteUrl,
    siteName: `${SITE_CONFIG.businessName} — Pet Shop Santa Fe`,
    title: `${SITE_CONFIG.businessName} — Delivery de Alimento para Mascotas en Santa Fe Capital`,
    description:
      "Alimento balanceado para perros y gatos en bolsas de 1 a 20 kg, dietas veterinarias, piedritas sanitarias y accesorios con envío a domicilio en Santa Fe Capital o retiro en Av. Rivadavia 2850.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.businessName} — Delivery de Alimento para Mascotas en Santa Fe`,
    description:
      "Pedí alimento balanceado, piedritas y accesorios para tu perro o gato por WhatsApp con envío a domicilio en Santa Fe Capital.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  other: {
    "geo.region": "AR-S",
    "geo.placename": "Santa Fe de la Vera Cruz, Santa Fe, Argentina",
    "geo.position": `${SITE_CONFIG.geo.latitude};${SITE_CONFIG.geo.longitude}`,
    ICBM: `${SITE_CONFIG.geo.latitude}, ${SITE_CONFIG.geo.longitude}`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR" className={`${zenMaruGothic.variable} ${notoSansJp.variable}`}>
      <body>
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>
        {children}
      </body>
    </html>
  );
}
