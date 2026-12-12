// Upload rendered samples through the Worker's ingest route (PUT body, checked against the
// manifest). Usage: node scripts/upload-samples.ts https://opentts.khusharavdigiweb.workers.dev [key-prefix]
import { readFileSync } from "node:fs";

const base = process.argv[2];
if (!base) throw new Error("usage: upload-samples.ts <site url>");
const only = process.argv[3]; // optional: upload only files whose key starts with this
const clips = (
  ["data/samples/manifest.json", "data/tricky/clips.json"] as const
)
  .flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as { file: string }[])
  .filter((c) => !only || c.file.startsWith(only));
let done = 0,
  failed = 0;
const queue = [...clips];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let c; (c = queue.shift());) {
      const body = readFileSync(`.models/${c.file}`);
      let ok = false;
      for (let t = 0; t < 4 && !ok; t++) {
        const res = await fetch(
          `${base}/api/ingest?key=${encodeURIComponent(c.file)}`,
          { method: "POST", body },
        );
        ok = res.ok;
        if (!ok) await new Promise((r) => setTimeout(r, 2000));
      }
      if (ok) done++;
      else {
        failed++;
        console.warn(`failed ${c.file}`);
      }
    }
  }),
);
console.log(`uploaded ${done}, failed ${failed}`);
process.exit(failed ? 1 : 0);
