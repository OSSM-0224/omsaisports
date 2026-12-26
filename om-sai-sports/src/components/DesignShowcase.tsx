"use client";

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import { getDesigns, type JerseyDesign } from "../lib/designs";
import DesignCard, { type DesignCardDesign } from "./DesignCard";
import Pagination, { usePagination } from "./Pagination";
import ThemeToggle from "./theme/ThemeToggle";
import styles from "./DesignShowcase.module.scss";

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

const SCHOOL_LOGOS: { name: string; src: string }[] = [
  { name: "Ryan International", src: "/school/Ryan%20International.webp" },
  { name: "NHPS", src: "/school/nhps.webp" },
  { name: "Bharti Vidyapeeth", src: "/school/Bharti%20Vidyapeth.webp" },
  { name: "St. Xavier's", src: "/school/st.xaivers.webp" },
  { name: "St. Lawrence High School", src: "/school/St%20Lawerence.webp" },
  { name: "St. Mary High School", src: "/school/St%20Mary%20High%20School.webp" },
  { name: "St. Mary Vashi", src: "/school/ST%20Mary%20Vashi.webp" },
  { name: "Hiranandani Trust School", src: "/school/Hiranandani%20Trust%20School.webp" },
  { name: "Reliance Foundation School", src: "/school/Reliance%20foundation%20school.webp" },
  { name: "CJM Kharghar", src: "/school/CJM%20Kharghar.webp" },
  { name: "Empyrean School", src: "/school/Empyrean%20School.webp" },
  { name: "Cygnet School", src: "/school/Cygnet%20School.webp" },
  { name: "Vishwajot High School", src: "/school/Vishwajot.webp" },
  { name: "Saraswati College", src: "/school/Saraswati%20college.webp" },
  { name: "SNG International School", src: "/school/sng%20international.webp" },
  { name: "MNR Schools", src: "/school/MNR-Schools-logo-horizontal.webp" },
  { name: "NCRD Sterling", src: "/school/NCRD.webp" },
  { name: "Uran Education Society", src: "/school/Uran%20Education%20Society.webp" },
  { name: "CCHS", src: "/school/CCHS.webp" },
  { name: "Narayan Group", src: "/school/narayan%20group.webp" },
  { name: "Palamuru University", src: "/school/PALAMURU%20UNIVERSITY.webp" },
  { name: "AKTC", src: "/school/AKTC.webp" },
  { name: "Global School Sport", src: "/school/Global%20School%20Sport.webp" },
];

