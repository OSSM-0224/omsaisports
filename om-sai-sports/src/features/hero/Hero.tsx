"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import SculptureHero from "@/components/ui/liquid-sculpture-hero";
import { HeroBackground } from "./HeroBackground";
import { defaultSiteSettings, getSiteSettings } from "../../lib/siteSettings";
import type { SiteSettings } from "../../lib/siteSettings";
import {
  DEFAULT_HERO_MOBILE_TEXT,
  getHeroMobileText,
  heroMobileTextVars,
} from "../../lib/heroMobileText";
import type { HeroMobileText } from "../../lib/heroMobileText";
import { useTheme } from "../../components/theme/ThemeProvider";

/* ── Liquid sculpture tweaks ─────────────────────────────────────────
 * The art frame is deliberately narrow (under 640px), so the sculpture
 * engine runs in its compact branch at every breakpoint. Tune
 * mobileSize / mobileX / mobileY for the shipped hero; size / x / y
 * only apply if the frame is ever widened past 640px.
 *   size / x / y                    → desktop frame >= 640px
 *   mobileSize / mobileX / mobileY  → compact frame < 640px
 */
const SCULPTURE_TWEAKS = {
  size: 2,
  x: -6,
  y: 0,

  mobileSize: 1.85,
  mobileX: 0,
  mobileY: 0,
};

const PRELOADER_MS = 1400;
const STORAGE_KEY = "oss-preloader-seen";
const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919920200218";

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const { theme } = useTheme();
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [mobileText, setMobileText] = useState<HeroMobileText>(
    DEFAULT_HERO_MOBILE_TEXT,
  );
  const [isMobile, setIsMobile] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    getSiteSettings()
      .then((next) => {
        if (active) setSettings(next);
      })
      .catch(() => {});
    getHeroMobileText()
      .then((next) => {
        if (active) setMobileText(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 699px)");
    const sync = () => setIsMobile(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) {
      setReady(true);
      return;
    }

    let firstVisit = false;
    try {
      firstVisit = window.sessionStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      firstVisit = false;
    }

    const delay = firstVisit ? PRELOADER_MS : 120;
    const timer = window.setTimeout(() => setReady(true), delay);
    return () => window.clearTimeout(timer);
  }, []);

  const words = isMobile ? mobileText.mobileWords : mobileText.words;
  const headline = isMobile ? mobileText.headlineMobile : mobileText.headline;
  const subtext = isMobile ? mobileText.subtextMobile : mobileText.subtext;

  return (
    <section
      id="top"
      ref={heroRef}
      className={`hero${ready ? " is-ready" : ""}`}
      style={heroMobileTextVars(mobileText)}
    >
      <HeroBackground settings={settings} appearance={theme} />

      <div className="hero-stage">
        <div className="hero-word" aria-hidden="true">
          {words.map((word, wordIndex) => (
            <span className="hero-word-line" key={`${wordIndex}-${word}`}>
              {word.split("").map((char, charIndex) => (
                <span
                  className="hero-word-char"
                  key={`${word}-${charIndex}`}
                  style={
                    {
                      "--hero-char-delay": `${wordIndex * 110 + charIndex * 26}ms`,
                    } as CSSProperties
                  }
                >
                  {char}
                </span>
              ))}
            </span>
          ))}
        </div>

        <div className="hero-art">
          <span className="hero-contact-shadow" aria-hidden="true" />
          <SculptureHero
            src="/HeroSectionbackgrounImage.webp"
            darkSrc="/HeroSectionbackgrounImage.webp"
            mobileSrc="/HeroSectionbackgrounImage.webp"
            mobileDarkSrc="/HeroSectionbackgrounImage.webp"
            imageAlt="OM SAI SPORTS custom jersey collection — six jersey designs"
            theme={theme}
            background={theme === "dark" ? "#0C0C0D" : "#F2ECE2"}
            darkBackground="#0C0C0D"
            textColor={theme === "dark" ? "#F7F1E9" : "#16120F"}
            accentColor={theme === "dark" ? "#FF5A00" : "#E14B00"}
            headingFont="'Outfit', sans-serif"
            accentFont="'Outfit', sans-serif"
            bodyFont="'Outfit', 'DM Sans', sans-serif"
            loadFonts={false}
            showNav={false}
            showContent={false}
            showCredit={false}
            themeToggle={false}
            backdropText=""
            height="100%"
            className="hero-liquid-sculpture"
            interactive
            strength={5.15}
            radius={300}
            particleDensity={0.85}
            dotSize={1}
            particleSpread={1.5}
            turbulence={1.1}
            liquid={1.2}
            restStyle="image"
            returnSpeed={1.1}
            ambient={false}
            speed={0.85}
            intro={false}
            sculptureFit="contain"
            sculptureX={SCULPTURE_TWEAKS.x}
            sculptureY={SCULPTURE_TWEAKS.y}
            sculptureScale={SCULPTURE_TWEAKS.size}
            mobileSculptureScale={SCULPTURE_TWEAKS.mobileSize}
            mobileSculptureX={SCULPTURE_TWEAKS.mobileX}
            mobileSculptureY={SCULPTURE_TWEAKS.mobileY}
          />
        </div>
      </div>

      <div className="hero-bottom">
        <div className="hero-bottom-copy">
          <h1 className="hero-bottom-title">{headline}</h1>
          <p className="hero-bottom-sub">{subtext}</p>
        </div>

        <div className="hero-bottom-actions">
          <a href="#designs" className="hero-cta hero-cta--primary">
            <span>Explore designs</span>
          </a>
          <a
            href={`https://wa.me/${WHATSAPP}`}
            className="hero-cta hero-cta--ghost"
            target="_blank"
            rel="noreferrer"
          >
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
}
