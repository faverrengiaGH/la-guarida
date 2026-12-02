import { ImageResponse } from "next/og";
import { SITE_CONFIG } from "@/config/site";

export const alt = `${SITE_CONFIG.businessName} — Delivery de Alimento para Mascotas en Santa Fe Capital`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F6F2E8",
          color: "#26211D",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top 3-Color Brand Ribbon */}
        <div style={{ display: "flex", width: "100%", height: "18px" }}>
          <div style={{ flex: 1, backgroundColor: "#9F195B" }} />
          <div style={{ flex: 1, backgroundColor: "#528E88" }} />
          <div style={{ flex: 1, backgroundColor: "#E6B84D" }} />
        </div>

        {/* Main Card Body */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            margin: "42px 56px",
            padding: "48px 56px",
            backgroundColor: "#FCFBF8",
            border: "3px solid #D8D0C1",
            borderRadius: "24px",
            flex: 1,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <span
                style={{
                  backgroundColor: "#9F195B",
                  color: "#FCFBF8",
                  fontSize: "26px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "10px",
                }}
              >
                {SITE_CONFIG.businessName}
              </span>
              <span
                style={{
                  backgroundColor: "#E4EFEF",
                  color: "#285854",
                  fontSize: "24px",
                  fontWeight: 700,
                  padding: "8px 18px",
                  borderRadius: "10px",
                }}
              >
                Santa Fe Capital · {SITE_CONFIG.streetAddress}
              </span>
            </div>

            <div
              style={{
                fontSize: "58px",
                fontWeight: 800,
                lineHeight: 1.15,
                color: "#26211D",
                marginTop: "10px",
              }}
            >
              Alimento y accesorios para tu mascota, pedidos por WhatsApp
            </div>

            <div
              style={{
                fontSize: "28px",
                lineHeight: 1.4,
                color: "#635A52",
              }}
            >
              Bolsas de 1 a 20 kg · Dietas renales y urinarias · Piedritas sanitarias · Envíos a domicilio en Santa Fe o retiro en local
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "24px",
              borderTop: "2px solid #D8D0C1",
            }}
          >
            <span
              style={{
                fontSize: "26px",
                fontWeight: 700,
                color: "#285854",
              }}
            >
              Tel: {SITE_CONFIG.phoneDisplay} · {SITE_CONFIG.addressDisplay}
            </span>
            <span
              style={{
                backgroundColor: "#FFE89E",
                color: "#26211D",
                border: "2px solid #9E770B",
                fontSize: "26px",
                fontWeight: 700,
                padding: "10px 24px",
                borderRadius: "10px",
              }}
            >
              Ver catálogo online
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
