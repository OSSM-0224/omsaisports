import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { JerseyDesign } from "./designs";

/** Reads the static design manifest at build/request time for SSR + SEO. */
export async function getDesignManifest(): Promise<JerseyDesign[]> {
  try {
    const file = path.join(process.cwd(), "public", "designs", "manifest.json");
    const raw = await readFile(file, "utf8");
    const data = JSON.parse(raw) as { designs?: JerseyDesign[] };
    return Array.isArray(data.designs) ? data.designs : [];
  } catch {
    return [];
  }
}
