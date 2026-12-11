// Cloudflare Web Analytics (cookieless; page views, referrers, Core Web Vitals) is added to the
// page only when a token is given at build time, which only the production build does
// (docs/SEO.md §12). Without a token nothing is rendered.
export const BEACON_SRC = "https://static.cloudflareinsights.com/beacon.min.js";

export function beaconAttrs(
  token: string | undefined,
): { src: string; "data-cf-beacon": string } | null {
  const t = (token ?? "").trim();
  if (!/^[a-f0-9]{32}$/.test(t)) return null;
  return { src: BEACON_SRC, "data-cf-beacon": JSON.stringify({ token: t }) };
}
