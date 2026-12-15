import type { CSSProperties } from "react";

import { supabase } from "./supabase";

export type HeroMobileText = {
  /* Content — mobile variants are used below 700px. */
  headline: string;
  headlineMobile: string;
  subtext: string;
  subtextMobile: string;
  words: [string, string, string];
  mobileWords: [string, string, string];

  /* Bottom copy */
  titleSize: number;
  titleLineHeight: number;
  titleLetterSpacing: number;
  titleWeight: number;
  titleAlign: "left" | "center" | "right";
  subSize: number;
  subLineHeight: number;
  subLetterSpacing: number;
  subAlign: "left" | "center" | "right";
  copyGap: number;
  copyOffsetX: number;
  copyOffsetY: number;
  copyWidth: number;
  titleColor: string;
  subColor: string;

  /* Giant word behind the artwork */
  wordSize: number;
  wordMaxSize: number;
  wordOffsetY: number;
  wordLetterSpacing: number;
};

export const DEFAULT_HERO_MOBILE_TEXT: HeroMobileText = {
  headline: "We dress the team behind the victory.",
  headlineMobile: "We dress the team behind the victory.",
  subtext:
    "Custom jerseys for schools, colleges and clubs across Navi Mumbai, made since 2000.",
  subtextMobile:
    "Custom jerseys for schools, colleges and clubs across Navi Mumbai, made since 2000.",
  words: ["WEAR", "YOUR", "PRIDE"],
  mobileWords: ["WEAR", "YOUR", "PRIDE"],

  titleSize: 24,
  titleLineHeight: 1.05,
  titleLetterSpacing: -0.5,
  titleWeight: 800,
  titleAlign: "left",
  subSize: 14,
  subLineHeight: 1.55,
  subLetterSpacing: 0,
  subAlign: "left",
  copyGap: 8,
  copyOffsetX: 0,
  copyOffsetY: 0,
  copyWidth: 100,
  titleColor: "",
  subColor: "",

  wordSize: 17.5,
  wordMaxSize: 24,
  wordOffsetY: 0,
  wordLetterSpacing: 0.7,
};

const HEX_COLOR = /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i;
const ALIGNMENTS = ["left", "center", "right"] as const;

type NumericKey = {
  [K in keyof HeroMobileText]: HeroMobileText[K] extends number ? K : never;
}[keyof HeroMobileText];

const RANGES: Record<NumericKey, [min: number, max: number]> = {
  titleSize: [16, 44],
  titleLineHeight: [0.9, 1.8],
  titleLetterSpacing: [-3, 3],
  titleWeight: [400, 900],
  subSize: [10, 22],
  subLineHeight: [1.1, 2.2],
  subLetterSpacing: [-1, 2],
  copyGap: [0, 32],
  copyOffsetX: [-80, 80],
  copyOffsetY: [-80, 80],
  copyWidth: [50, 100],
  wordSize: [8, 28],
  wordMaxSize: [10, 40],
  wordOffsetY: [-120, 120],
  wordLetterSpacing: [-3, 3],
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function readNumber(
  value: unknown,
  key: NumericKey,
  fallback: number,
): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  const [min, max] = RANGES[key];
  return clamp(parsed, min, max);
}

function readText(value: unknown, fallback: string, max = 160): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, max);
  return trimmed || fallback;
}

function readColor(value: unknown): string {
  if (typeof value !== "string") return "";
  const candidate = value.trim();
  return HEX_COLOR.test(candidate) ? candidate : "";
}

function readAlign(value: unknown, fallback: HeroMobileText["titleAlign"]) {
  return ALIGNMENTS.includes(value as (typeof ALIGNMENTS)[number])
    ? (value as HeroMobileText["titleAlign"])
    : fallback;
}

function readWords(value: unknown, fallback: [string, string, string]) {
  if (!Array.isArray(value)) return fallback;
  return fallback.map((word, index) => {
    const raw = typeof value[index] === "string" ? value[index] : word;
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim().slice(0, 10);
    return cleaned || word;
  }) as [string, string, string];
}

