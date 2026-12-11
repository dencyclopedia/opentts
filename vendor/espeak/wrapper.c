// Thin C wrapper around eSpeak NG's public API for the browser build (GPL-3.0-or-later, like
// eSpeak NG). Text goes in, one IPA string per clause comes out, newline separated.
#include <emscripten.h>
#include <stdlib.h>
#include <string.h>
#include <espeak-ng/speak_lib.h>

static int sample_rate = 0;
static short *pcm = NULL;
static size_t pcm_len = 0, pcm_cap = 0;
static char *out = NULL;
static size_t cap = 0;

EMSCRIPTEN_KEEPALIVE int ph_init(const char *data_path) {
  sample_rate = espeak_Initialize(AUDIO_OUTPUT_SYNCHRONOUS, 0, data_path, espeakINITIALIZE_DONT_EXIT);
  return sample_rate;
}

static int synth_cb(short *wav, int n, espeak_EVENT *events) {
  (void)events;
  if (wav && n > 0) {
    if (pcm_len + (size_t)n > pcm_cap) {
      while (pcm_len + (size_t)n > pcm_cap) pcm_cap = pcm_cap ? pcm_cap * 2 : 65536;
      pcm = realloc(pcm, pcm_cap * sizeof(short));
    }
    memcpy(pcm + pcm_len, wav, (size_t)n * sizeof(short));
    pcm_len += (size_t)n;
  }
  return 0;
}

/* Speak `text` with the selected voice into a buffer; returns the number of 16-bit samples.
   rate in words per minute (80 to 450), pitch 0 to 99. */
EMSCRIPTEN_KEEPALIVE int ph_speak(const char *text, int rate, int pitch) {
  espeak_SetSynthCallback(synth_cb);
  espeak_SetParameter(espeakRATE, rate, 0);
  espeak_SetParameter(espeakPITCH, pitch, 0);
  pcm_len = 0;
  espeak_Synth(text, strlen(text) + 1, 0, POS_CHARACTER, 0, espeakCHARS_UTF8, NULL, NULL);
  espeak_Synchronize();
  return (int)pcm_len;
}

EMSCRIPTEN_KEEPALIVE const short *ph_pcm(void) { return pcm; }

EMSCRIPTEN_KEEPALIVE int ph_voice(const char *name) {
  return espeak_SetVoiceByName(name);
}

/* IPA without tie characters, as `espeak-ng --ipa -q`. Result is valid until the next call. */
EMSCRIPTEN_KEEPALIVE const char *ph_text(const char *text) {
  size_t len = 0;
  const void *p = text;
  if (!out) { cap = 4096; out = malloc(cap); }
  out[0] = 0;
  while (p) {
    const char *s = espeak_TextToPhonemes(&p, espeakCHARS_UTF8, 0x02);
    if (!s) break;
    size_t n = strlen(s);
    if (len + n + 2 > cap) { while (len + n + 2 > cap) cap *= 2; out = realloc(out, cap); }
    memcpy(out + len, s, n);
    len += n;
    out[len++] = '\n';
    out[len] = 0;
  }
  return out;
}

/* Phonemes with the clause punctuation put back, one sentence per line, as Piper's phonemizer
   does (the Piper voices were trained on that text). */
EMSCRIPTEN_KEEPALIVE const char *ph_text_p(const char *text) {
  size_t len = 0;
  const void *p = text;
  if (!out) { cap = 4096; out = malloc(cap); }
  out[0] = 0;
  while (p) {
    int term = 0;
    const char *s = espeak_TextToPhonemesWithTerminator(&p, espeakCHARS_UTF8, 0x02, &term);
    if (!s) break;
    size_t n = strlen(s);
    if (len + n + 4 > cap) { while (len + n + 4 > cap) cap *= 2; out = realloc(out, cap); }
    memcpy(out + len, s, n);
    len += n;
    int punct = term & 0x000FFFFF;
    /* CLAUSE_PERIOD 40|0|0x80000, QUESTION 40|0x2000|0x80000, EXCLAMATION 45|0x3000|0x80000,
       COMMA 20|0x1000|0x40000, COLON 30|0|0x40000, SEMICOLON 30|0x1000|0x40000 */
    if (punct == (40 | 0x80000)) out[len++] = '.';
    else if (punct == (40 | 0x2000 | 0x80000)) out[len++] = '?';
    else if (punct == (45 | 0x3000 | 0x80000)) out[len++] = '!';
    else if (punct == (20 | 0x1000 | 0x40000)) { out[len++] = ','; out[len++] = ' '; }
    else if (punct == (30 | 0x40000)) { out[len++] = ':'; out[len++] = ' '; }
    else if (punct == (30 | 0x1000 | 0x40000)) { out[len++] = ';'; out[len++] = ' '; }
    if ((term & 0x80000) == 0x80000) out[len++] = '\n';
    out[len] = 0;
  }
  return out;
}
