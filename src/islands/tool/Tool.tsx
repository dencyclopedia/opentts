import { useCallback, useEffect, useRef, useState } from "react";
import { ToastProvider, useToast } from "../../components/react/Toast";
import { Sheet } from "../../components/react/Sheet";
import { probeDevice } from "../../core/device";
import { useStore } from "../../core/store-react";
import { createBrowserController, readUrlParams } from "../../tool/browser";
import { fakeModel, settingTier, type ToolModel } from "../../tool/catalog";
import {
  HIGHLIGHT_MAX_CHARS,
  LONG_RUN_CHARS,
  isBusy,
} from "../../tool/controller";
import { TOOL_UI_EN, type ToolUi } from "../../i18n/tool-ui.en";
import { HighlightOverlay } from "./HighlightOverlay";
import { MorePanel, SettingControl } from "./MorePanel";
import { Manager } from "./Manager";
import { Dot, VoicePicker } from "./VoicePicker";
import {
  bytesText,
  deviceName,
  duration,
  errorText,
  fill,
  languageName,
  liveText,
  speakLabel,
  statusText,
} from "./format";

export interface ToolProps {
  models: ToolModel[];
  /** Add the fake engine (dev pages and tests only). */
  allowFake?: boolean;
  /** Page language, e.g. "en". */
  language?: string;
  /** Text to start with (task pages). Later changes come through the `tts:set-text` event. */
  initialText?: string;
  /** Open the voice picker on this model's tab (model pages). */
  presetModelId?: string;
  /** Interface text for the page language (English when omitted). */
  text?: ToolUi;
}

export default function Tool(props: ToolProps) {
  return (
    <ToastProvider dismissLabel={(props.text ?? TOOL_UI_EN).dismissLabel}>
      <ToolInner {...props} />
    </ToastProvider>
  );
}

