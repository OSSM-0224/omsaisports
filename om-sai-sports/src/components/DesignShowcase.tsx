"use client";

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getDesigns, type JerseyDesign } from "../lib/designs";
import DesignCard, { type DesignCardDesign } from "./DesignCard";
import ThemeToggle from "./theme/ThemeToggle";

const Design3DModal = lazy(() => import("./Design3DModal"));

const PAGE_SIZE = 24;
const ORDER_HREF = "/#contact";

function formatCount(value: number) {
  return String(value).padStart(2, "0");
}

function toCardDesign(design: JerseyDesign, index: number): DesignCardDesign {
  return {
    designId: design.id.toUpperCase(),
    title: design.title,
    madeFor: design.madeFor || design.tag || "Custom",
    seasonYear: design.seasonYear || "2026",
    jerseyNumber: design.jerseyNumber || formatCount(index + 1),
    colors: design.colors?.length ? design.colors : [design.accent || "#ff5a00", "#f4efe6"],
    specs: design.specs?.length ? design.specs : [design.tag || "Jersey Design", "Custom design"],
    compositeUrl: design.thumb,
    isNew: design.isNew,
  };
}

function GallerySkeleton() {
  return (
    <div className="ds-gallery-grid" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <div className="ds-gallery-cell ds-gallery-cell-skeleton" key={index}>
          <div className="ds-skeleton-card">
            <div className="ds-skeleton-media" />
            <div className="ds-skeleton-body">
              <span className="ds-skeleton-line ds-skeleton-line-sm" />
              <span className="ds-skeleton-line" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

type Props = {
  initialDesigns?: JerseyDesign[];
};

export default function DesignShowcase({ initialDesigns }: Props) {
  const [designs, setDesigns] = useState<JerseyDesign[]>(initialDesigns ?? []);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    initialDesigns && initialDesigns.length > 0 ? "ready" : "loading",
  );
  const [error, setError] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeItem, setActiveItem] = useState<JerseyDesign | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const syncViewerUrl = useCallback((id: string | null) => {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("d", id);
    else url.searchParams.delete("d");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, []);

  const loadDesigns = useCallback((silent = false) => {
    if (!silent) {
      setStatus("loading");
      setError("");
    }
    getDesigns()
      .then((next) => {
        setDesigns(next);
        setVisibleCount((count) => (silent ? count : PAGE_SIZE));
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        if (!silent) {
          setError(reason instanceof Error ? reason.message : "The jersey archive could not be loaded.");
          setStatus("error");
        }
      });
  }, []);

  useEffect(() => {
    // Always refresh from DB + manifest so admin updates (colors/images) appear.
    const hasInitial = Boolean(initialDesigns && initialDesigns.length > 0);
    loadDesigns(hasInitial);
  }, [initialDesigns, loadDesigns]);

  useEffect(() => {
    if (status !== "ready" || activeItem) return;
    const requested = new URLSearchParams(window.location.search).get("d");
    if (!requested) return;
    const found = designs.find((design) => design.id === requested);
    if (found) {
      openerRef.current = null;
      setActiveItem(found);
    }
  }, [activeItem, designs, status]);

  // Keep the open modal in sync when designs refresh (e.g. DB update overrides manifest).
  useEffect(() => {
    if (!activeItem) return;
    const fresh = designs.find((design) => design.id === activeItem.id);
    if (fresh && fresh !== activeItem) setActiveItem(fresh);
  }, [designs, activeItem]);

  const openDesign = useCallback(
    (design: JerseyDesign, opener: HTMLElement | null) => {
      openerRef.current = opener;
      setActiveItem(design);
      syncViewerUrl(design.id);
    },
    [syncViewerUrl],
  );

  const closeDesign = useCallback(() => {
    setActiveItem(null);
    syncViewerUrl(null);
  }, [syncViewerUrl]);

  const selectDesign = useCallback(
    (id: string) => {
      const next = designs.find((design) => design.id === id);
      if (!next) return;
      setActiveItem(next);
      syncViewerUrl(next.id);
    },
    [designs, syncViewerUrl],
  );

  const visibleDesigns = useMemo(() => designs.slice(0, visibleCount), [designs, visibleCount]);
  const remaining = designs.length - visibleDesigns.length;
  const activeIndex = useMemo(
    () => (activeItem ? designs.findIndex((design) => design.id === activeItem.id) : -1),
    [activeItem, designs],
  );

  return (
    <div className="ds-site ds-archive-page">
      <header className="site-head" role="banner">
        <div className="glass-pill">
          <Link className="brand-lockup" href="/" aria-label="OM SAI SPORTS home">
            <img className="brand-mark" src="/brand/oss-shield-sm.png" width="96" height="120" alt="" draggable="false" />
            <span className="brand-words">
              <span className="brand-name">
                OM SAI <em>SPORTS.</em>
              </span>
              <span className="brand-sub">Custom teamwear / est. 2000</span>
            </span>
          </Link>
          <nav className="pill-nav" aria-label="Primary navigation">
            <Link className="pill-link" data-text="Home" href="/"><span>Home</span></Link>
            <Link className="pill-link" data-text="Archive" href="/designs"><span>Archive</span></Link>
            <Link className="pill-link" data-text="Contact" href={ORDER_HREF}><span>Contact</span></Link>
          </nav>
          <div className="pill-actions">
            <ThemeToggle />
            <Link className="pill-menu" href={ORDER_HREF}>
              <span>Order Jersey</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="ds-archive-main">
        <section className="ds-archive-masthead" aria-labelledby="archive-title">
          <div className="ds-archive-copy">
            <p className="ds-archive-kicker">Custom Jerseys in Navi Mumbai</p>
            <h1 id="archive-title">
              Jerseys worth <em>showing off.</em>
            </h1>
            <p>
              Explore custom sports jersey designs by OM SAI SPORTS. From cricket and football kits to
              school, college, club and tournament teamwear, every design here is made to order in Navi Mumbai
              with premium sublimation printing. Pick a design, share your team name and colours, and we will
              craft it for your squad.
            </p>
          </div>
          <div className="ds-archive-side">
            <Link className="button button-orange ds-order-button" href={ORDER_HREF}>
              ORDER JERSEY <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
            </Link>
            <span className="ds-archive-count">{formatCount(designs.length)} designs in the archive</span>
          </div>
        </section>

        {status === "loading" ? (
          <section className="ds-gallery" aria-busy="true" aria-label="Loading jersey designs">
            <GallerySkeleton />
          </section>
        ) : status === "error" ? (
          <section className="ds-state" role="alert">
            <b>The archive could not load.</b>
            <span>{error || "Please try again in a moment."}</span>
            <button type="button" className="button button-outline" onClick={() => loadDesigns()}>
              TRY AGAIN
            </button>
          </section>
        ) : designs.length === 0 ? (
          <section className="ds-state">
            <b>No jerseys added yet.</b>
            <span>Add front and back images to design-sources/incoming, then run the design prep script.</span>
          </section>
        ) : (
          <>
            <section className="ds-gallery" id="ds-archive" aria-label="Jersey designs">
              <div className="ds-gallery-grid">
                {visibleDesigns.map((design, index) => (
                  <div
                    className="ds-gallery-cell"
                    key={design.id}
                    onClickCapture={(event) => {
                      const target = event.target as HTMLElement;
                      openerRef.current =
                        target.closest<HTMLElement>("[tabindex], button, a") || event.currentTarget;
                    }}
                  >
                    <DesignCard
                      design={toCardDesign(design, index)}
                      onOpen={() => openDesign(design, openerRef.current)}
                      eager={index < 4}
                    />
                  </div>
                ))}
              </div>

              {remaining > 0 ? (
                <div className="ds-load-more">
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, designs.length))}
                  >
                    SHOW MORE DESIGNS
                    <span>{formatCount(remaining)} left</span>
                  </button>
                </div>
              ) : null}
            </section>

            <section className="ds-order-band">
              <div>
                <h2>Like a design? Make it yours.</h2>
                <p>Send us the design number and your team details. We will take it from there.</p>
              </div>
              <Link className="button button-orange ds-order-button" href={ORDER_HREF}>
                ORDER JERSEY <ArrowUpRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </section>
          </>
        )}

        <section className="ds-seo" aria-label="About OM SAI SPORTS custom jerseys">
          <div className="ds-seo-inner">
            <p className="ds-seo-kicker">Custom Teamwear by OM SAI SPORTS</p>
            <h2 className="ds-seo-title">Custom jersey maker for teams across Navi Mumbai</h2>
            <div className="ds-seo-grid">
              <div className="ds-seo-block">
                <h3>Made for every game</h3>
                <p>
                  OM SAI SPORTS designs and manufactures custom sports jerseys for cricket, football, volleyball,
                  kabaddi and multi-sport tournaments. Whether you need a school house jersey, a college team kit,
                  a club uniform or a one-off tournament set, we build it around your team identity.
                </p>
              </div>
              <div className="ds-seo-block">
                <h3>Premium sublimation printing</h3>
                <p>
                  Our jerseys are made with full sublimation printing so colours stay sharp, names and numbers
                  stay clear, and the fabric stays comfortable through every match. Every piece is customised
                  with your colours, logo, player names and numbers.
                </p>
              </div>
              <div className="ds-seo-block">
                <h3>Local, trusted, since 2000</h3>
                <p>
                  Based in Navi Mumbai, Maharashtra, OM SAI SPORTS has been crafting custom teamwear since 2000.
                  We work closely with schools, colleges, academies and local clubs to deliver jerseys that teams
                  are proud to wear on and off the field.
                </p>
              </div>
            </div>
            <p className="ds-seo-note">
              Looking for custom cricket jerseys, football jerseys, or school sports uniforms in Navi Mumbai?
              Browse the archive above and message us on WhatsApp with your design number to get started.
            </p>
          </div>
        </section>
      </main>

      {activeItem && activeIndex >= 0 ? (
        <Suspense fallback={<div className="dsv-boot">PREPARING STAGE</div>}>
          <Design3DModal
            design={activeItem}
            designs={designs}
            index={activeIndex}
            opener={openerRef.current}
            onSelect={selectDesign}
            onClose={closeDesign}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
