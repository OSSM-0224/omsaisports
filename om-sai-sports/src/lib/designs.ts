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

let manifestPromise: Promise<JerseyDesign[]> | null = null;

/** Loads the design manifest once. Adding a design only needs a manifest entry. */
export function getDesigns(): Promise<JerseyDesign[]> {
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
