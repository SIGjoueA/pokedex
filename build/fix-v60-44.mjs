// v60.44 : corrections simples issues du contrôle Pokédex ↔ pokedata, lot 1 (build/cache/ctrl-1 sur la branche apercu-ctrl-1 ; sources : build/cache/v60-44/sources.md).
// Lancé par apply-v34.mjs à la place de fix-v60-43.mjs. Idempotent : node build/fix-v60-44.mjs
// - Lance d’abord build/fix-v60-43.mjs (Évoli 133 hors du classement des Combats Max) : la v60.43 reste appliquée lors d’une reconstruction.
// - 1. Hexagel 615, générations V-VI : Attaque 50, Défense 30 (f.ps, seuil 6).
// - 2. Smogo 109 / Smogogo 110, générations V à VII : pas de talent caché (Puanteur). f.pa est découpé : [[4, ancien], [7, sans caché]],
//      pour que les générations III-IV gardent exactement leur liste enregistrée.
// - 3. Deoxys forme normale 386 : Émeraude retiré de f.av (seule la Forme Vitesse y existe).
// - 4. 16 formes de base : Légendes Arceus retiré de f.av (seule leur forme de Hisui y existe).
//      core.e.gb est réaligné sur f.av. Les lieux f.pl / rencontres f.en ne sont pas touchés (lieux de Bargantua Motif Blanc rangés sur la base).
// - 5-6. Noms FR des talents : 35 « Luminescence », 312 « Lévitaboost », 313 « Crinière de Feu », 314 « Aura Protectrice » (ref.ab).
// - Index dérivés : learn-index.json (talents, noms de talents) et loc-index.json (présence) régénérés avec les fonctions de fix-v60-37 / fix-v60-39,
//      car ces deux scripts sont lancés avant celui-ci dans apply-v34.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildLearnIndex, readLearnSources, learnIndexToJSON } from './fix-v60-37.mjs';
import { buildLocIndex, readLocSources, locIndexToJSON } from './fix-v60-39.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.join(HERE, '..');
const P = f => path.join(ROOT, f);
const read = f => fs.readFileSync(P(f), 'utf8');
let changed = [];
const writeIfChanged = (f, s) => { if (read(f) !== s) { fs.writeFileSync(P(f), s); changed.push(f); } };

// v60.43 conservée
execFileSync('node', [path.join(HERE, 'fix-v60-43.mjs')], { cwd: ROOT, stdio: 'inherit' });

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sps = {};
const sp = id => sps[id] || (sps[id] = JSON.parse(read('docs/data/sp/' + id + '.json')));

// 1. Hexagel
{ const f = sp(615).f['615'];
  const old = [[6, [70, 30, 50, 95, 135, 105]]], neu = [[6, [70, 50, 30, 95, 135, 105]]];
  if (eq(f.ps, old)) f.ps = neu;
  else if (!eq(f.ps, neu)) throw new Error('v60.44 : Hexagel f.ps inattendu ' + JSON.stringify(f.ps));
}

// 2. Smogo / Smogogo
for (const id of [109, 110]) {
  const f = sp(id).f[String(id)];
  const old = [[7, [[26, 0], [1, 1]]]], neu = [[4, [[26, 0], [1, 1]]], [7, [[26, 0]]]];
  if (eq(f.pa, old)) f.pa = neu;
  else if (!eq(f.pa, neu)) throw new Error('v60.44 : ' + id + ' f.pa inattendu ' + JSON.stringify(f.pa));
}

// 3-4. présence
const core = JSON.parse(read('docs/data/core.json'));
const GIDS = core.games.map(g => g.id);
const gbOf = av => GIDS.reduce((m, g, i) => m + (av.includes(g) ? 2 ** i : 0), 0);
const LA16 = [58, 59, 100, 101, 157, 211, 503, 549, 550, 570, 571, 628, 705, 706, 713, 724];
const HISUI = { 550: '550-white-striped' };
const drop = (id, g) => {
  const f = sp(id).f[String(id)];
  if (!Array.isArray(f.av)) throw new Error('v60.44 : ' + id + ' sans f.av');
  f.av = f.av.filter(x => x !== g);
  const e = core.e.find(x => x.k === String(id));
  e.gb = gbOf(f.av);
};
drop(386, 'e');
for (const id of LA16) {
  const hk = HISUI[id] || id + '-hisui';
  const hf = sp(id).f[hk];
  if (!hf || !(hf.av || []).includes('la')) throw new Error('v60.44 : forme de Hisui ' + hk + ' absente de Légendes Arceus');
  drop(id, 'la');
}
for (const [id, s] of Object.entries(sps)) writeIfChanged('docs/data/sp/' + id + '.json', JSON.stringify(s));
writeIfChanged('docs/data/core.json', JSON.stringify(core));

// 5-6. noms de talents
{ const ref = JSON.parse(read('docs/data/ref.json'));
  const names = { 35: ['Lumiattirance', 'Luminescence'], 312: ['eelevate', 'Lévitaboost'], 313: ['fire-mane', 'Crinière de Feu'], 314: ['aura-guard', 'Aura Protectrice'] };
  for (const [id, [old, neu]] of Object.entries(names)) {
    const a = ref.ab[id];
    if (!a) throw new Error('v60.44 : talent ' + id + ' absent');
    if (a[0] === old) a[0] = neu;
    else if (a[0] !== neu) throw new Error('v60.44 : talent ' + id + ' nom inattendu ' + a[0]);
  }
  writeIfChanged('docs/data/ref.json', JSON.stringify(ref));
}

// index dérivés
writeIfChanged('docs/data/learn-index.json', learnIndexToJSON(buildLearnIndex(readLearnSources())));
writeIfChanged('docs/data/loc-index.json', locIndexToJSON(buildLocIndex(readLocSources())));

console.log(changed.length ? 'v60.44 : corrections appliquées (' + changed.join(', ') + ')' : 'v60.44 : déjà à jour');
