"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Keeps old `/#section` deep links working after client navigation. */
export default function HashScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    let frame = 0;
    let cancelled = false;
    const scroll = () => {
      if (cancelled) return;
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (frame++ < 90) {
        requestAnimationFrame(scroll);
      }
    };
    const timer = window.setTimeout(scroll, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
