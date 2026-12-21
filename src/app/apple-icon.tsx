import { ImageResponse } from "next/og";
import { BRAND_COLORS } from "@/lib/brand/site";
import { loadFraunces } from "@/lib/brand/fonts";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const fraunces = await loadFraunces();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BRAND_COLORS.paper,
          borderRadius: 40,
          border: `8px solid ${BRAND_COLORS.coral}`,
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: "Fraunces",
            fontSize: 120,
            fontWeight: 600,
            color: BRAND_COLORS.coral,
            lineHeight: 1,
            letterSpacing: "-0.06em",
            marginTop: -6,
          }}
        >
          G
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Fraunces", data: fraunces, style: "normal", weight: 600 }],
    },
  );
}
