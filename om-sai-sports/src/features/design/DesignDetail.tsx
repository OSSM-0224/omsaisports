"use client";

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Box, Copy, ExternalLink, MessageCircle, Sparkles } from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../sections/Footer";
import { buildDesignInquiryMessage, buildWhatsAppUrl } from "../../lib/config";
import type { Design } from "../../types";
import type { JerseyDesign } from "../../lib/designs";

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

function getCraftNotes(manifestDesign?: JerseyDesign | null): string[] {
  if (manifestDesign?.category === "festival") {
    return ["Sublimation print", "Custom artwork placement", "Made to order in Navi Mumbai"];
  }
  return ["Sublimation print", "Custom name and number", "Made to order in Navi Mumbai"];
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
  const craftNotes = useMemo(() => getCraftNotes(manifestDesign), [manifestDesign]);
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
      <main className="dp-page">
        <div className="dp-shell">
          <div className="dp-topbar">
            <Link className="dp-back" href="/designs" data-cursor="BACK">
              <span className="dp-back-icon" aria-hidden="true"><ArrowLeft size={16} /></span>
              <span>Back to archive</span>
            </Link>
            <div className="dp-topbar-right">
              <span className="dp-kicker">OM SAI SPORTS / CUSTOM JERSEY</span>
              <span className="dp-id-pill">{design.id}</span>
            </div>
          </div>

          <section className="dp-hero" aria-label={`${design.title} details`}>
            <div className="dp-visual">
              <div className="dp-visual-stage">
                <div
                  className="dp-visual-glow"
                  style={{ background: `radial-gradient(ellipse 60% 50% at 50% 40%, ${manifestDesign?.accent || "#E8652B"}33, transparent 70%)` }}
                  aria-hidden="true"
                />
                <div className="dp-visual-frame">
                  <img
                    src={showImage}
                    alt={design.alt || design.title}
                    className="dp-visual-img"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
                <div className="dp-visual-meta">
                  <span className="dp-visual-meta-left">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>{manifestDesign?.tag || design.category}</span>
                  </span>
                  <span className="dp-visual-meta-right">{season}</span>
                </div>
              </div>

              <div className="dp-visual-controls">
                {hasMockup && (
                  <div className="dp-toggle" role="radiogroup" aria-label="Image view">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={activeImage === "design"}
                      className={`dp-toggle-btn ${activeImage === "design" ? "is-active" : ""}`}
                      onClick={() => setActiveImage("design")}
                    >
                      Design
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={activeImage === "mockup"}
                      className={`dp-toggle-btn ${activeImage === "mockup" ? "is-active" : ""}`}
                      onClick={() => setActiveImage("mockup")}
                    >
                      Mockup
                    </button>
                  </div>
                )}
                {canOpen3D && (
                  <button type="button" className="dp-3d-btn" onClick={() => setViewerOpen(true)} data-cursor="3D VIEW">
                    <Box size={16} aria-hidden="true" />
                    <span>View in 3D</span>
                  </button>
                )}
              </div>
            </div>

            <div className="dp-copy">
              <p className="dp-eyebrow">
                <span className="dp-eyebrow-line" aria-hidden="true" />
                <span>Custom teamwear</span>
              </p>

              <h1 className="dp-title">
                <span className="dp-title-main">{design.title}</span>
                {jerseyNumber && <span className="dp-title-number" aria-label={`Jersey number ${jerseyNumber}`}>{jerseyNumber}</span>}
              </h1>

              <p className="dp-lead">
                {design.description ||
                  `A custom ${design.category.toLowerCase()} jersey design by OM SAI SPORTS, made in Navi Mumbai. Personalised with your team name, player numbers, colours and logo using premium sublimation printing.`}
              </p>

              <div className="dp-chips" aria-label="Categories">
                {typeChips.map((chip) => (
                  <span key={chip.label} className={`dp-chip dp-chip--${chip.tone}`}>{chip.label}</span>
                ))}
              </div>

              <div className="dp-spec-grid">
                <div className="dp-spec">
                  <span className="dp-spec-label">Design ID</span>
                  <span className="dp-spec-value dp-spec-value--mono">{design.id}</span>
                </div>
                <div className="dp-spec">
                  <span className="dp-spec-label">Season</span>
                  <span className="dp-spec-value">{season}</span>
                </div>
                <div className="dp-spec">
                  <span className="dp-spec-label">Made by</span>
                  <span className="dp-spec-value">OM SAI SPORTS</span>
                </div>
                <div className="dp-spec">
                  <span className="dp-spec-label">Colours</span>
                  <span className="dp-spec-value dp-colors">
                    {colors.length > 0 ? (
                      <>
                        <span className="dp-color-dots" aria-hidden="true">
                          {colors.map((c, i) => (
                            <span key={`${c}-${i}`} className="dp-color-dot" style={{ backgroundColor: c }} />
                          ))}
                        </span>
                        <span className="dp-color-count">{colors.length} colour{colors.length > 1 ? "s" : ""}</span>
                      </>
                    ) : (
                      <span className="dp-color-count">Custom</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="dp-craft">
                <span className="dp-craft-label">The making</span>
                <ul className="dp-craft-list">
                  {craftNotes.map((note) => (
                    <li key={note} className="dp-craft-item">
                      <span className="dp-craft-mark" aria-hidden="true" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="dp-actions">
                <a className="dp-btn dp-btn--primary" href={waLink} target="_blank" rel="noreferrer" data-cursor="ENQUIRE">
                  <MessageCircle size={17} aria-hidden="true" />
                  <span>Get this for your team</span>
                  <ExternalLink size={15} aria-hidden="true" className="dp-btn-ext" />
                </a>
                <button type="button" className="dp-btn dp-btn--ghost" onClick={copyLink} data-cursor="COPY LINK">
                  <Copy size={15} aria-hidden="true" />
                  <span>{copied ? "Link copied" : "Copy link"}</span>
                </button>
              </div>

              <p className="dp-note">
                <span className="dp-note-dot" aria-hidden="true" />
                <span>Share your team name, colours, and size count on WhatsApp. We will handle the rest.</span>
              </p>
            </div>
          </section>

          <section className="dp-story" aria-label="What you get with this custom jersey">
            <div className="dp-story-card">
              <p className="dp-story-index">01</p>
              <h2 className="dp-story-title">Your colours, your name</h2>
              <p className="dp-story-text">Every custom jersey is personalised for your team. Choose your colours, add player names, numbers, and your school or club logo, placed exactly the way you want.</p>
            </div>
            <div className="dp-story-card">
              <p className="dp-story-index">02</p>
              <h2 className="dp-story-title">Print that lasts</h2>
              <p className="dp-story-text">We use full sublimation printing on quality sports fabric so the colours stay sharp, the design stays breathable, and the jersey holds up match after match.</p>
            </div>
            <div className="dp-story-card">
              <p className="dp-story-index">03</p>
              <h2 className="dp-story-title">Made in Navi Mumbai</h2>
              <p className="dp-story-text">Designed and manufactured by OM SAI SPORTS in Navi Mumbai since 2000. Trusted by schools, colleges, academies and clubs across Maharashtra for custom sports teamwear.</p>
            </div>
          </section>

          {related.length > 0 && (
            <section className="dp-related" aria-label="More designs">
              <div className="dp-related-head">
                <div>
                  <p className="dp-related-kicker">More from the archive</p>
                  <h2 className="dp-related-title">More designs, <em>same craft.</em></h2>
                </div>
                <Link className="dp-related-all" href="/designs">
                  <span>See all designs</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="dp-related-grid">
                {related.map((item) => (
                  <Link className="dp-related-card" href={`/design/${item.id}`} key={item.id} data-cursor="VIEW">
                    <div className="dp-related-media">
                      <img src={item.imageUrl} alt={item.alt || item.title} loading="lazy" decoding="async" />
                    </div>
                    <div className="dp-related-meta">
                      <span className="dp-related-id">{item.category} / {item.id}</span>
                      <h3 className="dp-related-name">{item.title}</h3>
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
