// Serves the pinned model files from .models/ to a Playwright page. Playwright cannot fulfil a
// 256 MB body through its protocol, so a local file server answers instead (route.continue).
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Page } from "@playwright/test";

const ORT = "node_modules/onnxruntime-web/dist";

export function localFile(pathname: string): string {
  const path = pathname.replace(/^\/models\//, "");
  if (path.startsWith("runtime/ort-1.31.1/"))
    return `${ORT}/${path.split("/").pop()}`;
  const espeak = /^runtime\/(espeak-ng-[^/]+)\/(.+)$/.exec(path);
  if (espeak) return `.models/espeak-ng/${espeak[1]}/${espeak[2]}`;
  const piper = /^piper\/[0-9a-f]{40}\/((.+)\.onnx(\.json)?)$/.exec(path);
  if (piper) return `.models/piper/${piper[2]}/${piper[1]}`;
  if (path.startsWith("runtime/phonon-tts-0.8.5/"))
    return `node_modules/phonon-tts/wasm/${path.split("/").pop()}`;
  // Files that ship with the site instead of the bucket.
  if (existsSync(`public/models/${path}`)) return `public/models/${path}`;
  return `.models/${path.replace(/^([^/]+)\/[0-9a-f]{40}(-[0-9a-f]{8})?\//, "$1/")}`;
}

export interface ModelServer {
  port: number;
  close(): void;
}

export async function startModelServer(): Promise<ModelServer> {
  const server: Server = createServer((req, res) => {
    const file = decodeURIComponent((req.url ?? "").slice(1));
    const ok =
      /^(\.models|public\/models|node_modules\/onnxruntime-web\/dist|node_modules\/phonon-tts\/wasm)\//.test(
        file,
      ) &&
      !file.includes("..") &&
      existsSync(file);
    const type = file.endsWith(".wasm")
      ? "application/wasm"
      : file.endsWith(".mjs")
        ? "text/javascript"
        : "application/octet-stream";
    if (!ok)
      return void res
        .writeHead(404, { "access-control-allow-origin": "*" })
        .end();
    res.writeHead(200, {
      "content-type": type,
      "content-length": statSync(file).size,
      "access-control-allow-origin": "*",
    });
    createReadStream(file).pipe(res);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return {
    port: (server.address() as AddressInfo).port,
    close: () => void server.close(),
  };
}

/** Send every /models/ request to the local file server. */
export async function routeModels(page: Page, port: number): Promise<void> {
  await page.route("**/models/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    // /models/<slug>/ is a page of the site, not a file.
    if (path.endsWith("/")) return route.fallback();
    return route.continue({
      url: `http://127.0.0.1:${port}/${localFile(path)}`,
    });
  });
}
