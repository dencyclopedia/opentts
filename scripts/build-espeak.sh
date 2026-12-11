#!/usr/bin/env bash
# Rebuild the eSpeak NG WebAssembly module and data packs (BUILD.md step 10h).
# Needs: git, cmake, a C compiler, and Emscripten (`apt install emscripten`, 3.1.x). The result is
# vendor/espeak/espeak.mjs (committed) and .models/espeak-ng/<rev>/ (uploaded to the models bucket).
set -euo pipefail
REV=5790a03d44774e3dcc7f6c4bff81ed2e663cece4
BUILD=${BUILD:?set BUILD to the next build number (see src/engines/espeak/manifest.ts)}
WORK=${WORK:-/tmp/espeak-build}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$WORK" && cd "$WORK"
[ -d src ] || { git clone -q https://github.com/espeak-ng/espeak-ng src; }
git -C src checkout -q "$REV"
# 1. Native build: compiles the dictionaries (espeak-ng-data) that the WebAssembly build reads.
mkdir -p native && (cd native && cmake ../src -DENABLE_TESTS=OFF -DCMAKE_BUILD_TYPE=Release >/dev/null && make -j"$(nproc)" >/dev/null)
# 2. WebAssembly library (no audio output, no mbrola, no speech player).
mkdir -p wasm && cd wasm
emcmake cmake ../src -DENABLE_TESTS=OFF -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
  -DCOMPILE_INTONATIONS=OFF -DUSE_ASYNC=OFF -DUSE_MBROLA=OFF -DUSE_LIBSONIC=OFF \
  -DUSE_LIBPCAUDIO=OFF -DUSE_SPEECHPLAYER=OFF >/dev/null
emmake make -j"$(nproc)" espeak-ng >/dev/null
# 3. Link with our wrapper. The module takes its wasm bytes from the caller (wasmBinary).
emcc -O2 "$ROOT/vendor/espeak/wrapper.c" src/libespeak-ng/libespeak-ng.a src/ucd-tools/libucd.a \
  -I../src/src/include -o espeak.mjs -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createEspeak \
  -sENVIRONMENT=web,worker -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=33554432 \
  -sEXPORTED_FUNCTIONS=_ph_init,_ph_voice,_ph_text,_ph_text_p,_ph_speak,_ph_pcm,_malloc,_free \
  -sEXPORTED_RUNTIME_METHODS=ccall,FS,HEAP16 -sFILESYSTEM=1
cp espeak.mjs "$ROOT/vendor/espeak/espeak.mjs"
# 4. Data packs and manifest.
cd "$ROOT" && node scripts/pack-espeak-data.ts "$WORK/native/espeak-ng-data" "$WORK/wasm/espeak.wasm" "$REV" "$BUILD"
