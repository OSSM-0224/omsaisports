"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { BRAND, buildWhatsAppUrl } from "@/lib/config";
import { SITE_URL } from "@/lib/seo";
import {
  ArrowGlyph,
  GlobeGlyph,
  InstagramGlyph,
  JerseyGlyph,
  MailGlyph,
  NfcGlyph,
  WhatsAppGlyph,
} from "./TapIcons";
import styles from "./Tap.module.scss";

const whatsappMessage =
  "Hi OM SAI SPORTS! I tapped your NFC card. I'd like to know more about custom jerseys.";
const emailSubject = "Custom jersey enquiry - OM SAI SPORTS NFC card";
const websiteLabel = SITE_URL.replace(/^https?:\/\//, "");

type TapAction = {
  id: string;
  label: string;
  detail: string;
  href: string;
  color: string;
  external?: boolean;
  icon: ReactNode;
};

const actions: TapAction[] = [
  {
    id: "designs",
    label: "Jersey designs",
    detail: "Browse the full archive",
    href: "/designs",
    color: "#FF5A00",
    icon: <JerseyGlyph />,
  },
  {
    id: "website",
    label: "Website",
    detail: websiteLabel,
    href: SITE_URL,
    color: "#A9C7FF",
    icon: <GlobeGlyph />,
  },
  {
    id: "email",
    label: "Email",
    detail: BRAND.email,
    href: `mailto:${BRAND.email}?subject=${encodeURIComponent(emailSubject)}`,
    color: "#F3C86B",
    icon: <MailGlyph />,
  },
  {
    id: "instagram",
    label: "Instagram",
    detail: BRAND.instagramHandle,
    href: BRAND.instagramUrl,
    color: "#EE2A7B",
    external: true,
    icon: <InstagramGlyph />,
  },
];

function tapFeedback() {
  if (typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(8);
  } catch {
    /* haptics are a nice-to-have */
  }
}

export default function TapCard() {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;

      const settled =
        Math.abs(targetX - currentX) < 0.0008 &&
        Math.abs(targetY - currentY) < 0.0008;

      if (settled) {
        currentX = targetX;
        currentY = targetY;
      }

      card.style.setProperty("--tap-rx", `${(-currentY * 2.8).toFixed(2)}deg`);
      card.style.setProperty("--tap-ry", `${(currentX * 3.4).toFixed(2)}deg`);

      if (settled && targetX === 0 && targetY === 0) {
        card.classList.remove("is-tilting");
      }

      raf = settled ? 0 : requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      const rect = card.getBoundingClientRect();
      targetX = (event.clientX - rect.left) / rect.width - 0.5;
      targetY = (event.clientY - rect.top) / rect.height - 0.5;
      card.classList.add("is-tilting");
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    card.addEventListener("pointermove", onPointerMove);
    card.addEventListener("pointerleave", onPointerLeave);

    return () => {
      card.classList.remove("is-tilting");
      card.removeEventListener("pointermove", onPointerMove);
      card.removeEventListener("pointerleave", onPointerLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={styles["tap-page"]}>
      <div className={styles["tap-bg"]} aria-hidden="true">
        <span className={`${styles["tap-bg__glow"]} ${styles["tap-bg__glow--a"]}`} />
        <span className={`${styles["tap-bg__glow"]} ${styles["tap-bg__glow--b"]}`} />
        <span className={styles["tap-bg__noise"]} />
        <span className={styles["tap-bg__word"]}>TAP</span>
      </div>

      <span className={`${styles["tap-rail"]} ${styles["tap-rail--left"]}`} aria-hidden="true">
        Custom teamwear - Since 2000
      </span>
      <span className={`${styles["tap-rail"]} ${styles["tap-rail--right"]}`} aria-hidden="true">
        Navi Mumbai - India
      </span>

      <main className={styles["tap-stage"]}>
        <div className={styles["tap-card-frame"]}>
          <article className={styles["tap-card"]} ref={cardRef}>
            <header className={styles["tap-topbar"]}>
              <div className={styles["tap-brand"]}>
                <span className={styles["tap-brand__mark"]}>
                  <img
                    src="/brand/oss-shield-sm.webp"
                    alt=""
                    width={24}
                    height={30}
                  />
                </span>
                <span className={styles["tap-brand__text"]}>
                  <b>
                    OM SAI <em>SPORTS</em>
                  </b>
                  <small>Custom jersey studio</small>
                </span>
              </div>
            </header>

            <section className={styles["tap-hero"]}>
              <div className={styles["tap-emblem"]} aria-hidden="true">
                <span className={styles["tap-emblem__orbit"]} />
                <span className={styles["tap-emblem__disc"]}>
                  <img
                    src="/brand/oss-shield-sm.webp"
                    alt=""
                    width={44}
                    height={55}
                  />
                </span>
                <span className={styles["tap-emblem__signal"]}>
                  <NfcGlyph />
                </span>
              </div>

              <h1 className={styles["tap-title"]}>
                OM SAI
                <br />
                <em>SPORTS</em>
              </h1>
              <p className={styles["tap-tagline"]}>
                Custom jerseys for teams that <strong>mean it.</strong>
              </p>
              <div className={styles["tap-chips"]} aria-label="Specialities">
                <span>Team kits</span>
                <span>School &amp; college</span>
                <span>Tournaments</span>
              </div>
            </section>

            <a
              className={styles["tap-primary"]}
              href={buildWhatsAppUrl(whatsappMessage)}
              target="_blank"
              rel="noreferrer noopener"
              onPointerDown={tapFeedback}
            >
              <span
                className={`${styles["tap-icon3d"]} ${styles["tap-icon3d--primary"]}`}
                data-icon="whatsapp"
                aria-hidden="true"
              >
                <WhatsAppGlyph />
              </span>
              <span className={styles["tap-primary__copy"]}>
                <b>Chat on WhatsApp</b>
                <small>Tap to start your jersey enquiry</small>
              </span>
              <span className={styles["tap-primary__arrow"]} aria-hidden="true">
                <ArrowGlyph />
              </span>
            </a>

            <div className={styles["tap-divider"]}>
              <span>Quick links</span>
              <i aria-hidden="true" />
            </div>

            <nav className={styles["tap-links"]} aria-label="Find OM SAI SPORTS">
              {actions.map((action, index) => (
                <a
                  key={action.id}
                  className={styles["tap-action"]}
                  href={action.href}
                  target={action.external ? "_blank" : undefined}
                  rel={action.external ? "noreferrer noopener" : undefined}
                  onPointerDown={tapFeedback}
                  style={
                    {
                      "--icon-color": action.color,
                      "--i": index,
                    } as CSSProperties
                  }
                >
                  <span
                    className={styles["tap-icon3d"]}
                    data-icon={action.id}
                    aria-hidden="true"
                  >
                    {action.icon}
                  </span>
                  <span className={styles["tap-action__copy"]}>
                    <b>{action.label}</b>
                    <small title={action.detail}>{action.detail}</small>
                  </span>
                  <span className={styles["tap-action__arrow"]} aria-hidden="true">
                    <ArrowGlyph />
                  </span>
                </a>
              ))}
            </nav>

            <footer className={styles["tap-footer"]}>
              <span>Navi Mumbai · Since 2000</span>
              <span>{BRAND.phoneDisplay}</span>
            </footer>
          </article>
        </div>

        <p className={styles["tap-credit"]}>
          NFC digital card <span aria-hidden="true">/</span> OM SAI SPORTS
        </p>
      </main>
    </div>
  );
}
