// Security headers and CSP of the built site (docs: PLAN §9.4, §10).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { builtPages } from "../helpers/dist";

const pages = builtPages();
const csp = (html: string) =>
  /<meta http-equiv="content-security-policy" content="([^"]*)"/i.exec(
    html,
  )?.[1] ?? "";
const directive = (policy: string, name: string) =>
  policy
    .split(";")
    .map((d) => d.trim())
    .find((d) => d.startsWith(name + " "));

describe("Content-Security-Policy", () => {
  it("is present on every page", () => {
    for (const p of pages) expect(csp(p.html), p.path).not.toBe("");
  });

  it("allows scripts only from the site, WebAssembly, and a hash per inline script", () => {
    for (const p of pages) {
      const script = directive(csp(p.html), "script-src") ?? "";
      expect(script, p.path).toContain("'self'");
      expect(script, p.path).toContain("'wasm-unsafe-eval'");
      expect(script, p.path).not.toContain("'unsafe-inline'");
      expect(script, p.path).not.toContain("'unsafe-eval'");
      expect(script, p.path).not.toContain("*");
    }
  });

  it("covers every inline script that runs (hash in the policy)", () => {
    for (const p of pages) {
      const script = directive(csp(p.html), "script-src") ?? "";
      for (const m of p.html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
        // Data blocks (JSON-LD, JSON for the page's own script) are never executed, so no hash is needed.
        if (
          /\bsrc=/.test(m[1]!) ||
          /type="application\/(ld\+)?json"/.test(m[1]!)
        )
          continue;
        const h = createHash("sha256").update(m[2]!).digest("base64");
        expect(
          script,
          `${p.path}: inline script ${m[2]!.slice(0, 40)}`,
        ).toContain(`'sha256-${h}'`);
      }
    }
  });

  it("denies everything not listed and blocks plugins, base and form hijacking", () => {
    const policy = csp(pages[0]!.html);
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("form-action 'self'");
    expect(directive(policy, "style-src") ?? "").not.toContain(
      "'unsafe-inline'",
    );
  });

  it("only talks to the site, the model bucket, analytics and Turnstile", () => {
    const connect = directive(csp(pages[0]!.html), "connect-src") ?? "";
    const hosts = connect.match(/https?:\/\/[^\s]+/g) ?? [];
    expect(hosts.sort()).toEqual(
      [
        "https://challenges.cloudflare.com",
        "https://cloudflareinsights.com",
        "https://models.opentts.app",
        "https://www.googletagmanager.com",
        "https://www.google-analytics.com",
        "https://region1.google-analytics.com",
        "https://analytics.google.com",
      ].sort(),
    );
  });

  it("has no inline event handlers or javascript: links", () => {
    for (const p of pages) {
      expect(p.html, p.path).not.toMatch(/\son[a-z]+="/i);
      expect(p.html, p.path).not.toMatch(/href="javascript:/i);
    }
  });
});

describe("response headers", () => {
  const headers = readFileSync("public/_headers", "utf8");
  it("static files get the security headers", () => {
    for (const h of [
      "X-Content-Type-Options: nosniff",
      "X-Frame-Options: DENY",
      "frame-ancestors 'none'",
      "Referrer-Policy: strict-origin-when-cross-origin",
      "Strict-Transport-Security:",
    ])
      expect(headers).toContain(h);
  });
  it("Permissions-Policy turns off the sensors and the microphone and camera", () => {
    const line = headers
      .split("\n")
      .find((l) => l.includes("Permissions-Policy"))!;
    for (const f of ["camera", "microphone", "geolocation", "payment", "usb"])
      expect(line).toContain(`${f}=()`);
  });
  it("does not enable cross-origin isolation (ads need it off)", () => {
    expect(headers).not.toMatch(/Cross-Origin-(Opener|Embedder)-Policy/i);
  });
});
