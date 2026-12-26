"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { buildWhatsAppUrl } from "../../lib/config";
import { getDesigns, type JerseyDesign } from "../../lib/designs";
import BestSellerStage from "./BestSellerStage";
import BestSellingProducts from "./BestSellingProducts";
import styles from "./BestSellers.module.scss";

/* ── Best selling jersey in 2026: 3D stage + details ─────────────── */

const BEST_SELLER_IDS = ["slhs1", "nhps1", "bvpt1", "ganpati1", "sahs1"];
const FALLBACK_COUNT = 5;

const CATEGORY_LABELS: Record<string, string> = {
  school: "School collection",
  festival: "Festival collection",
  corporate: "Corporate collection",
  commercial: "Commercial collection",
  sports: "Sports collection",
};

function padRank(value: number) {
  return String(value).padStart(2, "0");
}

function categoryLabel(category?: string) {
  if (!category) return "Custom collection";
  return (
    CATEGORY_LABELS[category.toLowerCase()] ||
    `${category.charAt(0).toUpperCase()}${category.slice(1)} collection`
  );
}

function designVars(design: JerseyDesign): CSSProperties {
  return {
    "--jc": design.colors?.[0] || design.accent || "#ff5a00",
    "--jc2": design.colors?.[1] || "#f4efe6",
  } as CSSProperties;
}

function pickBestSellers(designs: JerseyDesign[]): JerseyDesign[] {
  const eligible = designs.filter((design) => Boolean(design.thumb));
  const byId = new Map(eligible.map((design) => [design.id, design]));
  const chosen: JerseyDesign[] = [];

  for (const id of BEST_SELLER_IDS) {
    const found = byId.get(id);
    if (found) {
      chosen.push(found);
      byId.delete(id);
    }
  }
  if (chosen.length < FALLBACK_COUNT) {
    for (const design of eligible) {
      if (chosen.length >= FALLBACK_COUNT) break;
      if (byId.has(design.id)) {
        chosen.push(design);
        byId.delete(design.id);
      }
    }
  }
  return chosen.slice(0, FALLBACK_COUNT);
}

function jerseyOrderHref(design: JerseyDesign) {
  return buildWhatsAppUrl(
    `Hi OM SAI SPORTS, I want to order design ${design.id.toUpperCase()} — ${design.title}. Please share the price and bulk order details.`,
  );
}

function jerseyDetailLine() {
  return "Custom colours, cut and full sublimation print.";
}

