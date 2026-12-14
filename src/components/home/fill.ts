// Fills {voices} {languages} {models} in the home copy from the registry counts.
import { counts } from "../../content/data";

const fmt = (locale: string) => new Intl.NumberFormat(locale);

export function fill(text: string, locale: string): string {
  const f = fmt(locale);
  return text
    .replaceAll("{voices}", f.format(counts.n_voices))
    .replaceAll("{languages}", f.format(counts.n_languages))
    .replaceAll("{models}", f.format(counts.n_models));
}