/** Sanitizes whatever comes out of Supabase so only safe CSS values reach the DOM. */
export function normalizeHeroMobileText(value: unknown): HeroMobileText {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<HeroMobileText>;

  return {
    headline: readText(raw.headline, DEFAULT_HERO_MOBILE_TEXT.headline),
    headlineMobile: readText(
      raw.headlineMobile,
      DEFAULT_HERO_MOBILE_TEXT.headlineMobile,
    ),
    subtext: readText(raw.subtext, DEFAULT_HERO_MOBILE_TEXT.subtext, 240),
    subtextMobile: readText(
      raw.subtextMobile,
      DEFAULT_HERO_MOBILE_TEXT.subtextMobile,
      240,
    ),
    words: readWords(raw.words, DEFAULT_HERO_MOBILE_TEXT.words),
    mobileWords: readWords(
      raw.mobileWords,
      DEFAULT_HERO_MOBILE_TEXT.mobileWords,
    ),

    titleSize: readNumber(raw.titleSize, "titleSize", DEFAULT_HERO_MOBILE_TEXT.titleSize),
    titleLineHeight: readNumber(
      raw.titleLineHeight,
      "titleLineHeight",
      DEFAULT_HERO_MOBILE_TEXT.titleLineHeight,
    ),
    titleLetterSpacing: readNumber(
      raw.titleLetterSpacing,
      "titleLetterSpacing",
      DEFAULT_HERO_MOBILE_TEXT.titleLetterSpacing,
    ),
    titleWeight: readNumber(
      raw.titleWeight,
      "titleWeight",
      DEFAULT_HERO_MOBILE_TEXT.titleWeight,
    ),
    titleAlign: readAlign(raw.titleAlign, DEFAULT_HERO_MOBILE_TEXT.titleAlign),
    subSize: readNumber(raw.subSize, "subSize", DEFAULT_HERO_MOBILE_TEXT.subSize),
    subLineHeight: readNumber(
      raw.subLineHeight,
      "subLineHeight",
      DEFAULT_HERO_MOBILE_TEXT.subLineHeight,
    ),
    subLetterSpacing: readNumber(
      raw.subLetterSpacing,
      "subLetterSpacing",
      DEFAULT_HERO_MOBILE_TEXT.subLetterSpacing,
    ),
    subAlign: readAlign(raw.subAlign, DEFAULT_HERO_MOBILE_TEXT.subAlign),
    copyGap: readNumber(raw.copyGap, "copyGap", DEFAULT_HERO_MOBILE_TEXT.copyGap),
    copyOffsetX: readNumber(
      raw.copyOffsetX,
      "copyOffsetX",
      DEFAULT_HERO_MOBILE_TEXT.copyOffsetX,
    ),
    copyOffsetY: readNumber(
      raw.copyOffsetY,
      "copyOffsetY",
      DEFAULT_HERO_MOBILE_TEXT.copyOffsetY,
    ),
    copyWidth: readNumber(raw.copyWidth, "copyWidth", DEFAULT_HERO_MOBILE_TEXT.copyWidth),
    titleColor: readColor(raw.titleColor),
    subColor: readColor(raw.subColor),

    wordSize: readNumber(raw.wordSize, "wordSize", DEFAULT_HERO_MOBILE_TEXT.wordSize),
    wordMaxSize: readNumber(
      raw.wordMaxSize,
      "wordMaxSize",
      DEFAULT_HERO_MOBILE_TEXT.wordMaxSize,
    ),
    wordOffsetY: readNumber(
      raw.wordOffsetY,
      "wordOffsetY",
      DEFAULT_HERO_MOBILE_TEXT.wordOffsetY,
    ),
    wordLetterSpacing: readNumber(
      raw.wordLetterSpacing,
      "wordLetterSpacing",
      DEFAULT_HERO_MOBILE_TEXT.wordLetterSpacing,
    ),
  };
}

type SettingsRow = { hero_mobile_text?: unknown };

export async function getHeroMobileText(): Promise<HeroMobileText> {
  if (!supabase) return DEFAULT_HERO_MOBILE_TEXT;

  const { data, error } = await supabase
    .from("site_settings")
    .select("hero_mobile_text")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return DEFAULT_HERO_MOBILE_TEXT;

  const stored = (data as SettingsRow).hero_mobile_text;
  if (typeof stored === "string") {
    try {
      return normalizeHeroMobileText(JSON.parse(stored));
    } catch {
      return DEFAULT_HERO_MOBILE_TEXT;
    }
  }
  return normalizeHeroMobileText(stored);
}

export async function saveHeroMobileText(settings: HeroMobileText): Promise<void> {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add the environment variables to save.");
  }

  const clean = normalizeHeroMobileText(settings);
  const { error } = await supabase
    .from("site_settings")
    .upsert(
      {
        id: 1,
        hero_mobile_text: clean,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

  if (error) {
    if (/hero_mobile_text/i.test(error.message)) {
      throw new Error("Run supabase/hero_mobile_text.sql in Supabase, then save again.");
    }
    throw error;
  }
}

/** CSS custom properties consumed by hero.css (and the admin phone preview). */
export function heroMobileTextVars(settings: HeroMobileText): CSSProperties {
  const vars: Record<string, string> = {
    "--hero-mt-title-size": `${settings.titleSize}px`,
    "--hero-mt-title-lh": String(settings.titleLineHeight),
    "--hero-mt-title-ls": `${settings.titleLetterSpacing}px`,
    "--hero-mt-title-weight": String(settings.titleWeight),
    "--hero-mt-title-align": settings.titleAlign,
    "--hero-mt-sub-size": `${settings.subSize}px`,
    "--hero-mt-sub-lh": String(settings.subLineHeight),
    "--hero-mt-sub-ls": `${settings.subLetterSpacing}px`,
    "--hero-mt-sub-align": settings.subAlign,
    "--hero-mt-copy-gap": `${settings.copyGap}px`,
    "--hero-mt-copy-x": `${settings.copyOffsetX}px`,
    "--hero-mt-copy-y": `${settings.copyOffsetY}px`,
    "--hero-mt-copy-width": `${settings.copyWidth}%`,
    "--hero-mt-word-size": String(settings.wordSize),
    "--hero-mt-word-max": String(settings.wordMaxSize),
    "--hero-mt-word-y": `${settings.wordOffsetY}px`,
    "--hero-mt-word-ls": `${settings.wordLetterSpacing}px`,
  };

  if (settings.titleColor) vars["--hero-mt-title-color"] = settings.titleColor;
  if (settings.subColor) vars["--hero-mt-sub-color"] = settings.subColor;

  return vars as CSSProperties;
}
