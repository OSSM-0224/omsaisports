import { ImageResponse } from "next/og";
import { getDesignManifest } from "@/lib/designManifest";
import { supabase } from "@/lib/supabase";
import { SITE_URL } from "@/lib/seo";

export const runtime = "nodejs";

type DesignMeta = {
  id: string;
  title: string;
  image: string;
  category?: string;
  madeFor?: string;
  jerseyNumber?: string;
};

async function getDesign(id: string): Promise<DesignMeta | null> {
  const manifest = await getDesignManifest();
  const fromManifest = manifest.find((item) => item.id === id);
  if (fromManifest) {
    return {
      id: fromManifest.id,
      title: fromManifest.title,
      image: fromManifest.image || fromManifest.thumb,
      category: fromManifest.category,
      madeFor: fromManifest.madeFor,
      jerseyNumber: fromManifest.jerseyNumber,
    };
  }

  if (!supabase) return null;
  const { data } = await supabase
    .from("jersey_designs")
    .select(
      "design_id,title,image_url,thumb_url,category,made_for,jersey_number",
    )
    .eq("design_id", id)
    .maybeSingle();
  if (!data) return null;

  return {
    id: data.design_id as string,
    title: (data.title as string) || "Jersey Design",
    image: (data.image_url as string) || (data.thumb_url as string) || "",
    category: (data.category as string) || undefined,
    madeFor: (data.made_for as string) || undefined,
    jerseyNumber: (data.jersey_number as string) || undefined,
  };
}

function toAbsolute(src: string, base: string) {
  if (!src) return `${base}/hero-poster.svg`;
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  return `${base}${src.startsWith("/") ? src : `/${src}`}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const base = url.origin || SITE_URL;

  const design = id ? await getDesign(id) : null;
  const title = design?.title || "Jersey Archive";
  const subtitle = design?.madeFor
    ? `Made for ${design.madeFor}`
    : "Custom Jersey Design";
  const image = toAbsolute(
    design?.image || "/HeroSectionbackgrounImage.webp",
    base,
  );
  const number = design?.jerseyNumber || "OSS";

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        position: "relative",
        background: "#0b0a09",
        color: "#f4efe6",
        fontFamily: "Arial, sans-serif",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 20% 20%, rgba(255,90,0,0.28), transparent 35%), radial-gradient(circle at 80% 30%, rgba(244,239,230,0.10), transparent 30%), linear-gradient(135deg, #0b0a09 0%, #171311 55%, #0b0a09 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          right: "-40px",
          top: "-20px",
          fontSize: "320px",
          lineHeight: 1,
          fontWeight: 900,
          color: "rgba(244,239,230,0.05)",
          letterSpacing: "-10px",
          display: "flex",
        }}
      >
        {number}
      </div>

      <div
        style={{
          display: "flex",
          width: "100%",
          padding: "56px 64px",
          justifyContent: "space-between",
          alignItems: "center",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "560px",
            gap: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                background: "#ff5a00",
                display: "flex",
              }}
            />
            <div
              style={{
                fontSize: "24px",
                letterSpacing: "4px",
                color: "#ff8a4c",
                fontWeight: 700,
              }}
            >
              OM SAI SPORTS
            </div>
          </div>

          <div
            style={{
              fontSize: "22px",
              letterSpacing: "3px",
              color: "rgba(244,239,230,0.62)",
              textTransform: "uppercase",
            }}
          >
            {subtitle}
          </div>

          <div
            style={{
              fontSize: "72px",
              lineHeight: 0.95,
              fontWeight: 900,
              letterSpacing: "-2px",
              maxWidth: "540px",
            }}
          >
            {title}
          </div>

          <div style={{ display: "flex", gap: "14px", marginTop: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "16px 24px",
                borderRadius: "999px",
                background: "#ff5a00",
                color: "#fff7f1",
                fontSize: "22px",
                fontWeight: 700,
                letterSpacing: "1px",
              }}
            >
              VIEW IN 3D
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "16px 24px",
                borderRadius: "999px",
                border: "1px solid rgba(244,239,230,0.2)",
                color: "rgba(244,239,230,0.82)",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              CUSTOM JERSEY
            </div>
          </div>

          <div
            style={{
              fontSize: "20px",
              color: "rgba(244,239,230,0.45)",
              marginTop: "18px",
            }}
          >
            omsaisports.vercel.app/designs?d={design?.id || "design"}
          </div>
        </div>

        <div
          style={{
            width: "430px",
            height: "520px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: "30px 20px 30px 20px",
              borderRadius: "32px",
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
              border: "1px solid rgba(244,239,230,0.12)",
              display: "flex",
            }}
          />
          <img
            src={image}
            alt={title}
            width="390"
            height="500"
            style={{
              objectFit: "contain",
              position: "relative",
              filter: "drop-shadow(0 24px 40px rgba(0,0,0,0.45))",
            }}
          />
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
    },
  );
}
