"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import SculptureHero from "@/components/ui/liquid-sculpture-hero";
import { HeroBackground } from "./HeroBackground";
import { defaultSiteSettings, getSiteSettings } from "../../lib/siteSettings";
import type { SiteSettings } from "../../lib/siteSettings";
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
const WORDS = ["WEAR", "YOUR", "PRIDE"] as const;
const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919920200218";

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const { theme } = useTheme();
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    getSiteSettings()
      .then((next) => {
        if (active) setSettings(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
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

  return (
    <section
      id="top"
      ref={heroRef}
      className={`hero${ready ? " is-ready" : ""}`}
    >
      <HeroBackground settings={settings} appearance={theme} />

      <div className="hero-stage">
        <div className="hero-word" aria-hidden="true">
          {WORDS.map((word, wordIndex) => (
            <span className="hero-word-line" key={word}>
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
            src="/HeroSectionbackgrounImage.png"
            darkSrc="/HeroSectionbackgrounImage.png"
            mobileSrc="/HeroSectionbackgrounImage.png"
            mobileDarkSrc="/HeroSectionbackgrounImage.png"
            imageAlt="OM SAI SPORTS custom jersey collection — six jersey designs"
            theme={theme}
            background={theme === "dark" ? "#0C0C0D" : "#F2ECE2"}
            darkBackground="#0C0C0D"
            textColor={theme === "dark" ? "#F7F1E9" : "#16120F"}
            accentColor={theme === "dark" ? "#FF5A00" : "#E14B00"}
            headingFont="'Anton', 'Space Grotesk', sans-serif"
            accentFont="'Anton', 'Space Grotesk', sans-serif"
            bodyFont="'DM Sans', sans-serif"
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
          <h1 className="hero-bottom-title">
            We dress the team behind the victory.
          </h1>
          <p className="hero-bottom-sub">
            Custom jerseys for schools, colleges and clubs across Navi Mumbai,
            made since 2000.
          </p>
        </div>

        <div className="hero-bottom-actions">
          <a href="#designs" className="hero-cta hero-cta--primary">
            <span>Explore designs</span>
            <span className="hero-cta-arrow" aria-hidden="true">
              <ArrowUpRight size={16} strokeWidth={1.8} />
            </span>
          </a>
          <a
            href={`https://wa.me/${WHATSAPP}`}
            className="hero-cta hero-cta--ghost"
            target="_blank"
            rel="noreferrer"
          >
            <span>Chat on WhatsApp</span>
            <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
