export const DEFAULT_COLLAR_COLOR = "#ff5a24";

export type ShowcaseColors = {
  collarColor: string;
  placketColor: string;
};

const HEX_COLOR = /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i;

let colorsPromise: Promise<ShowcaseColors> | null = null;

function readColor(value: unknown, fallback: string) {
  const candidate = typeof value === "string" ? value.trim() : "";
  return HEX_COLOR.test(candidate) ? candidate : fallback;
}

/**
 * Edit public/designs/settings.json to change the collar/placket colour.
 * The same values drive the 3D materials and the swatches in the showcase UI.
 * `placketColor` falls back to `collarColor`, so existing settings keep working.
 */
export function getShowcaseColors(): Promise<ShowcaseColors> {
  if (!colorsPromise) {
    colorsPromise = fetch("/designs/settings.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Settings failed: ${response.status}`);
        return response.json() as Promise<{
          collarColor?: unknown;
          placketColor?: unknown;
        }>;
      })
      .then((data) => {
        const collarColor = readColor(data.collarColor, DEFAULT_COLLAR_COLOR);
        return {
          collarColor,
          placketColor: readColor(data.placketColor, collarColor),
        };
      })
      .catch(() => ({
        collarColor: DEFAULT_COLLAR_COLOR,
        placketColor: DEFAULT_COLLAR_COLOR,
      }));
  }
  return colorsPromise;
}
