"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { MoveHorizontal, RotateCcw } from "lucide-react";

import { getViewerPalette, STAGE_CONFIG } from "@/components/design-viewer/config";
import type { HotspotElementMap } from "@/components/design-viewer/HotspotOverlay";
import type { StageApi } from "@/components/design-viewer/ThreeStage";
import { useTheme } from "@/components/theme/ThemeProvider";
import { createSpinState } from "@/lib/spin";
import type { JerseyDesign } from "@/lib/designs";
import styles from "./BestSellers.module.scss";

// Three.js stays out of the initial home bundle: the stage chunk is only
// requested when the 2026 section gets close to the viewport.
const ThreeStage = dynamic(() => import("@/components/design-viewer/ThreeStage"), {
  ssr: false,
});

function padRank(value: number) {
  return String(value).padStart(2, "0");
}

function detectWebGL() {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
    const supported = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return supported;
  } catch {
    return false;
  }
}

function detectLowEnd() {
  if (typeof navigator === "undefined") return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return (navigator.hardwareConcurrency ?? 8) <= 4 || memory <= 4;
}

type Props = {
  design: JerseyDesign;
  rank: number;
  total: number;
};

/**
 * Inline 3D stage for the best-selling jersey section.
 * Left side of the split: drag-rotating jersey, with the flat render as the
 * poster until the WebGL scene is ready (or when WebGL is unavailable).
 */
export default function BestSellerStage({ design, rank, total }: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<StageApi | null>(null);
  const introRef = useRef(0);
  const spinRef = useRef(createSpinState(0.35));
  const hotspotRegistry = useRef<HotspotElementMap>(new Map());
  const firstDesignRef = useRef(true);

  const { theme } = useTheme();
  const [canMount, setCanMount] = useState(false);
  const [inView, setInView] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [dustCount, setDustCount] = useState<number>(STAGE_CONFIG.dust.desktopCount);
  const [loaded, setLoaded] = useState(false);
  const [interacted, setInteracted] = useState(false);

  const palette = useMemo(() => getViewerPalette(design, theme), [design, theme]);

  useEffect(() => {
    setWebgl(detectWebGL());
    setDustCount(
      detectLowEnd()
        ? 0
        : window.innerWidth <= 600
          ? STAGE_CONFIG.dust.mobileCount
          : STAGE_CONFIG.dust.desktopCount,
    );

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setCanMount(true);
      setInView(true);
      return;
    }

    const mountObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCanMount(true);
          mountObserver.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );
    const viewObserver = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.08 },
    );
    mountObserver.observe(node);
    viewObserver.observe(node);
    return () => {
      mountObserver.disconnect();
      viewObserver.disconnect();
    };
  }, []);

  // A new pick gets a fresh camera and starts spinning again.
  useEffect(() => {
    if (firstDesignRef.current) {
      firstDesignRef.current = false;
      return;
    }
    setInteracted(false);
    apiRef.current?.reset();
  }, [design.id]);

  const resetView = () => {
    setInteracted(false);
    apiRef.current?.reset();
  };

  const showCanvas = webgl && canMount;
  const ready = showCanvas && loaded;
  const style = {
    "--jc": palette.dc,
    "--jc2": palette.dc2,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={styles.stageCard}
      style={style}
      role="group"
      aria-label={`${design.title} 3D preview`}
    >
      <span className={styles.stageGhost} aria-hidden="true">
        {padRank(rank)}
      </span>

      {/* Poster: always there for no-WebGL / reduced data, fades out once WebGL is live. */}
      <Image
        className={styles.stagePoster}
        data-hidden={ready ? "true" : "false"}
        src={design.thumb}
        alt={`${design.title} jersey preview`}
        fill
        sizes="(max-width: 900px) 92vw, 700px"
        loading="lazy"
        decoding="async"
        draggable={false}
      />

      {showCanvas ? (
        <div className={styles.stageCanvas} data-ready={loaded ? "true" : "false"} aria-hidden="true">
          <ThreeStage
            design={design}
            theme={theme}
            reducedMotion={reducedMotion}
            autoRotate={inView && !reducedMotion && !interacted}
            dustCount={reducedMotion ? 0 : dustCount}
            glow={palette.glow}
            accent={palette.dc}
            hotspotRegistry={hotspotRegistry}
            introRef={introRef}
            spinRef={spinRef}
            apiRef={apiRef}
            onInteracted={() => setInteracted(true)}
            onLoaded={() => setLoaded(true)}
            enableZoom={false}
            fallback={null}
          />
        </div>
      ) : null}

      <div className={styles.stageTop}>
        <span className={styles.stageLive}>
          <i aria-hidden="true" />
          3D view
        </span>
        <span className={styles.stageCount}>
          {padRank(rank)} / {padRank(total)}
        </span>
      </div>

      <div className={styles.stageBottom}>
        {webgl ? (
          showCanvas && !loaded ? (
            <span className={styles.stageHint} role="status">
              <span className={styles.stageSpinner} aria-hidden="true" />
              Preparing 3D view
            </span>
          ) : (
            <span className={styles.stageHint}>
              <MoveHorizontal size={15} strokeWidth={1.7} aria-hidden="true" />
              Drag to rotate
            </span>
          )
        ) : (
          <span className={styles.stageHint}>Jersey preview</span>
        )}

        {ready ? (
          <button
            type="button"
            className={styles.stageReset}
            onClick={resetView}
            aria-label="Reset 3D view and start spinning again"
            title="Reset view"
          >
            <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
