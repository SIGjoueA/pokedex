// Phase B-lite — Etape 5 : Pokedex regionaux, presence par jeu (f.av, core.gb/fe.gb) et « hors dex » par forme depuis pokedata.
// Synchronise :
//   - docs/data/dex/{g}.json (e, x) pour les 27 jeux couverts par pokedata + hors-sv.json / hors-sw.json (x)
//   - docs/data/sp/*.json : sp.gm (numeros regionaux + iles Alola), f.av par forme, f.hx par forme, sp.hx (union des formes)
//   - docs/data/core.json : e[].gb et e[].fe.gb synchronises sur f.av
// Preserve strictement frlgsw (absent de pokedata), swisle.nr, et les categories volontairement hors regle pokedata
// (Gigamax/Infinimax §22, variantes de combat bo incl. Morpheo/Ceriflor §16, types de Silvallie §16).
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
// Regle Pokedex : transfert seul, echange exclusif de version seul, inobtenable ou stockable seul ne comptent pas comme present.
const NON_PRESENT = new Set(['transfer', 'trade-version-exclusive', 'unobtainable', 'storable-only']);

const isObtainable = (stSet) => Boolean(stSet && [...stSet].some((s) => !NON_PRESENT.has(s)));

// Xerneas : mapping croise (appli 716 = Mode Dechaine <-> pokedata 716-active qui n'a availability qu'en SWSH §16).
// Les deux formes appli 716 et 716-neutral lisent la disponibilite espece de pokedata 716.
const avIdFor = (k) => (k === '716' || k === '716-neutral' ? '716' : toPokedataId(k));

