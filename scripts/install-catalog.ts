import 'dotenv/config';
import { installPack } from '../lib/catalog/packs';
import pool from '../lib/db';
async function main() {
  for (const id of ['starter', 'lexicon', 'situations']) console.log(id, await installPack(id));
}
main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
