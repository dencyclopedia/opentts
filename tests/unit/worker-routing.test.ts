// The Worker in front of the static site: one-hop canonical redirects, noindex off production,
// security headers on its own responses, and pass-through of pages to the assets binding.
import { describe, expect, it } from "vitest";
import worker, { canonicalRedirect } from "../../worker/index";
import { DOMAIN } from "../../src/site.config";

const assets = (html = "<!doctype html><title>x</title>") => ({
  fetch: async (req: Request) =>
    new Response(new URL(req.url).pathname === "/missing/" ? "nope" : html, {
      status: new URL(req.url).pathname === "/missing/" ? 404 : 200,
      headers: {
        "content-type": new URL(req.url).pathname.endsWith(".js")
          ? "text/javascript"
          : "text/html; charset=utf-8",
      },
    }),
});
const call = (url: string, extra: Record<string, unknown> = {}) =>
  worker.fetch(new Request(url), {
    ASSETS: assets(),
    MODELS: {},
    DB: {},
    ...extra,
  } as never);

describe("canonical redirects", () => {
  it("sends www to the bare domain with a single 301, keeping path and query", () => {
    const r = canonicalRedirect(new URL(`https://www.${DOMAIN}/arena/?x=1`));
    expect(r?.status).toBe(301);
    expect(r?.headers.get("location")).toBe(`https://${DOMAIN}/arena/?x=1`);
  });
  it("sends http straight to https on the bare domain (not two hops)", () => {
    const r = canonicalRedirect(new URL(`http://www.${DOMAIN}/`));
    expect(r?.headers.get("location")).toBe(`https://${DOMAIN}/`);
  });
  it("leaves the bare https domain and local development alone", () => {
    expect(canonicalRedirect(new URL(`https://${DOMAIN}/`))).toBeNull();
    expect(canonicalRedirect(new URL("http://localhost:8787/"))).toBeNull();
    expect(canonicalRedirect(new URL("http://127.0.0.1:8787/"))).toBeNull();
  });
});

describe("addresses that are not public pages", () => {
  it("hides the developer pages on the production host only", async () => {
    expect((await call(`https://${DOMAIN}/_dev/tool/`)).status).toBe(404);
    expect((await call("http://localhost:8787/_dev/tool/")).status).toBe(200);
  });
  it("turns the assets' temporary slash redirect into a permanent one", async () => {
    const r = await call(`https://${DOMAIN}/voices`, {
      ASSETS: {
        fetch: async () =>
          new Response(null, {
            status: 307,
            headers: { location: "/voices/" },
          }),
      },
    });
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("/voices/");
  });
});

describe("sample clips that ship with the site", () => {
  const empty = { get: async () => null };
  it("come from the static assets when the bucket has no such clip", async () => {
    const audio = {
      fetch: async () =>
        new Response("mp3", { headers: { "content-type": "audio/mpeg" } }),
    };
    for (const path of ["samples/m/v/1-r2.mp3", "tricky-de/m/num-1-r2.mp3"]) {
      const r = await call(`https://${DOMAIN}/models/${path}`, {
        MODELS: empty,
        ASSETS: audio,
      });
      expect(r.status).toBe(200);
      expect(await r.text()).toBe("mp3");
    }
  });
  it("serves the shipped weights as bytes that never change, and language test clips as they are", async () => {
    const file = (type: string) => ({
      fetch: async () =>
        new Response("x", { headers: { "content-type": type } }),
    });
    for (const path of [
      "supertonic-3/abc/onnx/vocoder.int8.onnx",
      "kokoro-82m/abc/onnx/model.int8.onnx.1",
      "piper/abc/de_DE-thorsten-medium.int8.onnx",
      "pocket-tts/abc/de/mimi_decoder.int8.onnx",
    ]) {
      const w = await call(`https://${DOMAIN}/models/${path}`, {
        MODELS: empty,
        ASSETS: file("text/plain"),
      });
      expect(w.status, path).toBe(200);
      expect(w.headers.get("content-type")).toBe("application/octet-stream");
      expect(w.headers.get("cache-control")).toContain("immutable");
    }
    const c = await call(
      `https://${DOMAIN}/models/language-tests/ja/supertonic-3/date.mp3`,
      { MODELS: empty, ASSETS: file("audio/mpeg") },
    );
    expect(c.headers.get("content-type")).toBe("audio/mpeg");
  });
  it("answer a real miss with a plain 404, not the site's page", async () => {
    for (const path of [
      "samples/m/v/9.mp3",
      "language-tests/ja/x/9.mp3",
      "supertonic-3/none.onnx",
      "kokoro-82m/none.onnx",
    ]) {
      const r = await call(`https://${DOMAIN}/models/${path}`, {
        MODELS: empty,
      });
      expect(r.status).toBe(404);
      expect(await r.text()).toBe("Not found");
    }
  });
});

describe("noindex off production", () => {
  it("marks workers.dev previews noindex", async () => {
    const r = await call("https://opentts.example.workers.dev/");
    expect(r.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
  it("does not mark the production host", async () => {
    const r = await call(`https://${DOMAIN}/`);
    expect(r.headers.get("x-robots-tag")).toBeNull();
    expect(r.status).toBe(200);
  });
  it("passes a missing page through with its 404 status", async () => {
    const r = await call(`https://${DOMAIN}/missing/`);
    expect(r.status).toBe(404);
  });
});

describe("headers on the Worker's own responses", () => {
  it("API errors are nosniff, unframeable and carry default-src 'none'", async () => {
    const r = await call(`https://${DOMAIN}/api/unknown`);
    expect(r.status).toBe(501);
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("content-security-policy")).toContain(
      "default-src 'none'",
    );
  });
});
