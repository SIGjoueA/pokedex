#!/usr/bin/env node
// Point d'entree Phase B-lite : synchronisation docs/data/ depuis pokedata (version figee).
//   --check            verifie lock, sha256, SQLite et la resolution des cles de core.json
//   --step=N           execute le module de l'etape N (1 a 6) -- aucun module actif a l'etape 0
//   --dry-run          genere dans build/cache/pokedata/out/ sans toucher docs/data/
//   --diff             affiche le diff docs/data/ vs la sortie du dry-run
import { join } from 'node:path';
import { openPokedata, resolveCoreKeys, diffDataDirs, formatDiff, DATA_DIR, CACHE_DIR, KEY_OVERRIDES } from './lib/pokedata.mjs';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const step = (args.find((a) => a.startsWith('--step=')) || '').split('=')[1];

// Modules des etapes futures (1 referentiels/evolutions, 2 socle GO, 3 capacites,
// 4 lieux, 5 pokedex/hors dex, 6 metadonnees). Signature : async ({ db, lock, outDir, dryRun }) => fichiers ecrits.
const STEPS = {};

async function check() {
  const { db, lock, meta, path } = await openPokedata({ log: console.log });
  console.log('Lock : data_version ' + lock.data_version + ', schema ' + lock.schema_version);
  console.log('SQLite : ' + path + ' (node:sqlite, lecture seule), sha256 OK');
  const count = (t) => db.prepare('select count(*) n from ' + t).get().n;
  for (const t of ['species', 'form', 'move', 'learnset', 'encounter', 'location', 'go_pokemon', 'availability'])
    console.log('  ' + t.padEnd(14) + count(t));
  const r = resolveCoreKeys(db);
  console.log('Correspondances speciales : ' + JSON.stringify(KEY_OVERRIDES));
  console.log('Cles core.json resolues : ' + r.resolved + ' / ' + r.total);
  if (r.missing.length) console.log('  Non resolues : ' + r.missing.join(', '));
  if (r.collisions.length) console.log('  Collisions : ' + r.collisions.join(', '));
  db.close();
  const ok = r.resolved === r.total && !r.collisions.length;
  console.log(ok ? 'CHECK OK' : 'CHECK ECHEC');
  return ok;
}

async function main() {
  if (has('--check') || !args.length) process.exit((await check()) ? 0 : 1);
  const outDir = join(CACHE_DIR, 'out');
  if (step) {
    const fn = STEPS[step];
    if (!fn) { console.error('Etape ' + step + ' pas encore implementee.'); process.exit(2); }
    if (!has('--dry-run')) { console.error('Ecriture dans docs/data/ desactivee : utiliser --dry-run.'); process.exit(2); }
    const { db, lock } = await openPokedata({ log: console.log });
    await fn({ db, lock, outDir, dryRun: true });
    db.close();
  }
  if (has('--diff')) console.log(formatDiff(diffDataDirs(DATA_DIR, outDir)));
}

main().catch((e) => { console.error(e.message); process.exit(1); });
