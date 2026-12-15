// v60.45 : présence dans Légendes Z-A / Méga-Dimension, issue du contrôle Pokédex ↔ pokedata, lot 2 (build/cache/ctrl-2 sur la branche apercu-ctrl-2 ; sources : build/cache/v60-45/sources.md).
// Lancé par apply-v34.mjs à la place de fix-v60-44.mjs. Idempotent : node build/fix-v60-45.mjs
// - Lance d’abord build/fix-v60-44.mjs (qui lance fix-v60-43.mjs) : les versions précédentes restent appliquées lors d’une reconstruction.
// - 1. Floette Fleur Éternelle (670-eternal) : xy et usum retirés de f.av (la forme y figurait dans les données mais n’y était pas obtenable) ; Z-A et Méga-Dimension ajoutés (cadeau après l’histoire).
// - 2. 11 formes ajoutées à Z-A Méga-Dimension (zadlc) seulement : Motisma Chaleur / Lavage / Froid / Hélice / Tonte, Salarsen Forme Grave, Tapatoès Plumage Bleu / Jaune / Blanc,
//      Nigirigon Forme Affalée / Raide. Leur espèce n’existe que dans le Pokédex de la Méga-Dimension (479, 849, 931, 978) : comme leur forme de base, elles n’ont pas « za ».
//      L’ordre des jeux de f.av suit celui de core.games (zadlc avant les autres), comme la forme de base.
// - core.e.gb est réaligné sur f.av. Les lieux f.pl / rencontres f.en / apprentissages f.lm ne sont pas touchés.
// - Index dérivé : loc-index.json (présence) régénéré avec les fonctions de fix-v60-39.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildLocIndex, readLocSources, locIndexToJSON } from './fix-v60-39.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.join(HERE, '..');
const P = f => path.join(ROOT, f);
const read = f => fs.readFileSync(P(f), 'utf8');
let changed = [];
const writeIfChanged = (f, s) => { if (read(f) !== s) { fs.writeFileSync(P(f), s); changed.push(f); } };

// v60.44 (et v60.43) conservées
execFileSync('node', [path.join(HERE, 'fix-v60-44.mjs')], { cwd: ROOT, stdio: 'inherit' });

const core = JSON.parse(read('docs/data/core.json'));
const GIDS = core.games.map(g => g.id);
const gbOf = av => GIDS.reduce((m, g, i) => m + (av.includes(g) ? 2 ** i : 0), 0);
const sps = {};
const sp = id => sps[id] || (sps[id] = JSON.parse(read('docs/data/sp/' + id + '.json')));
const byGames = av => GIDS.filter(g => av.includes(g)); // ordre de core.games
const setAv = (id, key, f) => {
  const form = sp(id).f[key];
  if (!form || !Array.isArray(form.av)) throw new Error('v60.45 : ' + key + ' sans f.av');
  const neu = byGames(f(form.av));
  if (neu.length === form.av.length && neu.every(g => form.av.includes(g)) && form.av.every(g => neu.includes(g))) return; // déjà à jour (ordre inclus : on ne réécrit pas)
  form.av = neu;
};

// 1. Floette Fleur Éternelle
setAv(670, '670-eternal', av => [...av.filter(g => g !== 'xy' && g !== 'usum'), 'za', 'zadlc']);

// 2. 11 formes de Méga-Dimension
const DLC = { 479: ['479-heat', '479-wash', '479-frost', '479-fan', '479-mow'], 849: ['849-low-key'], 931: ['931-blue-plumage', '931-yellow-plumage', '931-white-plumage'], 978: ['978-droopy', '978-stretchy'] };
for (const [id, keys] of Object.entries(DLC)) for (const k of keys) setAv(+id, k, av => [...av, 'zadlc']);

// présence : f.av -> core.e.gb
for (const [id, s] of Object.entries(sps)) {
  for (const [k, f] of Object.entries(s.f)) {
    const e = core.e.find(x => x.k === k);
    if (!e) continue;
    if (Array.isArray(f.av) && e.gb !== gbOf(f.av)) e.gb = gbOf(f.av);
  }
  writeIfChanged('docs/data/sp/' + id + '.json', JSON.stringify(s));
}
writeIfChanged('docs/data/core.json', JSON.stringify(core));

// index dérivé
writeIfChanged('docs/data/loc-index.json', locIndexToJSON(buildLocIndex(readLocSources())));

console.log(changed.length ? 'v60.45 : corrections appliquées (' + changed.join(', ') + ')' : 'v60.45 : déjà à jour');
