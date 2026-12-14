// Data for the blind listening test (islands/arena/Battle), for all languages or one. Shared by the
// arena and the language pages so both draw from the same recorded clips.
import type {
  BattleClip,
  BattleNames,
  VoiceOption,
} from "../islands/arena/Battle";
import { catalogFromRegistry } from "../tool/catalog";
import {
  allVoices,
  languageLabel,
  samplesManifest,
  sentences,
  shown,
  testedLanguagesOf,
} from "./data";

export function battleData(language?: string): {
  clips: BattleClip[];
  names: BattleNames;
  options: VoiceOption[];
} {
  const live = new Set(
    allVoices().map(({ model, voice }) => `${model.id}/${voice.id}`),
  );
  const clips: BattleClip[] = samplesManifest
    .filter(
      (r) =>
        r.selfcheck &&
        live.has(`${r.model}/${r.voice}`) &&
        (!language || r.language === language),
    )
    .map((r) => ({ l: r.language, n: r.n, m: r.model, v: r.voice, f: r.file }));
  const bytesOf = new Map(catalogFromRegistry().map((m) => [m.id, m.bytes]));
  const options: VoiceOption[] = allVoices()
    .filter(
      ({ model, voice }) =>
        !language || testedLanguagesOf(model.id, voice.id).includes(language),
    )
    .map(({ model, voice }) => ({
      m: model.id,
      v: voice.id,
      label: `${voice.name} (${model.name})`,
      family: model.family,
      bytes: bytesOf.get(model.id) ?? 0,
      languages: testedLanguagesOf(model.id, voice.id),
    }));
  const names: BattleNames = {
    models: Object.fromEntries(
      shown.map((m) => [m.id, { name: m.name, family: m.family }]),
    ),
    voices: Object.fromEntries(
      allVoices().map(({ model, voice }) => [
        `${model.id}/${voice.id}`,
        voice.name,
      ]),
    ),
    languages: Object.fromEntries(
      [...new Set(clips.map((c) => c.l))].map((l) => [l, languageLabel(l)]),
    ),
    texts: Object.fromEntries(
      Object.entries(sentences.languages as Record<string, string[]>).flatMap(
        ([l, ts]) => ts.map((t, i) => [`${l}.${i + 1}`, t]),
      ),
    ),
  };
  return { clips, names, options };
}
