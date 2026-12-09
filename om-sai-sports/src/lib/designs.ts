import { supabase } from "./supabase";

export interface JerseyDesign {
  id: string;
  title: string;
  category: string;
  tag?: string;
  thumb: string;
  image?: string;
  accent?: string;
  sleeveColor?: string;
  collarColor?: string;
  placketColor?: string;
  model?: "collar" | "round";
  silhouette?: "athletic" | "oversized" | "polo";
  madeFor?: string;
  seasonYear?: string;
  jerseyNumber?: string;
  colors?: string[];
  specs?: string[];
  isNew?: boolean;
}

interface DesignManifest {
  designs: JerseyDesign[];
}

type JerseyDesignRow = {
  design_id: string;
  title: string;
  category: string | null;
  tag: string | null;
  thumb_url: string | null;
  image_url: string | null;
  accent: string | null;
  sleeve_color: string | null;
  collar_color: string | null;
  placket_color: string | null;
  model_key: string | null;
  silhouette: string | null;
  made_for: string | null;
  season_year: string | null;
  jersey_number: string | null;
  colors: string[] | null;
  specs: string[] | null;
  is_new: boolean | null;
  created_at: string;
};

let manifestPromise: Promise<JerseyDesign[]> | null = null;

function readModel(row: JerseyDesignRow): JerseyDesign["model"] {
  if (row.model_key === "round" || row.model_key === "collar") return row.model_key;
  const token = (row.specs || []).find((s) => s.startsWith("__model:"));
  if (token === "__model:round") return "round";
  if (token === "__model:collar") return "collar";
  return undefined;
}

function cleanSpecs(specs: string[] | null): string[] | undefined {
  const list = (specs || []).filter((s) => !s.startsWith("__model:"));
  return list.length ? list : undefined;
}

function mapRow(row: JerseyDesignRow): JerseyDesign {
  return {
    id: row.design_id,
    title: row.title,
    category: row.category || "sports",
    tag: row.tag || undefined,
    thumb: row.thumb_url || row.image_url || "",
    image: row.image_url || row.thumb_url || undefined,
    accent: row.accent || undefined,
    sleeveColor: row.sleeve_color || undefined,
    collarColor: row.collar_color || undefined,
    placketColor: row.placket_color || undefined,
    model: readModel(row),
    silhouette: (row.silhouette as JerseyDesign["silhouette"]) || undefined,
    madeFor: row.made_for || undefined,
    seasonYear: row.season_year || undefined,
    jerseyNumber: row.jersey_number || undefined,
    colors: row.colors && row.colors.length ? row.colors : undefined,
    specs: cleanSpecs(row.specs),
    isNew: row.is_new ?? undefined,
  };
}

async function getManifestDesigns(): Promise<JerseyDesign[]> {
  if (!manifestPromise) {
    manifestPromise = fetch("/designs/manifest.json", { cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`Design manifest failed: ${response.status}`);
        return response.json() as Promise<DesignManifest>;
      })
      .then((data) => (Array.isArray(data.designs) ? data.designs : []))
      .catch((error: unknown) => {
        manifestPromise = null;
        throw error;
      });
  }
  return manifestPromise;
}

/** Loads jersey designs. Prefers Supabase when configured; falls back to manifest.json. */
export async function getDesigns(): Promise<JerseyDesign[]> {
  const manifest = await getManifestDesigns().catch(() => [] as JerseyDesign[]);
  if (!supabase) return manifest;

  const { data, error } = await supabase
    .from("jersey_designs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[jersey_designs] Public read failed, falling back to manifest:", error.message);
    return manifest;
  }

  if (!data?.length) {
    console.warn("[jersey_designs] Public read returned no rows, falling back to manifest.");
    return manifest;
  }

  const fromDb = (data as JerseyDesignRow[]).map(mapRow);
  const seen = new Set(fromDb.map((d) => d.id));
  const merged = [...fromDb, ...manifest.filter((d) => !seen.has(d.id))];
  console.info(`[jersey_designs] Loaded ${fromDb.length} DB designs (merged total ${merged.length}).`);
  return merged.length ? merged : manifest;
}
