import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabaseServer";

const COOKIE = "oss_admin";

async function isAllowedAdmin(email: string) {
  if (!email) return false;
  if (!supabaseServer) return true; // No server key: Supabase RLS is still the write gate.
  const { data, error } = await supabaseServer.from("admin_users").select("email");
  if (error) return true; // Allowlist not installed yet: keep legacy Supabase Auth behavior.
  return (data ?? []).some((row) => String(row.email).toLowerCase() === email.toLowerCase());
}

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      accessToken?: string;
    };
    const accessToken = String(body.accessToken || "").trim();
    const email = String(body.email || "").trim();
    const password = String(body.password || "");

    const supabase = getServerSupabase();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase is not configured on server." }, { status: 500 });
    }

    let userEmail = email;
    if (accessToken) {
      const { data, error } = await supabase.auth.getUser(accessToken);
      if (error || !data.user) {
        return NextResponse.json({ error: error?.message || "Invalid session." }, { status: 401 });
      }
      userEmail = data.user.email ?? "";
    } else {
      if (!email || !password) {
        return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session) {
        return NextResponse.json({ error: error?.message || "Invalid login." }, { status: 401 });
      }
      userEmail = data.user.email ?? email;
    }

    if (!(await isAllowedAdmin(userEmail))) {
      return NextResponse.json(
        { error: "This account is not authorized as an admin." },
        { status: 403 },
      );
    }

    const res = NextResponse.json({ ok: true, email: userEmail });
    res.cookies.set(COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8, // 8 hours
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
