// Checks a deployed site over HTTPS (BUILD.md step 21). Usage:
//   node scripts/verify-deploy.ts https://<host>          preview host: expects noindex
//   node scripts/verify-deploy.ts https://<domain> --prod production: expects indexable, www redirect
import { readFileSync } from "node:fs";

const base = (process.argv[2] ?? "").replace(/\/$/, "");
const prod = process.argv.includes("--prod");
if (!base) {
  console.error("usage: node scripts/verify-deploy.ts <https://host> [--prod]");
  process.exit(2);
}
const results: [boolean, string][] = [];
const check = (ok: boolean, what: string) => results.push([ok, what]);
const get = (path: string, init: RequestInit = {}) =>
  fetch(base + path, { redirect: "manual", ...init });

const home = await get("/");
const html = await home.text();
const h = home.headers;
check(home.status === 200, "home returns 200");
check(
  html.includes('http-equiv="content-security-policy"'),
  "page carries the CSP",
);
check(h.get("x-content-type-options") === "nosniff", "nosniff header");
check(h.get("x-frame-options") === "DENY", "X-Frame-Options DENY");
check(
  /microphone=\(\)/.test(h.get("permissions-policy") ?? ""),
  "Permissions-Policy",
);
check((h.get("strict-transport-security") ?? "").includes("max-age"), "HSTS");
check(
  prod
    ? !(h.get("x-robots-tag") ?? "").includes("noindex")
    : (h.get("x-robots-tag") ?? "").includes("noindex"),
  prod ? "production is indexable" : "preview sends X-Robots-Tag: noindex",
);
check((await get("/no-such-page/")).status === 404, "unknown page is a 404");
check((await get("/api/stats/events")).status === 200, "/api/ works");
const robots = await (await get("/robots.txt")).text();
check(/Sitemap:/i.test(robots), "robots.txt names the sitemap");
const sm = await (await get("/sitemap-0.xml")).text();
check(/<loc>/.test(sm), "sitemap lists URLs");
if (prod)
  check(
    [...sm.matchAll(/<loc>([^<]+)/g)].every((m) => m[1]!.startsWith(base)),
    "every sitemap URL is on the production host",
  );

const key = /https:\/\/models\.[^/"]+\/([^"]+\.bin)"/.exec(
  readFileSync("registry/models.json", "utf8"),
)?.[1];
if (key) {
  const r = await get(`/models/${key}`, { headers: { range: "bytes=0-15" } });
  check(r.status === 206, "model file served from R2 with Range (206)");
  check(
    (r.headers.get("cache-control") ?? "").includes("immutable"),
    "model file cached as immutable",
  );
}
const css = /\/_astro\/[^"]+\.css/.exec(html)?.[0];
if (css)
  check(
    ((await get(css)).headers.get("cache-control") ?? "").includes("immutable"),
    "hashed build file cached as immutable",
  );

if (prod) {
  const host = new URL(base).hostname;
  const www = await fetch(`https://www.${host}/arena/`, {
    redirect: "manual",
  }).catch(() => null);
  check(
    www?.status === 301 && www.headers.get("location") === `${base}/arena/`,
    "www redirects once, 301, to the bare domain",
  );
  const plain = await fetch(`http://${host}/arena/`, {
    redirect: "manual",
  }).catch(() => null);
  check(
    plain?.status === 301 &&
      (plain.headers.get("location") ?? "").startsWith(base),
    "http redirects to https, 301",
  );
  // The site serves model files from its own /models/ path (checked above). A separate
  // models.<domain> custom domain on the bucket is optional; report it, do not fail on it.
  const models = await fetch(`https://models.${host}/`, {
    method: "HEAD",
  }).catch(() => null);
  console.log(
    models
      ? `note: models.${host} resolves (optional R2 custom domain)`
      : `note: models.${host} is not set up (optional: models load from ${host}/models/)`,
  );
}

let failed = 0;
for (const [ok, what] of results) {
  console.log(`${ok ? "  ok  " : " FAIL "} ${what}`);
  if (!ok) failed++;
}
console.log(`\n${results.length - failed} of ${results.length} passed.`);
process.exit(failed ? 1 : 0);
