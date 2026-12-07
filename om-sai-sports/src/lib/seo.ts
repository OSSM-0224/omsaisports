export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://omsaisports.vercel.app"
).replace(/\/$/, "");

export const SITE_NAME = "OM SAI SPORTS";

export const SITE_DESCRIPTION =
  "Custom jerseys for schools, colleges and clubs. Crafted by OM SAI SPORTS in the Navi Mumbai region since 2000.";

export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
