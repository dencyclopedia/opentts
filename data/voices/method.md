# Voice measurements

Measured from the pre-rendered preview samples (three sentences per voice, in the voice's own language; `data/samples/`).

- **Median pitch (Hz):** per 40 ms frame (every 20 ms) of the 16 kHz decoded MP3, the highest normalised autocorrelation peak for lags between 75 and 400 Hz; frames with a peak above 0.7 and non-silent energy count as voiced; the median over all voiced frames of the three clips. Simple, not a research-grade tracker: octave errors are possible for very low or very high voices.
- **Words per minute:** whitespace-separated words in the three sentences divided by the total audio time, silence included. Sentences differ per language, so compare voices within a language.
- **Sample size:** 153 voices, three clips each. Re-run after any change to the engines or the sentences.
