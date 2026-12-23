// Pinned files for Pocket TTS (English, 6 layers, int8). The ONNX export is Kevin AHM's
// (CC-BY-4.0, https://huggingface.co/KevinAHM/pocket-tts-onnx) of Kyutai's Pocket TTS weights
// (CC-BY-4.0). Voice states come from Kyutai's ungated no-cloning repo. Sizes and hashes are
// verified on download; `url` is where each file was copied from once (the upload route is gone).
// The `.int8.onnx` files are our own copies of the file at `url` with 8-bit weights
// (scripts/quantize-weights.py).
export const POCKET_REVISION = "58a6d00cf13d239b6748cb0769f35c580a8f606c";
export interface ManifestFile {
  file: string;
  bytes: number;
  sha256: string;
  url: string;
}
export const POCKET_FILES: ManifestFile[] = [
  {
    file: "flow_lm_main_int8.onnx",
    bytes: 76341079,
    sha256: "f9bd8106b79a0192c1c43399ab938fb24900a95c1c599870d75a884e99000116",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/flow_lm_main_int8.onnx",
  },
  {
    file: "flow_lm_flow_int8.onnx",
    bytes: 9962530,
    sha256: "3dd781ee5abee9e195320bf0106bebd6372a852b3b36352524ee78b40554635d",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/flow_lm_flow_int8.onnx",
  },
  {
    file: "mimi_decoder.int8.onnx",
    bytes: 10684084,
    sha256: "67fd1912a8de236bf096270260dcb567a1cd779174f0e748246cd910cd1dcf15",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/mimi_decoder_int8.onnx",
  },
  {
    file: "text_conditioner.int8.onnx",
    bytes: 4113596,
    sha256: "562d34af603e9b3ba198a0fd6f09f8f3bf70c8ffad8898259e961d26ef2670da",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/text_conditioner.onnx",
  },
  {
    file: "bundle.json",
    bytes: 24381,
    sha256: "bab643150f437f37df080a710520ff39ed9ebd9a339f8ebdc739f7eddfc28b3f",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/bundle.json",
  },
  {
    file: "tokenizer.model",
    bytes: 59339,
    sha256: "d461765ae179566678c93091c5fa6f2984c31bbe990bf1aa62d92c64d91bc3f6",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/tokenizer.model",
  },
  {
    file: "voices/alba.safetensors",
    bytes: 6244152,
    sha256: "1b704240aa9da36ab32ac05c46a8a9172031c82bc07dbab9df834f0063b24985",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/alba.safetensors",
  },
  {
    file: "voices/anna.safetensors",
    bytes: 7620408,
    sha256: "92f4b37a71003bedbae4d61521fd0102120b72c779e76d968a366b815a806b48",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/anna.safetensors",
  },
  {
    file: "voices/azelma.safetensors",
    bytes: 7178040,
    sha256: "fc41bb9f6f2c692b17d30cf819f7c3a83dd1d70b1effc6728f77527d69941802",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/azelma.safetensors",
  },
  {
    file: "voices/bill_boerst.safetensors",
    bytes: 6539064,
    sha256: "8c3ebe6255b731079e91ce89fc2f660003d05ba3617fb999643c7a3b19828ec0",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/bill_boerst.safetensors",
  },
  {
    file: "voices/caro_davy.safetensors",
    bytes: 5064504,
    sha256: "e78ef6120dd1f6f15541effbce5cc89d7daa67ad1ccedde946df11b456f5cf11",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/caro_davy.safetensors",
  },
  {
    file: "voices/charles.safetensors",
    bytes: 6195000,
    sha256: "15a6ff153b201b064a12690c35645e2b2d498ad16bd558d4430471b9484a6691",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/charles.safetensors",
  },
  {
    file: "voices/eponine.safetensors",
    bytes: 6932280,
    sha256: "a132818b4e12e26338b54f388422d13d33d35c37848e92d0d53930707d57a8bd",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/eponine.safetensors",
  },
  {
    file: "voices/eve.safetensors",
    bytes: 6145848,
    sha256: "3f4bf7f75c51588dfd8b4f16ba69bdb0edf41f13e33486bcfb653461343b8342",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/eve.safetensors",
  },
  {
    file: "voices/fantine.safetensors",
    bytes: 6440760,
    sha256: "8fcf73ceef62f2bc37a1d5e35b9262f4151984bbd400ff1384a68244e6375a4e",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/fantine.safetensors",
  },
  {
    file: "voices/george.safetensors",
    bytes: 5900088,
    sha256: "8e512e6a701bdb870dcbd5964ed9440b6eba946a2fb65f177e97df5cb44dda90",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/george.safetensors",
  },
  {
    file: "voices/jane.safetensors",
    bytes: 7325496,
    sha256: "cfe5171ac25870212b49c935b6048507167e2462e8620a5d74f1113404d0131e",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/jane.safetensors",
  },
  {
    file: "voices/javert.safetensors",
    bytes: 6145848,
    sha256: "729e20a1c9b878805c092732c8a1717abbd5bb1963fee2e193ab47812d728bea",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/javert.safetensors",
  },
  {
    file: "voices/marius.safetensors",
    bytes: 6244152,
    sha256: "e919b89ed4f621728f925071b9a26f249dc716fe5b795df4c4e99d2fe1a3d8de",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/marius.safetensors",
  },
  {
    file: "voices/mary.safetensors",
    bytes: 5949240,
    sha256: "b9f9110fc47d391d3de0797d47794151c9998fdbed204c1d44f701f675206c61",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/mary.safetensors",
  },
  {
    file: "voices/michael.safetensors",
    bytes: 7128888,
    sha256: "db5d634880c32f1865d3322471c5ba577dacc34be4b6337e923ef2888c311a4c",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/michael.safetensors",
  },
  {
    file: "voices/paul.safetensors",
    bytes: 6833976,
    sha256: "2921c95af310a22a3e1932f43667a7fdcc7cfcb8ad77f47dcc618fd78c01608b",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/paul.safetensors",
  },
  {
    file: "voices/peter_yearsley.safetensors",
    bytes: 3639088,
    sha256: "f7bd3195f441dc6271ef21d6ac9b39bab0348ba5f125643f5df85dfb306eb065",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/peter_yearsley.safetensors",
  },
  {
    file: "voices/stuart_bell.safetensors",
    bytes: 5064504,
    sha256: "23dcab1ec99aa4553b38423ea2d97c1a602d349f394bed8ad592ca057ad85d8d",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/stuart_bell.safetensors",
  },
  {
    file: "voices/vera.safetensors",
    bytes: 6686520,
    sha256: "38e4a2417edf921447b31cca52cd3d4156bd6125c4f7f56336aa86ff1229e8ae",
    url: "https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve/0fc18535ef60b43603130f82832a2b6dbbe6b04b/languages/english_2026-04/embeddings/vera.safetensors",
  },
];

