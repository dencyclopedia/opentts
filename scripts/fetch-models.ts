// Verify local copies of pinned model files against the manifests (size + SHA-256). Download
// first (see docs/spikes/<model>.md), then run: node scripts/fetch-models.ts
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import {
  KITTEN_FILES,
  KITTEN_MINI_FILES,
  KITTEN_MINI_REVISION,
  KITTEN_REVISION,
} from "../src/engines/kitten/manifest.ts";
import {
  KOKORO_FILES,
  KOKORO_REVISION,
} from "../src/engines/kokoro/manifest.ts";
import {
  PHONON_FILES,
  PHONON_REVISION,
} from "../src/engines/phonon/manifest.ts";
import { PIPER_REVISION, PIPER_VOICES } from "../src/engines/piper/manifest.ts";
import {
  POCKET_FILES,
  POCKET_REVISION,
} from "../src/engines/pocket/manifest.ts";
import { POCKET_LANGUAGE_FILES } from "../src/engines/pocket/languages.ts";
import {
  SUPERTONIC_FILES,
  SUPERTONIC_REVISION,
} from "../src/engines/supertonic/manifest.ts";

const sets = [
  { dir: "supertonic-3", rev: SUPERTONIC_REVISION, files: SUPERTONIC_FILES },
  { dir: "kokoro-82m", rev: KOKORO_REVISION, files: KOKORO_FILES },
  { dir: "kitten-tts-2-nano", rev: KITTEN_REVISION, files: KITTEN_FILES },
  {
    dir: "kitten-tts-2-mini",
    rev: KITTEN_MINI_REVISION,
    files: KITTEN_MINI_FILES,
  },
  { dir: "phonon-31m-en", rev: PHONON_REVISION, files: PHONON_FILES },
  {
    dir: "pocket-tts",
    rev: POCKET_REVISION,
    files: [...POCKET_FILES, ...POCKET_LANGUAGE_FILES],
  },
  // Piper keeps each voice in its own folder.
  ...PIPER_VOICES.map((v) => ({
    dir: `piper/${v.id}`,
    rev: PIPER_REVISION,
    files: [v.model, v.config],
  })),
];

let bad = 0;
for (const { dir, rev, files } of sets) {
  for (const f of files) {
    const shipped = `public/models/${dir.split("/")[0]}/${rev}/${f.file}`;
    const path = existsSync(shipped) ? shipped : `.models/${dir}/${f.file}`;
    try {
      const buf = await readFile(path);
      const ok =
        buf.length === f.bytes &&
        createHash("sha256").update(buf).digest("hex") === f.sha256;
      if (!ok) bad++;
      console.log(`${ok ? "ok " : "BAD"} ${dir}/${rev}/${f.file}`);
    } catch {
      bad++;
      console.log(`missing ${path}`);
    }
  }
}
process.exit(bad ? 1 : 0);
