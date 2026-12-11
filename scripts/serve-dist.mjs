// Serves dist/ the way the production host does: trailing-slash directory index, gzip/brotli,
// long cache for hashed assets. Used by Lighthouse CI so the lab numbers see compressed transfers.
// Usage: node scripts/serve-dist.mjs [port] [dir]
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

const port = Number(process.argv[2] ?? 4350);
const root = join(process.cwd(), process.argv[3] ?? "dist");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml|manifest)|image\/svg)/;
const cache = new Map();

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root)) return void res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!url.pathname.endsWith("/"))
      return void res.writeHead(301, { location: url.pathname + "/" }).end();
    file = join(file, "index.html");
  }
  if (!existsSync(file)) {
    res.writeHead(404, { "content-type": TYPES[".html"] });
    return void res.end(
      existsSync(join(root, "404.html"))
        ? readFileSync(join(root, "404.html"))
        : "Not found",
    );
  }
  const type = TYPES[extname(file)] ?? "application/octet-stream";
  const headers = {
    "content-type": type,
    "cache-control":
      file.includes("/_astro/") || file.includes("/fonts/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=0, must-revalidate",
  };
  if (!COMPRESSIBLE.test(type)) {
    res.writeHead(200, { ...headers, "content-length": statSync(file).size });
    return void createReadStream(file).pipe(res);
  }
  const accept = String(req.headers["accept-encoding"] ?? "");
  const enc = /\bbr\b/.test(accept)
    ? "br"
    : /\bgzip\b/.test(accept)
      ? "gzip"
      : "";
  const key = `${file}:${enc}`;
  if (!cache.has(key)) {
    const raw = readFileSync(file);
    cache.set(
      key,
      enc === "br"
        ? brotliCompressSync(raw, {
            params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
          })
        : enc === "gzip"
          ? gzipSync(raw)
          : raw,
    );
  }
  const body = cache.get(key);
  res.writeHead(200, {
    ...headers,
    ...(enc ? { "content-encoding": enc } : {}),
    vary: "accept-encoding",
    "content-length": body.length,
  });
  res.end(body);
}).listen(port, () => console.log(`serving ${root} on ${port}`));
