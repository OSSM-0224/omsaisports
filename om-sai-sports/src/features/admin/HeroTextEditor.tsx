"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, PointerEvent } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowLeft,
  LogOut,
  Move,
  RotateCcw,
  Save,
  Smartphone,
  Type,
} from "lucide-react";

import ThemeToggle from "../../components/theme/ThemeToggle";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import {
  DEFAULT_HERO_MOBILE_TEXT,
  getHeroMobileText,
  heroMobileTextVars,
  normalizeHeroMobileText,
  saveHeroMobileText,
} from "../../lib/heroMobileText";
import type { HeroMobileText } from "../../lib/heroMobileText";
import AdminLoginScreen from "./AdminLoginScreen";

type Align = "left" | "center" | "right";
type Tone = "success" | "error" | "neutral";

type RangeFieldProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
};

function RangeField({ label, value, min, max, step, unit = "", onChange }: RangeFieldProps) {
  return (
    <label className="admin-field">
      <span className="admin-label">
        {label}
        <span className="admin-label-hint">
          {value}
          {unit}
        </span>
      </span>
      <span className="ht-range-row">
        <input
          className="ht-range"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <input
          className="admin-input ht-number"
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(next);
          }}
        />
      </span>
    </label>
  );
}

function AlignField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Align;
  onChange: (value: Align) => void;
}) {
  return (
    <div className="admin-field">
      <span className="admin-label">{label}</span>
      <div className="ht-segmented" role="group" aria-label={label}>
        {(["left", "center", "right"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className="ht-segment"
            data-active={value === option}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const custom = Boolean(value);
  return (
    <div className="admin-field">
      <span className="admin-label">
        {label}
        <span className="admin-label-hint">{custom ? "custom" : "theme"}</span>
      </span>
      <div className="ht-color-line">
        <button
          type="button"
          className="ht-theme-btn"
          aria-pressed={!custom}
          onClick={() => onChange(custom ? "" : "#F7F1E9")}
        >
          Theme
        </button>
        <input
          className="ht-color-input"
          type="color"
          aria-label={`${label} custom colour`}
          value={value || "#F7F1E9"}
          disabled={!custom}
          onChange={(event) => onChange(event.target.value)}
        />
        <span className="admin-label-hint">
          {custom ? value.toUpperCase() : "Follows the site theme"}
        </span>
      </div>
    </div>
  );
}

function statusTone(msg: string): Tone {
  const lower = msg.toLowerCase();
  if (
    lower.includes("fail") ||
    lower.includes("error") ||
    lower.includes("run supabase") ||
    lower.includes("not configured")
  ) {
    return "error";
  }
  if (lower.includes("saved") || lower.includes("discarded")) return "success";
  return "neutral";
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function cleanWord(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 10);
}

export default function HeroTextEditor() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [form, setForm] = useState<HeroMobileText>(DEFAULT_HERO_MOBILE_TEXT);
  const [saved, setSaved] = useState<HeroMobileText>(DEFAULT_HERO_MOBILE_TEXT);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    if (!supabase) {
      setMsg("Supabase is not configured. Add environment variables to enable saving.");
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) =>
      setSession(nextSession),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    getHeroMobileText()
      .then((next) => {
        if (!active) return;
        setForm(next);
        setSaved(next);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMsg(
          error instanceof Error && /hero_mobile_text/i.test(error.message)
            ? "Run supabase/hero_mobile_text.sql in Supabase, then reload."
            : "Could not load saved hero text.",
        );
      });
    return () => {
      active = false;
    };
  }, [session]);

  function setField<K extends keyof HeroMobileText>(
    key: K,
    value: HeroMobileText[K],
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function setWord(
    key: "words" | "mobileWords",
    index: number,
    value: string,
  ) {
    setForm((previous) => {
      const words = [...previous[key]] as HeroMobileText["words"];
      words[index] = value;
      return { ...previous, [key]: words };
    });
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "");
    const password = String(data.get("password") || "");

    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    if (!response.ok) {
      setMsg(payload.error || "Login failed.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMsg(error.message);
      return;
    }

    setMsg("");
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && next.startsWith("/admin")) router.push(next);
  }

  async function save(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const clean = normalizeHeroMobileText(form);
      await saveHeroMobileText(clean);
      setForm(clean);
      setSaved(clean);
      setMsg("Saved. Your mobile hero text is live on the website.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    setForm(saved);
    setMsg("Unsaved changes discarded.");
  }

  function loadDefaults() {
    setForm({ ...DEFAULT_HERO_MOBILE_TEXT });
    setMsg("Defaults loaded. Click Save changes to publish them.");
  }

  function onDragStart(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      ox: form.copyOffsetX,
      oy: form.copyOffsetY,
    };
  }

  function onDragMove(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start) return;
    const nextX = clamp(start.ox + event.clientX - start.x, -80, 80);
    const nextY = clamp(start.oy + event.clientY - start.y, -80, 80);
    setForm((previous) => ({
      ...previous,
      copyOffsetX: nextX,
      copyOffsetY: nextY,
    }));
  }

  function onDragEnd() {
    drag.current = null;
  }

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const previewStyle = heroMobileTextVars(form) as CSSProperties;

  if (!session) {
    return (
      <AdminLoginScreen
        onSubmit={login}
        onBack={() => router.push("/")}
        message={msg}
        tone={statusTone(msg)}
        disabled={!isSupabaseConfigured}
      />
    );
  }

  return (
    <main className="admin-shell">
      <ThemeToggle floating />
      <div className="admin-shell-inner">
        <div className="admin-topbar">
          <a className="admin-brandmark" href="/" aria-label="OM SAI SPORTS home">
            <img src="/brand/oss-shield.png" alt="" width="280" height="349" />
            <span className="admin-brandmark-meta">
              <span className="admin-brandmark-name">OM SAI SPORTS</span>
              <span className="admin-brandmark-sub">Hero text control</span>
            </span>
          </a>
          <div className="admin-topbar-actions">
            <a className="admin-btn admin-btn-ghost" href="/admin/jersey-upload">
              <ArrowLeft size={16} />
              Jersey catalog
            </a>
            <button
              className="admin-btn admin-btn-ghost"
              type="button"
              onClick={async () => {
                await fetch("/api/admin/session", { method: "DELETE" });
                await supabase?.auth.signOut();
                router.push("/admin/jersey-upload");
                router.refresh();
              }}
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </div>

        <form className="admin-bento-form" onSubmit={save}>
          <div className="admin-bento">
            <section className="admin-tile admin-tile-hero" aria-labelledby="hero-text-title">
              <div>
                <p className="admin-eyebrow">OM SAI SPORTS / PRIVATE</p>
                <h1 id="hero-text-title" className="admin-hero-title">
                  Hero
                  <br />
                  <span>text.</span>
                </h1>
                <p className="admin-hero-copy">
                  Tune the mobile headline, subtitle and giant word. Drag the
                  handle in the phone preview, then save — the settings are
                  stored in Supabase and shown on the live site.
                </p>
              </div>
              <div className="admin-hero-meta">
                <span className="admin-meta-pill">
                  Signed in
                  <strong title={session.user.email || ""}>{session.user.email}</strong>
                </span>
                <span className="admin-meta-pill">
                  Scope
                  <strong>Mobile · below 700px</strong>
                </span>
              </div>
            </section>

            <section className="admin-tile admin-tile-preview" aria-label="Mobile hero preview">
              <div className="admin-tile-head">
                <div>
                  <p className="admin-eyebrow">Live preview</p>
                  <h2 className="admin-tile-title">Phone view</h2>
                </div>
                <span className="admin-tile-index">01 / PREVIEW</span>
              </div>

              <div className="ht-preview-phone" style={previewStyle}>
                <div className="ht-preview-screen">
                  <span className="ht-preview-notch" aria-hidden="true" />
                  <div className="ht-preview-word" aria-hidden="true">
                    {form.mobileWords.map((word, index) => (
                      <span key={`${index}-${word}`}>{word || "—"}</span>
                    ))}
                  </div>
                  <div className="ht-preview-bottom">
                    <div className="ht-preview-copy">
                      <button
                        type="button"
                        className="ht-drag-handle"
                        onPointerDown={onDragStart}
                        onPointerMove={onDragMove}
                        onPointerUp={onDragEnd}
                        onPointerCancel={onDragEnd}
                        aria-label="Drag hero copy to reposition"
                      >
                        <Move size={12} /> Drag
                      </button>
                      <h3 className="ht-preview-title">
                        {form.headlineMobile || form.headline}
                      </h3>
                      <p className="ht-preview-sub">
                        {form.subtextMobile || form.subtext}
                      </p>
                    </div>
                    <div className="ht-preview-actions" aria-hidden="true">
                      <span>Explore designs</span>
                      <span>Chat on WhatsApp</span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="ht-preview-hint">
                Drag the orange handle to move the copy. Sliders update instantly.
              </p>
            </section>

            <section className="admin-tile admin-tile-form" aria-labelledby="copy-content-title">
              <div className="admin-tile-head">
                <div>
                  <p className="admin-eyebrow">Words</p>
                  <h2 id="copy-content-title" className="admin-tile-title">Text content</h2>
                  <p className="admin-tile-desc">
                    Mobile text is used below 700px. Desktop visitors keep the
                    “Desktop” version.
                  </p>
                </div>
                <span className="admin-tile-index">02 / CONTENT</span>
              </div>
              <div className="admin-form-grid">
                <label className="admin-field admin-field-full">
                  <span className="admin-label">Headline · desktop</span>
                  <input
                    className="admin-input"
                    value={form.headline}
                    maxLength={160}
                    onChange={(event) => setField("headline", event.target.value)}
                  />
                </label>
                <label className="admin-field admin-field-full">
                  <span className="admin-label">
                    Headline · mobile
                    <span className="admin-label-hint">Shown on phones</span>
                  </span>
                  <input
                    className="admin-input"
                    value={form.headlineMobile}
                    maxLength={160}
                    onChange={(event) =>
                      setField("headlineMobile", event.target.value)
                    }
                  />
                </label>
                <label className="admin-field admin-field-full">
                  <span className="admin-label">Subtitle · desktop</span>
                  <textarea
                    className="admin-input"
                    style={{ height: "auto", minHeight: 76, padding: "12px 14px" }}
                    value={form.subtext}
                    maxLength={240}
                    onChange={(event) => setField("subtext", event.target.value)}
                  />
                </label>
                <label className="admin-field admin-field-full">
                  <span className="admin-label">
                    Subtitle · mobile
                    <span className="admin-label-hint">Shown on phones</span>
                  </span>
                  <textarea
                    className="admin-input"
                    style={{ height: "auto", minHeight: 76, padding: "12px 14px" }}
                    value={form.subtextMobile}
                    maxLength={240}
                    onChange={(event) =>
                      setField("subtextMobile", event.target.value)
                    }
                  />
                </label>
              </div>
            </section>

            <section className="admin-tile admin-tile-form" aria-labelledby="big-word-title">
              <div className="admin-tile-head">
                <div>
                  <p className="admin-eyebrow">Giant word</p>
                  <h2 id="big-word-title" className="admin-tile-title">WEAR / YOUR / PRIDE</h2>
                  <p className="admin-tile-desc">
                    The decorative word behind the jersey collage. Max 10
                    characters per slot.
                  </p>
                </div>
                <span className="admin-tile-index">03 / WORD</span>
              </div>

              <p className="admin-label">Desktop word</p>
              <div className="ht-word-grid">
                {form.words.map((word, index) => (
                  <label className="admin-field" key={`desktop-${index}`}>
                    <span className="ht-word-label">Line {index + 1}</span>
                    <input
                      className="admin-input"
                      value={word}
                      maxLength={10}
                      onChange={(event) =>
                        setWord("words", index, cleanWord(event.target.value))
                      }
                    />
                  </label>
                ))}
              </div>

              <p className="admin-label" style={{ marginTop: 18 }}>Mobile word</p>
              <div className="ht-word-grid">
                {form.mobileWords.map((word, index) => (
                  <label className="admin-field" key={`mobile-${index}`}>
                    <span className="ht-word-label">Line {index + 1}</span>
                    <input
                      className="admin-input"
                      value={word}
                      maxLength={10}
                      onChange={(event) =>
                        setWord("mobileWords", index, cleanWord(event.target.value))
                      }
                    />
                  </label>
                ))}
              </div>

              <div className="admin-form-grid" style={{ marginTop: 20 }}>
                <RangeField
                  label="Mobile word width"
                  value={form.wordSize}
                  min={8}
                  max={28}
                  step={0.5}
                  unit="cqw"
                  onChange={(value) => setField("wordSize", value)}
                />
                <RangeField
                  label="Mobile word height cap"
                  value={form.wordMaxSize}
                  min={10}
                  max={40}
                  step={1}
                  unit="cqh"
                  onChange={(value) => setField("wordMaxSize", value)}
                />
                <RangeField
                  label="Word vertical offset"
                  value={form.wordOffsetY}
                  min={-120}
                  max={120}
                  step={2}
                  unit="px"
                  onChange={(value) => setField("wordOffsetY", value)}
                />
                <RangeField
                  label="Word letter spacing"
                  value={form.wordLetterSpacing}
                  min={-3}
                  max={3}
                  step={0.1}
                  unit="px"
                  onChange={(value) => setField("wordLetterSpacing", value)}
                />
              </div>
            </section>

            <section className="admin-tile admin-tile-form" aria-labelledby="bottom-copy-title">
              <div className="admin-tile-head">
                <div>
                  <p className="admin-eyebrow">Bottom copy</p>
                  <h2 id="bottom-copy-title" className="admin-tile-title">Size &amp; alignment</h2>
                  <p className="admin-tile-desc">
                    These controls only affect screens narrower than 700px.
                  </p>
                </div>
                <span className="admin-tile-index">04 / COPY</span>
              </div>

              <div className="admin-form-grid">
                <RangeField
                  label="Headline size"
                  value={form.titleSize}
                  min={16}
                  max={44}
                  step={1}
                  unit="px"
                  onChange={(value) => setField("titleSize", value)}
                />
                <RangeField
                  label="Headline line height"
                  value={form.titleLineHeight}
                  min={0.9}
                  max={1.8}
                  step={0.05}
                  onChange={(value) => setField("titleLineHeight", value)}
                />
                <RangeField
                  label="Headline letter spacing"
                  value={form.titleLetterSpacing}
                  min={-3}
                  max={3}
                  step={0.1}
                  unit="px"
                  onChange={(value) => setField("titleLetterSpacing", value)}
                />
                <RangeField
                  label="Headline weight"
                  value={form.titleWeight}
                  min={400}
                  max={900}
                  step={100}
                  onChange={(value) => setField("titleWeight", value)}
                />
                <AlignField
                  label="Headline align"
                  value={form.titleAlign}
                  onChange={(value) => setField("titleAlign", value)}
                />
                <AlignField
                  label="Subtitle align"
                  value={form.subAlign}
                  onChange={(value) => setField("subAlign", value)}
                />
                <RangeField
                  label="Subtitle size"
                  value={form.subSize}
                  min={10}
                  max={22}
                  step={0.5}
                  unit="px"
                  onChange={(value) => setField("subSize", value)}
                />
                <RangeField
                  label="Subtitle line height"
                  value={form.subLineHeight}
                  min={1.1}
                  max={2.2}
                  step={0.05}
                  onChange={(value) => setField("subLineHeight", value)}
                />
                <RangeField
                  label="Subtitle letter spacing"
                  value={form.subLetterSpacing}
                  min={-1}
                  max={2}
                  step={0.1}
                  unit="px"
                  onChange={(value) => setField("subLetterSpacing", value)}
                />
                <RangeField
                  label="Subtitle max width"
                  value={form.copyWidth}
                  min={50}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(value) => setField("copyWidth", value)}
                />
                <RangeField
                  label="Gap above subtitle"
                  value={form.copyGap}
                  min={0}
                  max={32}
                  step={1}
                  unit="px"
                  onChange={(value) => setField("copyGap", value)}
                />
                <RangeField
                  label="Copy horizontal offset"
                  value={form.copyOffsetX}
                  min={-80}
                  max={80}
                  step={1}
                  unit="px"
                  onChange={(value) => setField("copyOffsetX", value)}
                />
                <RangeField
                  label="Copy vertical offset"
                  value={form.copyOffsetY}
                  min={-80}
                  max={80}
                  step={1}
                  unit="px"
                  onChange={(value) => setField("copyOffsetY", value)}
                />
                <ColorField
                  label="Headline colour"
                  value={form.titleColor}
                  onChange={(value) => setField("titleColor", value)}
                />
                <ColorField
                  label="Subtitle colour"
                  value={form.subColor}
                  onChange={(value) => setField("subColor", value)}
                />
              </div>
            </section>

            <div className="ht-savebar">
              <span className="ht-save-state" data-dirty={dirty}>
                {dirty ? "● Unsaved changes" : "✓ Saved settings"}
              </span>
              <button
                className="admin-btn admin-btn-ghost"
                type="button"
                onClick={discard}
                disabled={!dirty}
              >
                <RotateCcw size={16} />
                Discard
              </button>
              <button
                className="admin-btn admin-btn-ghost"
                type="button"
                onClick={loadDefaults}
              >
                <Type size={16} />
                Defaults
              </button>
              <button
                className="admin-btn admin-btn-primary"
                type="submit"
                disabled={busy || !isSupabaseConfigured}
              >
                <Save size={16} />
                {busy ? "Saving…" : "Save changes"}
              </button>
              <p
                className="ht-save-status"
                data-tone={statusTone(msg)}
                role="status"
                aria-live="polite"
              >
                {msg}
              </p>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
