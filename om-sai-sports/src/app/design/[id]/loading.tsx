import detailStyles from "@/features/design/DesignDetail.module.scss";

export default function LoadingDesign() {
  return (
    <main className={`${detailStyles["dp-page"]}`} aria-busy="true" aria-label="Loading design">
      <div className={`${detailStyles["dp-shell"]}`}>
        <div className={`${detailStyles["dp-topbar"]}`}>
          <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-back"]}`} />
          <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-pill"]}`} />
        </div>

        <section className={`${detailStyles["dp-hero"]}`}>
          <div className={`${detailStyles["dp-visual"]}`}>
            <div className={`${detailStyles["dp-visual-stage"]} ${detailStyles["dp-skel-stage"]}`}>
              <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-image"]}`} />
            </div>
          </div>

          <div className={`${detailStyles["dp-copy"]}`}>
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-kicker"]}`} />
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-title"]}`} />
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-title"]} ${detailStyles["dp-skel-title-short"]}`} />
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-line"]}`} />
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-line"]}`} />
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-line"]} ${detailStyles["dp-skel-line-short"]}`} />
            <div className={`${detailStyles["dp-skel-chips"]}`}>
              <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-chip"]}`} />
              <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-chip"]}`} />
              <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-chip"]}`} />
            </div>
            <div className={`${detailStyles["dp-skel-specs"]}`}>
              <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-spec"]}`} />
              <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-spec"]}`} />
            </div>
            <div className={`${detailStyles["dp-skel"]} ${detailStyles["dp-skel-btn"]}`} />
          </div>
        </section>
      </div>
    </main>
  );
}
