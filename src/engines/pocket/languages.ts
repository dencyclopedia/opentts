// Pinned files for the other Pocket TTS languages: German, Italian and Portuguese (the 6-layer
// int8 exports, about 125 MB each). Same sources and licences as the English set in manifest.ts.
// Spanish is left out: its model does not speak reliably (see docs/spikes/pocket-tts.md), and
// French only exists as a 24-layer export (305 MB main model, too slow for a phone).
//
// The voice is the model's own (built at run time from the language's `bos_before_voice.npy`).
// Kyutai's per-language voice states do not match these exports (the model babbles).
// Paths start with the language code.
import type { ManifestFile } from "./manifest";

export const POCKET_LANGUAGES = ["de", "it", "pt"] as const;
export type PocketLanguage = (typeof POCKET_LANGUAGES)[number];

/**
 * One voice per language: `default`, the model's own voice (no audio prompt). Prompted voices
 * (Kyutai's named voices, built from an audio embedding) were tried in German and Portuguese and
 * mostly came out unintelligible (word error 0.4 to 1.0 against 0.04 and 0.19 for the default),
 * and in Italian and Spanish never end. Measured 2026-12-12; see docs/spikes/pocket-tts.md.
 */
export const POCKET_LANGUAGE_VOICES: Record<PocketLanguage, string[]> = {
  de: ["default"],
  it: ["default"],
  pt: ["default"],
};

export const POCKET_LANGUAGE_FILES: ManifestFile[] = [
  {
    file: "de/flow_lm_main_int8.onnx",
    bytes: 76341079,
    sha256: "3d5e9cd303ecd26fc75b91e2766bce6de3d274d397d3ee9a392f6299366681ef",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/flow_lm_main_int8.onnx",
  },
  {
    file: "de/flow_lm_flow_int8.onnx",
    bytes: 9962530,
    sha256: "2b0eb8381c49672ac1050c50221db02033b5dc6c346ab45c67bd05344257f06c",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/flow_lm_flow_int8.onnx",
  },
  {
    file: "de/mimi_decoder_int8.onnx",
    bytes: 22684077,
    sha256: "3fe868810d66fa0c26bb3ae0d5ee65cae83028c0fe83398bcf3d96478f68083b",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/mimi_decoder_int8.onnx",
  },
  {
    file: "de/text_conditioner.onnx",
    bytes: 16388344,
    sha256: "a004c74047bc1c4208f6ca150c6337fb541ab03e154493f456d43baa0fd469f1",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/text_conditioner.onnx",
  },
  {
    file: "de/bundle.json",
    bytes: 24362,
    sha256: "7f032e4df0db3a02e24871dfa496e2b7ffa095dd98640bfcf12c04b8671ac60e",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/bundle.json",
  },
  {
    file: "de/tokenizer.model",
    bytes: 59837,
    sha256: "389079b9c67cd17ff1c565d53bc695df390b4ca8abf2300947e659585edd9d2a",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/tokenizer.model",
  },
  {
    file: "de/bos_before_voice.npy",
    bytes: 4224,
    sha256: "8c866aec4bcd5f0e6ca788f4b24eacba799b02262905e9f5d6f967409872f8df",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/german/bos_before_voice.npy",
  },
  {
    file: "it/flow_lm_main_int8.onnx",
    bytes: 76341079,
    sha256: "f43ce4d823471095a7bd6d9dcfcceb46145ea96b0f2b85b7d668f15816965055",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/flow_lm_main_int8.onnx",
  },
  {
    file: "it/flow_lm_flow_int8.onnx",
    bytes: 9962530,
    sha256: "21b2bec2f9ae4323fc545a0c7ffb274bdfa925a699fd304ed03aba53e4ca9129",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/flow_lm_flow_int8.onnx",
  },
  {
    file: "it/mimi_decoder_int8.onnx",
    bytes: 22684077,
    sha256: "f120bc5cddca9514c511f128786f5d9e6e6893b067faae5e30f5b2bd5643aa03",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/mimi_decoder_int8.onnx",
  },
  {
    file: "it/text_conditioner.onnx",
    bytes: 16388344,
    sha256: "692369f5ac340006fa44252155da77fe6c8a60a859848297777e0caea534068e",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/text_conditioner.onnx",
  },
  {
    file: "it/bundle.json",
    bytes: 24365,
    sha256: "c779c25fd836c9b85a3fc570474774777176757bd6bec0b5bffbbe599644a9f9",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/bundle.json",
  },
  {
    file: "it/tokenizer.model",
    bytes: 60078,
    sha256: "6583b974a11b90e14d8a4c8e9c43f06c3861b9ede6e5023a4c27ab5a3a7d4c39",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/tokenizer.model",
  },
  {
    file: "it/bos_before_voice.npy",
    bytes: 4224,
    sha256: "212357ca66b450e7dc2ae6cb11f1efd08b49c59e25196a6979c37962fef6cd82",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/italian/bos_before_voice.npy",
  },
  {
    file: "pt/flow_lm_main_int8.onnx",
    bytes: 76341079,
    sha256: "119e5ce926cadc273508565143c86a7a9cd86450fa99cad6a37a79ba50f9db02",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/flow_lm_main_int8.onnx",
  },
  {
    file: "pt/flow_lm_flow_int8.onnx",
    bytes: 9962530,
    sha256: "53c50fc75f892687920c316513715bfbefbdb3b7642786e287c7971df53edb26",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/flow_lm_flow_int8.onnx",
  },
  {
    file: "pt/mimi_decoder_int8.onnx",
    bytes: 22684077,
    sha256: "691f89f074585c828914cecd5396e30e0e2a14dbfa4890bd1b5806d303daeb4e",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/mimi_decoder_int8.onnx",
  },
  {
    file: "pt/text_conditioner.onnx",
    bytes: 16388344,
    sha256: "693523a9b8e8853a7130676fd0e8189939255411700f0207664715226a26c409",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/text_conditioner.onnx",
  },
  {
    file: "pt/bundle.json",
    bytes: 24371,
    sha256: "389ab9d942f044a6a71d04e86ba89b100dee21ed91ca9d099b19ac45b122d242",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/bundle.json",
  },
  {
    file: "pt/tokenizer.model",
    bytes: 60995,
    sha256: "3aa51309c55f114771c156aaeb86f6fc325991364aa3c38af74aecf1cbd0fade",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/tokenizer.model",
  },
  {
    file: "pt/bos_before_voice.npy",
    bytes: 4224,
    sha256: "9396378d581d63554cc30f2861e5d5b825650ff3dd3594a9ddc73d18df0973f1",
    url: "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/portuguese/bos_before_voice.npy",
  },
];

