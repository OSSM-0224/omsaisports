import styles from "./UnderConstruction.module.scss";

const workOrder = [
  { id: "designs", number: "01", name: "Designs", state: "On the machine", progress: 72 },
  { id: "clients", number: "02", name: "Clients", state: "Cutting", progress: 46 },
  { id: "story", number: "03", name: "Story", state: "Queued", progress: 24 },
  { id: "journal", number: "04", name: "Journal", state: "Queued", progress: 12 },
  { id: "contact", number: "05", name: "Contact", state: "Next seam", progress: 8 },
];

function StitchDiagram() {
  return (
    <div className={styles["uc-diagram"]}>
      <svg
        className={styles["uc-diagram-art"]}
        viewBox="0 0 420 300"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="0.75" y="0.75" width="418.5" height="298.5" stroke="var(--line)" />

        {/* A flat jersey panel, drawn as a cutting-room schematic. */}
        <path
          d="M103 70 L154 52 Q210 86 266 52 L317 70 L344 112 L313 132 L303 112 L303 236 Q210 254 117 236 L117 112 L107 132 L76 112 Z"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />

        {/* The live seam across the chest. */}
        <path
          className={styles["uc-seam-live"]}
          d="M117 112 H303"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeDasharray="11 8"
        />
        <path
          d="M129 236 H291"
          stroke="var(--line)"
          strokeWidth="1.5"
          strokeDasharray="5 8"
        />

        {/* Needle, eye first, with a loose thread behind it. */}
        <g transform="rotate(-20 303 112)">
          <path d="M303 112 L371 69" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M371 69 L379 63" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="307" cy="110" rx="4.5" ry="2.6" stroke="var(--accent)" strokeWidth="1.5" transform="rotate(-31 307 110)" />
        </g>
        <path
          d="M303 112 C327 146 299 174 337 200 C368 222 350 249 388 262"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeDasharray="2 7"
          strokeLinecap="round"
        />

        <circle cx="88" cy="88" r="3" fill="var(--accent)" />
        <circle cx="332" cy="222" r="3" fill="var(--ink)" />
        <text x="103" y="278" fill="var(--muted)" style={{ fontFamily: "var(--font-space-grotesk), 'Space Grotesk', sans-serif" }} fontSize="9" letterSpacing="2.2">
          SEAM 01 / IN PROGRESS
        </text>
      </svg>
      <div className={styles["uc-diagram-foot"]}>
        <span>THREAD / VERMILION 05</span>
        <span>MACHINE / 01</span>
      </div>
    </div>
  );
}

export default function UnderConstruction() {
  return (
    <section className={styles["uc-section"]} aria-labelledby="uc-title">
      <div className={styles["uc-meta"]}>
        <span>OM SAI SPORTS / ATELIER NOTE 001</span>
        <span className={styles["uc-status"]}><i aria-hidden="true" /> Under construction</span>
      </div>

      <div className={styles["uc-top"]}>
        <div className="uc-copy">
          <p className={styles["uc-kicker"]}>Work in progress — 2026</p>
          <h2 id="uc-title" className={styles["uc-title"]}>
            Yeh hissa abhi<br />
            <em>STITCHING</em><br />
            kar rahe hai.
          </h2>
          <p className={styles["uc-lede"]}>
            <strong>Under construction.</strong> Designs, story, clients aur contact — sab kuch
            abhi silai machine ke niche hai. Har hafte naya drop aa raha hai. Bas thread thoda aur.
          </p>
        </div>
        <StitchDiagram />
      </div>

      <div className={styles["uc-orders"]}>
        <div className={styles["uc-orders-head"]}>
          <span>Cutting list</span>
          <span>05 pending</span>
        </div>
        <ol className={styles["uc-order-list"]}>
          {workOrder.map((item) => (
            <li key={item.id} id={item.id} className={styles["uc-order"]}>
              <span className={styles["uc-order-num"]}>{item.number}</span>
              <span className={styles["uc-order-name"]}>{item.name}</span>
              <span className={styles["uc-order-track"]} aria-hidden="true">
                <i style={{ width: `${item.progress}%` }} />
              </span>
              <span className={styles["uc-order-state"]}>{item.state}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles["uc-footnote"]}>
        <span>Cut → stitch → press → ship</span>
        <span>Updated every Friday.</span>
      </div>
    </section>
  );
}
