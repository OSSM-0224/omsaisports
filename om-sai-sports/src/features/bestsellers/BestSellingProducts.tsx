"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import { buildWhatsAppUrl } from "../../lib/config";
import styles from "./BestSellingProducts.module.scss";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/* ── Our best selling products: magazine cover ────────────────────────
   One large cutout-led cover; the 5-up rail switches it. Giant outlined
   masthead, jersey stripes, and one interruptible GSAP switch timeline.   */

type Product = {
  id: string;
  name: string;
  /** Compact rail label on phones, where each tab is ~56px wide. */
  shortName: string;
  hint: string;
  /** Giant outlined masthead word shown on the cover for this product. */
  masthead: string;
  image?: string;
  imageAlt?: string;
  /** Nudges a cutout upward inside its contain box (percent of box height). */
  lift?: number;
};

const PRODUCTS: Product[] = [
  {
    id: "all-over-sublimation-jersey",
    name: "All-Over Sublimation Jersey",
    shortName: "All-Over",
    hint: "Front, back, sleeves & collar print.",
    masthead: "Jerseys",
    image: "/products/all-over-jersey-front-back.webp",
    imageAlt: "Front and back view of a custom all-over sublimation jersey",
  },
  {
    id: "front-back-jersey",
    name: "Front & Back Jersey",
    shortName: "Front / Back",
    hint: "Front and back panel print.",
    masthead: "Jerseys",
    image: "/products/front-back-jersey-cutout.webp",
    imageAlt: "Front and back view of a maroon front and back sublimation jersey",
  },
  {
    id: "shorts",
    name: "Shorts",
    shortName: "Shorts",
    hint: "Team shorts in your colours.",
    masthead: "Shorts",
    image: "/products/shorts-products.webp",
    imageAlt: "Team shorts in team colours",
    lift: -3,
  },
  {
    id: "track-pant",
    name: "Track Pant",
    shortName: "Track Pant",
    hint: "Match-day track pant, printed or plain.",
    masthead: "Track",
  },
  {
    id: "cap",
    name: "Cap",
    shortName: "Cap",
    hint: "Crest or number, stitched or printed.",
    masthead: "Cap",
  },
];

function orderHref(product: Product) {
  return buildWhatsAppUrl(
    `Hi OM SAI SPORTS, I want to order: ${product.name}. Please share the price and bulk order details.`,
  );
}

