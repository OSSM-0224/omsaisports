"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type Props = {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onBack: () => void;
  message?: string;
  tone?: "success" | "error" | "neutral";
  disabled?: boolean;
};

const TICKER = "OM SAI SPORTS  *  CATALOG CONTROL ROOM  *  PRIVATE WORKSPACE  *  CUSTOM JERSEYS  *  ";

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
    <main className="oss-login">
      <div className="oss-login-shell">
        <div className="oss-login-bento">
          <section className="oss-tile oss-tile-ticker" aria-hidden="true">
            <div className="oss-login-ticker-track">
              <span>{TICKER.repeat(6)}</span>
              <span>{TICKER.repeat(6)}</span>
            </div>
          </section>

          <section className="oss-tile oss-tile-preview" aria-label="Live jersey preview">
            <div className="oss-tile-head">
              <p className="oss-login-kicker">Live print preview</p>
              <span className="oss-tile-index">01 / PREVIEW</span>
            </div>

            <div className="oss-preview-center">
              <div className={`oss-login-jersey ${ready ? "is-ready" : ""}`}>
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

                  <text x="160" y="112" textAnchor="middle" className="oss-login-jname" style={{ fontSize: nameSize }}>
                    {name}
                  </text>
                  <text x="160" y="270" textAnchor="middle" className="oss-login-jnum">
                    {number}
                  </text>
                  <text x="160" y="342" textAnchor="middle" className="oss-login-jfoot">
                    OM SAI SPORTS
                  </text>
                </svg>
                <span className="oss-login-jersey-shadow" />
              </div>
            </div>

            <div className="oss-preview-foot">
              <p className="oss-login-caption">
                Type your email and password. The jersey prints it live.
              </p>
              <div className="oss-preview-meta">
                <span className="oss-meta-chip"><small>Name</small><strong>{name}</strong></span>
                <span className="oss-meta-chip"><small>Number</small><strong>{number}</strong></span>
              </div>
            </div>
          </section>

          <section className="oss-tile oss-tile-brand">
            <div className="oss-login-card-top">
              <a className="oss-login-logo" href="/" aria-label="OM SAI SPORTS home">
                <img src="/brand/oss-logo-full.png" alt="OM SAI SPORTS" width="760" height="453" />
              </a>
              <span className="oss-login-badge">Staff only</span>
            </div>

            <p className="oss-login-eyebrow">Match day / Admin</p>
            <h1 className="oss-login-title">
              Step onto
              <br />
              <span>the field.</span>
            </h1>
            <p className="oss-login-copy">
              Sign in to manage jersey designs, uploads and the 3D catalog.
            </p>
          </section>

          <section className="oss-tile oss-tile-form">
            <div className="oss-tile-head">
              <p className="oss-login-kicker">Sign in</p>
              <span className="oss-tile-index">02 / ACCESS</span>
            </div>

            <form className="oss-login-form" onSubmit={onSubmit}>
              <label className="oss-login-field">
                <span className="oss-login-label">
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

              <label className="oss-login-field">
                <span className="oss-login-label">
                  <i>02</i> Jersey number (password)
                </span>
                <div className="oss-login-passrow">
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
                    className="oss-login-eye"
                    onClick={() => setShowPass((s) => !s)}
                    aria-pressed={showPass}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </label>

              <button className="oss-login-submit" disabled={disabled} type="submit">
                <span>Kick off</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>

            <p className="oss-login-status" data-tone={tone} role="status" aria-live="polite">
              {message}
            </p>
          </section>

          <section className="oss-tile oss-tile-meta">
            <div className="oss-meta-left">
              <span className="oss-meta-mark">OSS</span>
              <p className="oss-meta-note">Private catalog workspace for OM SAI SPORTS.</p>
            </div>
            <button type="button" className="oss-login-back" onClick={onBack}>
              &larr; Back to website
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
