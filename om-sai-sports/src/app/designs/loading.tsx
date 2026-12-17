import showcaseStyles from "@/components/DesignShowcase.module.scss";
import detailStyles from "@/features/design/DesignDetail.module.scss";

export default function LoadingDesigns() {
  return (
    <div className={`${showcaseStyles["ds-site"]} ${showcaseStyles["ds-archive-page"]}`} aria-busy="true" aria-label="Loading designs">
      <header className="site-head" role="banner">
        <div className="glass-pill">
          <div className="brand-lockup" aria-hidden="true">
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 34, height: 42, borderRadius: 6 }} />
            <div style={{ display: "grid", gap: 6 }}>
              <div className={`${detailStyles["dp-skel"]}`} style={{ width: 120, height: 12 }} />
              <div className={`${detailStyles["dp-skel"]}`} style={{ width: 100, height: 8 }} />
            </div>
          </div>
          <div className="pill-nav" aria-hidden="true">
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 44, height: 10 }} />
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 52, height: 10 }} />
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 52, height: 10 }} />
          </div>
          <div className="pill-actions" aria-hidden="true">
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 42, height: 42, borderRadius: 999 }} />
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 120, height: 42, borderRadius: 999 }} />
          </div>
        </div>
      </header>

      <main className={`${showcaseStyles["ds-archive-main"]}`}>
        <section className={`${showcaseStyles["ds-archive-masthead"]}`}>
          <div className={`${showcaseStyles["ds-archive-copy"]}`}>
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: "min(520px, 90%)", height: 54, marginBottom: 12 }} />
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: "min(320px, 65%)", height: 54, marginBottom: 18 }} />
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 240, height: 16 }} />
          </div>
          <div className={`${showcaseStyles["ds-archive-side"]}`}>
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 160, height: 46, borderRadius: 999 }} />
            <div className={`${detailStyles["dp-skel"]}`} style={{ width: 90, height: 14 }} />
          </div>
        </section>

        <div className={`${showcaseStyles["ds-filters"]}`} aria-hidden="true">
          <div className={`${showcaseStyles["ds-filters-row"]}`}>
            <div className={`${showcaseStyles["ds-filter-pills"]}`}>
              {Array.from({ length: 4 }, (_, i) => (
                <div className={`${detailStyles["dp-skel"]}`} key={i} style={{ width: 96, height: 38, borderRadius: 999 }} />
              ))}
            </div>
          </div>
        </div>

        <section className={`${showcaseStyles["ds-gallery"]}`} aria-hidden="true">
          <div className={`${showcaseStyles["ds-gallery-grid"]}`}>
            {Array.from({ length: 10 }, (_, i) => (
              <div className={`${showcaseStyles["ds-gallery-cell"]} ${showcaseStyles["ds-gallery-cell-skeleton"]}`} key={i}>
                <div className={`${showcaseStyles["ds-skeleton-card"]}`}>
                  <div className={`${showcaseStyles["ds-skeleton-media"]}`} />
                  <div className={`${showcaseStyles["ds-skeleton-body"]}`}>
                    <span className={`${showcaseStyles["ds-skeleton-line"]} ${showcaseStyles["ds-skeleton-line-sm"]}`} />
                    <span className={`${showcaseStyles["ds-skeleton-line"]}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
