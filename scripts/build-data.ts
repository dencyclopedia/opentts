// Snapshot the published vote and device aggregates into data/ so pages stay static.
// Usage: STATS_BASE=https://opentts.app node scripts/build-data.ts
// Without STATS_BASE (or when the request fails) an empty snapshot is written: the pages then show
// "not enough data yet". Cells below the minimum sample size arrive unpublished and are dropped.
import { mkdirSync, writeFileSync } from "node:fs";

const base = process.env["STATS_BASE"];
type Cell = { published: boolean } & Record<string, unknown>;

async function snapshot(name: "votes" | "devices") {
  let cells: Cell[] = [];
  let min = 0;
  if (base) {
    try {
      const res = await fetch(`${base}/api/stats/${name}`);
      if (res.ok) {
        const body = (await res.json()) as {
          cells: Cell[];
          minVotes?: number;
          minRuns?: number;
        };
        cells = body.cells.filter((c) => c.published);
        min = body.minVotes ?? body.minRuns ?? 0;
      } else console.warn(`stats/${name}: HTTP ${res.status}`);
    } catch (e) {
      console.warn(`stats/${name}: ${String(e)}`);
    }
  }
  mkdirSync(`data/${name}`, { recursive: true });
  writeFileSync(
    `data/${name}/latest.json`,
    JSON.stringify(
      { generated: new Date().toISOString().slice(0, 10), minimum: min, cells },
      null,
      2,
    ) + "\n",
  );
  console.log(`data/${name}/latest.json: ${cells.length} published cells`);
}

await snapshot("votes");
await snapshot("devices");