export default function BestSellingProducts() {
  const rootRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const firstSwitch = useRef(true);
  const [activeId, setActiveId] = useState(PRODUCTS[0].id);

  const active = PRODUCTS.find((product) => product.id === activeId) ?? PRODUCTS[0];

  /* One authored scroll moment: masthead rises and the jersey stripe band
     pulls across as the cover enters view. No spatial move on reduced motion. */
  useGSAP(
    () => {
      const root = rootRef.current;
      const cover = root?.querySelector('[data-bsp="cover"]');
      const mast = root?.querySelector('[data-bsp="mast"]');
      const stripe = root?.querySelector('[data-bsp="stripe"]');
      if (!cover || !mast || !stripe) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const trigger = { trigger: cover, start: "top 88%", once: true };

        gsap.fromTo(
          mast,
          { y: 22, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out", scrollTrigger: trigger },
        );
        gsap.fromTo(
          stripe,
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.7, ease: "power4.out", scrollTrigger: trigger },
        );
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  /* Every tab press reverts the previous timeline through useGSAP cleanup,
     so rapid switching stays interruptible instead of stacking tweens. */
  useGSAP(
    () => {
      if (firstSwitch.current) {
        firstSwitch.current = false;
        return;
      }

      const root = rootRef.current;
      const mast = root?.querySelector('[data-bsp="mast"]');
      const stripe = root?.querySelector('[data-bsp="stripe"]');
      const stage = root?.querySelector('[data-bsp="stage"]');
      const copy = root?.querySelectorAll('[data-bsp="copy"]');
      if (!mast || !stripe || !stage || !copy?.length) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power3.out", overwrite: "auto" } })
          .fromTo(
            mast,
            { xPercent: -4, autoAlpha: 0 },
            { xPercent: 0, autoAlpha: 1, duration: 0.48 },
            0,
          )
          .fromTo(
            stripe,
            { x: -48, autoAlpha: 0.35 },
            { x: 0, autoAlpha: 1, duration: 0.62, ease: "power4.out" },
            0,
          )
          .fromTo(
            stage,
            { y: 12, scale: 0.94, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.52 },
            0.04,
          )
          .fromTo(
            copy,
            { y: 12, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.055 },
            0.08,
          );
      });

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [active.id] },
  );

  function focusTab(index: number) {
    const next = (index + PRODUCTS.length) % PRODUCTS.length;
    tabRefs.current[next]?.focus();
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        focusTab(index + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        focusTab(index - 1);
        break;
      case "Home":
        event.preventDefault();
        focusTab(0);
        break;
      case "End":
        event.preventDefault();
        focusTab(PRODUCTS.length - 1);
        break;
    }
  }

  return (
    <section
      id="products"
      ref={rootRef}
      className={styles.section}
      aria-labelledby="bs-products-title"
    >
      <div className={styles.wrap}>
        <header className={styles.head}>
          <div className={styles.headMain}>
            <h2 id="bs-products-title" className={styles.heading}>
              Our best selling <em>products.</em>
            </h2>
            <p className={styles.lede}>
              Jerseys, track pants, shorts and caps our teams keep reordering.
            </p>
          </div>
          <Link className={styles.headLink} href="/designs" data-cursor="ARCHIVE">
            See design archive
          </Link>
        </header>

        <div className={styles.cover} data-bsp="cover">
          {/* Giant outlined masthead + marching jersey stripe band. */}
          <div className={styles.mastheadWrap}>
            <p className={styles.masthead} data-bsp="mast" aria-hidden="true">
              {active.masthead}
            </p>
            <span className={styles.stripeBar} data-bsp="stripe" aria-hidden="true" />
          </div>

          <div className={styles.coverBody}>
            {/* Color-blocked copy panel: left-aligned, in its own lane. */}
            <div className={styles.copy}>
              <div className={styles.copySwap} key={active.id}>
                <h3 className={styles.productName} data-bsp="copy">
                  {active.name}
                </h3>
                <p className={styles.hint} data-bsp="copy">
                  {active.hint}
                </p>
                <a
                  className={styles.orderBtn}
                  data-bsp="copy"
                  href={orderHref(active)}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="ORDER"
                  aria-label={`Order ${active.name} on WhatsApp`}
                >
                  Order on WhatsApp
                </a>
              </div>
              <span className={styles.copyStripes} aria-hidden="true" />
            </div>

            {/* Featured stage: cutout fills the panel with object-fit
                contain, so it is never cropped. */}
            <div className={styles.stage}>
              <span className={styles.stageStripes} aria-hidden="true" />

              <div className={styles.stageSwap} key={active.id} data-bsp="stage">
                {active.image ? (
                  <div
                    className={styles.stageMedia}
                    style={{ "--image-lift": `${active.lift ?? 0}%` } as CSSProperties}
                  >
                    <Image
                      src={active.image}
                      alt={active.imageAlt || active.name}
                      fill
                      sizes="(max-width: 699px) 76vw, (max-width: 1099px) 46vw, 56vw"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                ) : (
                  <div className={styles.stageType}>
                    <span className={styles.stageWord}>{active.masthead}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 5-up rail: every product is reachable without scrolling. */}
            <div className={styles.rail}>
              <div className={styles.railTrack} role="group" aria-label="Choose a product">
                {PRODUCTS.map((product, index) => {
                  const isActive = product.id === active.id;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      ref={(node) => {
                        tabRefs.current[index] = node;
                      }}
                      className={styles.tab}
                      aria-pressed={isActive}
                      aria-label={`Show ${product.name}`}
                      onClick={() => setActiveId(product.id)}
                      onKeyDown={(event) => onTabKeyDown(event, index)}
                    >
                      <span className={styles.tabThumb}>
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt=""
                            width={96}
                            height={96}
                            sizes="52px"
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                            style={{ objectFit: "contain" }}
                          />
                        ) : (
                          <span className={styles.tabGlyph} aria-hidden="true">
                            {product.name.charAt(0)}
                          </span>
                        )}
                      </span>
                      <span className={styles.tabName}>
                        <span className={styles.tabFullName}>{product.name}</span>
                        <span className={styles.tabShortName}>{product.shortName}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Name ticker along the cover's bottom edge. Decorative: the
              same names are announced by the rail buttons. */}
          <div className={styles.marquee} aria-hidden="true">
            <div className={styles.marqueeTrack}>
              {[0, 1].map((group) => (
                <span className={styles.marqueeGroup} key={group}>
                  {PRODUCTS.map((product) => (
                    <span className={styles.marqueeItem} key={product.id}>
                      {product.name}
                      <i />
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
