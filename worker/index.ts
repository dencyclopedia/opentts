// The site's Worker. /models/* serves files from the R2 bucket (same origin, so no CORS and no
// extra domain is needed for the preview). The files were copied into the bucket once, each
// checked against its pinned size and SHA-256; the upload route has been removed. Sample clips
// rendered again since then, the language test clips and our 8-bit model files ship with the site
// (public/models/, new file names) and are served from the static assets.
import { handleApi, type ApiEnv } from "./api";
import { DOMAIN } from "../src/site.config";

interface Env extends ApiEnv {
  MODELS: R2Bucket;
  /** The static site (dist/). */
  ASSETS: { fetch(req: Request): Promise<Response> };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

async function serveModel(
  env: Env,
  req: Request,
  key: string,
): Promise<Response> {
  const range = req.headers.get("range");
  const obj = await env.MODELS.get(key, range ? { range: req.headers } : {});
  if (!obj) {
    const asset =
      /^(samples|tricky(?:-(?:de|es|fr|pt))?|language-tests|supertonic-3|kokoro-82m|piper|pocket-tts)\//.test(
        key,
      )
        ? await env.ASSETS.fetch(req)
        : null;
    // The assets answer a miss with the site's 404 page.
    if (
      !asset ||
      (asset.status !== 200 && asset.status !== 206) ||
      asset.headers.get("content-type")?.startsWith("text/html")
    )
      return new Response("Not found", { status: 404 });
    // Clips keep the short cache of the assets; weights are pinned by name and never change.
    if (/^(samples|tricky(?:-(?:de|es|fr|pt))?|language-tests)\//.test(key))
      return asset;
    const out = new Response(asset.body, asset);
    out.headers.set("content-type", "application/octet-stream");
    out.headers.set("cache-control", "public, max-age=31536000, immutable");
    return out;
  }
  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set("etag", obj.httpEtag);
  h.set("cache-control", "public, max-age=31536000, immutable");
  h.set("accept-ranges", "bytes");
  const body = "body" in obj ? obj.body : null;
  if (range && obj.range && "offset" in obj.range) {
    const { offset, length } = obj.range as { offset: number; length: number };
    h.set(
      "content-range",
      `bytes ${offset}-${offset + length - 1}/${obj.size}`,
    );
    return new Response(body, { status: 206, headers: h });
  }
  h.set("content-length", String(obj.size));
  return new Response(req.method === "HEAD" ? null : body, { headers: h });
}

/** Headers for responses this Worker makes itself (static files get theirs from public/_headers). */
export const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy":
    "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()",
  "strict-transport-security": "max-age=31536000",
};

// JSON responses are never a page: nothing may load or run from them. Not applied to /models/:
// the engine's scripts and workers are served from there and a response CSP would bind them.
const API_CSP = "default-src 'none'; frame-ancestors 'none'";

async function route(req: Request, env: Env): Promise<Response> {
  {
    const url = new URL(req.url);
    // /models/<slug>/ are pages of the site; R2 keys never end with a slash.
    if (url.pathname.startsWith("/models/") && url.pathname.endsWith("/"))
      return env.ASSETS.fetch(req);
    if (
      url.pathname.startsWith("/models/") &&
      (req.method === "GET" || req.method === "HEAD")
    )
      return serveModel(
        env,
        req,
        decodeURIComponent(url.pathname.slice("/models/".length)),
      );
    const api = await handleApi(req, env);
    if (api) return api;
    if (url.pathname.startsWith("/api/"))
      return json({ error: "not_implemented" }, 501);
    // The developer pages exist for tests and local work only.
    if (isProduction(url.hostname) && url.pathname.startsWith("/_dev"))
      return new Response("Not found", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    // Everything else is the static site.
    const res = await env.ASSETS.fetch(req);
    // The assets add a missing slash with a temporary 307; the address change is permanent.
    if (res.status === 307 && res.headers.get("location")?.endsWith("/")) {
      const h = new Headers(res.headers);
      return new Response(null, { status: 301, headers: h });
    }
    return res;
  }
}

/** Hosts that search engines may index. Every other host (workers.dev previews, localhost) is noindex. */
const isProduction = (host: string) => host === DOMAIN;

/** One redirect, one hop: http to https, www to the bare domain (both 301, path and query kept). */
export function canonicalRedirect(url: URL): Response | null {
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const wrongHost = url.hostname === `www.${DOMAIN}`;
  const insecure = url.protocol === "http:" && !local;
  if (!wrongHost && !insecure) return null;
  const to = new URL(url);
  to.protocol = "https:";
  if (wrongHost) to.hostname = DOMAIN;
  return new Response(null, {
    status: 301,
    headers: { location: to.toString() },
  });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const redirect = canonicalRedirect(new URL(req.url));
    if (redirect) return redirect;
    const res = await route(req, env);
    const noindex = !isProduction(new URL(req.url).hostname);
    // Pages passed through from the static assets keep the headers of _headers.
    const out = new Response(res.body, res);
    if (noindex) out.headers.set("x-robots-tag", "noindex, nofollow");
    if (res.headers.get("content-type")?.startsWith("text/html")) return out;
    for (const [k, v] of Object.entries(SECURITY_HEADERS))
      out.headers.set(k, v);
    if (new URL(req.url).pathname.startsWith("/api/"))
      out.headers.set("content-security-policy", API_CSP);
    return out;
  },
};
