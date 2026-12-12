// Pinned file list for KittenTTS 2 Nano (`KittenML/kitten-tts-2-nano`, revision 0843ae614780b04e4260c91b601e374c4b81250d): the int8
// model per language, the voice packs and the vocabulary. Sizes and hashes are verified on download.
export const KITTEN_REVISION = "0843ae614780b04e4260c91b601e374c4b81250d";
export interface ManifestFile {
  file: string;
  bytes: number;
  sha256: string;
}
export const KITTEN_LANGS = [
  "en",
  "de",
  "es",
  "fr",
  "hi",
  "it",
  "pt",
  "ru",
] as const;
/** Languages KittenTTS 2 Mini adds to Nano's eight (all phonemized by eSpeak NG). */
export const KITTEN_MINI_EXTRA_LANGS = [
  "da",
  "fi",
  "nl",
  "sv",
  "sw",
  "tr",
  "ko",
] as const;
export const KITTEN_MINI_LANGS = [
  "en",
  "de",
  "es",
  "it",
  "pt",
  "ru",
  "hi",
  "fr",
  ...KITTEN_MINI_EXTRA_LANGS,
] as const;
export type KittenLang =
  (typeof KITTEN_LANGS)[number] | (typeof KITTEN_MINI_EXTRA_LANGS)[number];
export type KittenVariant = "nano" | "mini";
export const KITTEN_FILES: ManifestFile[] = [
  {
    file: "vocab.json",
    bytes: 1313,
    sha256: "f96ba7baac25095152c28d9d23bca33685cd7411aad802f9fb1c9a3d2b06d046",
  },
  {
    file: "kitten_tts_2_nano_en.onnx",
    bytes: 17364795,
    sha256: "3a63a18b3f5cb1dbd99d7f53cb60fdb995e23a21e98d21f9f32d378668dab98e",
  },
  {
    file: "kitten_tts_2_nano_de.onnx",
    bytes: 17364795,
    sha256: "ca09996f77955c3c50ac7713f4660fb1c4aa7c691a2db97ad4161942fd1127f6",
  },
  {
    file: "kitten_tts_2_nano_es.onnx",
    bytes: 17364795,
    sha256: "7efddfea453df71990aa8f89ba2cebb9d2e5cdba87175055cbb6af5e1079e9fa",
  },
  {
    file: "kitten_tts_2_nano_fr.onnx",
    bytes: 17364795,
    sha256: "8fa2289b36fc15108801997a76df3c36c57cfc922c6b0276aa97e75299f904c6",
  },
  {
    file: "kitten_tts_2_nano_hi.onnx",
    bytes: 17364795,
    sha256: "6345d5d67974741e7e6c60f3e90bb0df0785ee759c439150755f32b5c7e138b3",
  },
  {
    file: "kitten_tts_2_nano_it.onnx",
    bytes: 17364795,
    sha256: "eb62fe46239893884f0125eb5be738f11727136f861df5881013dbd2a3ff883b",
  },
  {
    file: "kitten_tts_2_nano_pt.onnx",
    bytes: 17364795,
    sha256: "e7797db01877d02941b755801161b209884f76648386fffdefb4fd889b550152",
  },
  {
    file: "kitten_tts_2_nano_ru.onnx",
    bytes: 17364795,
    sha256: "b65aebabab795be6b1ee59ac351136ae880075807760b3eebc15ce6ce99c48cf",
  },
  {
    file: "voices_en.npz",
    bytes: 5224846,
    sha256: "8dd673489b0130f23dd32d8c8b7cd49cf454cad029eaa6f0cd8c0f386c374e3e",
  },
  {
    file: "voices_de.npz",
    bytes: 2089942,
    sha256: "6e2d792497a0097ce8deec3ec1ead649653dcaf7c1819faadc2789e89ac31827",
  },
  {
    file: "voices_es.npz",
    bytes: 2089950,
    sha256: "e88542f65387a9b00700ba0b65361ac6329cfc35a97386a6cd232267f8e50052",
  },
  {
    file: "voices_fr.npz",
    bytes: 1567482,
    sha256: "0ea74dde2948acc3a5e7ebb664a2cbc0e7c6d021ffdaf3edbbb1707a35355c22",
  },
  {
    file: "voices_hi.npz",
    bytes: 2089954,
    sha256: "10a0e6474419bfda843adede81ca3cb22cfd428319a40979ecb26761fb2cce3d",
  },
  {
    file: "voices_it.npz",
    bytes: 2089974,
    sha256: "314a0321a0764c0af60b59b71db4b2df276eb0013a797e51a03fabec6fcb9355",
  },
  {
    file: "voices_pt.npz",
    bytes: 2089960,
    sha256: "080d85a7f4d3b3ab5deb83bd7f4ba3278ef040a0be86b743ca80ad4a9e277807",
  },
  {
    file: "voices_ru.npz",
    bytes: 2089956,
    sha256: "833bb1d28a719c0ce4fd969bf1377ea03099fa1e6714949e0df5b0fd5c1bebe7",
  },
];

