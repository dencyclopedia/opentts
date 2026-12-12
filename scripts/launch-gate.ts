// Launch gate (BUILD.md step 22): the items only the owner can close. Prints each as done or open
// and exits 1 while any is open. Run before the first production deploy:  pnpm launch:gate
import { existsSync, readFileSync } from "node:fs";

interface Item {
  id: string;
  what: string;
  done: boolean;
  how: string;
}
const read = (f: string) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const items: Item[] = [];
const add = (id: string, what: string, done: boolean, how: string) =>
  items.push({ id, what, done, how });

const review = JSON.parse(read("data/i18n-review.json") || "{}") as {
  locales?: Record<
    string,
    { reviewer: string | null; date: string | null; kind?: string }
  >;
};
for (const [l, r] of Object.entries(review.locales ?? {}))
  add(
    `i18n-${l}`,
    `Review of /${l}/ recorded${r.kind === "ai" ? " (AI review accepted by the owner, not a native speaker)" : ""}`,
    Boolean(r.reviewer && r.date),
    `A native speaker reads /${l}/ and the tool strings; then fill reviewer and date in data/i18n-review.json`,
  );

const table = JSON.parse(read("data/licenses/table.json") || "{}") as {
  models?: { model: string; humanChecked: boolean }[];
};
const unchecked = (table.models ?? []).filter((m) => !m.humanChecked);
add(
  "licence-check",
  "A person has checked every licence row against its licence text",
  unchecked.length === 0 && (table.models ?? []).length > 0,
  `Open /licenses/ and each linked text; then set humanChecked true (open: ${unchecked.map((m) => m.model).join(", ") || "none"})`,
);

add(
  "turnstile",
  "Turnstile site key and secret set",
  Boolean(process.env["PUBLIC_TURNSTILE_SITE_KEY"]) ||
    /TURNSTILE_SITE_KEY = "0x/.test(read("src/site.config.ts")),
  "Create a Turnstile widget; set PUBLIC_TURNSTILE_SITE_KEY at build and `wrangler secret put TURNSTILE_SECRET`",
);
add(
  "analytics",
  "Cloudflare Web Analytics token set",
  /^[0-9a-f]{32}$/.test(process.env["PUBLIC_CF_ANALYTICS_TOKEN"] ?? ""),
  "Create the Web Analytics site; set PUBLIC_CF_ANALYTICS_TOKEN at build",
);
const key = process.env["INDEXNOW_KEY"] ?? "";
add(
  "indexnow",
  "IndexNow key chosen and its file is in public/",
  key.length >= 8 && existsSync(`public/${key}.txt`),
  "Pick a key (8 to 128 chars), add public/<key>.txt containing the key, set INDEXNOW_KEY",
);
add(
  "ingest-removed",
  "The one-time /api/ingest endpoint is removed from the Worker",
  !/\/api\/ingest/.test(read("worker/index.ts")),
  "After all model files are in R2 and verified, delete the ingest route and manifests",
);
const votes = JSON.parse(read("data/votes/latest.json") || "{}") as {
  cells?: unknown[];
};
add(
  "seed-votes",
  "Seed listener panel recorded (12g): published vote cells exist",
  (votes.cells?.length ?? 0) > 0,
  "Run the listening panel; the vote export (data/votes/latest.json) must have published cells",
);
add(
  "domain",
  "Domain registered and trademark search done",
  process.env["DOMAIN_REGISTERED"] === "yes",
  "Register the domain, search trademarks, then set DOMAIN_REGISTERED=yes for this check",
);

let open = 0;
for (const i of items) {
  console.log(`${i.done ? "  done" : "  OPEN"}  ${i.what}`);
  if (!i.done) {
    open++;
    console.log(`          -> ${i.how}`);
  }
}
console.log(`\n${items.length - open} of ${items.length} closed.`);
process.exit(open ? 1 : 0);
