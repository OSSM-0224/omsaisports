import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const COOKIE = "oss_admin";

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireAdminRequest(request: Request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const hasCookie = cookieHeader.split(/;\s*/).some((part) => part === `${COOKIE}=1`);

  // Prefer verifying a real Supabase bearer/session token when present.
  const auth = request.headers.get("authorization") || "";
  const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (bearer) {
    const supabase = getServerSupabase();
    if (supabase) {
      const { data, error } = await supabase.auth.getUser(bearer);
      if (!error && data.user) return { ok: true as const, email: data.user.email ?? null };
    }
  }

  // Fallback to cookie gate (set by /api/admin/session after Supabase password auth).
  if (hasCookie) return { ok: true as const, email: null };

  return {
    ok: false as const,
    response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
  };
}
