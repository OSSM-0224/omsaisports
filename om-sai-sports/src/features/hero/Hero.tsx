"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import SculptureHero from "@/components/ui/liquid-sculpture-hero";
import { HeroBackground } from "./HeroBackground";
import { defaultSiteSettings, getSiteSettings } from "../../lib/siteSettings";
import type { SiteSettings } from "../../lib/siteSettings";
import { useTheme } from "../../components/theme/ThemeProvider";

/* ── Liquid sculpture tweaks ─────────────────────────────────────────
 * Edit this block only. The `.sh-root` stays 100% of the wall. Desktop and
 * mobile values are independent; the canvas auto-pads so the image is never
 * cut. Position values are percentages of the wall (+x right, +y down).
 *   size / x / y          → desktop (stage width >= 640px)
 *   mobileSize / mobileX / mobileY → mobile (stage width < 640px)
 */
const SCULPTURE_TWEAKS = {
  size: 1.5,
  x: -15.25,
  y: 0,

  mobileSize: 1.5,
  mobileX: 0,
  mobileY: 0,
};

const PRELOADER_MS = 1400;

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const { theme } = useTheme();
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [preloaderLeaving, setPreloaderLeaving] = useState(false);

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
      setPreloaderLeaving(true);
      setPreloaderDone(true);
      return;
    }

    const leave = window.setTimeout(() => setPreloaderLeaving(true), PRELOADER_MS);
    const done = window.setTimeout(() => setPreloaderDone(true), PRELOADER_MS + 700);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(done);
    };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let frame = 0;
    let heroTop = 0;
    let heroHeight = 1;

    const update = () => {
      frame = 0;
      const progress = Math.min(
        1,
        Math.max(0, (window.scrollY - heroTop) / heroHeight),
      );
      hero.style.setProperty("--hero-progress", progress.toFixed(4));
    };

    const measure = () => {
      const rect = hero.getBoundingClientRect();
      heroTop = rect.top + window.scrollY;
      heroHeight = Math.max(hero.offsetHeight, 1);
      update();
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const onResize = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const reveal = preloaderLeaving ? " is-revealed" : "";

  return (
    <section id="top" className="hero" ref={heroRef}>
      <HeroBackground settings={settings} appearance={theme} />

      <div
        className={`hero-preloader${preloaderLeaving ? " is-leaving" : ""}${preloaderDone ? " is-done" : ""}`}
        aria-hidden="true"
      >
        <div className="hero-preloader-inner">
          <p className="hero-preloader-brand">
            <span className="hero-preloader-word">
              <span className="hero-preloader-word-inner">OM SAI</span>
            </span>
            <span className="hero-preloader-word hero-preloader-word--accent">
              <span className="hero-preloader-word-inner">SPORTS</span>
            </span>
          </p>
          <div className="hero-preloader-line">
            <span className="hero-preloader-line-fill" />
          </div>
        </div>
      </div>

      <div className={`hero-copy${reveal}`}>
        <h1 className="hero-title">
          <span className="hero-line" style={{ ["--reveal-delay" as string]: "80ms" }}>
            <span className="hero-line-inner">WE DRESS</span>
          </span>
          <span className="hero-line" style={{ ["--reveal-delay" as string]: "160ms" }}>
            <span className="hero-line-inner">THE TEAM</span>
          </span>
          <span className="hero-line hero-line--muted" style={{ ["--reveal-delay" as string]: "240ms" }}>
            <span className="hero-line-inner">BEHIND THE</span>
          </span>
          <span className="hero-line hero-line--accent" style={{ ["--reveal-delay" as string]: "320ms" }}>
            <span className="hero-line-inner">
              VICTORY<span className="period">.</span>
            </span>
          </span>
        </h1>

        <div className="hero-bottom">
          <p className="hero-lede hero-reveal" style={{ ["--reveal-delay" as string]: "460ms" }}>
            Custom jerseys for schools, colleges &amp; clubs — crafted in Navi Mumbai since 2000.
          </p>

          <div className="hero-actions hero-reveal" style={{ ["--reveal-delay" as string]: "560ms" }}>
            <a href="#designs" className="hero-cta hero-cta--primary">
              <span>Explore designs</span>
              <span className="hero-cta-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </span>
            </a>
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919920200218"}`}
              className="hero-cta hero-cta--ghost"
              target="_blank"
              rel="noreferrer"
            >
              <span>Chat on WhatsApp</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="hero-stats hero-reveal" style={{ ["--reveal-delay" as string]: "680ms" }}>
          <div className="hero-stat">
            <span className="hero-stat-value">
              25<span className="hero-stat-accent">+</span>
            </span>
            <span className="hero-stat-label">Years making</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-value">
              20<span className="hero-stat-accent">+</span>
            </span>
            <span className="hero-stat-label">Schools &amp; clubs</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-value">
              1000<span className="hero-stat-accent">s</span>
            </span>
            <span className="hero-stat-label">Jerseys made</span>
          </div>
        </div>
      </div>

      <div className={`hero-wall-wrap${reveal}`}>
        <SculptureHero
          src="/HeroSectionbackgrounImage.png"
          darkSrc="/HeroSectionbackgrounImage.png"
          mobileSrc="/HeroSectionbackgrounImage.png"
          mobileDarkSrc="/HeroSectionbackgrounImage.png"
          imageAlt="OM SAI SPORTS custom jersey collection in a liquid particle wall"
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

      <div className="marquee hero-marquee" aria-hidden="true">
        <div>
          {Array(4)
            .fill(
              "SCHOOLS ✦ COLLEGES ✦ CLUBS ✦ MARATHONS ✦ CRICKET ✦ FOOTBALL ✦ KABADDI ✦ SINCE 2000 ✦ ",
            )
            .map((x, i) => (
              <span key={i}>{x}</span>
            ))}
        </div>
      </div>
    </section>
  );
}
