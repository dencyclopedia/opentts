// Product events (docs/SEO.md §12): `model_loaded`, `audio_generated`, `download`, `vote`. Each is a
// fixed name plus labels from fixed lists; the Worker stores only daily counters. Never the text,
// never audio. Skipped when the browser sends Do Not Track or Global Privacy Control, and on
// anything that is not the production or preview site (tests turn it on with `enable`).
import { API_BASE } from "../site.config";

export type EventName =
  "model_loaded" | "audio_generated" | "download" | "vote";
export interface ProductEvent {
  name: EventName;
  model?: string;
  voice?: string;
  /** Text-length bucket (audio_generated) or export format (download). */
  detail?: string;
}

/** Same buckets as the arena votes: characters typed, never the characters themselves. */
export function lengthBucket(chars: number): "xs" | "s" | "m" | "l" | "xl" {
  if (chars <= 100) return "xs";
  if (chars <= 500) return "s";
  if (chars <= 2000) return "m";
  if (chars <= 5000) return "l";
  return "xl";
}

export function optedOut(
  nav:
    { doNotTrack?: string | null; globalPrivacyControl?: boolean } | undefined,
): boolean {
  if (!nav) return true;
  return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

export function track(e: ProductEvent): void {
  if (typeof navigator === "undefined" || optedOut(navigator as never)) return;
  const body = JSON.stringify({
    name: e.name,
    model: e.model ?? "",
    voice: e.voice ?? "",
    detail: e.detail ?? "",
  });
  try {
    void fetch(`${API_BASE}/event`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    /* analytics must never break the tool */
  }
}
