"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowUpRight,
  Image as ImageIcon,
  LogOut,
  Palette,
  Pencil,
  Plus,
  Save,
  Shirt,
  Trash2,
  Upload,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import { uploadImageToCloudinary } from "../../lib/cloudinary";
import type { JerseyDesign } from "../../lib/designs";
import { deleteJerseyDesign, getJerseyDesignsFromDb, saveJerseyDesign } from "../../lib/jerseyDesignsAdmin";
import ThemeToggle from "../../components/theme/ThemeToggle";
import AdminLoginScreen from "./AdminLoginScreen";
import AdminJerseyPreview from "./AdminJerseyPreview";
import AdminNav from "./AdminNav";
import styles from "./Admin.module.scss";

const categories = ["sports", "festival", "school", "college", "corporate", "custom"] as const;

type FormState = {
  title: string;
  category: (typeof categories)[number];
  model: "collar" | "round";
  collarColor: string;
  sleeveColor: string;
  thumbUrl: string;
  imageUrl: string;
};

const emptyForm: FormState = {
  title: "",
  category: "sports",
  model: "collar",
  collarColor: "#ffffff",
  sleeveColor: "#ffffff",
  thumbUrl: "",
  imageUrl: "",
};

function statusTone(msg: string): "success" | "error" | "neutral" {
  const lower = msg.toLowerCase();
  if (!lower) return "neutral";
  if (
    lower.includes("fail") ||
    lower.includes("could not") ||
    lower.includes("required") ||
    lower.includes("please") ||
    lower.includes("error")
  ) {
    return "error";
  }
  if (
    lower.includes("uploaded") ||
    lower.includes("published") ||
    lower.includes("updated") ||
    lower.includes("deleted")
  ) {
    return "success";
  }
  return "neutral";
}