/** Voices per language (from the repository's config.json). */
export const KITTEN_VOICES: Record<
  (typeof KITTEN_LANGS)[number],
  { key: string; name: string; description: string }[]
> = {
  en: [
    {
      key: "eleanor",
      name: "Eleanor",
      description: "Somber historian (female)",
    },
    {
      key: "martha",
      name: "Martha",
      description: "Weathered radio journalist (female)",
    },
    {
      key: "serena",
      name: "Serena",
      description: "Gentle yoga instructor (female)",
    },
    {
      key: "iris",
      name: "Iris",
      description: "Hushed museum guide (female)",
    },
    {
      key: "grace",
      name: "Grace",
      description: "Soothing nurse (female)",
    },
    {
      key: "edith",
      name: "Edith",
      description: "Elderly grandmother soft (female)",
    },
    {
      key: "otis",
      name: "Otis",
      description: "Rumbling blues musician (male)",
    },
    {
      key: "vincent",
      name: "Vincent",
      description: "Hushed museum guide (male)",
    },
    {
      key: "max",
      name: "Max",
      description: "Energetic sports announcer (male)",
    },
    {
      key: "danny",
      name: "Danny",
      description: "Cheerful podcast host (male)",
    },
  ],
  de: [
    {
      key: "anna",
      name: "Anna",
      description: "Female 1",
    },
    {
      key: "mia",
      name: "Mia",
      description: "Female 2",
    },
    {
      key: "lukas",
      name: "Lukas",
      description: "Male 1",
    },
    {
      key: "paul",
      name: "Paul",
      description: "Male 2",
    },
  ],
  es: [
    {
      key: "sofia",
      name: "Sofia",
      description: "Female 1",
    },
    {
      key: "elena",
      name: "Elena",
      description: "Female 2",
    },
    {
      key: "pablo",
      name: "Pablo",
      description: "Male 1",
    },
    {
      key: "mateo",
      name: "Mateo",
      description: "Male 2",
    },
  ],
  it: [
    {
      key: "francesca",
      name: "Francesca",
      description: "Female 1",
    },
    {
      key: "alessandro",
      name: "Alessandro",
      description: "Male 1",
    },
    {
      key: "giorgio",
      name: "Giorgio",
      description: "Male 2",
    },
    {
      key: "davide",
      name: "Davide",
      description: "Male 3",
    },
  ],
  pt: [
    {
      key: "juliana",
      name: "Juliana",
      description: "Female 1",
    },
    {
      key: "larissa",
      name: "Larissa",
      description: "Female 2",
    },
    {
      key: "gustavo",
      name: "Gustavo",
      description: "Male 1",
    },
    {
      key: "caio",
      name: "Caio",
      description: "Male 2",
    },
  ],
  ru: [
    {
      key: "olga",
      name: "Olga",
      description: "Female 1",
    },
    {
      key: "tatiana",
      name: "Tatiana",
      description: "Female 2",
    },
    {
      key: "sergei",
      name: "Sergei",
      description: "Male 1",
    },
    {
      key: "alexei",
      name: "Alexei",
      description: "Male 2",
    },
  ],
  hi: [
    {
      key: "priya",
      name: "Priya",
      description: "Female 1",
    },
    {
      key: "ananya",
      name: "Ananya",
      description: "Female 2",
    },
    {
      key: "arjun",
      name: "Arjun",
      description: "Male 1",
    },
    {
      key: "vikram",
      name: "Vikram",
      description: "Male 2",
    },
  ],
  fr: [
    {
      key: "juliette",
      name: "Juliette",
      description: "Female 1",
    },
    {
      key: "gabriel",
      name: "Gabriel",
      description: "Male 1",
    },
    {
      key: "nicolas",
      name: "Nicolas",
      description: "Male 2",
    },
  ],
};

