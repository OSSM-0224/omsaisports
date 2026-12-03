"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import TopstitchTransition from "@/components/theme/TopstitchTransition";
import HashScroll from "@/components/HashScroll";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <TopstitchTransition />
      <HashScroll />
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeProvider>
  );
}