export default function JerseyUpload() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [items, setItems] = useState<JerseyDesign[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<"thumb" | "image" | "save" | null>(null);
  const [thumbName, setThumbName] = useState("");
  const [imageName, setImageName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  function startEdit(design: JerseyDesign) {
    setEditingId(design.id);
    setForm({
      title: design.title,
      category: (categories.includes(design.category as FormState["category"])
        ? design.category
        : "sports") as FormState["category"],
      model: design.model === "round" ? "round" : "collar",
      collarColor: design.collarColor || design.accent || "#ffffff",
      sleeveColor: design.sleeveColor || "#ffffff",
      thumbUrl: design.thumb || "",
      imageUrl: design.image || design.thumb || "",
    });
    setThumbName("");
    setImageName("");
    setMsg(`Editing "${design.title}". Update the details, then save.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setThumbName("");
    setImageName("");
    setMsg("");
  }

  async function refresh() {
    try {
      setItems(await getJerseyDesignsFromDb());
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not load jersey designs.");
    }
  }

  useEffect(() => {
    if (!supabase) {
      setMsg("Supabase is not configured. Add environment variables to enable admin.");
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    refresh();
  }, [session]);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email"));
    const password = String(fd.get("password"));

    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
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

  async function handleImagePick(e: ChangeEvent<HTMLInputElement>, kind: "thumb" | "image") {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (kind === "thumb") setThumbName(file.name);
    else setImageName(file.name);

    if (!file.type.startsWith("image/")) {
      setMsg("Please choose an image file.");
      input.value = "";
      return;
    }

    setBusy(kind);
    setMsg("");
    try {
      const folder =
        kind === "thumb"
          ? "om-sai-sports/jerseys/thumbnails"
          : "om-sai-sports/jerseys/designs";
      const url = await uploadImageToCloudinary(file, { folder });
      setForm((current) =>
        kind === "thumb" ? { ...current, thumbUrl: url } : { ...current, imageUrl: url },
      );
      setMsg(`${kind === "thumb" ? "Thumbnail" : "Design image"} uploaded.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(null);
      input.value = "";
    }
  }

  async function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setMsg("Jersey name is required.");
      return;
    }
    if (!form.imageUrl) {
      setMsg("Upload the design image first (used in 3D view and cards).");
      return;
    }
    const thumb = form.thumbUrl || form.imageUrl;
    setBusy("save");
    setMsg("");
    try {
      const existing = editingId ? items.find((item) => item.id === editingId) : null;
      const id = editingId || `jersey-${Date.now().toString().slice(-8)}`;
      await saveJerseyDesign({
        id,
        title,
        category: form.category,
        tag: existing?.tag || "Jersey Design",
        thumb,
        image: form.imageUrl,
        accent: form.collarColor,
        collarColor: form.collarColor,
        sleeveColor: form.sleeveColor,
        model: form.model,
        silhouette: existing?.silhouette || "athletic",
        madeFor: existing?.madeFor || "Custom",
        seasonYear: existing?.seasonYear || String(new Date().getFullYear()),
        jerseyNumber: existing?.jerseyNumber || String(items.length + 1).padStart(2, "0"),
        colors: [form.collarColor, form.sleeveColor],
        specs: existing?.specs?.length ? existing.specs : ["Sublimation print", "Custom design"],
        isNew: existing?.isNew ?? true,
      });
      const wasEditing = Boolean(editingId);
      setForm(emptyForm);
      setThumbName("");
      setImageName("");
      setEditingId(null);
      await refresh();
      setMsg(wasEditing ? "Jersey design updated." : "Jersey design published. It will appear in cards and 3D view.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save jersey design.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    if (!confirm(`Delete ${id}?`)) return;
    try {
      await deleteJerseyDesign(id);
      if (editingId === id) cancelEdit();
      await refresh();
      setMsg("Design deleted.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  const tone = statusTone(msg);
  const previewImage = form.imageUrl || form.thumbUrl;

  if (!session) {
    return (
      <AdminLoginScreen
        onSubmit={login}
        onBack={() => router.push("/")}
        message={msg}
        tone={tone}
        disabled={!isSupabaseConfigured}
      />
    );
  }

  return (
    <main className={styles["admin-shell"]}>
      <ThemeToggle floating />
      <div className={styles["admin-shell-inner"]}>
        <div className={styles["admin-topbar"]}>
          <a className={styles["admin-brandmark"]} href="/" aria-label="OM SAI SPORTS home">
            <img src="/brand/oss-shield-sm.webp" alt="" width="96" height="120" />
            <span className={styles["admin-brandmark-meta"]}>
              <span className={styles["admin-brandmark-name"]}>OM SAI SPORTS</span>
              <span className={styles["admin-brandmark-sub"]}>Catalog control room</span>
            </span>
          </a>
          <div className={styles["admin-topbar-actions"]}>
            <button
              className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`}
              onClick={() => {
                cancelEdit();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              type="button"
            >
              <Plus size={16} />
              New design
            </button>
            <button
              className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`}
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
        <AdminNav />

        <div className={styles["admin-bento"]}>
          <section className={`${styles["admin-tile"]} ${styles["admin-tile-hero"]}`} aria-labelledby="admin-hero-title">
            <div>
              <p className={styles["admin-eyebrow"]}>OM SAI SPORTS / PRIVATE</p>
              <h1 id="admin-hero-title" className={styles["admin-hero-title"]}>
                Jersey
                <br />
                <span>catalog.</span>
              </h1>
              <p className={styles["admin-hero-copy"]}>
                Upload new designs, tune collar and sleeve colors, and keep the 3D catalog ready for every order.
              </p>
            </div>
            <div className={styles["admin-hero-meta"]}>
              <span className={styles["admin-meta-pill"]}>
                Signed in
                <strong title={session.user.email || ""}>{session.user.email}</strong>
              </span>
              <span className={styles["admin-meta-pill"]}>
                Workspace
                <strong>Jersey designs</strong>
              </span>
            </div>
          </section>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-stats"]}`} aria-label="Catalog summary">
            <div>
              <p className={styles["admin-stat-label"]}>Published designs</p>
              <p className={styles["admin-stat-value"]}>
                {String(items.length).padStart(2, "0")}
                <sup>items</sup>
              </p>
            </div>
            <div className={styles["admin-stat-foot"]}>
              <div className={styles["admin-stat-row"]}>
                <span>Mode</span>
                <span>{editingId ? "Editing" : "Ready"}</span>
              </div>
              <div className={styles["admin-stat-row"]}>
                <span>Category</span>
                <span>{form.category}</span>
              </div>
            </div>
          </section>

          <form className={styles["admin-bento-form"]} onSubmit={publish}>
            <section className={`${styles["admin-tile"]} ${styles["admin-tile-form"]}`} aria-labelledby="design-details-title">
              <div className={styles["admin-tile-head"]}>
                <div>
                  <p className={styles["admin-eyebrow"]}>{editingId ? "Editing design" : "New design"}</p>
                  <h2 id="design-details-title" className={styles["admin-tile-title"]}>Design details</h2>
                  <p className={styles["admin-tile-desc"]}>Name the jersey, pick a category, and set the colors used in previews.</p>
                </div>
                <span className={styles["admin-tile-index"]}>01 / DETAILS</span>
              </div>

              <div className={styles["admin-form-grid"]}>
                <label className={`${styles["admin-field"]} ${styles["admin-field-full"]}`}>
                  <span className={styles["admin-label"]}>Jersey name</span>
                  <input
                    className={styles["admin-input"]}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="NHPS Sports Edition"
                    required
                  />
                </label>

                <label className={styles["admin-field"]}>
                  <span className={styles["admin-label"]}>Category</span>
                  <select
                    className={styles["admin-select"]}
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as FormState["category"] })}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                    ))}
                  </select>
                </label>

                <label className={styles["admin-field"]}>
                  <span className={styles["admin-label"]}>Jersey model</span>
                  <select
                    className={styles["admin-select"]}
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value as FormState["model"] })}
                  >
                    <option value="collar">Collar neck</option>
                    <option value="round">Round neck</option>
                  </select>
                </label>

                <div className={styles["admin-field"]}>
                  <span className={styles["admin-label"]}>Status <span className={styles["admin-label-hint"]}>{editingId ? editingId : "New draft"}</span></span>
                  <div className={styles["admin-input"]} style={{ display: "flex", alignItems: "center", color: "var(--muted)" }}>
                    {editingId ? "Updating existing design" : "Will publish as a new design"}
                  </div>
                </div>

                <label className={styles["admin-field"]}>
                  <span className={styles["admin-label"]}><Palette size={14} /> {form.model === "round" ? "Neck color" : "Collar color"}</span>
                  <div className={styles["admin-color-row"]}>
                    <input
                      className={styles["admin-color-swatch"]}
                      type="color"
                      value={form.collarColor}
                      onChange={(e) => setForm({ ...form, collarColor: e.target.value })}
                      aria-label={form.model === "round" ? "Neck color picker" : "Collar color picker"}
                    />
                    <input
                      className={styles["admin-input"]}
                      value={form.collarColor}
                      onChange={(e) => setForm({ ...form, collarColor: e.target.value })}
                      placeholder="#ffffff"
                    />
                  </div>
                </label>

                <label className={styles["admin-field"]}>
                  <span className={styles["admin-label"]}><Palette size={14} /> Sleeve color</span>
                  <div className={styles["admin-color-row"]}>
                    <input
                      className={styles["admin-color-swatch"]}
                      type="color"
                      value={form.sleeveColor}
                      onChange={(e) => setForm({ ...form, sleeveColor: e.target.value })}
                      aria-label="Sleeve color picker"
                    />
                    <input
                      className={styles["admin-input"]}
                      value={form.sleeveColor}
                      onChange={(e) => setForm({ ...form, sleeveColor: e.target.value })}
                      placeholder="#ffffff"
                    />
                  </div>
                </label>
              </div>

              <div className={styles["admin-form-actions"]}>
                <button className={`${styles["admin-btn"]} ${styles["admin-btn-primary"]}`} type="submit" disabled={busy !== null}>
                  <Save size={16} />
                  {busy === "save" ? (editingId ? "Updating..." : "Publishing...") : (editingId ? "Update design" : "Publish design")}
                </button>
                {editingId && (
                  <button type="button" className={`${styles["admin-btn"]} ${styles["admin-btn-ghost"]}`} onClick={cancelEdit} disabled={busy !== null}>
                    Cancel edit
                  </button>
                )}
              </div>
              <p className={styles["admin-status"]} data-tone={tone} role="status" aria-live="polite">{msg}</p>
            </section>

            <section className={`${styles["admin-tile"]} ${styles["admin-tile-preview"]}`} aria-labelledby="preview-title">
              <div className={styles["admin-tile-head"]}>
                <div>
                  <p className={styles["admin-eyebrow"]}>Live preview</p>
                  <h2 id="preview-title" className={styles["admin-tile-title"]}>Composition</h2>
                  <p className={styles["admin-tile-desc"]}>A quick check before the design goes live.</p>
                </div>
                <span className={styles["admin-tile-index"]}>02 / PREVIEW</span>
              </div>

              <div className={styles["admin-preview-stage"]}>
                <div className={styles["admin-preview-frame"]}>
                  {previewImage ? (
                    <AdminJerseyPreview
                      imageUrl={form.imageUrl || form.thumbUrl}
                      model={form.model}
                      collarColor={form.collarColor}
                      sleeveColor={form.sleeveColor}
                      title={form.title || "Jersey preview"}
                    />
                  ) : (
                    <div className={styles["admin-preview-empty"]}>
                      <Shirt size={28} />
                      <p>Upload a design image to see the 3D preview here.</p>
                    </div>
                  )}
                </div>
                <div className={styles["admin-preview-meta"]}>
                  <div className={styles["admin-preview-chip"]}>
                    <span className={styles["admin-preview-chip-label"]}>Model</span>
                    <div className={styles["admin-preview-chip-value"]}>
                      <code>{form.model === "round" ? "Round neck" : "Collar neck"}</code>
                    </div>
                  </div>
                  <div className={styles["admin-preview-chip"]}>
                    <span className={styles["admin-preview-chip-label"]}>{form.model === "round" ? "Neck" : "Collar"}</span>
                    <div className={styles["admin-preview-chip-value"]}>
                      <span className={styles["admin-color-dot"]} style={{ background: form.collarColor }} aria-hidden="true" />
                      <code>{form.collarColor}</code>
                    </div>
                  </div>
                  <div className={styles["admin-preview-chip"]}>
                    <span className={styles["admin-preview-chip-label"]}>Sleeves</span>
                    <div className={styles["admin-preview-chip-value"]}>
                      <span className={styles["admin-color-dot"]} style={{ background: form.sleeveColor }} aria-hidden="true" />
                      <code>{form.sleeveColor}</code>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className={`${styles["admin-tile"]} ${styles["admin-tile-upload"]}`} aria-labelledby="thumb-upload-title">
              <div className={styles["admin-tile-head"]}>
                <div>
                  <p className={styles["admin-eyebrow"]}>Asset</p>
                  <h2 id="thumb-upload-title" className={styles["admin-tile-title"]}>Thumbnail image</h2>
                  <p className={styles["admin-tile-desc"]}>Used on design cards across the site.</p>
                </div>
                <span className={styles["admin-tile-index"]}>03 / THUMB</span>
              </div>

              <label className={`${styles["admin-dropzone"]} ${busy === "thumb" ? "is-busy" : ""}`}>
                <div className={styles["admin-drop-icon"]}>
                  <ImageIcon size={20} />
                </div>
                <p className={styles["admin-drop-title"]}>{busy === "thumb" ? "Uploading thumbnail..." : "Choose thumbnail"}</p>
                <p className={styles["admin-drop-copy"]}>JPG, PNG or WebP. Square or portrait works best.</p>
                {form.thumbUrl && (
                  <div className={styles["admin-drop-preview"]}>
                    <img src={form.thumbUrl} alt="Thumbnail preview" />
                  </div>
                )}
                <div className={styles["admin-drop-file"]}>
                  <ArrowUpRight size={14} />
                  <span>{thumbName ? <><strong>Selected:</strong> {thumbName}</> : (form.thumbUrl ? "Thumbnail ready" : "No file selected")}</span>
                </div>
                <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, "thumb")} disabled={busy !== null} />
              </label>
            </section>

            <section className={`${styles["admin-tile"]} ${styles["admin-tile-upload"]}`} aria-labelledby="design-upload-title">
              <div className={styles["admin-tile-head"]}>
                <div>
                  <p className={styles["admin-eyebrow"]}>Asset</p>
                  <h2 id="design-upload-title" className={styles["admin-tile-title"]}>Design image</h2>
                  <p className={styles["admin-tile-desc"]}>The main artwork used in the 3D viewer and detail page.</p>
                </div>
                <span className={styles["admin-tile-index"]}>04 / DESIGN</span>
              </div>

              <label className={`${styles["admin-dropzone"]} ${busy === "image" ? "is-busy" : ""}`}>
                <div className={styles["admin-drop-icon"]}>
                  <Upload size={20} />
                </div>
                <p className={styles["admin-drop-title"]}>{busy === "image" ? "Uploading design..." : "Choose design image"}</p>
                <p className={styles["admin-drop-copy"]}>High quality JPG, PNG or WebP. This is the main jersey artwork.</p>
                {form.imageUrl && (
                  <div className={styles["admin-drop-preview"]}>
                    <img src={form.imageUrl} alt="Design preview" />
                  </div>
                )}
                <div className={styles["admin-drop-file"]}>
                  <ArrowUpRight size={14} />
                  <span>{imageName ? <><strong>Selected:</strong> {imageName}</> : (form.imageUrl ? "Design image ready" : "No file selected")}</span>
                </div>
                <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, "image")} disabled={busy !== null} />
              </label>
            </section>
          </form>

          <section className={`${styles["admin-tile"]} ${styles["admin-tile-library"]}`} aria-labelledby="library-title">
            <div className={styles["admin-library-head"]}>
              <div>
                <p className={styles["admin-eyebrow"]}>Library</p>
                <h2 id="library-title" className={styles["admin-tile-title"]}>Published jersey designs</h2>
                <p className={styles["admin-tile-desc"]}>Every design here appears in the public catalog and 3D viewer.</p>
              </div>
              <span className={styles["admin-library-count"]}>{String(items.length).padStart(2, "0")} total</span>
            </div>

            {items.length === 0 ? (
              <div className={styles["admin-empty"]}>
                <strong>No designs yet</strong>
                Upload your first jersey design using the form above. It will show up here once published.
              </div>
            ) : (
              <div className={styles["admin-list"]} role="list">
                {items.map((d) => (
                  <article
                    key={d.id}
                    className={`${styles["admin-list-item"]} ${editingId === d.id ? "is-editing" : ""}`}
                    role="listitem"
                  >
                    <img
                      className={styles["admin-list-thumb"]}
                      src={d.thumb || d.image || "/hero-poster.svg"}
                      alt={d.title}
                      loading="lazy"
                    />
                    <div className={styles["admin-list-body"]}>
                      <p className={styles["admin-list-title"]} title={d.title}>{d.title}</p>
                      <div className={styles["admin-list-meta"]}>
                        <span>{d.id}</span>
                        <span>{d.category}</span>
                        <span>{d.model === "round" ? "round neck" : "collar neck"}</span>
                        <span>
                          <span className={styles["admin-color-dot"]} style={{ background: d.collarColor || d.accent || "#888" }} aria-hidden="true" />
                          {d.model === "round" ? "neck" : "collar"} {d.collarColor || "-"}
                        </span>
                        <span>
                          <span className={styles["admin-color-dot"]} style={{ background: d.sleeveColor || "#888" }} aria-hidden="true" />
                          sleeves {d.sleeveColor || "-"}
                        </span>
                      </div>
                    </div>
                    <div className={styles["admin-list-actions"]}>
                      <button
                        type="button"
                        className={styles["admin-icon-btn"]}
                        onClick={() => startEdit(d)}
                        aria-label={`Edit ${d.title}`}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={`${styles["admin-icon-btn"]} ${styles["admin-icon-btn-danger"]}`}
                        onClick={() => remove(d.id)}
                        aria-label={`Delete ${d.title}`}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

