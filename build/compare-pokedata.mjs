#!/usr/bin/env node
// Contrôle en lecture seule : données de base du Pokédex (docs/data) comparées à pokedata.
// Usage : node build/compare-pokedata.mjs [--pokedata=/workspace/pokedata-ro] [--out=build/cache/ctrl-1]
// Ne modifie rien dans docs/ ni dans pokedata. Sans dépendance : Node >= 18.
// Compare, par forme et par jeu : existence des formes, types, stats de base, talents (dont caché), noms FR.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const PD = arg('pokedata', '/workspace/pokedata-ro');
const OUT = path.resolve(ROOT, arg('out', 'build/cache/ctrl-1'));
const DATA = path.join(ROOT, 'docs/data');
const PDD = path.join(PD, 'db/data');

// ---------- lecture ----------
function parseCsv(t) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  const h = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const csv = f => parseCsv(fs.readFileSync(path.join(PDD, f + '.csv'), 'utf8'));
const json = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

const upd = csv('update_log');
const dataVersion = upd[upd.length - 1].data_version;
const core = json('core.json'), ref = json('ref.json');
const GAMES = Object.fromEntries(core.games.map(g => [g.id, g]));
const pdGames = Object.fromEntries(csv('game').map(g => [g.id, g]));
const pdForms = csv('form'), pdFormById = Object.fromEntries(pdForms.map(f => [f.id, f]));
const pdSpecies = Object.fromEntries(csv('species').map(s => [s.id, s]));
const fg = csv('form_game'), fab = csv('form_ability'), tr = csv('translation');

const trFr = {}; // entity.field.id -> texte fr
for (const r of tr) if (r.language_id === 'fr' && !r.game_id && !r.version_id) trFr[r.entity_type + '.' + r.field + '.' + r.entity_id] = r.text;

const pdRow = new Map(); // form|game -> ligne
for (const r of fg) pdRow.set(r.form_id + '|' + r.game_id, r);
const pdAb = new Map(); // form|game -> {n:Set, h:Set}
for (const r of fab) {
  const k = r.form_id + '|' + r.game_id; let o = pdAb.get(k); if (!o) pdAb.set(k, o = { n: new Set(), h: new Set() });
  (r.slot === 'hidden' ? o.h : o.n).add(+r.ability_id);
}

// Pokédex : une entrée par forme (core.e) + détail par espèce (sp/{id}.json)
const E = core.e, spCache = {};
const sp = id => spCache[id] || (spCache[id] = json('sp/' + id + '.json'));
const pkKeys = new Set(E.map(p => p.k)), mg = core.mg;

// ---------- comptes ----------
const cats = {}; // id -> {kind,label,note,count,examples[],items[]}
function add(id, kind, label, item, note) {
  const c = cats[id] || (cats[id] = { id, kind, label, note: note || '', count: 0, examples: [], items: [] });
  c.count++; c.items.push(item); if (c.examples.length < 8) c.examples.push(item);
}
const pickGen = (list, gen, cur) => { const e = (list || []).find(x => x[0] >= gen); return e ? e[1] : cur; };
const NO_ABIL = { lgpe: 1, la: 1, za: 1, zadlc: 1 };
const STAT = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const fmtAb = o => '[' + [...o.n].sort((a, b) => a - b).map(x => ref.ab[x]?.[0] || x).join('/') + (o.h.size ? ' | caché ' + [...o.h].map(x => ref.ab[x]?.[0] || x).join('/') : '') + ']';