const fmt = (n: number) => {
  const m = Math.floor(n / 60);
  const s = Math.floor(n % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

function ToolInner({
  models,
  allowFake = false,
  language = "en",
  presetModelId,
  initialText,
  text: u = TOOL_UI_EN,
}: ToolProps) {
  const toast = useToast();
  const [controller] = useState(() => {
    const params = readUrlParams(location.search, allowFake);
    const catalog = allowFake
      ? [...models, fakeModel(params.fake.modelBytes)]
      : models;
    return createBrowserController({
      catalog,
      fake: params.fake,
      voice: params.voice,
      text: params.text ?? initialText ?? null,
      presetModelId,
      language,
    });
  });
  const s = useStore(controller.store, (x) => x);
  const model = controller.model;
  const catalog = controller.catalog;
  const voice =
    model.voices.find((v) => v.id === s.voiceId) ?? model.voices[0]!;

  const [picker, setPicker] = useState(false);
  const [more, setMore] = useState(false);
  const [manager, setManager] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const [gpu, setGpu] = useState(true);
  /** Whether the engine would really get a graphics card (`gpu` only says the API exists). */
  const [adapter, setAdapter] = useState(false);
  const firstBytes =
    adapter && s.devicePreference !== "cpu"
      ? (model.gpuBytes ?? model.bytes)
      : model.bytes;
  const area = useRef<HTMLTextAreaElement>(null);

  const refreshDownloaded = useCallback(async () => {
    setDownloaded(
      new Set((await controller.listDownloaded()).map((d) => d.modelId)),
    );
  }, [controller]);

  // Task pages (PDF reader, audiobook) hand the tool text from outside.
  useEffect(() => {
    const on = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (typeof text === "string") controller.setText(text);
    };
    window.addEventListener("tts:set-text", on);
    return () => window.removeEventListener("tts:set-text", on);
  }, [controller]);

  useEffect(() => {
    void controller.init();
    void refreshDownloaded();
    setGpu(Boolean((navigator as { gpu?: unknown }).gpu));
    void probeDevice().then((d) => setAdapter(d.webgpu));
    const on = () => controller.setOnline(true);
    const off = () => controller.setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      controller.dispose();
    };
  }, [controller, refreshDownloaded]);

  useEffect(() => {
    void refreshDownloaded();
  }, [s.cached, refreshDownloaded]);

  // Notices: the GPU fallback is a toast; the "setting not available" note fades after 3 s.
  useEffect(() => {
    if (s.notice?.kind === "gpu-fallback") {
      toast.show(u.gpuFallback);
      controller.dismissNotice();
    } else if (s.notice?.kind === "setting-dropped") {
      const t = setTimeout(() => controller.dismissNotice(), 3000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [s.notice, controller, toast, u]);

  // Keyboard shortcuts (docs/DESIGN.md §6.12).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing =
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        t?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        const from = e.shiftKey ? (area.current?.selectionStart ?? 0) : 0;
        if (
          e.shiftKey &&
          controller.state.generatedText === controller.state.text
        )
          void controller.replayFrom(from);
        else void controller.speak(from ? { from } : {});
      } else if (
        e.key === " " &&
        !typing &&
        t?.tagName !== "BUTTON" &&
        t?.tagName !== "A" &&
        (s.phase === "playing" || s.phase === "paused")
      ) {
        e.preventDefault();
        void controller.togglePause();
      } else if (e.key === "?" && !typing) {
        setShortcuts(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [controller, s.phase]);

  const busy = isBusy(s.phase);
  const loading =
    s.phase === "downloading" ||
    s.phase === "preparing" ||
    s.phase === "starting";
  const pct = s.totalBytes
    ? Math.min(100, (s.loadedBytes / s.totalBytes) * 100)
    : 0;
  const mainSettings = model.settings
    .filter((x) => settingTier(x) === "main")
    .slice(0, 2);
  const genTotal = Math.max(1, s.text.length - s.genFrom);
  const genPct = Math.min(
    100,
    Math.max(0, Math.floor(((s.genDone - s.genFrom) / genTotal) * 100)),
  );
  // A long text can take hours to play: the file may be saved as soon as it is generated.
  const canDownload =
    s.hasAudio &&
    !s.exporting &&
    (s.text.length >= LONG_RUN_CHARS
      ? !s.generating &&
        s.phase !== "downloading" &&
        s.phase !== "preparing" &&
        s.phase !== "starting"
      : !busy);
  const err = s.error ? errorText(s.error, u) : null;
  const retry = () => {
    controller.clearError();
    void controller.speak();
  };

  const primary = () => {
    if (s.phase === "playing") return void controller.pause();
    if (s.phase === "paused") return void controller.resume();
    // An empty box is not a dead end: Speak reads the first example so a visitor hears a voice at once.
    if (!s.text.trim() && u.examples.items[0])
      controller.setText(u.examples.items[0].text);
    void controller.speak();
  };
  const primaryLabel =
    s.phase === "playing"
      ? u.pause
      : s.phase === "paused"
        ? u.play
        : speakLabel(s, u);

  return (
    <div className="tool" data-phase={s.phase} data-testid="tool">
      <div className="tool__text">
        <label htmlFor="tool-text" className="sr-only">
          {u.textLabel}
        </label>
        <textarea
          id="tool-text"
          ref={area}
          value={s.text}
          rows={7}
          placeholder={u.placeholder}
          onChange={(e) => {
            controller.setText(e.target.value);
          }}
          onClick={(e) => {
            // Click a sentence while there is audio for this text: replay from there.
            const ta = e.currentTarget;
            const playable =
              s.phase === "playing" ||
              s.phase === "paused" ||
              s.phase === "done";
            if (
              playable &&
              s.generatedText === s.text &&
              ta.selectionStart === ta.selectionEnd
            )
              void controller.replayFrom(ta.selectionStart);
          }}
        />
        {s.text.length <= HIGHLIGHT_MAX_CHARS && (
          <HighlightOverlay controller={controller} state={s} area={area} />
        )}
        <span
          className="tool__count tool__count--below tabular"
          data-testid="char-count"
        >
          {s.text.length.toLocaleString(u.locale)}
        </span>
      </div>

      {!s.text && (
        <div className="tool__examples" data-testid="examples">
          <span className="tool__examples-label">{u.examples.label}</span>
          {u.examples.items.map((ex) => (
            <button
              key={ex.label}
              type="button"
              className="chip"
              onClick={() => {
                controller.setText(ex.text);
                area.current?.focus();
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>
      )}

      <div className="tool__top">
        <button
          type="button"
          className="voice-chip"
          aria-haspopup="dialog"
          onClick={() => setPicker(true)}
          data-testid="voice-chip"
        >
          <span className="voice-chip__label">{u.voiceLabel}</span>
          <Dot modelId={model.id} voiceId={voice.id} />
          <span className="voice-chip__name">{voice.name}</span>
          <span className="voice-chip__meta">
            {model.name} ·{" "}
            {languageName(
              typeof s.settings["language"] === "string"
                ? s.settings["language"]
                : (voice.languages[0] ?? "en"),
              u.locale,
            )}
          </span>
          <span aria-hidden="true">▾</span>
          <span className="sr-only">{u.changeVoice}</span>
        </button>
        {!s.online && s.cached && (
          <span className="badge badge-neutral">{u.offline}</span>
        )}
        {mainSettings.map((setting) => (
          <div key={setting.key} className="tool__main-setting">
            <SettingControl
              setting={setting}
              value={s.settings[setting.key]}
              onChange={(v) => controller.setSetting(setting.key, v)}
              text={u}
            />
          </div>
        ))}
        <button
          type="button"
          className="btn btn-ghost"
          aria-expanded={more}
          aria-controls="tool-more"
          onClick={() => setMore((m) => !m)}
        >
          {u.more} {more ? "▴" : "▾"}
        </button>
      </div>

      {more && (
        <MorePanel
          model={model}
          state={s}
          text={u}
          gpuAvailable={gpu}
          onSetting={(k, v) => controller.setSetting(k, v)}
          onReset={() => controller.resetSettings()}
          onFormat={(f) => controller.setFormat(f)}
          onPause={(ms) => controller.setPauseMs(ms)}
          onCpu={(cpu) => controller.setDevicePreference(cpu ? "cpu" : "auto")}
          onManage={() => setManager(true)}
        />
      )}

      {(s.phase === "idle" || s.phase === "done") &&
        !s.cached &&
        firstBytes > 0 && (
          <p className="tool__note" data-testid="first-use-note">
            {fill(u.firstUse, { size: bytesText(firstBytes, u.locale) })}
          </p>
        )}

      <div className="tool__actions">
        <button
          type="button"
          className={`btn btn-primary tool__speak${s.phase === "starting" ? " is-pulsing" : ""}`}
          disabled={loading}
          onClick={primary}
          data-testid="speak"
        >
          {primaryLabel}
        </button>
        {busy && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => controller.stop()}
            data-testid="stop"
          >
            {loading ? u.cancel : u.stop}
          </button>
        )}
        <button
          type="button"
          className={`btn ${s.phase === "done" ? "btn-primary" : "btn-secondary"}`}
          disabled={!canDownload}
          onClick={() => void controller.download("mp3")}
        >
          MP3
        </button>
        <button
          type="button"
          className={`btn ${s.phase === "done" ? "btn-primary" : "btn-secondary"}`}
          disabled={!canDownload}
          onClick={() => void controller.download("wav")}
        >
          WAV
        </button>
        <span className="tool__private">{u.privateLine}</span>
      </div>

      {(s.phase === "downloading" || s.phase === "preparing") && (
        <div className="progress" data-testid="progress">
          {s.phase === "downloading" ? (
            <div
              className="progress__bar"
              role="progressbar"
              aria-label={u.readyAria}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct)}
            >
              <span style={{ width: `${pct}%` }} />
            </div>
          ) : (
            <div
              className="progress__bar progress__bar--indeterminate"
              role="progressbar"
              aria-label={u.readyAria}
            >
              <span />
            </div>
          )}
          <p className="progress__text tabular">{statusText(s, u)}</p>
        </div>
      )}

      <p className="tool__status" data-testid="status">
        {s.phase !== "downloading" && s.phase !== "preparing"
          ? statusText(s, u)
          : ""}
        {s.device &&
        s.phase !== "done" &&
        s.phase !== "idle" &&
        s.phase !== "error"
          ? ` · ${deviceName(s.device, u)}`
          : ""}
      </p>
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        data-testid="live"
      >
        {liveText(s, u)}
      </div>

      {s.phase === "playing" || s.phase === "paused" || s.phase === "done" ? (
        <div className="tool__time tabular" aria-hidden="true">
          {fmt(s.position)} / {fmt(s.duration)}
        </div>
      ) : null}

      {err && s.error && (
        <div className="notice notice--bad" role="alert" data-testid="error">
          <strong>{err.title}</strong>
          <p>{err.body}</p>
          <div className="notice__actions">
            {err.actions.includes("retry") && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={retry}
              >
                {u.tryAgain}
              </button>
            )}
            {err.actions.includes("space") && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setManager(true)}
              >
                {u.freeSpace}
              </button>
            )}
            {err.actions.includes("voice") && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPicker(true)}
              >
                {u.useAnother}
              </button>
            )}
          </div>
          <p className="help">{fill(u.errorCode, { code: s.error.code })}</p>
        </div>
      )}

      {s.notice?.kind === "slow" && (
        <div className="notice notice--warn" data-testid="slow-note">
          <p>
            {u.slow}
            {s.notice.suggestion
              ? fill(u.slowTry, { name: s.notice.suggestion.name })
              : ""}
          </p>
          {s.notice.suggestion && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                const sug =
                  s.notice?.kind === "slow" ? s.notice.suggestion : null;
                const m = sug && catalog.find((c) => c.id === sug.modelId);
                if (m?.voices[0])
                  void controller.selectVoice(m.id, m.voices[0].id);
              }}
            >
              {fill(u.switchTo, { name: s.notice.suggestion.name })}
            </button>
          )}
        </div>
      )}
      {s.notice?.kind === "setting-dropped" && (
        <p className="notice notice--info" role="status">
          {fill(u.settingDropped, {
            model: model.name,
            labels: s.notice.labels.join(", "),
          })}
        </p>
      )}

      {s.notice?.kind === "long-run" && (
        <div
          className={`notice ${s.notice.low ? "notice--warn" : "notice--info"}`}
          role="status"
          data-testid="long-note"
        >
          <p>
            {fill(u.long.estimate, {
              audio: duration(s.notice.estimateSeconds),
            })}
            {s.notice.low && s.notice.freeBytes !== null
              ? fill(u.long.low, {
                  need: bytesText(s.notice.needBytes, u.locale),
                  free: bytesText(s.notice.freeBytes, u.locale),
                })
              : fill(u.long.need, {
                  need: bytesText(s.notice.needBytes, u.locale),
                })}
          </p>
          <div className="notice__actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => controller.dismissNotice()}
            >
              {u.dismissLabel}
            </button>
          </div>
        </div>
      )}
      {s.notice?.kind === "text-trimmed" && (
        <p className="notice notice--warn" role="status">
          {fill(u.long.trimmed, {
            limit: s.notice.limit.toLocaleString(u.locale),
          })}
        </p>
      )}

      {s.generating && s.text.length - s.genFrom >= LONG_RUN_CHARS && (
        <div className="progress" data-testid="gen-progress">
          <div
            className="progress__bar"
            role="progressbar"
            aria-label={u.status.playing}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={genPct}
          >
            <span style={{ width: `${genPct}%` }} />
          </div>
          <p className="progress__text tabular">
            {s.genEta !== null
              ? fill(u.long.progress, {
                  pct: genPct,
                  elapsed: duration(s.genElapsed),
                  eta: duration(s.genEta),
                })
              : fill(u.long.progressNoEta, {
                  pct: genPct,
                  elapsed: duration(s.genElapsed),
                })}
          </p>
        </div>
      )}

      {s.exporting && s.exportProgress !== null && (
        <p
          className="tool__note tabular"
          role="status"
          data-testid="export-progress"
        >
          {fill(u.long.exporting, {
            pct: Math.round(s.exportProgress * 100),
          })}
        </p>
      )}

      {s.resumable && s.phase === "idle" && !s.hasAudio && (
        <div className="notice notice--info" data-testid="resume">
          <strong>{u.long.resumeTitle}</strong>
          <p>
            {s.resumable.complete
              ? fill(u.long.resumeDone, {
                  total: s.resumable.chars.toLocaleString(u.locale),
                })
              : fill(u.long.resumeBody, {
                  done: s.resumable.done.toLocaleString(u.locale),
                  total: s.resumable.chars.toLocaleString(u.locale),
                })}
          </p>
          <div className="notice__actions">
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="resume-go"
              onClick={() => {
                const done = s.resumable?.complete;
                void controller.continueSaved().then(() => {
                  if (done) void controller.replayFrom(0);
                });
              }}
            >
              {s.resumable.complete ? u.long.open : u.long.continue}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="resume-discard"
              onClick={() => void controller.discardSaved()}
            >
              {u.long.discard}
            </button>
          </div>
        </div>
      )}

      {(busy || s.phase === "starting") && (
        <div
          className="miniplayer"
          data-testid="miniplayer"
          role="group"
          aria-label={u.playback}
        >
          <button
            type="button"
            className="btn btn-primary"
            onClick={primary}
            disabled={loading}
          >
            {s.phase === "paused" ? u.play : u.pause}
          </button>
          <progress
            max={Math.max(s.duration, 0.001)}
            value={s.position}
            aria-label={u.playbackPosition}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => controller.stop()}
          >
            {loading ? u.cancel : u.stop}
          </button>
        </div>
      )}

      <VoicePicker
        open={picker}
        onClose={() => setPicker(false)}
        catalog={catalog}
        downloaded={downloaded}
        recent={s.recent}
        currentModelId={model.id}
        currentVoiceId={voice.id}
        language={language}
        presetModelId={language === "en" ? presetModelId : undefined}
        text={u}
        onSelect={(m, v) => void controller.selectVoice(m, v)}
      />
      <Manager
        open={manager}
        onClose={() => setManager(false)}
        text={u}
        load={() => controller.listDownloaded()}
        remove={async (id) => {
          await controller.removeDownloaded(id);
          await refreshDownloaded();
        }}
      />
      <Sheet
        open={shortcuts}
        onClose={() => setShortcuts(false)}
        title={u.shortcuts.title}
        closeLabel={u.closeLabel}
        side="right"
      >
        <dl className="shortcuts">
          <dt>
            <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Enter</kbd>
          </dt>
          <dd>{u.shortcuts.speak}</dd>
          <dt>
            <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>Enter</kbd>
          </dt>
          <dd>{u.shortcuts.speakFromCursor}</dd>
          <dt>{u.shortcuts.clickSentence}</dt>
          <dd>{u.shortcuts.replay}</dd>
          <dt>
            <kbd>Space</kbd>
          </dt>
          <dd>{u.shortcuts.playPause}</dd>
          <dt>
            <kbd>?</kbd>
          </dt>
          <dd>{u.shortcuts.thisList}</dd>
        </dl>
      </Sheet>
    </div>
  );
}
