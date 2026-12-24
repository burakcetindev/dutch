/** Docker opts into offline content installation after schema migrations have completed. */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.AUTO_INSTALL_CATALOG === 'true') {
    const { installPack } = await import('./lib/catalog/packs');
    await installPack('starter');
    await installPack('lexicon');
    await installPack('situations');
  }
}
