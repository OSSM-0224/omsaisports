import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import "./design-card.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type DesignCardDesign = {
  designId: string;
  title: string;
  madeFor: string;
  seasonYear: string;
  jerseyNumber: string;
  colors: [string, string] | string[];
  specs: string[];
  frontUrl?: string;
  backUrl?: string;
  compositeUrl?: string;
  isNew?: boolean;
};

type Props = {
  design: DesignCardDesign;
  onOpen: () => void;
  className?: string;
  eager?: boolean;
};

function normalizeAcronyms(value: string) {
  return value.replace(/\b([A-Z]{2,})\b/g, (_, acronym: string) => acronym.toLowerCase());
}

export default function DesignCard({ design, onOpen, className = "", eager = false }: Props) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const dc = design.colors[0] || "#6B0F1A";
  const dc2 = design.colors[1] || "#E8DCC0";
  const swatches = design.colors.slice(0, 4);
  const imageSrc = design.compositeUrl || design.frontUrl;
  const alt = `Jersey design ${design.designId} — front and back`;

  useGSAP(
    () => {
      const card = cardRef.current;
      if (!card) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(card, { autoAlpha: 0, y: 24 });

        const reveal = () =>
          gsap.to(card, {
            autoAlpha: 1,
            y: 0,
            duration: 0.5,
            ease: "power3.out",
            overwrite: "auto",
          });

        ScrollTrigger.create({
          trigger: card,
          start: "top 90%",
          once: true,
          onEnter: reveal,
        });

        const rect = card.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.9) reveal();
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(card, { clearProps: "all", autoAlpha: 1, y: 0 });
      });

      return () => mm.revert();
    },
    { scope: cardRef }
  );

  const handleClick = () => onOpen();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      className={`dc-card ${className}`.trim()}
      style={{ "--dc": dc, "--dc2": dc2 } as React.CSSProperties}
      aria-label={`${design.title}, made for ${design.madeFor}, open in 3D`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="dc-media">
        {imageSrc ? (
          <img
            className="dc-image"
            src={imageSrc}
            alt={alt}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
          />
        ) : (
          <span className="dc-image dc-image-empty">Design preview</span>
        )}
      </div>

      <div className="dc-body">
        <p className="dc-meta">
          <span style={{ fontVariantCaps: "all-small-caps" }}>{normalizeAcronyms(design.designId)}</span>
          <span className="dc-meta-dot" aria-hidden="true">
            ·
          </span>
          {design.seasonYear}
        </p>

        <h3 className="dc-title">{design.title}</h3>

        <div className="dc-foot">
          <span className="dc-made-for" title={`Made for ${design.madeFor}`}>
            Made for {design.madeFor}
          </span>

          <span className="dc-foot-end">
            <span className="dc-swatches" aria-label="Design colours">
              {swatches.map((color, i) => (
                <span key={`${color}-${i}`} className="dc-swatch" style={{ background: color }} />
              ))}
            </span>
            <span className="dc-open" aria-hidden="true">
              <ArrowUpRight strokeWidth={1.8} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
