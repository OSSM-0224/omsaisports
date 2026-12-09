"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  STITCH_TECHNIQUES,
  THEME_PALETTE,
  THEME_STORAGE_KEY,
  runThemeTransition,
  type StitchTechnique,
  type Theme,
  type ThemeOrigin,
} from "./theme";

type ToggleOptions = {
  /** Skip the full-page stitch when the surface needs a quiet local swap. */
  instant?: boolean;
};

type ThemeContextValue = {
  theme: Theme;
  technique: StitchTechnique;
  toggleTheme: (origin?: ThemeOrigin, options?: ToggleOptions) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const fromDom = document.documentElement.dataset.theme;
  if (fromDom === "light" || fromDom === "dark") return fromDom;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* storage can be unavailable in private mode */
  }
  return "dark";
}

function readToken(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Start with the server-safe default; the init script in the root layout
  // applies the stored theme to <html> before paint, and this effect syncs
  // React state to it after hydration.
  const [theme, setTheme] = useState<Theme>("dark");
  const [technique, setTechnique] = useState<StitchTechnique>(
    STITCH_TECHNIQUES[0],
  );
  const themeRef = useRef(theme);
  const techniqueIndex = useRef(0);

  const applyTheme = useCallback((next: Theme) => {
    themeRef.current = next;
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    meta?.setAttribute(
      "content",
      next === "dark" ? THEME_PALETTE.dark.bg : THEME_PALETTE.light.bg,
    );
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* storage can be unavailable in private mode */
    }
    setTheme(next);
  }, []);

  useEffect(() => {
    applyTheme(readInitialTheme());
  }, [applyTheme]);

  const toggleTheme = useCallback(
    (origin?: ThemeOrigin, options?: ToggleOptions) => {
      const from = themeRef.current;
      const to: Theme = from === "dark" ? "light" : "dark";

      if (options?.instant) {
        applyTheme(to);
        return;
      }

      const nextTechnique =
        STITCH_TECHNIQUES[techniqueIndex.current % STITCH_TECHNIQUES.length];

      const point =
        origin ??
        (typeof window === "undefined"
          ? { x: 0, y: 0 }
          : { x: window.innerWidth / 2, y: window.innerHeight / 2 });

      const started = runThemeTransition({
        from,
        to,
        technique: nextTechnique,
        origin: point,
        fromBg: readToken("--bg", THEME_PALETTE[from].bg),
        accent: readToken("--accent", THEME_PALETTE[from].accent),
        apply: () => applyTheme(to),
      });

      // Only consume a technique if the transition actually started, so
      // fast clicks during an animation don't skip one.
      if (started) {
        techniqueIndex.current += 1;
        setTechnique(nextTechnique);
      }
    },
    [applyTheme],
  );

  const value = useMemo(
    () => ({ theme, technique, toggleTheme }),
    [theme, technique, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside a ThemeProvider");
  }
  return context;
}