/** Licensed voices only (docs/spikes/pocket-tts.md). cosette (Expresso) and jean (EARS) are
 * non-commercial and never shipped; estelle's source is unclear. */
export interface PocketVoice {
  id: string;
  gender: "female" | "male";
  /** Where the recording comes from in kyutai/tts-voices. */
  source: string;
  license: "CC-BY-4.0" | "CC0-1.0";
}
export const POCKET_VOICES: PocketVoice[] = [
  {
    id: "alba",
    gender: "female",
    source: "alba-mackenna",
    license: "CC-BY-4.0",
  },
  { id: "anna", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  { id: "azelma", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  {
    id: "bill_boerst",
    gender: "male",
    source: "voice-zero",
    license: "CC0-1.0",
  },
  {
    id: "caro_davy",
    gender: "female",
    source: "voice-zero",
    license: "CC0-1.0",
  },
  { id: "charles", gender: "male", source: "vctk", license: "CC-BY-4.0" },
  { id: "eponine", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  { id: "eve", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  { id: "fantine", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  { id: "george", gender: "male", source: "vctk", license: "CC-BY-4.0" },
  { id: "jane", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  {
    id: "javert",
    gender: "male",
    source: "voice-donations",
    license: "CC0-1.0",
  },
  {
    id: "marius",
    gender: "male",
    source: "voice-donations",
    license: "CC0-1.0",
  },
  { id: "mary", gender: "female", source: "vctk", license: "CC-BY-4.0" },
  { id: "michael", gender: "male", source: "vctk", license: "CC-BY-4.0" },
  { id: "paul", gender: "male", source: "vctk", license: "CC-BY-4.0" },
  {
    id: "peter_yearsley",
    gender: "male",
    source: "voice-zero",
    license: "CC0-1.0",
  },
  {
    id: "stuart_bell",
    gender: "male",
    source: "voice-zero",
    license: "CC0-1.0",
  },
  { id: "vera", gender: "female", source: "vctk", license: "CC-BY-4.0" },
];

/** Latent statistics from the original weights (flow_lm.emb_mean / emb_std, 32 values each). */
export const POCKET_EMB_MEAN: number[] = [
  -0.1000976637005806, -0.0260009802877903, -0.0363769493997097, -0.341796875,
  0.0610351599752903, -0.8007813096046448, 0.047119140625, -0.01867675967514515,
  -0.1000976637005806, -0.0693359375, -0.0703125, -0.1650390625, 0.419921875,
  -0.002914430107921362, -0.0319824181497097, 0.0673828125,
  0.021484380587935448, -0.0444336012005806, 0.02380370907485485, 0.0625,
  -0.13671875, -0.1787109375, 0.294921875, 0.0006446799961850047,
  -0.0332031212747097, 0.1108398362994194, 0.023681640625, -0.232421875,
  -0.2060546725988388, -0.6953125, -0.0571288987994194, 0.1757812350988388,
];
export const POCKET_EMB_STD: number[] = [
  0.96484375, 0.9921875, 1.0390625, 0.9257813096046448, 1.015625, 0.59375,
  0.9804686903953552, 0.9765625, 0.9609375, 0.9843750596046448, 0.90625,
  0.91015625, 0.9765625, 1.0, 1.0, 1.0, 1.015625, 0.9843750596046448, 1.015625,
  1.0, 1.0078125, 1.3437501192092896, 0.84375, 1.0390625, 0.9453125, 0.96484375,
  0.9531249403953552, 0.8242186903953552, 0.9140625, 0.9453125, 0.9921875,
  0.97265625,
];

/**
 * Fixed loudness gain per voice. The raw voices differ by up to 20 dB (measured on two test
 * sentences, 2026-12-12); these bring each to about -27 dB RMS with the peak under 0.8.
 */
export const POCKET_GAIN: Record<string, number> = {
  "default-pt": 1.6,
  alba: 0.98,
  anna: 1.13,
  azelma: 1.13,
  bill_boerst: 3.48,
  caro_davy: 3.05,
  charles: 1.38,
  eponine: 1.19,
  eve: 1.31,
  fantine: 1.25,
  george: 1.2,
  jane: 1.4,
  javert: 2.62,
  marius: 2.44,
  mary: 1.2,
  michael: 1.52,
  paul: 1.26,
  peter_yearsley: 4.14,
  stuart_bell: 10.41,
  vera: 1.13,
};
