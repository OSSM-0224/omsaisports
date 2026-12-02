export type Theme = "light" | "dark";

export type ThemeOrigin = { x: number; y: number };

export type StitchTechnique = "seams" | "patchwork" | "zipper" | "hoop";

export const STITCH_TECHNIQUES: StitchTechnique[] = [
  "seams",
  "patchwork",
  "zipper",
  "hoop",
];

export const STITCH_LABELS: Record<StitchTechnique, string> = {
  seams: "Sew and pull",
  patchwork: "Pop and stitch",
  zipper: "Tug and open",
  hoop: "Stretch and burst",
};

export const THEME_STORAGE_KEY = "oss-theme";

/** Keep these in sync with the `--bg` / `--ink` / `--accent` tokens in topstitch.css. */
export const THEME_PALETTE: Record<
  Theme,
  { bg: string; ink: string; accent: string }
> = {
  dark: { bg: "#0C0C0D", ink: "#F7F1E9", accent: "#FF5A00" },
  light: { bg: "#F2ECE2", ink: "#16120F", accent: "#E14B00" },
};

export type ThemeTransitionRequest = {
  from: Theme;
  to: Theme;
  technique: StitchTechnique;
  origin: ThemeOrigin;
  /** Background of the outgoing theme, used for the covering cloth. */
  fromBg: string;
  /** Accent of the outgoing theme, used for the stitching line. */
  accent: string;
  /** Flips the CSS tokens. Called while the screen is covered. */
  apply: () => void;
};

type ThemeTransitionRunner = (request: ThemeTransitionRequest) => boolean;

let activeRunner: ThemeTransitionRunner | null = null;

export function registerThemeTransition(runner: ThemeTransitionRunner | null) {
  activeRunner = runner;
  return () => {
    if (activeRunner === runner) activeRunner = null;
  };
}

/** Runs the Topstitch transition when the overlay is mounted, otherwise flips instantly. */
export function runThemeTransition(request: ThemeTransitionRequest) {
  if (activeRunner) return activeRunner(request);
  request.apply();
  return true;
}
