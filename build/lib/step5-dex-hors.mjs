// Phase B-lite — Etape 5 : Pokedex regionaux et « hors dex » forme par forme depuis pokedata (version figee).
// Synchronise :
//   - docs/data/dex/{g}.json (e, x) pour les 27 jeux couverts par pokedata + hors-sv.json / hors-sw.json (x)
//   - docs/data/sp/*.json : sp.gm (numeros regionaux + iles Alola), f.hx par forme, sp.hx (union des formes)
// Preserve strictement frlgsw (absent de pokedata), swisle.nr, f.av, core.e[].gb et tout le reste.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR, toPokedataId } from './pokedata.mjs';

const SAVE_GROUPS = {
  sv: ['sv', 'svmask', 'svdisk'],
  svmask: ['sv', 'svmask', 'svdisk'],
  svdisk: ['sv', 'svmask', 'svdisk'],
  sw: ['sw', 'swisle', 'swcrown'],
  swisle: ['sw', 'swisle', 'swcrown'],
  swcrown: ['sw', 'swisle', 'swcrown'],
  za: ['za', 'zadlc'],
  zadlc: ['za', 'zadlc'],
};
const SAVE_BASE = { svmask: 'sv', svdisk: 'sv', swisle: 'sw', swcrown: 'sw', zadlc: 'za' };
const SEPARATE_HORS = new Set(['sv', 'sw']); // hors-sv.json / hors-sw.json

function writeIfChanged(path, text) {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false;
  writeFileSync(path, text, 'utf8');
  return true;
}

function trailingNL(path, fallback = '') {
  if (!existsSync(path)) return fallback;
  return readFileSync(path, 'utf8').endsWith('\n') ? '\n' : '';
}

