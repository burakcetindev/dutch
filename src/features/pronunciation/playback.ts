import type { VocabularyWord } from '@/types/vocabulary';

interface Playback {
  owner: symbol;
  cancel: () => void;
}

let active: Playback | undefined;

export function stopPronunciation(owner?: symbol) {
  if (active && (!owner || active.owner === owner)) active.cancel();
}

function play(owner: symbol, start: (finish: (error?: Error) => void) => () => void) {
  stopPronunciation();
  return new Promise<void>((resolve, reject) => {
    let stop: (() => void) | undefined;
    const finish = (error?: Error) => {
      if (active !== current) return;
      active = undefined;
      if (error) reject(error);
      else resolve();
    };
    const current: Playback = {
      owner,
      cancel: () => {
        finish();
        stop?.();
      },
    };
    active = current;
    try {
      stop = start(finish);
    } catch (error) {
      finish(error instanceof Error ? error : new Error('Unable to play pronunciation.'));
    }
  });
}

export function playRecording(audio: NonNullable<VocabularyWord['audio']>, owner: symbol) {
  return play(owner, (finish) => {
    const player = new Audio(audio.url);
    player.preload = 'none';
    player.onended = () => finish();
    player.onerror = () => finish(new Error('This recording is unavailable. Try again.'));
    void player.play().catch(() => finish(new Error('This recording is unavailable. Try again.')));
    return () => player.pause();
  });
}

export function localDutchVoices() {
  const voices = window.speechSynthesis?.getVoices() || [];
  return voices.filter((voice) => voice.localService && /^nl(?:[-_]|$)/i.test(voice.lang));
}

export function speakLocally(text: string, voice: SpeechSynthesisVoice, owner: symbol) {
  if (!voice.localService || !/^nl(?:[-_]|$)/i.test(voice.lang)) {
    return Promise.reject(new Error('Choose an installed Dutch device voice.'));
  }
  return play(owner, (finish) => {
    const synthesis = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.onend = () => finish();
    utterance.onerror = () =>
      finish(
        new Error('The Dutch voice did not play. Check that it is downloaded on your device.'),
      );
    synthesis.speak(utterance);
    return () => synthesis.cancel();
  });
}
