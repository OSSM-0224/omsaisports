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
  model?: "collar" | "round";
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

export type JerseyDesignsPage = {
  items: JerseyDesign[];
  total: number;
};

/** Fetch only the requested page so the admin library stays fast as the catalog grows. */
export async function getJerseyDesignsPage(page: number, pageSize: number): Promise<JerseyDesignsPage> {
  if (!supabase) return { items: [], total: 0 };
  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.max(1, Math.min(50, Math.floor(pageSize)));
  const from = (safePage - 1) * safeSize;
  const { data, count, error } = await supabase
    .from("jersey_designs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + safeSize - 1);
  if (error) throw new Error(error.message || "Supabase request failed.");
  return {
    items: ((data as JerseyDesignRow[] | null) ?? []).map(mapRow),
    total: count ?? 0,
  };
}

export async function saveJerseyDesign(input: JerseyDesignInput): Promise<void> {
  if (!supabase) throw new Error("Connect Supabase before saving.");
  const { data: sessionData } = await supabase.auth.getSession();
  const email = sessionData.session?.user?.email;
  if (!email) {
    throw new Error("Admin session missing. Please sign out and sign in again.");
  }

  const specs = (input.specs ?? []).filter((s) => !s.startsWith("__model:"));
  if (input.model) specs.push(`__model:${input.model}`);

  const payload: Record<string, unknown> = {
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
    specs,
    is_new: input.isNew ?? false,
  };

  if (input.model) {
    payload.model_key = input.model;
  }

  const { error } = await supabase.from("jersey_designs").upsert(payload, { onConflict: "design_id" });
  if (error) {
    // If the DB doesn't have model_key yet, retry without it (model is still persisted via specs token).
    if (payload.model_key && /model_key|column/i.test(error.message || "")) {
      delete payload.model_key;
      const retry = await supabase.from("jersey_designs").upsert(payload, { onConflict: "design_id" });
      if (retry.error) throw new Error(retry.error.message || "Supabase request failed.");
      return;
    }
    throw new Error(error.message || "Supabase request failed.");
  }
}

export async function deleteJerseyDesign(id: string): Promise<void> {
  if (!supabase) throw new Error("Connect Supabase before deleting.");
  const { error } = await supabase.from("jersey_designs").delete().eq("design_id", id);
  if (error) throw new Error(error.message || "Supabase request failed.");
}
