export default function LoadingDesigns() {
  return (
    <main className="ds-archive-main" aria-busy="true" aria-label="Loading designs">
      <section className="ds-archive-masthead">
        <div className="ds-archive-copy">
          <div className="dp-skel" style={{ width: 120, height: 12, marginBottom: 18 }} />
          <div className="dp-skel" style={{ width: "min(520px, 90%)", height: 54, marginBottom: 12 }} />
          <div className="dp-skel" style={{ width: "min(360px, 70%)", height: 54, marginBottom: 18 }} />
          <div className="dp-skel" style={{ width: 220, height: 16 }} />
        </div>
        <div className="ds-archive-side">
          <div className="dp-skel" style={{ width: 160, height: 46, borderRadius: 999 }} />
          <div className="dp-skel" style={{ width: 90, height: 14 }} />
        </div>
      </section>

      <section className="ds-gallery" aria-hidden="true">
        <div className="ds-gallery-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <div className="ds-gallery-cell ds-gallery-cell-skeleton" key={i}>
              <div className="ds-skeleton-card">
                <div className="ds-skeleton-media" />
                <div className="ds-skeleton-body">
                  <span className="ds-skeleton-line ds-skeleton-line-sm" />
                  <span className="ds-skeleton-line" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
