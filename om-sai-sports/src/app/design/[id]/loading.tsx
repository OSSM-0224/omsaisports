export default function LoadingDesign() {
  return (
    <main className="dp-page" aria-busy="true" aria-label="Loading design">
      <div className="dp-shell">
        <div className="dp-topbar">
          <div className="dp-skel dp-skel-back" />
          <div className="dp-skel dp-skel-pill" />
        </div>

        <section className="dp-hero">
          <div className="dp-visual">
            <div className="dp-visual-stage dp-skel-stage">
              <div className="dp-skel dp-skel-image" />
            </div>
          </div>

          <div className="dp-copy">
            <div className="dp-skel dp-skel-kicker" />
            <div className="dp-skel dp-skel-title" />
            <div className="dp-skel dp-skel-title dp-skel-title-short" />
            <div className="dp-skel dp-skel-line" />
            <div className="dp-skel dp-skel-line" />
            <div className="dp-skel dp-skel-line dp-skel-line-short" />
            <div className="dp-skel-chips">
              <div className="dp-skel dp-skel-chip" />
              <div className="dp-skel dp-skel-chip" />
              <div className="dp-skel dp-skel-chip" />
            </div>
            <div className="dp-skel-specs">
              <div className="dp-skel dp-skel-spec" />
              <div className="dp-skel dp-skel-spec" />
            </div>
            <div className="dp-skel dp-skel-btn" />
          </div>
        </section>
      </div>
    </main>
  );
}
