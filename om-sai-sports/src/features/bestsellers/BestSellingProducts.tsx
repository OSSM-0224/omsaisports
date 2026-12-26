"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";

import { buildWhatsAppUrl } from "../../lib/config";
import styles from "./BestSellingProducts.module.scss";

/* ── Our best selling products: magazine cover ────────────────────────
   One large featured product on a color-blocked cover; the thumbnail
   rail switches it. Giant outlined masthead, marching jersey stripes,
   staggered copy reveal and a name ticker along the bottom edge.     */

type Product = {
  id: string;
  name: string;
  hint: string;
  /** Giant outlined masthead word shown on the cover for this product. */
  masthead: string;
  /** Small chip label on the stage corner. */
  label: string;
  tag?: string;
  image?: string;
  imageAlt?: string;
};

const PRODUCTS: Product[] = [
  {
    id: "all-over-sublimation-jersey",
    name: "All-Over Sublimation Jersey",
    hint: "Front, back, sleeves & collar print.",
    masthead: "Jerseys",
    label: "Team jersey",
    tag: "Most ordered",
    image: "/products/all-over-jersey-front-back.webp",
    imageAlt: "Front and back view of a custom all-over sublimation jersey",
  },
  {
    id: "front-back-jersey",
    name: "Front & Back Jersey",
    hint: "Front and back panel print.",
    masthead: "Jerseys",
    label: "Team jersey",
    image: "/products/front-back-jersey-cutout.webp",
    imageAlt: "Front and back view of a maroon front and back sublimation jersey",
  },
  {
    id: "shorts",
    name: "Shorts",
    hint: "Team shorts in your colours.",
    masthead: "Shorts",
    label: "Team shorts",
    image: "/products/shorts-products.webp",
    imageAlt: "Team shorts in team colours",
  },
  {
    id: "track-pant",
    name: "Track Pant",
    hint: "Match-day track pant, printed or plain.",
    masthead: "Track",
    label: "Track pant",
  },
  {
    id: "cap",
    name: "Cap",
    hint: "Crest or number, stitched or printed.",
    masthead: "Cap",
    label: "Headwear",
  },
];

function orderHref(product: Product) {
  return buildWhatsAppUrl(
    `Hi OM SAI SPORTS, I want to order: ${product.name}. Please share the price and bulk order details.`,
  );
}

export default function BestSellingProducts() {
  const [activeId, setActiveId] = useState(PRODUCTS[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const active = PRODUCTS.find((product) => product.id === activeId) ?? PRODUCTS[0];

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

        {/* ── The cover ── */}
        <div className={styles.cover}>
          {/* Masthead + marching stripe band. Re-keyed per product so the
              reveal and the stripe march replay on every switch. */}
          <div className={styles.mastheadWrap} key={active.id}>
            <p className={styles.masthead} aria-hidden="true">
              {active.masthead}
            </p>
            <span className={styles.stripeBar} aria-hidden="true" />
          </div>

          <div className={styles.coverBody}>
            {/* Color-blocked copy panel: left-aligned, own lane, never
                sits on top of the product. */}
            <div className={styles.copy}>
              <div className={styles.copySwap} key={active.id}>
                {active.tag ? <span className={styles.tag}>{active.tag}</span> : null}

                <h3 className={styles.productName}>{active.name}</h3>

                <p className={styles.hint}>{active.hint}</p>

                <a
                  className={styles.orderBtn}
                  href={orderHref(active)}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="ORDER"
                  aria-label={`Order ${active.name} on WhatsApp`}
                >
                  Order on WhatsApp
                </a>
              </div>

              <p className={styles.copyFoot}>Est. 2000 — Navi Mumbai</p>
              <span className={styles.copyStripes} aria-hidden="true" />
            </div>

            {/* Featured stage: cutout fills the panel with object-fit
                contain, so it is never cropped. */}
            <div className={styles.stage}>
              <span className={styles.stageTag}>{active.label}</span>
              <span className={styles.stageCorner} aria-hidden="true">
                Navi Mumbai
              </span>
              <span className={styles.stageStripes} aria-hidden="true" />

              <div className={styles.stageSwap} key={active.id}>
                {active.image ? (
                  <div className={styles.stageMedia}>
                    <Image
                      src={active.image}
                      alt={active.imageAlt || active.name}
                      fill
                      sizes="(max-width: 699px) 90vw, (max-width: 1099px) 58vw, 60vw"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                ) : (
                  <div className={styles.stageType}>
                    <span className={styles.stageWord}>{active.masthead}</span>
                    <span className={styles.stageNote}>Made to order</span>
                  </div>
                )}
              </div>
            </div>

            {/* Thumbnail rail: switches the featured product. */}
            <div className={styles.rail} role="group" aria-label="Choose a product">
              <span className={styles.railHint}>The lineup — tap to switch</span>

              <div className={styles.railTrack}>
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
                            sizes="96px"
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
                      <span className={styles.tabName}>{product.name}</span>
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

        <p className={styles.note}>
          <span className={styles.noteDot} aria-hidden="true" />
          Pick a thumbnail to switch the cover. Order straight from WhatsApp.
        </p>
      </div>
    </section>
  );
}