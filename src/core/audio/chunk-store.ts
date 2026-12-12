// Where finished audio chunks live while a long text is generated. Short texts stay in memory.
// Long texts go to this device's IndexedDB as 16-bit audio (half the size of the 32-bit floats the
// engines return), so memory stays flat however long the text is, a closed tab can be resumed,
// and the export reads the chunks back one at a time. Nothing here leaves the device.
import type { WordTiming } from "../timing";

/** What the controller keeps in memory for each finished chunk (the audio itself is in the store). */
export interface ChunkMeta {
  /** Offsets in the request text. */
  start: number;
  end: number;
  text: string;
  sampleRate: number;
  /** Samples in the chunk. */
  samples: number;
  words?: readonly WordTiming[] | undefined;
}

/** Everything needed to carry on a run after a reload. */
export interface JobRecord {
  text: string;
  modelId: string;
  voiceId: string;
  settings: Record<string, unknown>;
  pauseMs: number;
  /** Offset in `text` where the audio starts. */
  base: number;
  startedAt: number;
}

export interface SavedJob {
  job: JobRecord;
  metas: ChunkMeta[];
}

export interface AudioStore {
  /** Survives a reload (IndexedDB) or not (memory). */
  readonly persistent: boolean;
  put(index: number, pcm: Int16Array, meta: ChunkMeta): Promise<void>;
  get(index: number): Promise<Int16Array | undefined>;
  /** Remember the run (persistent stores only). */
  saveJob(job: JobRecord): Promise<void>;
  /** The run that was left behind, with the metadata of its finished chunks. */
  loadJob(): Promise<SavedJob | null>;
  clear(): Promise<void>;
}

export class MemoryAudioStore implements AudioStore {
  readonly persistent = false;
  private readonly pcm = new Map<number, Int16Array>();
  async put(index: number, pcm: Int16Array): Promise<void> {
    this.pcm.set(index, pcm);
  }
  async get(index: number): Promise<Int16Array | undefined> {
    return this.pcm.get(index);
  }
  async saveJob(): Promise<void> {}
  async loadJob(): Promise<SavedJob | null> {
    return null;
  }
  async clear(): Promise<void> {
    this.pcm.clear();
  }
}

const DB = "tts-audio";
const PCM = "pcm";
const META = "meta";
const JOB = "job";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      for (const s of [PCM, META, JOB]) r.result.createObjectStore(s);
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error("The audio store is blocked"));
  });
}

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const finished = (t: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error ?? new Error("The audio store aborted"));
  });

export class IdbAudioStore implements AudioStore {
  readonly persistent = true;
  private db: Promise<IDBDatabase> | null = null;
  private conn(): Promise<IDBDatabase> {
    return (this.db ??= open());
  }

  async put(index: number, pcm: Int16Array, meta: ChunkMeta): Promise<void> {
    const db = await this.conn();
    const t = db.transaction([PCM, META], "readwrite");
    t.objectStore(PCM).put(pcm, index);
    t.objectStore(META).put(meta, index);
    await finished(t);
  }

  async get(index: number): Promise<Int16Array | undefined> {
    const db = await this.conn();
    const v = await done(
      db.transaction(PCM, "readonly").objectStore(PCM).get(index),
    );
    return v as Int16Array | undefined;
  }

  async saveJob(job: JobRecord): Promise<void> {
    const db = await this.conn();
    const t = db.transaction(JOB, "readwrite");
    t.objectStore(JOB).put(job, "job");
    await finished(t);
  }

  async loadJob(): Promise<SavedJob | null> {
    const db = await this.conn();
    const job = (await done(
      db.transaction(JOB, "readonly").objectStore(JOB).get("job"),
    )) as JobRecord | undefined;
    if (!job) return null;
    const metas = (await done(
      db.transaction(META, "readonly").objectStore(META).getAll(),
    )) as ChunkMeta[];
    return { job, metas };
  }

  async clear(): Promise<void> {
    const db = await this.conn();
    const t = db.transaction([PCM, META, JOB], "readwrite");
    for (const s of [PCM, META, JOB]) t.objectStore(s).clear();
    await finished(t);
  }

  close(): void {
    void this.db?.then((d) => d.close());
    this.db = null;
  }
}

/** Free space the browser grants this site, for the warning before a very long run. */
export async function storageRoom(): Promise<{
  free: number | null;
  quota: number | null;
}> {
  try {
    const e = await navigator.storage?.estimate?.();
    if (e?.quota === undefined || e.usage === undefined)
      return { free: null, quota: null };
    return { free: Math.max(0, e.quota - e.usage), quota: e.quota };
  } catch {
    return { free: null, quota: null };
  }
}
