"use client";

import { useEffect, useLayoutEffect, useState } from "react";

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
    <div className={`site-preloader${leaving ? " is-leaving" : ""}`} aria-hidden="true">
      <div className="hero-preloader-inner">
        <p className="hero-preloader-brand">
          <span className="hero-preloader-word">
            <span className="hero-preloader-word-inner">OM SAI</span>
          </span>
          <span className="hero-preloader-word hero-preloader-word--accent">
            <span className="hero-preloader-word-inner">SPORTS</span>
          </span>
        </p>
        <div className="hero-preloader-line">
          <span className="hero-preloader-line-fill" />
        </div>
      </div>
    </div>
  );
}
