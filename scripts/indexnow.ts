// Tells IndexNow-enabled search engines (Bing, Yandex and others) which URLs changed (docs/SEO.md §8).
// Run after a production deploy:  node scripts/indexnow.ts [--all]
// With no flag it sends the pages in the sitemap whose lastmod is today or later than the last run.
// The key file must be live at https://<domain>/<key>.txt first (`public/<key>.txt`, key in
// `INDEXNOW_KEY`, 8 to 128 hex characters). Nothing is sent when the key is missing: a dry run prints.
import { readFileSync } from "node:fs";

const DOMAIN = process.env.SITE_DOMAIN ?? "opentts.app";
const key = process.env.INDEXNOW_KEY ?? "";
const all = process.argv.includes("--all");
const since = process.env.SINCE ?? new Date().toISOString().slice(0, 10);

const xml = readFileSync(
  new URL("../dist/sitemap-0.xml", import.meta.url),
  "utf8",
);
const urls = [
  ...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g),
]
  .filter((m) => all || m[2]! >= since)
  .map((m) => m[1]!);

console.log(
  `${urls.length} URL(s)${all ? " (all)" : ` changed since ${since}`}`,
);
if (!/^[a-f0-9]{8,128}$/i.test(key)) {
  console.log(
    "INDEXNOW_KEY is not set: dry run, nothing sent.\n" + urls.join("\n"),
  );
  process.exit(0);
}
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: DOMAIN,
    key,
    keyLocation: `https://${DOMAIN}/${key}.txt`,
    urlList: urls,
  }),
});
console.log(`IndexNow answered ${res.status}`);
process.exit(res.ok || res.status === 202 ? 0 : 1);
