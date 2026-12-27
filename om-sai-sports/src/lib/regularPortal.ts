import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const REGULAR_PORTAL_COOKIE = "oss_regular_portal";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function getSecret() {
  const secret =
    process.env.REGULAR_PORTAL_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  if (!secret) throw new Error("Portal secret is not configured.");
  return secret;
}

function b64url(input: Buffer | string) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, "utf8");
  return buf.toString("base64url");
}

function fromB64url(input: string) {
  return Buffer.from(input, "base64url");
}

export function createPortalToken() {
  return randomBytes(18).toString("base64url");
}

export function normalizePin(pin: string) {
  return pin.replace(/\D/g, "").slice(0, 8);
}

export function isValidPin(pin: string) {
  return /^\d{4}$/.test(pin);
}

export function hashPin(pin: string) {
  const normalized = normalizePin(pin);
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(normalized, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPin(pin: string, stored: string) {
  const normalized = normalizePin(pin);
  const [scheme, salt, hash] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const actual = Buffer.from(hash, "hex");
  const expected = scryptSync(normalized, salt, actual.length);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

type PortalSession = {
  cid: string;
  token: string;
  iat: number;
  exp: number;
};

export function createPortalSessionValue(payload: { cid: string; token: string }) {
  const session: PortalSession = {
    cid: payload.cid,
    token: payload.token,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const body = b64url(JSON.stringify(session));
  const sig = createHmac("sha256", getSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readPortalSessionValue(value: string | undefined | null): PortalSession | null {
  if (!value || !value.includes(".")) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", getSecret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(fromB64url(body).toString("utf8")) as PortalSession;
    if (!parsed?.cid || !parsed?.token || !parsed?.exp) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function portalCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  };
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function parseRoster(text: string, options?: { numberOnly?: boolean }): Array<{ player_name: string; jersey_number: string; size: string }> {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: Array<{ player_name: string; jersey_number: string; size: string }> = [];
  for (const raw of lines) {
    const line = raw
      .replace(/^[-*•\d.)\s]+/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!line) continue;

    // Common formats:
    // GRANTH 16 38 / GRANTH 16 Size 38 / GRANTH - 16 - 38 / Name, 16, M
    const cleaned = line
      .replace(/\bsize\b\s*[:#-]?\s*/gi, " ")
      .replace(/\bno\.?\b\s*[:#-]?\s*/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (options?.numberOnly) {
      const parts = cleaned.split(/[\s,|/]+/).filter(Boolean);
      const prev = parts.length >= 2 ? parts[parts.length - 2] : "";
      const last = parts.length >= 2 ? parts[parts.length - 1] : "";
      if (/^\d{1,3}$/.test(prev) && /^[A-Za-z0-9]{1,6}$/.test(last)) {
        rows.push({ player_name: "", jersey_number: prev, size: last.toUpperCase() });
      } else {
        const nums = cleaned.match(/\d{1,3}/g) || [];
        rows.push({ player_name: "", jersey_number: nums[0] || "", size: (nums[1] || "").toUpperCase() });
      }
      continue;
    }

    let m = cleaned.match(/^(.+?)\s*[-,|/]+\s*(\d{1,3})\s*[-,|/]+\s*([A-Za-z0-9]{1,6})$/);
    if (!m) m = cleaned.match(/^(.+?)\s+(\d{1,3})\s+([A-Za-z0-9]{1,6})$/);
    if (!m) m = cleaned.match(/^(.+?)\s+([A-Za-z]{1,5})\s+(\d{1,3})$/);
    if (m) {
      // third pattern is name size number
      const isNameSizeNumber = /^[A-Za-z]{1,5}$/.test(m[2]) && /^\d{1,3}$/.test(m[3]);
      const player_name = m[1].trim();
      const jersey_number = (isNameSizeNumber ? m[3] : m[2]).trim();
      const size = (isNameSizeNumber ? m[2] : m[3]).trim().toUpperCase();
      if (player_name) rows.push({ player_name, jersey_number, size });
      continue;
    }

    // Fallback: pull last number as size/number? Better keep raw as name.
    const parts = cleaned.split(/[-,|/]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length === 3) {
      rows.push({ player_name: parts[0], jersey_number: parts[1], size: parts[2].toUpperCase() });
    } else if (parts.length === 2) {
      const maybeNum = parts[1].match(/\d+/)?.[0] || "";
      rows.push({ player_name: parts[0], jersey_number: maybeNum, size: parts[1].replace(maybeNum, "").trim().toUpperCase() });
    } else {
      rows.push({ player_name: cleaned, jersey_number: "", size: "" });
    }
  }
  return rows;
}