// Formes que pokedata ne suit volontairement pas dans availability (conventions docs/plan.md §16 / §22) :
// on conserve leur f.av actuel pour eviter toute regression.
const isPreservedForm = (e) => Boolean(e.c === 'gmax' || e.bo || (e.id === 773 && e.c));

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
  const coreInPath = join(DATA_DIR, 'core.json');
  const core = JSON.parse(readFileSync(coreInPath, 'utf8'));
  const GAME_IDS = core.games.map((g) => g.id);
  const GEN4_MASK = core.games.reduce((m, g, i) => m + (g.g >= 4 ? 2 ** i : 0), 0);
  const coreByKey = new Map(core.e.map((e) => [e.k, e]));
  const coreBySpecies = new Map();
  for (const e of core.e) {
    if (!coreBySpecies.has(e.id)) coreBySpecies.set(e.id, []);
    coreBySpecies.get(e.id).push(e);
  }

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
  const addAv = (fid, g, status) => {
    if (!avMap.has(fid)) avMap.set(fid, new Map());
    const gm = avMap.get(fid);
    if (!gm.has(g)) gm.set(g, new Set());
    gm.get(g).add(status);
  };
  for (const r of db.prepare('SELECT a.form_id, v.game_id, a.status FROM availability a JOIN version v ON v.id = a.version_id').all()) {
    addAv(r.form_id, r.game_id, r.status);
  }

  // Fusionner les sous-formes pokedata non modelisees separement dans l'appli vers la forme appli qui les represente :
  // - formes cosmetiques (ex. 664-meadow, 665-meadow, 665-marine) -> base_form_id (664, 665)
  // - variantes alternate dont l'id prefixe une forme non-base de l'appli (ex. 718-10-power-construct -> 718-10)
  const mappedPdIds = new Set(core.e.map((e) => toPokedataId(e.k)));
  const nonBaseMapped = core.e.filter((e) => e.c).map((e) => toPokedataId(e.k));
  for (const pf of db.prepare('SELECT id, species_id, category, base_form_id FROM form').all()) {
    if (mappedPdIds.has(pf.id)) continue;
    let target = null;
    if (pf.category === 'cosmetic' && pf.base_form_id && mappedPdIds.has(pf.base_form_id)) {
      target = pf.base_form_id;
    } else if (pf.category === 'alternate') {
      target = nonBaseMapped.find((mk) => pf.id.startsWith(mk + '-')) || null;
    }
    if (!target) continue;
    const gm = avMap.get(pf.id);
    if (!gm) continue;
    for (const [g, stSet] of gm) {
      for (const s of stSet) addAv(target, g, s);
    }
  }

  // 3. Mise a jour docs/data/sp/*.json (sp.gm, f.av, f.hx par forme, sp.hx union) et core.json (gb, fe.gb)
  const spInDir = join(DATA_DIR, 'sp');
  const spOutDir = join(outDir, 'sp');
  mkdirSync(spOutDir, { recursive: true });
  const spFiles = readdirSync(spInDir).filter((f) => f.endsWith('.json')).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

  const horsSpeciesByGame = new Map(); // game_id -> Set(species_id)
  const avSetByKey = new Map();        // core.e key -> Set(game_id)
  let changedSp = 0;
  let changedAvForms = 0;
  let preservedForms = 0;
  let formsWithHx = 0;
  let altFormsWithHx = 0;

  for (const fn of spFiles) {
    const inPath = join(spInDir, fn);
    const sp = JSON.parse(readFileSync(inPath, 'utf8'));
    const id = sp.id;
    const entries = coreBySpecies.get(id) || [];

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

    // 3b. Presence f.av par forme (pokedata availability ; frlgsw et formes §16/§22/bo preserves)
    // Passe 1 : calcul brut par forme (hors propagation Mega -> base)
    const computedAv = new Map(); // key -> Set(game_id)
    // Savoir si au moins une forme non-mega de l'espece est obtenable dans un jeu g
    const anyObtainableInGame = new Set();
    for (const [k] of Object.entries(sp.f || {})) {
      const e = coreByKey.get(k);
      if (!e || e.c === 'mega' || e.c === 'primal') continue;
      const gm = avMap.get(avIdFor(k));
      if (!gm) continue;
      for (const [g, st] of gm) {
        if (syncedGames.has(g) && isObtainable(st)) anyObtainableInGame.add(g);
      }
    }

    for (const [k, f] of Object.entries(sp.f || {})) {
      const e = coreByKey.get(k);
      const curAv = f.av || [];
      const avSet = new Set();

      // Toujours preserver les jeux non couverts par pokedata (frlgsw)
      for (const g of curAv) if (!syncedGames.has(g)) avSet.add(g);

      if (!e || isPreservedForm(e)) {
        // Conventions pokedata (§16 Silvallie/Morpheo/Ceriflor, §22 Gigamax/Infinimax, variantes bo) : conserver f.av
        for (const g of curAv) if (syncedGames.has(g)) avSet.add(g);
        if (e && isPreservedForm(e)) preservedForms++;
      } else if (e.c === 'mega') {
        const gm = avMap.get(avIdFor(k));
        if (gm) {
          for (const [g, st] of gm) {
            if (!syncedGames.has(g) || !isObtainable(st)) continue;
            // En Z-A, les 22 Megas d'especes exclusives a Mega-Dimension ne sont pas presentes dans Z-A de base
            if (g === 'za' && !regDex.get('za')?.has(id)) continue;
            avSet.add(g);
          }
        }
      } else {
        const gm = avMap.get(avIdFor(k));
        const isBase = k === String(id);
        for (const g of syncedGames) {
          if (!regDex.get(g)?.has(id)) continue;
          if (gm && isObtainable(gm.get(g))) {
            avSet.add(g);
          } else if (isBase && !anyObtainableInGame.has(g)) {
            // Espece dans le dex regional de g mais uniquement par echange/transfert (versions solo : y, c, e, pt, gs, b2w2, frlg)
            avSet.add(g);
          }
        }
      }

      computedAv.set(k, avSet);
    }

    // Passe 2 : la forme de base suit ses Megas dans les jeux ou la Mega existe (logique build-data.mjs)
    for (const e of entries) {
      if (e.c !== 'mega') continue;
      const mSet = computedAv.get(e.k);
      const bSet = computedAv.get(String(id));
      if (!mSet || !bSet) continue;
      for (const g of mSet) {
        if (syncedGames.has(g)) bSet.add(g);
      }
    }

    // Ecrire f.av trie selon GAME_IDS
    for (const [k, f] of Object.entries(sp.f || {})) {
      const avSet = computedAv.get(k) || new Set();
      const prevAv = f.av || [];
      const nextAv = GAME_IDS.filter((g) => avSet.has(g));
      if (JSON.stringify(prevAv) !== JSON.stringify(nextAv)) changedAvForms++;
      const e = coreByKey.get(k);
      if (nextAv.length || (e && e.c)) f.av = nextAv;
      else f.av = [];
      avSetByKey.set(k, avSet);
    }

    // 3c. f.hx par forme (pokedata availability hors dex regional de la sauvegarde, hors f.av ; frlgsw preserve)
    const unionHx = new Set();
    const hadFrlgsw = (sp.hx || []).includes('frlgsw');
    for (const [k, f] of Object.entries(sp.f || {})) {
      const gm = avMap.get(avIdFor(k));
      const fAv = f.av || [];
      const hxSet = new Set();

      if ((f.hx || []).includes('frlgsw') || (k === String(id) && hadFrlgsw && !fAv.includes('frlgsw'))) {
        hxSet.add('frlgsw');
      }

      if (gm) {
        for (const [g, st] of gm) {
          if (!syncedGames.has(g)) continue;
          if ([...st].every((s) => s === 'unobtainable')) continue;
          const baseG = SAVE_BASE[g] || g;
          const grp = SAVE_GROUPS[g] || [g];
          if (grp.some((sg) => regDex.get(sg)?.has(id))) continue;
          if (!horsSpeciesByGame.has(baseG)) horsSpeciesByGame.set(baseG, new Set());
          horsSpeciesByGame.get(baseG).add(id);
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

  // 4. Mise a jour docs/data/core.json (e[].gb et e[].fe.gb)
  let changedCoreEntries = 0;
  let changedFeEntries = 0;
  for (const e of core.e) {
    const avSet = avSetByKey.get(e.k);
    if (!avSet) continue;
    const nextGb = GAME_IDS.reduce((m, g, i) => m + (avSet.has(g) ? 2 ** i : 0), 0);
    if (e.gb !== nextGb) {
      e.gb = nextGb;
      changedCoreEntries++;
    }
    if (e.fe) {
      const nextFeGb = nextGb & GEN4_MASK;
      if (e.fe.gb !== nextFeGb) {
        e.fe.gb = nextFeGb;
        changedFeEntries++;
      }
    }
  }
  const coreOutPath = join(outDir, 'core.json');
  const coreJson = JSON.stringify(core) + trailingNL(coreInPath, '');
  let changedCore = false;
  if (dryRun) {
    writeFileSync(coreOutPath, coreJson, 'utf8');
    changedCore = true;
  } else {
    changedCore = writeIfChanged(coreOutPath, coreJson);
  }

  // 5. Mise a jour docs/data/dex/*.json (27 jeux + hors-sv.json + hors-sw.json ; frlgsw preserve)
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
    '  sp/*.json  : ' + changedSp + ' fiches modifiees, ' + changedAvForms + ' formes avec f.av modifie (' + preservedForms + ' formes §16/§22/bo conservees), ' + formsWithHx + ' formes avec f.hx (dont ' + altFormsWithHx + ' formes alternatives)\n' +
    '  core.json  : ' + (changedCore ? 'modifie' : 'inchange') + ' (' + changedCoreEntries + ' gb, ' + changedFeEntries + ' fe.gb mis a jour)'
  );
}
