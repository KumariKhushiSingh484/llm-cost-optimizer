
import { ImageResponse } from "next/og";
import { adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const alt = "SpendLens AI Cost Optimization Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

type ImageProps = {
  params: Promise<{ id: string }>;
};

export default async function OpenGraphImage({
  params,
}: ImageProps) {
  const { id } = await params;

  let monthlySavings = 0;
  let annualSavings = 0;

  if (/^[a-zA-Z0-9]{20}$/.test(id)) {
    try {
      const snapshot = await adminDb
        .collection("publicReports")
        .doc(id)
        .get();

      if (snapshot.exists) {
        const data = snapshot.data();
        monthlySavings = Number(data?.monthlySavings) || 0;
        annualSavings = Number(data?.annualSavings) || 0;
      }
    } catch (error) {
      console.error("OG image report lookup failed:", error);
    }
  }

  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "75px",
          backgroundColor: "#020617",
          color: "white",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            fontSize: 30,
            color: "#60a5fa",
            fontWeight: 700,
            letterSpacing: 5,
          }}
        >
          SPENDLENS
        </div>

        <div
          style={{
            marginTop: 35,
            fontSize: 58,
            fontWeight: 700,
          }}
        >
          AI Cost Optimization
        </div>

        <div
          style={{
            marginTop: 18,
            fontSize: 27,
            color: "#94a3b8",
          }}
        >
          Discover your potential AI infrastructure savings.
        </div>

        <div
          style={{
            display: "flex",
            gap: 70,
            marginTop: 65,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 23, color: "#94a3b8" }}>
              Estimated monthly savings
            </div>
            <div
              style={{
                marginTop: 12,
                fontSize: 55,
                fontWeight: 700,
                color: "#4ade80",
              }}
            >
              {money(monthlySavings)}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 23, color: "#94a3b8" }}>
              Estimated annual savings
            </div>
            <div
              style={{
                marginTop: 12,
                fontSize: 55,
                fontWeight: 700,
                color: "#4ade80",
              }}
            >
              {money(annualSavings)}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 55,
            fontSize: 21,
            color: "#64748b",
          }}
        >
          AI cost analysis - SpendLens by Meterline
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