function SchoolLogoMarquee() {
  const rowA = SCHOOL_LOGOS;
  const rowB = [...SCHOOL_LOGOS].reverse();

  return (
    <section className={`${styles["ds-school-spotlight"]}`} aria-label="Schools we have made jerseys for">
      <div className={`${styles["ds-school-spotlight-head"]}`}>
        <p className={`${styles["ds-school-spotlight-eyebrow"]}`}>Schools we kit</p>
        <div className={`${styles["ds-school-spotlight-copy"]}`}>
          <h2>
            Trusted by schools
            <br />
            <em>across Navi Mumbai.</em>
          </h2>
          <p>
            From sports day kits to house colours, we make jerseys schools wear with pride.
          </p>
        </div>
        <p className={`${styles["ds-school-spotlight-count"]}`}>
          <b>{formatCount(SCHOOL_LOGOS.length)}</b> schools
        </p>
      </div>

      <div className={`${styles["ds-school-marquee"]}`} aria-hidden="true">
        <div className={`${styles["ds-school-marquee-row"]}`}>
          <div className={`${styles["ds-school-marquee-track"]}`}>
            {[...rowA, ...rowA].map((logo, index) => (
              <span className={`${styles["ds-school-logo"]}`} key={`a-${logo.src}-${index}`}>
                <img src={logo.src} alt="" loading="lazy" decoding="async" draggable="false" />
              </span>
            ))}
          </div>
        </div>
        <div className={`${styles["ds-school-marquee-row"]} is-reverse`}>
          <div className={`${styles["ds-school-marquee-track"]}`}>
            {[...rowB, ...rowB].map((logo, index) => (
              <span className={`${styles["ds-school-logo"]}`} key={`b-${logo.src}-${index}`}>
                <img src={logo.src} alt="" loading="lazy" decoding="async" draggable="false" />
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className={`${styles["ds-school-spotlight-note"]}`}>
        <span className={`${styles["ds-school-spotlight-dot"]}`} aria-hidden="true" />
        Your school logo, your colours, your jersey.
      </p>
    </section>
  );
}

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
    <div className={`${styles["ds-gallery-grid"]}`} aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <div className={`${styles["ds-gallery-cell"]} ${styles["ds-gallery-cell-skeleton"]}`} key={index}>
          <div className={`${styles["ds-skeleton-card"]}`}>
            <div className={`${styles["ds-skeleton-media"]}`} />
            <div className={`${styles["ds-skeleton-body"]}`}>
              <span className={`${styles["ds-skeleton-line"]} ${styles["ds-skeleton-line-sm"]}`} />
              <span className={`${styles["ds-skeleton-line"]}`} />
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

  // Pagination over the filtered archive: one page of cards in the DOM at a
  // time keeps the gallery light and the scroll at 60fps.
  const pager = usePagination(filteredDesigns.length, PAGE_SIZE);
  const { setPage } = pager;

  useEffect(() => {
    setPage(1);
  }, [activeCollection, activeFestival, activeSchool, setPage]);

  const visibleDesigns = useMemo(
    () => filteredDesigns.slice(pager.start, pager.end),
    [filteredDesigns, pager.start, pager.end],
  );

  const goToPage = useCallback(
    (next: number) => {
      setPage(next);
      const gallery = document.getElementById("ds-archive");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gallery?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    },
    [setPage],
  );
  const activeIndex = useMemo(
    () => (activeItem ? designs.findIndex((design) => design.id === activeItem.id) : -1),
    [activeItem, designs],
  );

  return (
    <div className={`${styles["ds-site"]} ${styles["ds-archive-page"]}`}>
      <header className="site-head" role="banner">
        <div className="glass-pill">
          <Link className="brand-lockup" href="/" aria-label="OM SAI SPORTS home">
            <img className="brand-mark" src="/brand/oss-shield-sm.webp" width="96" height="120" alt="" draggable="false" />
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

      <main className={`${styles["ds-archive-main"]}`}>
        <section className={`${styles["ds-archive-masthead"]}`} aria-labelledby="archive-title">
          <div className={`${styles["ds-archive-copy"]}`}>
            <h1 id="archive-title">
              Jerseys worth <em>showing off.</em>
            </h1>
            <p>Pick a design. We’ll make it yours.</p>
          </div>
          <div className={`${styles["ds-archive-side"]}`}>
            <Link className={`button button-orange ${styles["ds-order-button"]}`} href={ORDER_HREF}>
              ORDER JERSEY
            </Link>
            <span className={`${styles["ds-archive-count"]}`}>{formatCount(designs.length)} designs</span>
          </div>
        </section>

        <section className={`${styles["ds-filters"]}`} aria-label="Design categories">
          <div className={`${styles["ds-filters-row"]}`}>
            <div className={`${styles["ds-filter-pills"]}`} role="tablist" aria-label="Categories">
              {COLLECTIONS.map((item) => {
                const count = collectionCounts[item.key];
                const isActive = activeCollection === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles["ds-filter-pill"]} ${isActive ? "is-active" : ""}`}
                    onClick={() => {
                      setActiveCollection(item.key);
                      if (item.key !== "festival") setActiveFestival("all");
                      if (item.key !== "school") setActiveSchool("all");
                    }}
                  >
                    <span className={`${styles["ds-filter-pill-label"]}`}>{item.label}</span>
                    <span className={`${styles["ds-filter-pill-count"]}`}>{formatCount(count)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeCollection === "festival" && (
            <div className={`${styles["ds-subfilters"]}`} aria-label="Festival types">
              <span className={`${styles["ds-subfilters-label"]}`}>Festival:</span>
              {FESTIVAL_FILTERS.map((item) => {
                const isActive = activeFestival === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`${styles["ds-subfilter"]} ${isActive ? "is-active" : ""}`}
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
            <div className={`${styles["ds-subfilters"]}`} aria-label="School names">
              <span className={`${styles["ds-subfilters-label"]}`}>Schools:</span>
              {SCHOOL_FILTERS.map((item) => {
                const isActive = activeSchool === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`${styles["ds-subfilter"]} ${isActive ? "is-active" : ""}`}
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

        {activeCollection === "school" ? <SchoolLogoMarquee /> : null}

        {status === "loading" ? (
          <section className={`${styles["ds-gallery"]}`} aria-busy="true" aria-label="Loading jersey designs">
            <GallerySkeleton />
          </section>
        ) : status === "error" ? (
          <section className={`${styles["ds-state"]}`} role="alert">
            <b>The archive could not load.</b>
            <span>{error || "Please try again in a moment."}</span>
            <button type="button" className="button button-outline" onClick={() => loadDesigns()}>
              TRY AGAIN
            </button>
          </section>
        ) : designs.length === 0 ? (
          <section className={`${styles["ds-state"]}`}>
            <b>No designs yet.</b>
            <span>New jerseys will appear here soon.</span>
          </section>
        ) : filteredDesigns.length === 0 ? (
          <section className={`${styles["ds-state"]}`}>
            <b>Nothing here yet.</b>
            <span>Try another filter, or view all designs.</span>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setActiveCollection("all");
                setActiveFestival("all");
                setActiveSchool("all");
              }}
            >
              View all designs
            </button>
          </section>
        ) : (
          <>
            <section className={`${styles["ds-gallery"]}`} id="ds-archive" aria-label="Jersey designs">
              <div className={`${styles["ds-gallery-head"]}`}>
                <p className={`${styles["ds-gallery-heading"]}`}>
                  {activeCollection === "all"
                    ? "All designs"
                    : activeCollection === "school"
                      ? activeSchool === "all"
                        ? "School jerseys"
                        : `${activeSchool.toUpperCase()} jerseys`
                      : activeCollection === "festival"
                        ? activeFestival === "ganpati"
                          ? "Ganpati jerseys"
                          : activeFestival === "devi"
                            ? "Devi jerseys"
                            : "Festival jerseys"
                        : activeCollection === "corporate"
                          ? "Corporate jerseys"
                          : "Sports jerseys"}
                </p>
                <p className={`${styles["ds-gallery-meta"]}`}>
                  {formatCount(filteredDesigns.length)} {filteredDesigns.length === 1 ? "design" : "designs"}
                </p>
              </div>
              <div className={`${styles["ds-gallery-grid"]}`}>
                {visibleDesigns.map((design, index) => (
                  <div
                    className={`${styles["ds-gallery-cell"]}`}
                    key={design.id}
                    onClickCapture={(event) => {
                      const target = event.target as HTMLElement;
                      openerRef.current =
                        target.closest<HTMLElement>("[tabindex], button, a") || event.currentTarget;
                    }}
                  >
                    <DesignCard
                      design={toCardDesign(design, pager.start + index)}
                      onOpen={() => openDesign(design, openerRef.current)}
                      eager={index < 4}
                    />
                  </div>
                ))}
              </div>

              <Pagination
                page={pager.page}
                pageCount={pager.pageCount}
                onChange={goToPage}
                total={filteredDesigns.length}
                from={filteredDesigns.length === 0 ? 0 : pager.start + 1}
                to={pager.end}
                label="designs"
              />
            </section>

            <section className={`${styles["ds-order-band"]}`}>
              <div>
                <h2>Like a design?</h2>
                <p>Send us the design number on WhatsApp. We’ll handle the rest.</p>
              </div>
              <Link className={`button button-orange ${styles["ds-order-button"]}`} href={ORDER_HREF}>
                ORDER JERSEY
              </Link>
            </section>
          </>
        )}


      </main>

      {activeItem && activeIndex >= 0 ? (
        <Suspense
          fallback={
            <div className="dsv-boot" role="status" aria-live="polite">
              <span className="dsv-boot-ring" aria-hidden="true" />
              <b>Preparing stage</b>
              <span>Loading the 3D jersey viewer…</span>
            </div>
          }
        >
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
