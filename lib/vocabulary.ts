import { VocabularyWord } from '@/types/vocabulary';
import { parseCSV, parseJSON, parseRows, vocabularyCSV } from './import-export';

/** Lazy-load Excel support so it is absent from the initial learning bundle. */
export async function parseFileToVocabulary(file: File): Promise<VocabularyWord[]> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose a file under 10 MB.');
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'json') return parseJSON(await file.text());
  if (extension === 'csv') return parseCSV(await file.text());
  if (extension !== 'xlsx')
    throw new Error('Choose a CSV, JSON, or .xlsx file. Save legacy .xls files as .xlsx first.');
  const { readSheet } = await import('read-excel-file/browser');
  const sheet = await readSheet(file);
  if (!sheet.length) throw new Error('The workbook contains no rows.');
  const headers = sheet[0].map(String);
  const rows = sheet
    .slice(1)
    .map((row) => Object.fromEntries(headers.map((header, i) => [header, String(row[i] ?? '')])));
  return parseRows(rows);
}

function download(content: string, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportVocabularyToCSV(
  words: VocabularyWord[],
  filename = 'woord-vocabulary.csv',
): void {
  download(vocabularyCSV(words), 'text/csv;charset=utf-8', filename);
}
export function exportVocabularyToJSON(
  words: VocabularyWord[],
  filename = 'woord-vocabulary.json',
): void {
  download(
    JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), vocabulary: words },
      null,
      2,
    ),
    'application/json;charset=utf-8',
    filename,
  );
}