function JerseySkeleton() {
  return (
    <div className={styles.showcase} aria-hidden="true">
      <div className={`${styles.stageCard} ${styles.skeletonStage}`} />
      <div className={styles.side}>
        <div className={`${styles.detailsCard} ${styles.skeletonDetails}`}>
          <span className={`${styles.skeletonLine} ${styles.skeletonLineSm}`} />
          <span className={`${styles.skeletonLine} ${styles.skeletonTitle}`} />
          <span className={styles.skeletonLine} />
          <span className={`${styles.skeletonLine} ${styles.skeletonLineShorter}`} />
        </div>
        <div className={styles.skeletonPicks}>
          {Array.from({ length: 5 }, (_, index) => (
            <span className={styles.skeletonPick} key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

type BestSellersProps = {
  initialDesigns?: JerseyDesign[];
};

export default function BestSellers({ initialDesigns }: BestSellersProps) {
  const [designs, setDesigns] = useState<JerseyDesign[]>(initialDesigns ?? []);
  const [loaded, setLoaded] = useState(Boolean(initialDesigns && initialDesigns.length));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDesigns()
      .then((next) => {
        if (!active) return;
        if (next.length) setDesigns(next);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const bestSellers = useMemo(() => pickBestSellers(designs), [designs]);
  const active =
    bestSellers.find((design) => design.id === selectedId) ?? bestSellers[0];
  const activeIndex = active
    ? Math.max(0, bestSellers.findIndex((design) => design.id === active.id))
    : 0;
  const year = active?.seasonYear || "2026";
  const specs =
    active && active.specs && active.specs.length
      ? active.specs.slice(0, 4)
      : ["Sublimation print", "Custom teamwear"];
  const swatches =
    active && active.colors && active.colors.length
      ? active.colors.filter(Boolean).slice(0, 4)
      : active?.accent
        ? [active.accent]
        : [];

  return (
    <>
      <BestSellingProducts />

      <section
        id="bestsellers"
        className={`${styles.section} ${styles.jerseysSection}`}
        aria-labelledby="bs-jerseys-title"
      >
        <div className={styles.wrap}>
          <hr className={styles.stitch} aria-hidden="true" />

          <header className={styles.head}>
            <div className={styles.headMain}>
              <h2 id="bs-jerseys-title" className={styles.heading}>
                Our best selling jersey <em>in 2026.</em>
              </h2>
              <p className={styles.lede}>
                Spin the 2026 favourites in 3D and pick a jersey.
              </p>
            </div>
            <Link className={styles.headLink} href="/designs" data-cursor="ARCHIVE">
              Open the archive
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </header>

          {!active ? (
            loaded ? null : <JerseySkeleton />
          ) : (
            <div className={styles.showcase} style={designVars(active)}>
              <BestSellerStage
                design={active}
                rank={activeIndex + 1}
                total={bestSellers.length}
              />

              <div className={styles.side}>
                <div className={styles.detailsCard}>
                  <div className={styles.detailTop}>
                    <span className={styles.detailBadge}>
                      <i aria-hidden="true" />
                      Best seller {padRank(activeIndex + 1)}
                    </span>
                    <span className={styles.detailCount}>
                      {padRank(activeIndex + 1)} / {padRank(bestSellers.length)}
                    </span>
                  </div>

                  <h3 className={styles.detailTitle}>{active.title}</h3>

                  <p className={styles.detailMeta}>
                    {active.madeFor ? <span>Made for {active.madeFor}</span> : null}
                    {active.madeFor ? <i aria-hidden="true" /> : null}
                    <span>{categoryLabel(active.category)}</span>
                    <i aria-hidden="true" />
                    <span>{year}</span>
                  </p>

                  <p className={styles.detailCopy}>{jerseyDetailLine()}</p>

                  <div className={styles.detailChips}>
                    {specs.map((spec) => (
                      <span className={styles.detailChip} key={spec}>
                        {spec}
                      </span>
                    ))}
                    {swatches.length ? (
                      <span className={styles.detailSwatches} aria-label="Jersey colours">
                        {swatches.map((color, index) => (
                          <i
                            key={`${color}-${index}`}
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>

                  <div className={styles.detailFoot}>
                    <a
                      className={styles.orderBtn}
                      href={jerseyOrderHref(active)}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="ORDER"
                    >
                      Order this design
                      <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                    </a>
                    <Link
                      className={styles.ghostLink}
                      href={`/designs?d=${encodeURIComponent(active.id)}`}
                      data-cursor="VIEW IN 3D"
                    >
                      Open full 3D viewer
                      <ArrowUpRight size={14} strokeWidth={1.9} aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div
                  className={styles.picker}
                  role="group"
                  aria-label="Choose a best selling jersey"
                >
                  <div className={styles.pickerHead}>
                    <span>{year} top {bestSellers.length}</span>
                    <span>Tap to switch</span>
                  </div>
                  <ol className={styles.pickList}>
                    {bestSellers.map((design, index) => {
                      const isActive = design.id === active.id;
                      return (
                        <li key={design.id}>
                          <button
                            type="button"
                            className={styles.pick}
                            aria-pressed={isActive}
                            onClick={() => setSelectedId(design.id)}
                            style={designVars(design)}
                          >
                            <span className={styles.pickNum}>{padRank(index + 1)}</span>
                            <span className={styles.pickThumb}>
                              <Image
                                src={design.thumb}
                                alt=""
                                width={42}
                                height={42}
                                sizes="42px"
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                              />
                            </span>
                            <span className={styles.pickBody}>
                              <span className={styles.pickTitle}>{design.title}</span>
                              <span className={styles.pickMeta}>
                                {design.madeFor || categoryLabel(design.category)} ·{" "}
                                {design.seasonYear || "2026"}
                              </span>
                            </span>
                            <span className={styles.pickGo} aria-hidden="true">
                              {isActive ? (
                                <span className={styles.pickLiveDot} />
                              ) : (
                                <ArrowUpRight size={15} strokeWidth={1.9} />
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </div>
          )}

          {active ? (
            <p className={`${styles.note} ${styles.jerseysNote}`}>
              <span className={styles.noteDot} aria-hidden="true" />
              Tap a jersey to spin it in 3D. Send its design code on WhatsApp to
              order.
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}
