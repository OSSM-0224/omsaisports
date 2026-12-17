"use client";

import { useRef } from "react";
import { Moon, Sun } from "lucide-react";
import styles from "./ThemeToggle.module.scss";
import { STITCH_LABELS } from "./theme";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle({ floating = false }: { floating?: boolean }) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const { theme, technique, toggleTheme } = useTheme();
  const nextLabel = theme === "dark" ? "light" : "dark";

  const onClick = () => {
    const rect = ref.current?.getBoundingClientRect();
    toggleTheme(
      rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : undefined,
    );
  };

  return (
    <button
      ref={ref}
      type="button"
      className={`${styles.themeToggle}${floating ? ` ${styles.themeToggleFloating}` : ""}`}
      onClick={onClick}
      aria-label={`Switch to ${nextLabel} theme. Topstitch technique: ${STITCH_LABELS[technique]}`}
      title={`Topstitch · ${STITCH_LABELS[technique]}`}
      data-cursor={theme === "dark" ? "LIGHT" : "DARK"}
    >
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