/** KittenTTS 2 Mini (`KittenML/kitten-tts-2-mini`): one int8 model for every language, a voice pack per language. Japanese is not shipped: its front end is misaki, not eSpeak NG. */
export const KITTEN_MINI_REVISION = "8e89ae2a718ee4bb893c67d67657e520e6112faf";
export const KITTEN_MINI_FILES: ManifestFile[] = [
  {
    file: "vocab.json",
    bytes: 1324,
    sha256: "b007200ac2a7973ac25c509f8346815076b9d9f33758cb0bfe4de99e2f58f851",
  },
  {
    file: "kitten_tts_2_mini.onnx",
    bytes: 82711386,
    sha256: "fa821c1cdd8f7fbfdbd5d1cae0a767673871d62696b85af7db059a9bd26b42d2",
  },
  {
    file: "voices_en.npz",
    bytes: 5747328,
    sha256: "5c18573d075f53f6f218c2056dfc84ad10e976e81e23d55e5a7a6adc6e9135a4",
  },
  {
    file: "voices_de.npz",
    bytes: 6792294,
    sha256: "b33f8c44a7f3968ed53aca31666bed9110d5ab0023a75dc69125f3e3218e9a9d",
  },
  {
    file: "voices_es.npz",
    bytes: 6792300,
    sha256: "3de943ddab5eeced04a42c732d39152802df01fd94f194181a7bc5bd60d52c3b",
  },
  {
    file: "voices_it.npz",
    bytes: 6792298,
    sha256: "1c9d98962dd50e240450d5316a1ad80f32d67f9b2919c9419422359d1c4333d6",
  },
  {
    file: "voices_pt.npz",
    bytes: 6792306,
    sha256: "83dc34bca3e2c454548d8d63cda7830aa22748cc1a0643fa5bdac445fe8f4f57",
  },
  {
    file: "voices_ru.npz",
    bytes: 6792308,
    sha256: "f998f1fce7b19a0714c47b99aaaa06c8ab94be13e1dfb3acf8a6a6c2b97a05f2",
  },
  {
    file: "voices_hi.npz",
    bytes: 2089954,
    sha256: "ce6d14445f10b16347daa9385f411d87f8cc73d989f5467c0fd975abdf906329",
  },
  {
    file: "voices_fr.npz",
    bytes: 4179894,
    sha256: "df2f679a9b3b73b6b3cf14003a782804db1a22985f68f3912859598249dcd79e",
  },
  {
    file: "voices_da.npz",
    bytes: 1567468,
    sha256: "a4d191e87175519bab110aed747ccdb48586455b9c4896aa74c2d269766d8eef",
  },
  {
    file: "voices_fi.npz",
    bytes: 2612426,
    sha256: "7764dec2e1e21cae23d623e9b9ccb5d15122f1fbbc582e40fbd57c53e3ce2c73",
  },
  {
    file: "voices_nl.npz",
    bytes: 2612428,
    sha256: "d1862bfe3554d1c47d22dc44ed943335ba695cbbe6d5324a129365fadf22238d",
  },
  {
    file: "voices_sv.npz",
    bytes: 1567468,
    sha256: "73c6b92a0be1c970bd0334b0099a57354057930c40911d17c6dfc0347c6b1cba",
  },
  {
    file: "voices_sw.npz",
    bytes: 2089952,
    sha256: "809450b8dc88cae0e042ad935c1e5751b9a2448a2251c51f29285cc6d3f46e09",
  },
  {
    file: "voices_tr.npz",
    bytes: 1044986,
    sha256: "d2af4c7636381c26ad3252002021cbacef130b401e45ed5d4ee079f901b61920",
  },
  {
    file: "voices_ko.npz",
    bytes: 1567476,
    sha256: "d3d5295000153ad90f7a321769cd4647b8db42612feaf6e3d6e765f1c35b9daf",
  },
];
