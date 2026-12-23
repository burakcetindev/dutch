/** Display legacy JSON-encoded sentence pairs while preserving their stored contents. */
export function formatPracticeSentence(sentence: string): string {
  try {
    const parsed = JSON.parse(sentence);
    if (parsed && typeof parsed.nl === 'string' && typeof parsed.en === 'string') {
      return `${parsed.nl} | ${parsed.en}`;
    }
  } catch {
    /* Ordinary text and punctuation are already displayable. */
  }
  return sentence;
}
