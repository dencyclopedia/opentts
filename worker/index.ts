// The site's Worker. /models/* serves files from the R2 bucket (same origin, so no CORS and no
// extra domain is needed for the preview). /api/ingest copies pinned model files into the bucket
// once; it only accepts keys in ingest-manifest.ts and rejects anything whose size or SHA-256
// differs. Votes and run reports arrive in step 11.
import { handleApi, type ApiEnv } from "./api";
import { INGEST } from "./ingest-manifest";
import { INGEST_SAMPLES } from "./ingest-samples";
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

async function ingest(env: Env, key: string, req: Request): Promise<Response> {
  const f = [...INGEST, ...INGEST_SAMPLES].find((x) => x.key === key);
  if (!f) return json({ error: "unknown_key" }, 400);
  const have = await env.MODELS.head(f.key);
  if (have && have.size === f.bytes) return json({ key, status: "exists" });

  // Files we build ourselves have no public source: the build uploads them in the request body.
  let source: ReadableStream | null;
  if (f.url) {
    const res = await fetch(f.url);
    if (!res.ok || !res.body)
      return json({ error: "source_failed", status: res.status }, 502);
    source = res.body;
  } else {
    source = req.body;
    if (!source) return json({ error: "body_required" }, 400);
  }
  // R2 checks the SHA-256 itself and refuses the object when it differs; FixedLengthStream makes
  // the size exact. No second pass over the data is needed.
  const fixed = new FixedLengthStream(f.bytes);
  const piped = source.pipeTo(fixed.writable);
  const stored = env.MODELS.put(f.key, fixed.readable, {
    httpMetadata: {
      contentType: f.key.endsWith(".wasm")
        ? "application/wasm"
        : f.key.endsWith(".mjs")
          ? "text/javascript"
          : "application/octet-stream",
    },
    sha256: f.sha256,
  });
  try {
    await Promise.all([piped, stored]);
  } catch (e) {
    await env.MODELS.delete(f.key);
    return json({ error: "store_failed", detail: String(e) }, 502);
  }
  return json({ key, status: "stored", bytes: f.bytes });
}

async function serveModel(
  env: Env,
  req: Request,
  key: string,
): Promise<Response> {
  const range = req.headers.get("range");
  const obj = await env.MODELS.get(key, range ? { range: req.headers } : {});
  if (!obj) return new Response("Not found", { status: 404 });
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
    if (url.pathname === "/api/ingest" && req.method === "POST")
      return ingest(env, url.searchParams.get("key") ?? "", req);
    if (url.pathname.startsWith("/api/"))
      return json({ error: "not_implemented" }, 501);
    // Everything else is the static site.
    return env.ASSETS.fetch(req);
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
