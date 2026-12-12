// Plain-language text for the tool's states (docs/DESIGN.md §7.3). The words come from a ToolUi
// (src/i18n/tool-ui*.ts) so the same logic serves every language.
import type { ToolError, ToolState } from "../../tool/controller";
import { TOOL_UI_EN, type ToolUi } from "../../i18n/tool-ui.en";

export const fill = (
  t: string,
  vars: Record<string, string | number>,
): string => t.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

export function languageName(tag: string, locale = "en"): string {
  try {
    return (
      new Intl.DisplayNames([locale], {
        type: "language",
        languageDisplay: "dialect",
      }).of(tag) ?? tag
    );
  } catch {
    return tag;
  }
}

export function deviceName(
  d: ToolState["device"],
  u: ToolUi = TOOL_UI_EN,
): string {
  return d === "webgpu" ? u.device.webgpu : d === "wasm" ? u.device.cpu : "";
}

export function eta(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "";
  if (seconds < 5) return "a few seconds left";
  if (seconds < 90) return `about ${Math.round(seconds / 5) * 5} s left`;
  return `about ${Math.ceil(seconds / 60)} min left`;
}

/** The visible status line. */
export function statusText(s: ToolState, u: ToolUi = TOOL_UI_EN): string {
  const t = u.status;
  switch (s.phase) {
    case "downloading":
      return t.gettingReady;
    case "preparing":
      return t.preparing;
    case "starting":
      return t.starting;
    case "playing":
      return s.chunkTotal > 1
        ? fill(t.playingParts, { i: s.chunkIndex, n: s.chunkTotal })
        : t.playing;
    case "paused":
      return t.paused;
    case "done":
      return s.stats
        ? fill(t.generated, {
            audio: s.stats.audioSeconds.toFixed(1),
            gen: s.stats.generationSeconds.toFixed(1),
            device:
              s.stats.device === "webgpu" ? u.device.webgpu : u.device.cpuShort,
          })
        : t.done;
    default:
      return "";
  }
}

/** The text announced to screen readers: coarse on purpose (10% steps) so it is not chatty. */
export function liveText(s: ToolState, u: ToolUi = TOOL_UI_EN): string {
  if (s.phase === "downloading") {
    const pct = s.totalBytes
      ? Math.floor((s.loadedBytes / s.totalBytes) * 10) * 10
      : 0;
    return fill(u.status.liveReady, { pct });
  }
  if (s.phase === "playing") return u.status.playing;
  if (s.phase === "error") return "";
  return statusText(s, u);
}

export function speakLabel(s: ToolState, u: ToolUi = TOOL_UI_EN): string {
  return s.phase === "done" ? u.speakAgain : u.speak;
}

export interface ErrorText {
  title: string;
  body: string;
  actions: ("retry" | "voice" | "space")[];
}

export function errorText(e: ToolError, u: ToolUi = TOOL_UI_EN): ErrorText {
  switch (e.kind) {
    case "oom":
      return { ...u.errors.oom, actions: ["space", "voice"] };
    case "download":
      return { ...u.errors.download, actions: ["retry", "voice"] };
    case "unsupported":
      return { ...u.errors.unsupported, actions: ["voice"] };
    case "offline":
      return { ...u.errors.offline, actions: ["retry"] };
    default:
      return { ...u.errors.other, actions: ["retry", "voice"] };
  }
}