/**
 * Latent statistics per language (flow_lm.emb_mean / emb_std, 32 values each, read from that
 * language's model.safetensors in kyutai/pocket-tts-without-voice-cloning). They differ by
 * language: with the English values the output is noise.
 */
export const POCKET_LANGUAGE_STATS: Record<
  PocketLanguage,
  { mean: number[]; std: number[] }
> = {
  de: {
    mean: [
      -0.017822265625, -0.205078125, -0.042236328125, -0.2431640625,
      -0.111328125, -0.82421875, 0.267578125, -0.0830078125, -0.062255859375,
      -0.11083984375, -0.0198974609375, -0.1416015625, 0.47265625, 0.05859375,
      0.025390625, -0.050537109375, -0.01123046875, 0.0830078125,
      -0.00811767578125, -0.035888671875, -0.078125, -0.212890625, 0.24609375,
      -0.017578125, 0.08251953125, 0.083984375, -0.09423828125, -0.05078125,
      -0.09716796875, -0.6484375, -0.005126953125, 0.1015625,
    ],
    std: [
      0.9375, 0.84375, 0.9765625, 0.9375, 0.91796875, 0.60546875, 0.96875,
      0.875, 0.9375, 0.953125, 1.0, 0.91015625, 0.99609375, 0.95703125,
      0.734375, 0.8671875, 1.0, 0.9375, 0.99609375, 1.0078125, 0.90234375,
      1.3046875, 0.89453125, 1.109375, 0.8515625, 0.90625, 0.93359375,
      0.72265625, 0.89453125, 0.91015625, 0.97265625, 0.86328125,
    ],
  },
  it: {
    mean: [
      -0.078125, -0.1728515625, -0.053955078125, -0.39453125, -0.0166015625,
      -0.8359375, 0.0927734375, 0.08349609375, 0.018798828125, -0.09326171875,
      -0.033203125, -0.2275390625, 0.302734375, 0.0634765625, 0.09130859375,
      -0.0947265625, 0.0556640625, -0.00049591064453125, -0.00543212890625,
      -0.11572265625, -0.0026397705078125, -0.2099609375, 0.25390625,
      -0.0247802734375, -0.0732421875, 0.09814453125, 0.0654296875, 0.12890625,
      -0.166015625, -0.703125, -0.037841796875, -0.0458984375,
    ],
    std: [
      0.91796875, 0.875, 1.0, 0.94140625, 0.91015625, 0.625, 0.98828125, 0.875,
      0.90625, 0.88671875, 0.94921875, 0.921875, 0.94140625, 0.94140625,
      0.78125, 0.85546875, 0.96484375, 0.9453125, 0.9921875, 0.91015625,
      0.89453125, 1.3046875, 0.8515625, 1.0625, 0.79296875, 0.89453125,
      0.94140625, 0.703125, 0.8984375, 0.94140625, 0.953125, 0.89453125,
    ],
  },
  pt: {
    mean: [
      -0.05419921875, -0.126953125, -0.068359375, -0.212890625, -0.06103515625,
      -0.78515625, 0.1591796875, 0.03466796875, -0.039306640625,
      0.004791259765625, 0.060791015625, -0.2216796875, 0.52734375, 0.0625,
      0.154296875, 0.10498046875, 0.01043701171875, -0.130859375,
      0.0269775390625, 0.06787109375, -0.11083984375, -0.376953125, 0.30078125,
      -0.046630859375, -0.08349609375, 0.0986328125, -0.03515625,
      -0.0289306640625, -0.28515625, -0.76171875, -0.0166015625, 0.009033203125,
    ],
    std: [
      0.9296875, 0.86328125, 0.95703125, 0.91796875, 0.875, 0.5859375,
      0.9453125, 1.0, 0.86328125, 0.921875, 0.87109375, 0.88671875, 1.0234375,
      0.9453125, 0.79296875, 0.90234375, 0.94140625, 0.8984375, 0.97265625, 1.0,
      0.94921875, 1.4609375, 0.88671875, 1.0, 0.81640625, 0.8828125, 0.98046875,
      0.69921875, 0.87109375, 0.91015625, 0.91015625, 0.85546875,
    ],
  },
};
