"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./Pagination.module.scss";

export const DEFAULT_PAGE_SIZE = 10;

/**
 * Shared pagination state for any list. Keeps the current page valid when the
 * list shrinks (deletes, filter changes, refreshes) and exposes the slice
 * bounds so callers can render `items.slice(start, end)`.
 */
export function usePagination(total: number, pageSize: number = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const safePageSize = Math.max(1, pageSize);
  const safeTotal = Math.max(0, total);
  const pageCount = Math.max(1, Math.ceil(safeTotal / safePageSize));

  // Never leave the user stranded on a page that no longer exists.
  useEffect(() => {
    setPage((current) => (current > pageCount ? pageCount : current));
  }, [pageCount]);

  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * safePageSize;
  const end = Math.min(start + safePageSize, safeTotal);

  return { page: safePage, setPage, pageCount, start, end };
}

/** Page numbers with ellipsis gaps: 1 … 4 5 6 … 12 */
function buildPages(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const pages: (number | "gap")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(pageCount - 1, page + 1);
  if (from > 2) pages.push("gap");
  for (let index = from; index <= to; index += 1) pages.push(index);
  if (to < pageCount - 1) pages.push("gap");
  pages.push(pageCount);
  return pages;
}

type PaginationProps = {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /** Total items across all pages; enables the "Showing x–y of z" summary. */
  total?: number;
  /** First and last item numbers (1-based, inclusive) on the current page. */
  from?: number;
  to?: number;
  /** Noun used in the aria-label and summary, e.g. "designs", "orders". */
  label?: string;
  className?: string;
};

export default function Pagination({
  page,
  pageCount,
  onChange,
  total,
  from,
  to,
  label = "results",
  className,
}: PaginationProps) {
  const pages = useMemo(() => buildPages(page, pageCount), [page, pageCount]);

  if (pageCount <= 1) return null;

  const go = (next: number) => {
    if (next < 1 || next > pageCount || next === page) return;
    onChange(next);
  };

  return (
    <nav
      className={`${styles.pagination}${className ? ` ${className}` : ""}`}
      aria-label={`${label} pagination`}
    >
      {typeof total === "number" && typeof from === "number" && typeof to === "number" ? (
        <p className={styles.summary} aria-live="polite">
          Showing <b>{from}</b>–<b>{to}</b> of <b>{total}</b> {label}
        </p>
      ) : null}

      <div className={styles.controls}>
        <button
          type="button"
          className={`${styles.btn} ${styles.navBtn}`}
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} aria-hidden="true" />
          <span className={styles.navLabel}>Prev</span>
        </button>

        {pages.map((item, index) =>
          item === "gap" ? (
            <span className={styles.gap} key={`gap-${index}`} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              type="button"
              key={item}
              className={`${styles.btn} ${styles.pageBtn}${item === page ? ` ${styles.isActive}` : ""}`}
              aria-current={item === page ? "page" : undefined}
              aria-label={`Page ${item}`}
              onClick={() => go(item)}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          className={`${styles.btn} ${styles.navBtn}`}
          onClick={() => go(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
        >
          <span className={styles.navLabel}>Next</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}