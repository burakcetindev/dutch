# Woord 0.1.2

- Hear a Dutch word or the full example sentence from the Pronunciation menu in
  exercise feedback and the word library. Word history has word playback too.
- Try listening before the answer only when the prompt already shows Dutch.
- Use an installed Dutch device voice for private, offline speech. When more
  than one is available, choose a voice in the menu. Word playback prefers a
  bundled human recording where available. Other attributed recordings have a
  separate Online recording action.
- Start another clip, close the menu, or press Stop to interrupt playback.
  If speech is unavailable, install a Dutch voice in your device’s speech
  settings and make sure your browser exposes it.

[View the pronunciation menu in dark mode](images/pronunciation.png). Woord uses the browser’s [local voice flag](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) to exclude remote speech.

Mixed practice spreads formats across the deck, varies distractors, and tries
a different format from the word’s previous review. New formats ask you to
choose the English meaning or assemble a Dutch sentence from tiles.

**Watch real Dutch** opens YouGlish results and Easy Dutch conversations inside
Woord from the library or exercise feedback. Providers load only after you
open the dialog.

## Checklist

- [x] Add word and sentence playback controls without revealing exercise answers.
- [x] Keep device speech local and label online recordings separately.
- [x] Add sentence tiles, English meaning questions, and more varied mixed decks.
- [x] Embed YouGlish and Easy Dutch examples in the same tab.
- [x] Verify keyboard and mobile UI, native Dutch speech, both video embeds, and 69 browser scenarios across Chromium, Firefox, and WebKit.
- [x] Build, check the local Docker app, push, publish v0.1.2, and verify the VS Code checkout.
