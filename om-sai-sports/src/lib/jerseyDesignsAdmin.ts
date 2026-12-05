import { supabase } from "./supabase";
import type { JerseyDesign } from "./designs";

export type JerseyDesignInput = {
  id: string;
  title: string;
  category: string;
  tag?: string;
  thumb: string;
  image: string;
  accent?: string;
  sleeveColor?: string;
  collarColor?: string;
  silhouette?: "athletic" | "oversized" | "polo";
  madeFor?: string;
  seasonYear?: string;
  jerseyNumber?: string;
  colors?: string[];
  specs?: string[];
  isNew?: boolean;
};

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
  silhouette: string | null;
  made_for: string | null;
  season_year: string | null;
  jersey_number: string | null;
  colors: string[] | null;
  specs: string[] | null;
  is_new: boolean | null;
  created_at: string;
};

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
    silhouette: (row.silhouette as JerseyDesign["silhouette"]) || undefined,
    madeFor: row.made_for || undefined,
    seasonYear: row.season_year || undefined,
    jerseyNumber: row.jersey_number || undefined,
    colors: row.colors && row.colors.length ? row.colors : undefined,
    specs: row.specs && row.specs.length ? row.specs : undefined,
    isNew: row.is_new ?? undefined,
  };
}

export async function getJerseyDesignsFromDb(): Promise<JerseyDesign[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("jersey_designs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message || "Supabase request failed.");
  return ((data as JerseyDesignRow[] | null) ?? []).map(mapRow);
}

export async function saveJerseyDesign(input: JerseyDesignInput): Promise<void> {
  if (!supabase) throw new Error("Connect Supabase before saving.");
  const { data: sessionData } = await supabase.auth.getSession();
  const email = sessionData.session?.user?.email;
  if (!email) {
    throw new Error("Admin session missing. Please sign out and sign in again.");
  }

  const { error } = await supabase.from("jersey_designs").upsert(
    {
      design_id: input.id,
      title: input.title,
      category: input.category,
      tag: input.tag ?? "Jersey Design",
      thumb_url: input.thumb,
      image_url: input.image,
      accent: input.accent ?? null,
      sleeve_color: input.sleeveColor ?? null,
      collar_color: input.collarColor ?? null,
      silhouette: input.silhouette ?? "athletic",
      made_for: input.madeFor ?? "",
      season_year: input.seasonYear ?? "2026",
      jersey_number: input.jerseyNumber ?? "",
      colors: input.colors ?? [],
      specs: input.specs ?? [],
      is_new: input.isNew ?? false,
    },
    { onConflict: "design_id" },
  );
  if (error) throw new Error(error.message || "Supabase request failed.");
}

export async function deleteJerseyDesign(id: string): Promise<void> {
  if (!supabase) throw new Error("Connect Supabase before deleting.");
  const { error } = await supabase.from("jersey_designs").delete().eq("design_id", id);
  if (error) throw new Error(error.message || "Supabase request failed.");
}
