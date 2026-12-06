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

type CollectionKey = "all" | "sports" | "school" | "festival" | "corporate";
type FestivalKey = "all" | "ganpati" | "devi";
type SchoolKey = "all" | "sahs" | "slhs" | "nhps" | "bvpt" | "ryan";

const COLLECTIONS: { key: CollectionKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "sports", label: "Sports" },
  { key: "school", label: "Schools" },
  { key: "festival", label: "Festival" },
  { key: "corporate", label: "Corporate" },
];

const FESTIVAL_FILTERS: { key: FestivalKey; label: string }[] = [
  { key: "all", label: "All Festival" },
  { key: "ganpati", label: "Ganpati" },
  { key: "devi", label: "Devi" },
];

const SCHOOL_FILTERS: { key: SchoolKey; label: string }[] = [
  { key: "all", label: "All Schools" },
  { key: "sahs", label: "SAHS" },
  { key: "slhs", label: "SLHS" },
  { key: "nhps", label: "NHPS" },
  { key: "bvpt", label: "BVPT" },
  { key: "ryan", label: "Ryan" },
];

const SCHOOL_NAMES = ["sahs", "slhs", "nhps", "bvpt", "ryan", "xavier", "st. xavier", "st xavier"];

function hay(design: JerseyDesign) {
  return `${design.id} ${design.title} ${design.madeFor || ""} ${design.tag || ""} ${design.category || ""}`.toLowerCase();
}

function getCollection(design: JerseyDesign): Exclude<CollectionKey, "all"> {
  const cat = (design.category || "").toLowerCase();
  const h = hay(design);

  if (cat === "corporate" || h.includes("corporate")) return "corporate";

  const isFestival =
    cat === "festival" ||
    h.includes("ganpati") ||
    h.includes("devi") ||
    h.includes("navratri") ||
    h.includes("durga") ||
    h.includes("hanuman") ||
    h.includes("gadda") ||
    h.includes("festive") ||
    h.includes("govinda") ||
    h.includes("dahi");
  if (isFestival) return "festival";

  const isSchool =
    cat === "school" ||
    SCHOOL_NAMES.some((name) => h.includes(name));
  if (isSchool) return "school";

  return "sports";
}

function getFestivalType(design: JerseyDesign): FestivalKey | "other" {
  const h = hay(design);
  if (h.includes("ganpati")) return "ganpati";
  if (h.includes("devi") || h.includes("navratri") || h.includes("durga")) return "devi";
  return "other";
}

