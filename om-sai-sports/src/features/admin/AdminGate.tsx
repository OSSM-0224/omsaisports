"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AdminLoginScreen from "./AdminLoginScreen";

export default function AdminGate({ children }: { children: (session: Session) => React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!supabase) {
      setMsg("Supabase is not configured. Add environment variables to enable admin.");
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") || "");
    const password = String(fd.get("password") || "");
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

  if (!ready) {
    return <main className="admin-shell"><div className="admin-shell-inner"><div className="admin-empty">Loading...</div></div></main>;
  }

  if (!session) {
    return <AdminLoginScreen onSubmit={login} onBack={() => router.push("/")} message={msg} tone={msg ? "error" : "neutral"} />;
  }

  return <>{children(session)}</>;
}
