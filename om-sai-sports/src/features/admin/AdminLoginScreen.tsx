"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./AdminLogin.module.scss";

type Props = {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onBack: () => void;
  message?: string;
  tone?: "success" | "error" | "neutral";
  disabled?: boolean;
};

export default function AdminLoginScreen({
  onSubmit,
  onBack,
  message = "",
  tone = "neutral",
  disabled = false,
}: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const rawName = (email.split("@")[0] || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const name = (rawName || "ADMIN").slice(0, 12);
  const nameSize = Math.max(15, 32 - name.length * 1.5);
  const number = password.length === 0 ? "10" : String(Math.min(password.length, 99)).padStart(2, "0");
  const ready = email.length > 0 && password.length > 0;

  return (
    <main className={styles["oss-login"]}>
      <div className={styles["oss-login-shell"]}>
        <div className={styles["oss-login-bento"]}>
          <section className={`${styles["oss-tile"]} ${styles["oss-tile-preview"]}`} aria-label="Live jersey preview">
            <div className={styles["oss-tile-head"]}>
              <p className={styles["oss-login-kicker"]}>Live print preview</p>
              <span className={styles["oss-tile-index"]}>01 / PREVIEW</span>
            </div>

            <div className={styles["oss-preview-center"]}>
              <div className={`${styles["oss-login-jersey"]} ${ready ? "is-ready" : ""}`}>
                <svg viewBox="0 0 320 390" role="img" aria-label="Jersey preview">
                  <defs>
                    <pattern id="ossMesh" width="6" height="6" patternUnits="userSpaceOnUse">
                      <circle cx="1.5" cy="1.5" r="0.9" fill="rgba(255,255,255,0.10)" />
                      <circle cx="4.5" cy="4.5" r="0.9" fill="rgba(0,0,0,0.25)" />
                    </pattern>
                    <linearGradient id="ossBody" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#ff7a1a" />
                      <stop offset="1" stopColor="#d9480f" />
                    </linearGradient>
                    <clipPath id="ossShape">
                      <path d="M112 18 L58 40 L8 116 L54 148 L82 112 L82 372 L238 372 L238 112 L266 148 L312 116 L262 40 L208 18 Q160 62 112 18 Z" />
                    </clipPath>
                  </defs>

                  <g clipPath="url(#ossShape)">
                    <rect width="320" height="390" fill="url(#ossBody)" />
                    <g opacity="0.22" fill="#fff">
                      <polygon points="82,150 238,60 238,100 82,190" />
                      <polygon points="82,230 238,140 238,166 82,256" />
                    </g>
                    <path d="M8 116 L54 148 L82 112 L82 70 L58 40 Z" fill="#111" opacity="0.88" />
                    <path d="M312 116 L266 148 L238 112 L238 70 L262 40 Z" fill="#111" opacity="0.88" />
                    <rect width="320" height="390" fill="url(#ossMesh)" />
                  </g>

                  <path
                    d="M112 18 L58 40 L8 116 L54 148 L82 112 L82 372 L238 372 L238 112 L266 148 L312 116 L262 40 L208 18 Q160 62 112 18 Z"
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1.5"
                    strokeDasharray="4 5"
                  />
                  <path d="M112 18 Q160 62 208 18" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
                  <path d="M112 18 Q160 62 208 18" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" />

                  <text x="160" y="112" textAnchor="middle" className={styles["oss-login-jname"]} style={{ fontSize: nameSize }}>
                    {name}
                  </text>
                  <text x="160" y="270" textAnchor="middle" className={styles["oss-login-jnum"]}>
                    {number}
                  </text>
                  <text x="160" y="342" textAnchor="middle" className={styles["oss-login-jfoot"]}>
                    OM SAI SPORTS
                  </text>
                </svg>
                <span className={styles["oss-login-jersey-shadow"]} />
              </div>
            </div>

            <div className={styles["oss-preview-foot"]}>
              <p className={styles["oss-login-caption"]}>
                Type your email and password. The jersey prints it live.
              </p>
              <div className={styles["oss-preview-meta"]}>
                <span className={styles["oss-meta-chip"]}><small>Name</small><strong>{name}</strong></span>
                <span className={styles["oss-meta-chip"]}><small>Number</small><strong>{number}</strong></span>
              </div>
            </div>
          </section>

          <section className={`${styles["oss-tile"]} ${styles["oss-tile-brand"]}`}>
            <div className={styles["oss-login-card-top"]}>
              <a className={styles["oss-login-logo"]} href="/" aria-label="OM SAI SPORTS home">
                <img src="/brand/oss-logo-full.webp" alt="OM SAI SPORTS" width="1200" height="715" />
              </a>
              <span className={styles["oss-login-badge"]}>Staff only</span>
            </div>
          </section>

          <section className={`${styles["oss-tile"]} ${styles["oss-tile-form"]}`}>
            <div className={styles["oss-tile-head"]}>
              <p className={styles["oss-login-kicker"]}>Sign in</p>
              <span className={styles["oss-tile-index"]}>02 / ACCESS</span>
            </div>

            <form className={styles["oss-login-form"]} onSubmit={onSubmit}>
              <label className={styles["oss-login-field"]}>
                <span className={styles["oss-login-label"]}>
                  <i>01</i> Player name (email)
                </span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@omsaisports.com"
                />
              </label>

              <label className={styles["oss-login-field"]}>
                <span className={styles["oss-login-label"]}>
                  <i>02</i> Jersey number (password)
                </span>
                <div className={styles["oss-login-passrow"]}>
                  <input
                    name="password"
                    type={showPass ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="********"
                  />
                  <button
                    type="button"
                    className={styles["oss-login-eye"]}
                    onClick={() => setShowPass((s) => !s)}
                    aria-pressed={showPass}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </label>

              <button className={styles["oss-login-submit"]} disabled={disabled} type="submit">
                <span>Kick off</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>

            <p className={styles["oss-login-status"]} data-tone={tone} role="status" aria-live="polite">
              {message}
            </p>
          </section>

          <section className={`${styles["oss-tile"]} ${styles["oss-tile-meta"]}`}>
            <div className={styles["oss-meta-left"]}>
              <span className={styles["oss-meta-mark"]}>OSS</span>
              <p className={styles["oss-meta-note"]}>Private catalog workspace for OM SAI SPORTS.</p>
            </div>
            <button type="button" className={styles["oss-login-back"]} onClick={onBack}>
              &larr; Back to website
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