function getDesignSortName(design: JerseyDesign) {
  return (design.madeFor || design.title || design.id).toLowerCase();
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
  const [activeCollection, setActiveCollection] = useState<CollectionKey>("all");
  const [activeFestival, setActiveFestival] = useState<FestivalKey>("all");
  const [activeSchool, setActiveSchool] = useState<SchoolKey>("all");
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

  const collectionCounts = useMemo(() => {
    const counts: Record<CollectionKey, number> = { all: designs.length, sports: 0, school: 0, festival: 0, corporate: 0 };
    for (const design of designs) counts[getCollection(design)] += 1;
    return counts;
  }, [designs]);

  const filteredDesigns = useMemo(() => {
    let list = designs;
    if (activeCollection !== "all") {
      list = list.filter((design) => getCollection(design) === activeCollection);
    }
    if (activeCollection === "festival" && activeFestival !== "all") {
      list = list.filter((design) => {
        const t = getFestivalType(design);
        return activeFestival === "ganpati" ? t === "ganpati" : t === "devi";
      });
    }
    if (activeCollection === "school" && activeSchool !== "all") {
      list = list.filter((design) => {
        const h = hay(design);
        if (activeSchool === "slhs") return h.includes("slhs") || h.includes("xavier");
        return h.includes(activeSchool);
      });
    }
    return list;
  }, [designs, activeCollection, activeFestival, activeSchool]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCollection, activeFestival, activeSchool]);

  const visibleDesigns = useMemo(() => filteredDesigns.slice(0, visibleCount), [filteredDesigns, visibleCount]);
  const remaining = filteredDesigns.length - visibleDesigns.length;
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

        <section className="ds-filters" aria-label="Design categories">
          <div className="ds-filters-row">
            <div className="ds-filter-pills" role="tablist" aria-label="Categories">
              {COLLECTIONS.map((item) => {
                const count = collectionCounts[item.key];
                const isActive = activeCollection === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`ds-filter-pill ${isActive ? "is-active" : ""}`}
                    onClick={() => {
                      setActiveCollection(item.key);
                      if (item.key !== "festival") setActiveFestival("all");
                      if (item.key !== "school") setActiveSchool("all");
                    }}
                  >
                    <span className="ds-filter-pill-label">{item.label}</span>
                    <span className="ds-filter-pill-count">{formatCount(count)}</span>
                  </button>
                );
              })}
            </div>
            <p className="ds-filters-note">
              {activeCollection === "school"
                ? "School jerseys for SAHS, SLHS, NHPS, BVPT, Ryan and more."
                : activeCollection === "festival"
                  ? "Festival collection including Ganpati, Devi and festive designs."
                  : activeCollection === "corporate"
                    ? "Custom corporate jerseys and event teamwear."
                    : activeCollection === "sports"
                      ? "Custom sports jerseys for teams, clubs and tournaments."
                      : "Browse all jersey designs by category."}
            </p>
          </div>

          {activeCollection === "festival" && (
            <div className="ds-subfilters" aria-label="Festival types">
              <span className="ds-subfilters-label">Festival:</span>
              {FESTIVAL_FILTERS.map((item) => {
                const isActive = activeFestival === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`ds-subfilter ${isActive ? "is-active" : ""}`}
                    aria-pressed={isActive}
                    onClick={() => setActiveFestival(item.key)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}

          {activeCollection === "school" && (
            <div className="ds-subfilters" aria-label="School names">
              <span className="ds-subfilters-label">Schools:</span>
              {SCHOOL_FILTERS.map((item) => {
                const isActive = activeSchool === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`ds-subfilter ${isActive ? "is-active" : ""}`}
                    aria-pressed={isActive}
                    onClick={() => setActiveSchool(item.key)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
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
        ) : filteredDesigns.length === 0 ? (
          <section className="ds-state">
            <b>No designs in this category yet.</b>
            <span>
              {activeCollection === "corporate"
                ? "Corporate jersey designs are coming soon. Message us on WhatsApp for a custom corporate team kit."
                : activeCollection === "festival" && activeFestival !== "all"
                  ? `No ${activeFestival === "ganpati" ? "Ganpati" : "Devi"} designs found right now. Try another filter or check back soon.`
                  : "Try another category or view all designs."}
            </span>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setActiveCollection("all");
                setActiveFestival("all");
                setActiveSchool("all");
              }}
            >
              VIEW ALL DESIGNS
            </button>
          </section>
        ) : (
          <>
            <section className="ds-gallery" id="ds-archive" aria-label="Jersey designs">
              <div className="ds-gallery-head">
                <p className="ds-gallery-heading">
                  {activeCollection === "all"
                    ? "All designs"
                    : activeCollection === "school"
                      ? activeSchool === "all"
                        ? "School jerseys"
                        : `${activeSchool.toUpperCase()} jerseys`
                      : activeCollection === "festival"
                        ? activeFestival === "ganpati"
                          ? "Ganpati festival jerseys"
                          : activeFestival === "devi"
                            ? "Devi festival jerseys"
                            : "Festival jerseys"
                        : activeCollection === "corporate"
                          ? "Corporate jerseys"
                          : "Sports jerseys"}
                </p>
                <p className="ds-gallery-meta">
                  Showing {formatCount(visibleDesigns.length)} of {formatCount(filteredDesigns.length)}
                </p>
              </div>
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