export async function runStep5({ db, lock, outDir, dryRun }) {
  const core = JSON.parse(readFileSync(join(DATA_DIR, 'core.json'), 'utf8'));
  const GAME_IDS = core.games.map((g) => g.id);

  // 1. Pokedex regionaux depuis pokedata (pokedex + pokedex_entry)
  const pdDex = new Map(); // game_id -> [{ id, entries: [{ species_id, number }] }]
  for (const p of db.prepare('SELECT id, game_id, sort_order FROM pokedex ORDER BY game_id, sort_order').all()) {
    if (!pdDex.has(p.game_id)) pdDex.set(p.game_id, []);
    const entries = db.prepare('SELECT species_id, number FROM pokedex_entry WHERE pokedex_id = ? ORDER BY number').all(p.id);
    pdDex.get(p.game_id).push({ id: p.id, entries });
  }
  const syncedGames = new Set(pdDex.keys());

  // Especes dans le dex regional de chaque jeu + numeros sp.gm
  const regDex = new Map(); // game_id -> Set(species_id)
  const pdGm = new Map();   // species_id -> { [key]: number[] }
  for (const [g, list] of pdDex) {
    const s = new Set();
    if (g === 'sm' || g === 'usum') {
      const main = list.find((p) => p.id.endsWith('-alola'));
      const islands = list.filter((p) => !p.id.endsWith('-alola'));
      for (const r of main.entries) {
        s.add(r.species_id);
        if (!pdGm.has(r.species_id)) pdGm.set(r.species_id, {});
        pdGm.get(r.species_id)[g] = [0, r.number];
      }
      islands.forEach((isl, idx) => {
        for (const r of isl.entries) {
          if (!pdGm.has(r.species_id)) pdGm.set(r.species_id, {});
          const o = pdGm.get(r.species_id);
          if (!o[g + '*']) o[g + '*'] = [];
          o[g + '*'].push(idx, r.number);
        }
      });
    } else {
      list.forEach((p, idx) => {
        for (const r of p.entries) {
          s.add(r.species_id);
          if (!pdGm.has(r.species_id)) pdGm.set(r.species_id, {});
          const o = pdGm.get(r.species_id);
          if (!o[g]) o[g] = [];
          o[g].push(idx, r.number);
        }
      });
    }
    regDex.set(g, s);
  }

  // 2. Disponibilite par forme x jeu depuis pokedata (availability)
  const avMap = new Map(); // form_id -> Map(game_id -> Set(status))
  for (const r of db.prepare('SELECT a.form_id, v.game_id, a.status FROM availability a JOIN version v ON v.id = a.version_id').all()) {
    if (!avMap.has(r.form_id)) avMap.set(r.form_id, new Map());
    const gm = avMap.get(r.form_id);
    if (!gm.has(r.game_id)) gm.set(r.game_id, new Set());
    gm.get(r.game_id).add(r.status);
  }

  // 3. Mise a jour docs/data/sp/*.json (sp.gm, f.hx par forme, sp.hx union)
  const spInDir = join(DATA_DIR, 'sp');
  const spOutDir = join(outDir, 'sp');
  mkdirSync(spOutDir, { recursive: true });
  const spFiles = readdirSync(spInDir).filter((f) => f.endsWith('.json')).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

  const horsSpeciesByGame = new Map(); // game_id -> Set(species_id)
  let changedSp = 0;
  let formsWithHx = 0;
  let altFormsWithHx = 0;

  for (const fn of spFiles) {
    const inPath = join(spInDir, fn);
    const sp = JSON.parse(readFileSync(inPath, 'utf8'));
    const id = sp.id;

    // 3a. sp.gm (ordre de core.games, frlgsw preserve)
    const nextGm = {};
    const pdSpeciesGm = pdGm.get(id) || {};
    for (const g of GAME_IDS) {
      if (!syncedGames.has(g)) {
        if (sp.gm && sp.gm[g]) nextGm[g] = sp.gm[g];
      } else {
        if (pdSpeciesGm[g]) nextGm[g] = pdSpeciesGm[g];
        if (pdSpeciesGm[g + '*']) nextGm[g + '*'] = pdSpeciesGm[g + '*'];
      }
    }
    if (Object.keys(nextGm).length) sp.gm = nextGm;
    else delete sp.gm;

    // 3b. f.hx par forme (pokedata availability hors dex regional de la sauvegarde, hors f.av ; frlgsw preserve)
    const unionHx = new Set();
    const hadFrlgsw = (sp.hx || []).includes('frlgsw');
    for (const [k, f] of Object.entries(sp.f || {})) {
      const fid = toPokedataId(k);
      const gm = avMap.get(fid);
      const fAv = f.av || [];
      const hxSet = new Set();

      // Preserver les jeux non couverts par pokedata (frlgsw)
      if ((f.hx || []).includes('frlgsw') || (k === String(id) && hadFrlgsw && !fAv.includes('frlgsw'))) {
        hxSet.add('frlgsw');
      }

      if (gm) {
        for (const [g, st] of gm) {
          if (!syncedGames.has(g)) continue;
          if ([...st].every((s) => s === 'unobtainable')) continue;
          const baseG = SAVE_BASE[g] || g;
          const grp = SAVE_GROUPS[g] || [g];
          // Espece presente dans au moins un dex regional du groupe de sauvegarde -> pas hors dex
          if (grp.some((sg) => regDex.get(sg)?.has(id))) continue;
          if (!horsSpeciesByGame.has(baseG)) horsSpeciesByGame.set(baseG, new Set());
          horsSpeciesByGame.get(baseG).add(id);
          // Onglet hors dex de la fiche : seulement si le jeu n'est pas deja dans f.av
          if (!fAv.includes(baseG)) hxSet.add(baseG);
        }
      }

      const hxArr = GAME_IDS.filter((g) => hxSet.has(g));
      if (hxArr.length) {
        f.hx = hxArr;
        formsWithHx++;
        if (k !== String(id)) altFormsWithHx++;
        for (const g of hxArr) unionHx.add(g);
      } else {
        delete f.hx;
      }
    }

    const spHxArr = GAME_IDS.filter((g) => unionHx.has(g));
    if (spHxArr.length) sp.hx = spHxArr;
    else delete sp.hx;

    const outPath = join(spOutDir, fn);
    const json = JSON.stringify(sp) + trailingNL(inPath, '\n');
    if (dryRun) {
      writeFileSync(outPath, json, 'utf8');
      changedSp++;
    } else if (writeIfChanged(outPath, json)) {
      changedSp++;
    }
  }

  // 4. Mise a jour docs/data/dex/*.json (27 jeux + hors-sv.json + hors-sw.json ; frlgsw preserve)
  const dexInDir = join(DATA_DIR, 'dex');
  const dexOutDir = join(outDir, 'dex');
  mkdirSync(dexOutDir, { recursive: true });
  let changedDex = 0;

  for (const g of GAME_IDS) {
    if (!syncedGames.has(g)) continue;
    const inPath = join(dexInDir, g + '.json');
    const cur = JSON.parse(readFileSync(inPath, 'utf8'));
    const list = pdDex.get(g);
    const mainList = (g === 'sm' || g === 'usum') ? list.filter((p) => p.id.endsWith('-alola')) : list;
    const eRows = [];
    mainList.forEach((p, idx) => {
      for (const r of p.entries) eRows.push([r.species_id, idx, r.number]);
    });
    const isSaveGroup = Boolean(SAVE_GROUPS[g]);
    const xArr = isSaveGroup ? [] : [...(horsSpeciesByGame.get(g) || [])].sort((a, b) => a - b);
    const next = { dx: cur.dx, e: eRows, x: xArr };
    if (cur.nr) next.nr = cur.nr;
    const outPath = join(dexOutDir, g + '.json');
    const json = JSON.stringify(next) + trailingNL(inPath, '');
    if (dryRun) {
      writeFileSync(outPath, json, 'utf8');
      changedDex++;
    } else if (writeIfChanged(outPath, json)) {
      changedDex++;
    }
  }

  for (const g of SEPARATE_HORS) {
    const fn = 'hors-' + g + '.json';
    const inPath = join(dexInDir, fn);
    const cur = JSON.parse(readFileSync(inPath, 'utf8'));
    const xArr = [...(horsSpeciesByGame.get(g) || [])].sort((a, b) => a - b);
    const next = { dx: [], e: [], x: xArr, game: cur.game || g };
    const outPath = join(dexOutDir, fn);
    const json = JSON.stringify(next) + trailingNL(inPath, '');
    if (dryRun) {
      writeFileSync(outPath, json, 'utf8');
      changedDex++;
    } else if (writeIfChanged(outPath, json)) {
      changedDex++;
    }
  }

  console.log(
    'Etape 5 (' + (dryRun ? 'dry-run' : 'ecriture') + ' -> ' + outDir + ') pokedata ' + lock.data_version + ' :\n' +
    '  dex/*.json : ' + syncedGames.size + ' jeux + 2 hors-dex synchronises (' + changedDex + ' modifies, frlgsw preserve)\n' +
    '  sp/*.json  : ' + changedSp + ' fiches modifiees, ' + formsWithHx + ' formes avec f.hx (dont ' + altFormsWithHx + ' formes alternatives)'
  );
}
