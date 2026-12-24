import { VocabularyWord } from '@/types/vocabulary';
let playing: HTMLAudioElement | undefined;
/** Play an existing attributed recording only in response to a learner's action. */
export async function playRecording(audio: NonNullable<VocabularyWord['audio']>) {
  playing?.pause();
  playing = new Audio(audio.url);
  playing.preload = 'none';
  await playing.play();
}
export function stopRecording() {
  playing?.pause();
  playing = undefined;
}
