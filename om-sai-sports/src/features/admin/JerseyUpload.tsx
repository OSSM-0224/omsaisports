"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { Image as ImageIcon, LogOut, Palette, Save, Shirt, Trash2, Upload } from "lucide-react";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import type { JerseyDesign } from "../../lib/designs";
import { deleteJerseyDesign, getJerseyDesignsFromDb, saveJerseyDesign } from "../../lib/jerseyDesignsAdmin";
import ThemeToggle from "../../components/theme/ThemeToggle";

const categories = ["sports", "festival", "school", "college", "corporate", "custom"] as const;

type FormState = {
  title: string;
  category: (typeof categories)[number];
  collarColor: string;
  sleeveColor: string;
  thumbUrl: string;
  imageUrl: string;
};

const emptyForm: FormState = {
  title: "",
  category: "sports",
  collarColor: "#ffffff",
  sleeveColor: "#ffffff",
  thumbUrl: "",
  imageUrl: "",
};

async function uploadToCloudinary(file: File): Promise<string> {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) {
    throw new Error("Add Cloudinary cloud name and unsigned upload preset in .env.local.");
  }
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: "POST",
    body,
  });
  if (!res.ok) throw new Error("Cloudinary upload failed. Check the upload preset.");
  const data = (await res.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error("Upload did not return an image URL.");
  return data.secure_url;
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
      const url = await uploadToCloudinary(file);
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
      setMsg("Upload the design image first (used in 3D view/cards).");
      return;
    }
    const thumb = form.thumbUrl || form.imageUrl;
    setBusy("save");
    setMsg("");
    try {
      const id = `jersey-${Date.now().toString().slice(-8)}`;
      await saveJerseyDesign({
        id,
        title,
        category: form.category,
        tag: "Jersey Design",
        thumb,
        image: form.imageUrl,
        accent: form.collarColor,
        collarColor: form.collarColor,
        sleeveColor: form.sleeveColor,
        silhouette: "athletic",
        madeFor: "Custom",
        seasonYear: String(new Date().getFullYear()),
        jerseyNumber: String(items.length + 1).padStart(2, "0"),
        colors: [form.collarColor, form.sleeveColor],
        specs: ["Sublimation print", "Custom design"],
        isNew: true,
      });
      setForm(emptyForm);
      setThumbName("");
      setImageName("");
      await refresh();
      setMsg("Jersey design published. It will show in cards and 3D view.");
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
      await refresh();
      setMsg("Design deleted.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  if (!session) {
    return (
      <main className="admin-page">
        <ThemeToggle floating />
        <div className="admin-box">
          <a className="admin-brand" href="/" aria-label="OM SAI SPORTS — home">
            <img src="/brand/oss-logo-full.png" alt="OM SAI SPORTS" width="760" height="453" />
          </a>
          <h1>Admin access</h1>
          <p>Sign in to upload jersey designs.</p>
          <form onSubmit={login}>
            <label>Email<input name="email" type="email" required /></label>
            <label>Password<input name="password" type="password" required /></label>
            <button className="button button-orange" disabled={!isSupabaseConfigured}>Sign in</button>
          </form>
          <small>{msg}</small>
          <button className="text-link" onClick={() => router.push("/")}>← Back to website</button>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <ThemeToggle floating />
      <div className="admin-dashboard">
        <header>
          <div>
            <span className="eyebrow">OM SAI SPORTS / PRIVATE</span>
            <h1>Jersey upload.</h1>
            <p style={{ marginTop: 8, opacity: 0.78 }}>
              Upload jersey design for cards + 3D view.
            </p>
            <small style={{ display: "block", marginTop: 6, opacity: 0.7 }}>
              Signed in as: {session.user.email}
            </small>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <button className="button button-outline" onClick={() => router.push("/admin")}>Main admin</button>
            <button className="button button-outline" onClick={async () => { await fetch("/api/admin/session", { method: "DELETE" }); await supabase?.auth.signOut(); router.push("/admin"); router.refresh(); }}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </header>

        <section className="admin-upload">
          <h2><Shirt size={18} /> Add jersey design</h2>
          <form onSubmit={publish}>
            <div className="admin-fields">
              <label>
                Jersey name
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. NHPS Sports Edition"
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as FormState["category"] })}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Palette size={14} /> Collar color
                </span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <input
                    type="color"
                    value={form.collarColor}
                    onChange={(e) => setForm({ ...form, collarColor: e.target.value })}
                    style={{ width: 56, height: 44, padding: 4, cursor: "pointer" }}
                    aria-label="Collar color"
                  />
                  <input
                    value={form.collarColor}
                    onChange={(e) => setForm({ ...form, collarColor: e.target.value })}
                    placeholder="#ffffff"
                  />
                </div>
              </label>

              <label>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Palette size={14} /> End sleeves color
                </span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <input
                    type="color"
                    value={form.sleeveColor}
                    onChange={(e) => setForm({ ...form, sleeveColor: e.target.value })}
                    style={{ width: 56, height: 44, padding: 4, cursor: "pointer" }}
                    aria-label="End sleeves color"
                  />
                  <input
                    value={form.sleeveColor}
                    onChange={(e) => setForm({ ...form, sleeveColor: e.target.value })}
                    placeholder="#ffffff"
                  />
                </div>
              </label>
            </div>

            <div className="admin-hero-uploads" style={{ marginTop: 16 }}>
              <label className="upload-drop">
                <ImageIcon />
                <b>{busy === "thumb" ? "Uploading..." : "Upload thumbnail image"}</b>
                <span>Card thumbnail (JPG/PNG/WebP)</span>
                {thumbName && <span className="upload-file" title={thumbName}><span className="name">{thumbName}</span></span>}
                <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, "thumb")} disabled={busy !== null} />
              </label>

              <label className="upload-drop">
                <Upload />
                <b>{busy === "image" ? "Uploading..." : "Upload design image"}</b>
                <span>Main jersey design (used in 3D view)</span>
                {imageName && <span className="upload-file" title={imageName}><span className="name">{imageName}</span></span>}
                <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, "image")} disabled={busy !== null} />
              </label>
            </div>

            <div style={{ display: "flex", gap: 16, alignItems: "center", marginTop: 16, flexWrap: "wrap" }}>
              {form.thumbUrl && (
                <div style={{ display: "grid", gap: 6 }}>
                  <small style={{ opacity: 0.7 }}>Thumbnail preview</small>
                  <img src={form.thumbUrl} alt="Thumbnail preview" style={{ width: 96, height: 120, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(128,128,128,.25)" }} />
                </div>
              )}
              {form.imageUrl && (
                <div style={{ display: "grid", gap: 6 }}>
                  <small style={{ opacity: 0.7 }}>Design preview</small>
                  <img src={form.imageUrl} alt="Design preview" style={{ width: 96, height: 120, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(128,128,128,.25)" }} />
                </div>
              )}
            </div>

            <div style={{ marginTop: 20 }}>
              <button className="button button-orange" type="submit" disabled={busy !== null}>
                <Save size={16} /> {busy === "save" ? "Publishing..." : "Publish jersey design"}
              </button>
            </div>
          </form>
          <p role="status" style={{ marginTop: 12 }}>{msg}</p>
        </section>

        <h2>Uploaded jersey designs <span>({items.length})</span></h2>
        {items.length === 0 && <p>No jersey designs in database yet. Upload one above.</p>}
        <div className="admin-list">
          {items.map((d) => (
            <div key={d.id}>
              <img src={d.thumb || d.image || "/hero-poster.svg"} alt={d.title} />
              <span>
                <b>{d.title}</b>
                <small>
                  {d.id} · collar {d.collarColor || "-"} · sleeves {d.sleeveColor || "-"}
                </small>
              </span>
              <button onClick={() => remove(d.id)} aria-label={`Delete ${d.id}`}><Trash2 /></button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