// ---------- 1. existence des formes ----------
const forms = { pokedex: E.length, pokedexGrouped: Object.keys(mg).length, pokedata: pdForms.length, common: 0 };
const pdOnlyNoteByCat = {
  'go-costume': ['conv-costumes-go', 'Costumes GO : hors de core.e, traités par costumes.json (convention)'],
  cosmetic: ['conv-cosmetic', 'Formes cosmétiques : regroupées par core.mg ou absentes du Pokédex (convention)'],
};
const feSpecies = new Set(E.filter(p => p.fe || /-male-mega$/.test(p.k)).map(p => p.id)); // le Pokédex porte le genre par le drapeau fe
const rowsOf = fid => Object.keys(GAMES).filter(g => pdRow.has(fid + '|' + g));
const sameData = (a, b, g) => { // mêmes types, stats et talents dans ce jeu
  const x = pdRow.get(a + '|' + g), y = pdRow.get(b + '|' + g); if (!x || !y) return false;
  const ax = pdAb.get(a + '|' + g), ay = pdAb.get(b + '|' + g);
  return [x.type1_id, x.type2_id, ...STAT.map(k => x[k])].join() === [y.type1_id, y.type2_id, ...STAT.map(k => y[k])].join() && (!ax && !ay || ax && ay && sameSet(ax.n, ay.n) && sameSet(ax.h, ay.h));
};
for (const f of pdForms) {
  const inPk = pkKeys.has(f.id), inMg = mg[f.id] !== undefined;
  const nm = f.id + ' (' + (trFr['species.name.' + f.species_id] || f.species_id) + (trFr['form.form_name.' + f.id] ? ' ' + trFr['form.form_name.' + f.id] : '') + ')';
  if (inPk) { forms.common++; continue; }
  if (inMg) { add('conv-mg', 'bruit', 'Formes cosmétiques regroupées sur la base (core.mg) côté Pokédex', f.id + ' → ' + mg[f.id]); continue; }
  if (f.category === 'go-costume') { add('conv-costumes-go', 'bruit', 'Costumes GO : hors de core.e, gérés à part (costumes.json)', f.id); continue; }
  if (f.category === 'gender' || /female-mega$/.test(f.id)) { if (feSpecies.has(+f.species_id)) { add('conv-genre', 'bruit', 'Forme femelle : le Pokédex porte le genre par le drapeau « fe » de la forme de base', nm); continue; } }
  if (f.id === '716-active') { add('cle-defaut-inversee', 'ecart', 'Clé de forme par défaut inversée : pokedata 716 = Mode Paisible (défaut), 716-active = Mode Déchaîné ; Pokédex 716 = Mode Déchaîné, 716-neutral = Mode Paisible', nm); continue; }
  const rows = rowsOf(f.id), baseId = f.base_form_id || String(f.species_id);
  if (!rows.length) { add('forme-pokedata-seule-sans-jeu', 'couverture', 'Forme pokedata sans aucune ligne forme×jeu (GO seulement ?) et absente du Pokédex', nm + ' [' + f.category + ']'); continue; }
  if (rows.every(g => sameData(f.id, baseId, g))) add('conv-variante-identique', 'bruit', 'Forme pokedata absente du Pokédex mais aux mêmes types, stats et talents que sa base dans chaque jeu (variante visuelle ou de situation)', nm + ' [' + f.category + ']');
  else add('forme-pokedata-seule-' + f.category, 'couverture', 'Forme pokedata absente du Pokédex, avec des données propres — catégorie « ' + f.category + ' »', nm);
}
for (const p of E) if (!pdFormById[p.k]) add('forme-pokedex-seule', 'ecart', 'Forme présente dans le Pokédex seulement (aucune forme pokedata sous cette clé)', p.k + ' (' + p.n + ')');

// ---------- 2. noms FR ----------
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
for (const p of E) {
  const f = pdFormById[p.k]; if (!f) continue;
  const spn = trFr['species.name.' + p.id];
  if (p.k === String(p.id)) { if (spn && spn !== p.n) add('nom-espece', 'ecart', 'Nom FR d’espèce différent', p.k + ' : Pokédex « ' + p.n + ' » / pokedata « ' + spn + ' »'); continue; }
  const fn = trFr['form.form_name.' + p.k];
  if (!fn) { add('conv-nom-forme-absent-pd', 'bruit', 'Libellé de forme : pokedata n’a pas de form_name fr pour cette forme (le Pokédex compose le nom complet)', p.k); continue; }
  if (!p.l || fn === p.l) continue;
  if (norm(fn) === norm(p.l)) add('conv-nom-forme-casse', 'bruit', 'Libellé FR de forme identique à la casse, la ponctuation ou aux accents près', p.k + ' : « ' + p.l + ' » / « ' + fn + ' »');
  else if (norm(fn).includes(norm(p.l)) || norm(p.l).includes(norm(fn))) add('conv-nom-forme-abrege', 'bruit', 'Libellé FR de forme abrégé d’un côté (« Forme X » / « X »)', p.k + ' : « ' + p.l + ' » / « ' + fn + ' »');
  else add('nom-forme', 'ecart', 'Libellé FR de forme différent (core.e.l vs form_name fr)', p.k + ' : Pokédex « ' + p.l + ' » / pokedata « ' + fn + ' »');
}
for (const [id, a] of Object.entries(ref.ab)) {
  const n = trFr['ability.name.' + id];
  if (n === undefined) add('talent-absent-pd', 'couverture', 'Talent du Pokédex absent de pokedata (id au-delà de ' + Math.max(...Object.keys(trFr).filter(k => k.startsWith('ability.name.')).map(k => +k.split('.')[2])) + ')', id + ' « ' + a[0] + ' »');
  else if (n !== a[0]) add('talent-nom', 'ecart', 'Nom FR de talent différent', id + ' : Pokédex « ' + a[0] + ' » / pokedata « ' + n + ' »');
}

