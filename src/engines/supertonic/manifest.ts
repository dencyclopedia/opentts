// Pinned file list for Supertonic 3 (revision 3cadd1ee6394adea1bd021217a0e650ede09a323). Sizes and
// hashes are verified on download. Mirrored in registry/models.json; scripts/fetch-models.ts
// keeps the two in step. Weights are OpenRAIL-M licensed (see NOTICE.md).
//
// The four ONNX models are our own 8-bit copies (scripts/quantize-supertonic.py): 103 MB instead of
// 398 MB, with the same speed and recognition score. They ship with the site (public/models/); a
// file over the 25 MiB limit for static assets is cut into numbered parts.
export const SUPERTONIC_REVISION = "3cadd1ee6394adea1bd021217a0e650ede09a323";
export interface ManifestFile {
  file: string;
  bytes: number;
  sha256: string;
}
export const SUPERTONIC_FILES: ManifestFile[] = [
  {
    file: "onnx/duration_predictor.int8.onnx",
    bytes: 1189597,
    sha256: "629c88e2b024dc864b255b8734cfd91b12cad0d082ff1d541019b9245d00a9fd",
  },
  {
    file: "onnx/text_encoder.int8.onnx",
    bytes: 9703613,
    sha256: "6f55a5d133af2f647c421c9ce1b7856b1a0e89294dac68b27886129aefa4fde1",
  },
  {
    file: "onnx/vector_estimator.int8.onnx.1",
    bytes: 26214399,
    sha256: "a487d80fa13737dd8c993b417fbe429184fe40bf9bbe9fceb5bb72cfa1a9a8ab",
  },
  {
    file: "onnx/vector_estimator.int8.onnx.2",
    bytes: 26214399,
    sha256: "289cd8849202e6ba4f66f16266f50f9c4d14f1c2a929ee1d334c71ecd3ee219e",
  },
  {
    file: "onnx/vector_estimator.int8.onnx.3",
    bytes: 13245106,
    sha256: "b9d847194ba9c2ca47d67eaafa9d2a402d74702fb30e0b0fcdee9e4d37b13da8",
  },
  {
    file: "onnx/vocoder.int8.onnx",
    bytes: 25790248,
    sha256: "448217d19762222dfd3d8ec0ddef09a64b488003af154b8ecfc303f147ea545c",
  },
  {
    file: "onnx/tts.json",
    bytes: 8253,
    sha256: "42078d3aef1cd43ab43021f3c54f47d2d75ceb4e75f627f118890128b06a0d09",
  },
  {
    file: "onnx/unicode_indexer.json",
    bytes: 277676,
    sha256: "9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f",
  },
  {
    file: "voice_styles/F1.json",
    bytes: 292046,
    sha256: "bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2",
  },
  {
    file: "voice_styles/F2.json",
    bytes: 292423,
    sha256: "7c722c6a72707b1a77f035d67f0d1351ba187738e06f7683e8c72b1df3477fc6",
  },
  {
    file: "voice_styles/F3.json",
    bytes: 290794,
    sha256: "12f6ef2573baa2defa1128069cb59f203e3ab67c92af77b42df8a0e3a2f7c6ab",
  },
  {
    file: "voice_styles/F4.json",
    bytes: 291808,
    sha256: "c2fa764c1225a76dfc3e2c73e8aa4f70d9ee48793860eb34c295fff01c2e032b",
  },
  {
    file: "voice_styles/F5.json",
    bytes: 291479,
    sha256: "45966e73316415626cf41a7d1c6f3b4c70dbc1ba2bee5c1978ef0ce33244fc8d",
  },
  {
    file: "voice_styles/M1.json",
    bytes: 291748,
    sha256: "e35604687f5d23694b8e91593a93eec0e4eca6c0b02bb8ed69139ab2ea6b0a5b",
  },
  {
    file: "voice_styles/M2.json",
    bytes: 292055,
    sha256: "b76cbf62bac707c710cf0ae5aba5e31eea1a6339a9734bfae33ab98499534a50",
  },
  {
    file: "voice_styles/M3.json",
    bytes: 290198,
    sha256: "ea1ac35ccb91b0d7ecad533a2fbd0eec10c91513d8951e3b25fbba99954e159b",
  },
  {
    file: "voice_styles/M4.json",
    bytes: 291522,
    sha256: "ca8eefad4fcd989c9379032ff3e50738adc547eeb5e221b82593a6d7b3bac303",
  },
  {
    file: "voice_styles/M5.json",
    bytes: 291469,
    sha256: "dd22b92740314321f8ae11c5e87f8dd60d060f15dd3a632b5adf77f471f77af2",
  },
];
