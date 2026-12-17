"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import styles from "./Preloader.module.scss";

const PRELOADER_MS = 1400;
const STORAGE_KEY = "oss-preloader-seen";
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function Preloader() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  useIsoLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        setDone(true);
        return;
      }
    } catch {
      // ignore storage errors
    }

    setShow(true);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {}
      setLeaving(true);
      setDone(true);
      return;
    }

    const leave = window.setTimeout(() => setLeaving(true), PRELOADER_MS);
    const finish = window.setTimeout(() => {
      setDone(true);
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {}
    }, PRELOADER_MS + 700);

    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(finish);
    };
  }, []);

  useEffect(() => {
    if (!show || done) return;
    const root = document.documentElement;
    root.classList.add("preloader-active");
    return () => {
      root.classList.remove("preloader-active");
    };
  }, [show, done]);

  if (!show || done) return null;

  return (
    <div className={`${styles.sitePreloader}${leaving ? " is-leaving" : ""}`} aria-hidden="true">
      <div className={styles.heroPreloaderInner}>
        <p className={styles.heroPreloaderBrand}>
          <span className={styles.heroPreloaderWord}>
            <span className={styles.heroPreloaderWordInner}>OM SAI</span>
          </span>
          <span className={`${styles.heroPreloaderWord} ${styles.heroPreloaderWordAccent}`}>
            <span className={styles.heroPreloaderWordInner}>SPORTS</span>
          </span>
        </p>
        <div className={styles.heroPreloaderLine}>
          <span className={styles.heroPreloaderLineFill} />
        </div>
      </div>
    </div>
  );
}