// ---------- 3. par forme × jeu : types, stats, talents ----------
const gameIds = Object.keys(GAMES);
const sibGen = g => gameIds.filter(x => GAMES[x].g === GAMES[g].g && x !== g);
const groups = new Map(); // regroupe les mêmes écarts sur plusieurs jeux
function addGroup(id, kind, label, p, g, pk, pd) {
  const key = id + '|' + p.k + '|' + pk + '|' + pd;
  let o = groups.get(key);
  if (!o) { groups.set(key, o = { id, kind, label, p, games: [], pk, pd }); }
  o.games.push(g);
}
let pairs = 0, cmpTypes = 0, cmpStats = 0, cmpAb = 0;
for (const p of E) {
  const f = pdFormById[p.k]; if (!f) continue;
  const pf = sp(p.id).f?.[p.k]; if (!pf) { add('forme-sans-detail', 'ecart', 'Forme de core.e sans détail dans sp/', p.k); continue; }
  for (const g of gameIds) {
    const row = pdRow.get(p.k + '|' + g), gen = GAMES[g].g;
    if (!row) continue; // pas de données pokedata pour ce couple
    pairs++;
    const pt = pickGen(pf.pt, gen, pf.t), ptd = [row.type1_id, row.type2_id].filter(Boolean);
    cmpTypes++;
    if (pt.join() !== ptd.join()) addGroup('types', 'ecart', 'Types différents', p, g, pt.join('/'), ptd.join('/'));
    const ps = pickGen(pf.ps, gen, pf.s), psd = STAT.map(k => +row[k]);
    cmpStats++;
    if (ps.join() !== psd.join()) {
      const alt = sibGen(g).find(x => { const r2 = pdRow.get(p.k + '|' + x); return r2 && STAT.map(k => +r2[k]).join() === ps.join(); });
      addGroup(alt ? 'stats-granularite' : 'stats', 'ecart', alt ? 'Stats : pokedata a une valeur propre au jeu, le Pokédex affiche celle d’un autre jeu de la même génération (il ne sait pas faire du par-jeu à l’intérieur d’une génération)' : 'Stats de base différentes', p, g, ps.join('/'), psd.join('/'));
    }
    if (gen >= 3 && !NO_ABIL[g]) {
      let list = pickGen(pf.pa, gen, pf.a); if (gen < 5) list = list.filter(a => !a[1]);
      list = list.filter(a => ((ref.ab[a[0]] || [])[2] || 1) <= gen);
      const A = { n: new Set(list.filter(a => !a[1]).map(a => a[0])), h: new Set(list.filter(a => a[1]).map(a => a[0])) };
      const B = pdAb.get(p.k + '|' + g) || { n: new Set(), h: new Set() };
      cmpAb++;
      if (!sameSet(A.n, B.n) || !sameSet(A.h, B.h)) addGroup('talents', 'ecart', 'Talents différents', p, g, fmtAb(A), fmtAb(B));
    }
  }
}
for (const o of groups.values()) add(o.id, o.kind, o.label, o.p.k + ' ' + o.p.n + ' @' + o.games.join(',') + ' : Pokédex ' + o.pk + ' / pokedata ' + o.pd);

// ---------- 4. présence : le Pokédex place la forme dans un jeu (core.e.gb) ----------
// pokedata a des lignes de données pour presque toute l'espèce dans chaque jeu (tables de données du jeu) ; seul le sens Pokédex → pokedata est comparable.
const GI = Object.fromEntries(core.games.map((g, i) => [g.id, i]));
const rowOnly = {};
for (const g of gameIds) {
  for (const p of E) {
    const inPk = Math.floor(p.gb / 2 ** GI[g]) % 2 === 1, has = pdRow.has(p.k + '|' + g);
    if (has && !inPk) rowOnly[g] = (rowOnly[g] || 0) + 1;
    if (!inPk || has) continue;
    const f = pdFormById[p.k]; const baseId = f ? (f.base_form_id || String(f.species_id)) : null;
    if (f && (f.category === 'cosmetic' || f.category === 'battle-only') && pdRow.has(baseId + '|' + g))
      add('conv-forme-de-combat-suit-la-base', 'bruit', 'Forme de combat ou cosmétique « présente » au Pokédex mais sans ligne propre dans pokedata : elle suit la base (convention pokedata documentée)', p.k + ' @' + g);
    else if (f && f.category === 'default' && pdForms.some(x => +x.species_id === p.id && x.id !== p.k && ['regional', 'alternate'].includes(x.category) && pdRow.has(x.id + '|' + g)))
      add('presence-base-remplacee-par-autre-forme', 'ecart', 'Le Pokédex marque la forme de base comme présente dans le jeu ; pokedata n’a que d’autres formes de l’espèce (régionale ou propre au jeu), pas la base', p.k + ' ' + p.n + ' @' + g);
    else add('presence-pokedex-sans-donnees-pokedata', 'ecart', 'Le Pokédex marque la forme présente dans le jeu ; pokedata n’a aucune donnée pour elle dans ce jeu', p.k + ' ' + p.n + ' @' + g);
  }
}
for (const [g, n] of Object.entries(rowOnly)) add('perimetre-pokedata-plus-large', 'perimetre', 'Lignes forme×jeu de pokedata sans présence correspondante dans le Pokédex (pokedata liste les tables de données du jeu, le Pokédex la présence / le dex) : à traiter au lot « présence en jeu »', g + ' : ' + n);

