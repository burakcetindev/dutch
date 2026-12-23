import 'dotenv/config';
import { readFile } from 'fs/promises';
import { parseJSON, parseCSV } from '../lib/import-export';
import { vocabularyRepository } from '../lib/repository';
import pool from '../lib/db';

async function main() {
  const filename = process.argv[2];
  if (!filename || !/\.(json|csv)$/i.test(filename))
    throw new Error('Usage: npm run db:import -- path/to/words.json (or .csv)');
  const content = await readFile(filename, 'utf8');
  const words = filename.toLowerCase().endsWith('.csv') ? parseCSV(content) : parseJSON(content);
  console.log(await vocabularyRepository.import(words));
}
main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
