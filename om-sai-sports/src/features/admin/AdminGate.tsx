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
    let mounted = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.access_token) {
        // Re-establish the middleware/API cookie from the persisted Supabase session.
        const res = await fetch("/api/admin/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: data.session.access_token }),
        }).catch(() => null);
        if (res && !res.ok) {
          await supabase.auth.signOut();
          if (mounted) {
            setSession(null);
            setMsg("This account is not authorized as an admin.");
          }
        }
      }
      if (mounted) setReady(true);
    })();
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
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
