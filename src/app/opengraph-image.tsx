import { ImageResponse } from "next/og";
import { BRAND_COLORS, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/brand/site";
import { loadFraunces, loadGeist } from "@/lib/brand/fonts";

export const alt = "Gutzo. Trust your gut.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const [fraunces, geist] = await Promise.all([loadFraunces(), loadGeist()]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: BRAND_COLORS.paper,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -80,
            width: 420,
            height: 420,
            borderRadius: 999,
            background: "rgba(239, 93, 58, 0.28)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -140,
            left: -100,
            width: 460,
            height: 460,
            borderRadius: 999,
            background: "rgba(47, 111, 78, 0.22)",
            display: "flex",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Fraunces",
              fontSize: 148,
              fontWeight: 600,
              color: BRAND_COLORS.ink,
              lineHeight: 0.85,
              letterSpacing: "-0.05em",
            }}
          >
            {SITE_NAME}
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Geist",
              fontSize: 42,
              fontWeight: 500,
              color: BRAND_COLORS.coral,
              letterSpacing: "-0.02em",
            }}
          >
            {SITE_TAGLINE}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
            maxWidth: 900,
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Geist",
              fontSize: 34,
              fontWeight: 500,
              color: "rgba(26, 23, 20, 0.78)",
              lineHeight: 1.35,
            }}
          >
            {SITE_DESCRIPTION}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: "Geist",
              fontSize: 28,
              fontWeight: 500,
              color: BRAND_COLORS.moss,
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                background: BRAND_COLORS.coral,
                display: "flex",
              }}
            />
            Three short quizzes a day
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Fraunces", data: fraunces, style: "normal", weight: 600 },
        { name: "Geist", data: geist, style: "normal", weight: 500 },
      ],
    },
  );
}
