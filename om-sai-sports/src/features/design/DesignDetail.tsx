"use client";

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Box, Copy, ExternalLink, MessageCircle, Sparkles } from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../sections/Footer";
import { buildDesignInquiryMessage, buildWhatsAppUrl } from "../../lib/config";
import type { Design } from "../../types";
import type { JerseyDesign } from "../../lib/designs";
import styles from "./DesignDetail.module.scss";

const Design3DModal = lazy(() => import("../../components/Design3DModal"));

type Props = {
  design: Design;
  related: Design[];
  manifestDesign?: JerseyDesign | null;
  manifest?: JerseyDesign[];
};

type TypeChip = { label: string; tone: "accent" | "muted" };

function getTypeChips(design: Design, manifestDesign?: JerseyDesign | null): TypeChip[] {
  const cat = (manifestDesign?.category || design.category || "").toLowerCase();
  const id = (design.id || "").toLowerCase();
  const title = (design.title || "").toLowerCase();
  const madeFor = (manifestDesign?.madeFor || "").toLowerCase();
  const hay = `${id} ${title} ${madeFor}`;

  if (cat === "festival") {
    const chips: TypeChip[] = [{ label: "Festival", tone: "accent" }];
    if (hay.includes("ganpati")) chips.push({ label: "Ganpati", tone: "muted" });
    else if (hay.includes("devi") || hay.includes("navratri") || hay.includes("durga")) chips.push({ label: "Devi / Navratri", tone: "muted" });
    else if (hay.includes("govinda") || hay.includes("dahi")) chips.push({ label: "Govinda / Dahi Handi", tone: "muted" });
    else if (hay.includes("hanuman") || hay.includes("gadda")) chips.push({ label: "Hanuman Gadda", tone: "muted" });
    else chips.push({ label: "Festive Edition", tone: "muted" });
    return chips;
  }

  if (cat === "corporate" || hay.includes("corporate")) {
    const chips: TypeChip[] = [{ label: "Corporate", tone: "accent" }];
    if (manifestDesign?.madeFor) chips.push({ label: manifestDesign.madeFor, tone: "muted" });
    return chips;
  }

  const chips: TypeChip[] = [];
  if (cat === "school" || hay.includes("school") || hay.includes("nhps") || hay.includes("bvpt") || hay.includes("sahs") || hay.includes("ryan") || hay.includes("slhs") || hay.includes("xavier")) {
    chips.push({ label: "Schools", tone: "accent" });
  } else if (cat === "club" || hay.includes("club") || hay.includes("academy")) {
    chips.push({ label: "Clubs / Academy", tone: "accent" });
  } else if (hay.includes("league") || hay.includes("tournament")) {
    chips.push({ label: "Leagues", tone: "accent" });
  } else {
    chips.push({ label: "Sports", tone: "accent" });
    chips.push({ label: "Teams", tone: "muted" });
  }
  if (manifestDesign?.madeFor) chips.push({ label: manifestDesign.madeFor, tone: "muted" });
  return chips;
}