// ---------- sorties ----------
const sizes = { speciesPokedex: new Set(E.map(p => p.id)).size, speciesPokedata: Object.keys(pdSpecies).length };
const kinds = { bruit: 0, couverture: 0, ecart: 0, perimetre: 0 };
const order = { ecart: 0, couverture: 1, bruit: 2, perimetre: 3 };
for (const c of Object.values(cats)) kinds[c.kind] += c.kind === 'perimetre' ? 0 : c.count;
fs.mkdirSync(OUT, { recursive: true });
const sorted = Object.values(cats).sort((a, b) => order[a.kind] - order[b.kind] || b.count - a.count);
const meta = { pokedata_data_version: dataVersion, pokedata_schema: upd[upd.length - 1].schema_version, pokedata_commit: upd[upd.length - 1].git_commit, compare: { ...sizes, formes: forms, paires_forme_jeu_comparees: pairs, comparaisons: { types: cmpTypes, stats: cmpStats, talents: cmpAb }, lignes_perimetre_pokedata_en_plus: rowOnly, totaux: kinds } };
fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify({ ...meta, categories: sorted.map(c => ({ id: c.id, kind: c.kind, label: c.label, count: c.count, items: c.items })) }, null, 1) + '\n');
const T = { ecart: 'Écarts à examiner (données)', couverture: 'Écarts de couverture (une forme ou un talent existe d’un seul côté)', bruit: 'Bruit de convention (non compté comme erreur)', perimetre: 'Périmètre différent (hors lot 1)' };
const L = [];
L.push('# Contrôle Pokédex ↔ pokedata — lot 1 (données de base)', '');
L.push('Rapport généré par `node build/compare-pokedata.mjs` (lecture seule).', '');
L.push('- Version de pokedata comparée : **' + dataVersion + '** (schéma ' + meta.pokedata_schema + ', CSV de db/data de la copie en lecture seule)');
L.push('- Espèces : Pokédex ' + sizes.speciesPokedex + ' / pokedata ' + sizes.speciesPokedata);
L.push('- Formes : Pokédex ' + forms.pokedex + ' entrées (+ ' + forms.pokedexGrouped + ' cosmétiques regroupées par core.mg) / pokedata ' + forms.pokedata + ' ; clés communes : ' + forms.common);
L.push('- Paires (forme, jeu) comparées : ' + pairs + ' (types ' + cmpTypes + ', stats ' + cmpStats + ', talents ' + cmpAb + ')');
L.push('- Lignes : ' + kinds.ecart + ' écarts de données, ' + kinds.couverture + ' de couverture, ' + kinds.bruit + ' de bruit de convention', '');
for (const kind of ['ecart', 'couverture', 'bruit', 'perimetre']) {
  const cs = sorted.filter(c => c.kind === kind); if (!cs.length) continue;
  L.push('## ' + T[kind], '', '| Catégorie | Nb | Exemples |', '|---|---|---|');
  for (const c of cs) L.push('| ' + c.label + ' (`' + c.id + '`) | ' + c.count + ' | ' + c.items.slice(0, kind === 'ecart' ? 30 : 3).map(x => x.replace(/\|/g, '/')).join(' ; ') + ' |');
  L.push('');
}
const man = path.join(OUT, 'analyse.md');
if (fs.existsSync(man)) L.push(fs.readFileSync(man, 'utf8'));
fs.writeFileSync(path.join(OUT, 'rapport.md'), L.join('\n') + '\n');
console.log('pokedata', dataVersion, '| paires', pairs, '|', JSON.stringify(kinds));
for (const c of sorted) console.log(c.kind.padEnd(10) + String(c.count).padStart(5), c.id);
