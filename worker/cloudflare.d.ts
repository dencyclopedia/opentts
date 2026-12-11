// The few Cloudflare Workers runtime types the worker uses. (The full @cloudflare/workers-types
// package conflicts with the DOM types the rest of the project compiles against.)
interface R2ObjectBase {
  key: string;
  size: number;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}
interface R2ObjectBody extends R2ObjectBase {
  body: ReadableStream;
  range?: { offset: number; length: number } | undefined;
}
interface R2Bucket {
  head(key: string): Promise<R2ObjectBase | null>;
  get(key: string, options?: { range?: Headers }): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream,
    options?: {
      httpMetadata?: { contentType?: string };
      sha256?: string;
    },
  ): Promise<R2ObjectBase>;
  delete(key: string): Promise<void>;
}
declare class FixedLengthStream extends TransformStream<
  Uint8Array,
  Uint8Array
> {
  constructor(length: number);
}

interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  meta: { changes?: number };
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<D1Result>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}
interface D1Database {
  prepare(sql: string): D1PreparedStatement;
}
