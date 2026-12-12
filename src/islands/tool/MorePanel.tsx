import { Slider } from "../../components/react/Slider";
import type { Setting } from "../../core/registry-types";
import { settingTier, type ToolModel } from "../../tool/catalog";
import type { ToolState } from "../../tool/controller";
import { TOOL_UI_EN, type ToolUi } from "../../i18n/tool-ui.en";
import { deviceName, fill } from "./format";

interface Props {
  model: ToolModel;
  state: ToolState;
  gpuAvailable: boolean;
  onSetting: (key: string, value: unknown) => void;
  onReset: () => void;
  onFormat: (f: "mp3" | "wav") => void;
  onPause: (ms: number) => void;
  onCpu: (cpu: boolean) => void;
  onManage: () => void;
  text?: ToolUi;
}

export function SettingControl({
  setting,
  value,
  onChange,
  text: u = TOOL_UI_EN,
}: {
  setting: Setting;
  value: unknown;
  onChange: (v: unknown) => void;
  text?: ToolUi;
}) {
  const tr = u.settings[setting.key];
  const label = tr?.label ?? setting.label;
  const help = tr?.help ?? setting.help;
  const optionLabel = (value: unknown, fallback: string): string => {
    if (setting.key !== "language" || u.locale.startsWith("en"))
      return fallback;
    try {
      return (
        new Intl.DisplayNames([u.locale], { type: "language" }).of(
          String(value),
        ) ?? fallback
      );
    } catch {
      return fallback;
    }
  };
  if (setting.type === "range") {
    const v = typeof value === "number" ? value : (setting.min ?? 0);
    return (
      <div>
        <Slider
          label={label}
          min={setting.min ?? 0}
          max={setting.max ?? 1}
          step={setting.step ?? 0.1}
          value={v}
          onChange={onChange}
          format={(n) =>
            setting.key === "speed"
              ? `${n.toFixed(2).replace(/0$/, "")}×`
              : String(n)
          }
        />
        {help && <p className="help">{help}</p>}
      </div>
    );
  }
  if (setting.type === "toggle") {
    return (
      <label className="check">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>{label}</span>
      </label>
    );
  }
  return (
    <label className="field">
      <span>{label}</span>
      <select
        value={String(value)}
        onChange={(e) =>
          onChange(
            setting.options?.find((o) => String(o.value) === e.target.value)
              ?.value,
          )
        }
      >
        {setting.options?.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {optionLabel(o.value, o.label)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** "More" panel: the current model's advanced settings, then the options every model shares. */
export function MorePanel({
  model,
  state,
  gpuAvailable,
  onSetting,
  onReset,
  onFormat,
  onPause,
  onCpu,
  onManage,
  text: u = TOOL_UI_EN,
}: Props) {
  const m = u.morePanel;
  const advanced = model.settings.filter((s) => settingTier(s) === "advanced");
  return (
    <div className="more" id="tool-more" role="region" aria-label={m.aria}>
      {advanced.length > 0 && (
        <section
          className="more__section"
          aria-label={fill(m.modelSettings, { model: model.name })}
        >
          <div className="more__head">
            <h3>{fill(m.modelSettings, { model: model.name })}</h3>
            <button type="button" className="link-button" onClick={onReset}>
              {m.reset}
            </button>
          </div>
          {advanced.map((s) => (
            <SettingControl
              key={s.key}
              setting={s}
              value={state.settings[s.key]}
              onChange={(v) => onSetting(s.key, v)}
              text={u}
            />
          ))}
        </section>
      )}
      <section className="more__section" aria-label={m.general}>
        <div className="more__head">
          <h3>{m.forEvery}</h3>
        </div>
        <label className="field">
          <span>{m.format}</span>
          <select
            value={state.format}
            onChange={(e) => onFormat(e.target.value as "mp3" | "wav")}
          >
            <option value="mp3">{m.mp3}</option>
            <option value="wav">{m.wav}</option>
          </select>
        </label>
        <Slider
          label={m.pauseBetween}
          min={0}
          max={1500}
          step={50}
          value={state.pauseMs}
          onChange={onPause}
          format={(n) => `${n} ms`}
        />
        <p className="help">
          {state.device
            ? fill(m.using, { device: deviceName(state.device, u) })
            : m.chosenLater}
          {!gpuAvailable ? ` ${m.noWebgpu}` : ""}
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={state.devicePreference === "cpu"}
            onChange={(e) => onCpu(e.target.checked)}
          />
          <span>{m.cpuToggle}</span>
        </label>
        <button type="button" className="btn btn-secondary" onClick={onManage}>
          {m.downloaded}
        </button>
      </section>
    </div>
  );
}