export default function DesignDetail({ design, related, manifestDesign, manifest }: Props) {
  const [copied, setCopied] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [activeImage, setActiveImage] = useState<"design" | "mockup">("design");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setActiveImage("design");
    setViewerOpen(false);
  }, [design.id]);

  const waLink = buildWhatsAppUrl(buildDesignInquiryMessage(design.id, design.title));
  const typeChips = useMemo(() => getTypeChips(design, manifestDesign), [design, manifestDesign]);
  const colors = manifestDesign?.colors?.length ? manifestDesign.colors : (manifestDesign?.accent ? [manifestDesign.accent] : []);
  const season = manifestDesign?.seasonYear || new Date(design.createdAt).getFullYear().toString();
  const jerseyNumber = manifestDesign?.jerseyNumber;

  const designImage = manifestDesign?.image || design.imageUrl;
  const thumbImage = manifestDesign?.thumb || design.imageUrl;
  const showImage = activeImage === "mockup" ? thumbImage : designImage;
  const hasMockup = Boolean(manifestDesign?.thumb && manifestDesign?.image && manifestDesign.thumb !== manifestDesign.image);

  const manifestIndex = manifestDesign && manifest ? manifest.findIndex((m) => m.id === manifestDesign.id) : -1;
  const canOpen3D = Boolean(manifestDesign && manifest && manifest.length > 0 && manifestIndex >= 0);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/design/${design.id}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className={`${styles["dp-page"]}`}>
        <div className={`${styles["dp-shell"]}`}>
          <div className={`${styles["dp-topbar"]}`}>
            <Link className={`${styles["dp-back"]}`} href="/designs" data-cursor="BACK">
              <span className={`${styles["dp-back-icon"]}`} aria-hidden="true"><ArrowLeft size={16} /></span>
              <span>Back to archive</span>
            </Link>
            <span className={`${styles["dp-id-pill"]}`}>{design.id}</span>
          </div>

          <section className={`${styles["dp-hero"]}`} aria-label={`${design.title} details`}>
            <div className={`${styles["dp-visual"]}`}>
              <div className={`${styles["dp-visual-stage"]}`}>
                <div
                  className={`${styles["dp-visual-glow"]}`}
                  style={{ background: `radial-gradient(ellipse 60% 50% at 50% 40%, ${manifestDesign?.accent || "#E8652B"}33, transparent 70%)` }}
                  aria-hidden="true"
                />
                <div className={`${styles["dp-visual-frame"]}`}>
                  <img
                    src={showImage}
                    alt={design.alt || design.title}
                    className={`${styles["dp-visual-img"]}`}
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
                <div className={`${styles["dp-visual-meta"]}`}>
                  <span className={`${styles["dp-visual-meta-left"]}`}>
                    <Sparkles size={13} aria-hidden="true" />
                    <span>{manifestDesign?.tag || design.category}</span>
                  </span>
                  <span className={`${styles["dp-visual-meta-right"]}`}>{season}</span>
                </div>
              </div>

              <div className={`${styles["dp-visual-controls"]}`}>
                {hasMockup && (
                  <div className={`${styles["dp-toggle"]}`} role="radiogroup" aria-label="Image view">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={activeImage === "design"}
                      className={`${styles["dp-toggle-btn"]} ${activeImage === "design" ? "is-active" : ""}`}
                      onClick={() => setActiveImage("design")}
                    >
                      Design
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={activeImage === "mockup"}
                      className={`${styles["dp-toggle-btn"]} ${activeImage === "mockup" ? "is-active" : ""}`}
                      onClick={() => setActiveImage("mockup")}
                    >
                      Mockup
                    </button>
                  </div>
                )}
                {canOpen3D && (
                  <button type="button" className={`${styles["dp-3d-btn"]}`} onClick={() => setViewerOpen(true)} data-cursor="3D VIEW">
                    <Box size={16} aria-hidden="true" />
                    <span>View in 3D</span>
                  </button>
                )}
              </div>
            </div>

            <div className={`${styles["dp-copy"]}`}>
              <h1 className={`${styles["dp-title"]}`}>
                <span className={`${styles["dp-title-main"]}`}>{design.title}</span>
                {jerseyNumber && <span className={`${styles["dp-title-number"]}`} aria-label={`Jersey number ${jerseyNumber}`}>{jerseyNumber}</span>}
              </h1>

              <p className={`${styles["dp-lead"]}`}>
                {design.description || `Custom ${design.category.toLowerCase()} jersey, made to order in Navi Mumbai.`}
              </p>

              <div className={`${styles["dp-chips"]}`} aria-label="Categories">
                {typeChips.map((chip) => (
                  <span key={chip.label} className={`${styles["dp-chip"]} dp-chip--${chip.tone}`}>{chip.label}</span>
                ))}
              </div>

              <div className={`${styles["dp-spec-grid"]}`}>
                <div className={`${styles["dp-spec"]}`}>
                  <span className={`${styles["dp-spec-label"]}`}>Season</span>
                  <span className={`${styles["dp-spec-value"]}`}>{season}</span>
                </div>
                <div className={`${styles["dp-spec"]}`}>
                  <span className={`${styles["dp-spec-label"]}`}>Colours</span>
                  <span className={`${styles["dp-spec-value"]} ${styles["dp-colors"]}`}>
                    {colors.length > 0 ? (
                      <>
                        <span className={`${styles["dp-color-dots"]}`} aria-hidden="true">
                          {colors.map((c, i) => (
                            <span key={`${c}-${i}`} className={`${styles["dp-color-dot"]}`} style={{ backgroundColor: c }} />
                          ))}
                        </span>
                        <span className={`${styles["dp-color-count"]}`}>{colors.length} colour{colors.length > 1 ? "s" : ""}</span>
                      </>
                    ) : (
                      <span className={`${styles["dp-color-count"]}`}>Custom</span>
                    )}
                  </span>
                </div>
              </div>

              <div className={`${styles["dp-actions"]}`}>
                <a className={`${styles["dp-btn"]} ${styles["dp-btn--primary"]}`} href={waLink} target="_blank" rel="noreferrer" data-cursor="ENQUIRE">
                  <MessageCircle size={17} aria-hidden="true" />
                  <span>Get this for your team</span>
                  <ExternalLink size={15} aria-hidden="true" className={`${styles["dp-btn-ext"]}`} />
                </a>
                <button type="button" className={`${styles["dp-btn"]} ${styles["dp-btn--ghost"]}`} onClick={copyLink} data-cursor="COPY LINK">
                  <Copy size={15} aria-hidden="true" />
                  <span>{copied ? "Link copied" : "Copy link"}</span>
                </button>
              </div>
            </div>
          </section>



          {related.length > 0 && (
            <section className={`${styles["dp-related"]}`} aria-label="More designs">
              <div className={`${styles["dp-related-head"]}`}>
                <h2 className={`${styles["dp-related-title"]}`}>More designs</h2>
                <Link className={`${styles["dp-related-all"]}`} href="/designs">
                  <span>See all</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className={`${styles["dp-related-grid"]}`}>
                {related.map((item) => (
                  <Link className={`${styles["dp-related-card"]}`} href={`/design/${item.id}`} key={item.id} data-cursor="VIEW">
                    <div className={`${styles["dp-related-media"]}`}>
                      <img src={item.imageUrl} alt={item.alt || item.title} loading="lazy" decoding="async" />
                    </div>
                    <div className={`${styles["dp-related-meta"]}`}>
                      <span className={`${styles["dp-related-id"]}`}>{item.category} / {item.id}</span>
                      <h3 className={`${styles["dp-related-name"]}`}>{item.title}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />

      {viewerOpen && manifestDesign && manifest && manifestIndex >= 0 && (
        <Suspense fallback={null}>
          <Design3DModal
            design={manifestDesign}
            designs={manifest}
            index={manifestIndex}
            opener={null}
            onSelect={(nextId) => {
              window.location.href = `/design/${nextId}`;
            }}
            onClose={() => setViewerOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}
