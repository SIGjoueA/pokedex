#!/usr/bin/env node
// Contrôle lot 2, en lecture seule : présence en jeu et Pokédex régionaux, Pokédex (docs/data) comparé à pokedata.
// Usage : node build/compare-pokedata-2.mjs [--pokedata=/workspace/pokedata-ro] [--out=build/cache/ctrl-2]
// Ne modifie rien dans docs/ ni dans pokedata. Sans dépendance : Node >= 18.
// Sens des données : Pokédex = présence réelle (dex régional par jeu, core.e.gb, « Hors dex » x / hors-*.json / sp.hx) ;
// pokedata = tables de données du jeu (form_game) + availability (statut par version) + pokedex_entry.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const PD = arg('pokedata', '/workspace/pokedata-ro');
const OUT = path.resolve(ROOT, arg('out', 'build/cache/ctrl-2'));
const DATA = path.join(ROOT, 'docs/data'), PDD = path.join(PD, 'db/data');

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

const upd = csv('update_log'), dataVersion = upd[upd.length - 1].data_version;
const core = json('core.json'), GAMES = core.games, GID = GAMES.map(g => g.id), GI = Object.fromEntries(GID.map((g, i) => [g, i]));
const spCache = {}; const sp = id => spCache[id] || (spCache[id] = json('sp/' + id + '.json'));
const dex = Object.fromEntries(GID.map(g => [g, json('dex/' + g + '.json')]));
const hors = { sv: new Set(json('dex/hors-sv.json').x), sw: new Set(json('dex/hors-sw.json').x) };

const verGame = Object.fromEntries(csv('version').map(v => [v.id, v.game_id]));
const pdForms = csv('form'), pdForm = Object.fromEntries(pdForms.map(f => [f.id, f]));
const pdDexes = csv('pokedex'), pdEntries = csv('pokedex_entry'), avail = csv('availability');
const pdSpeciesName = {}; for (const r of csv('translation')) if (r.entity_type === 'species' && r.field === 'name' && r.language_id === 'fr' && !r.game_id) pdSpeciesName[r.entity_id] = r.text;
const nm = sid => (pdSpeciesName[sid] || '?') + ' #' + sid;

// ---------- catégories ----------
const cats = {};
function add(id, kind, label, item) {
  const c = cats[id] || (cats[id] = { id, kind, label, count: 0, items: [] });
  c.count++; c.items.push(item);
}
const SAVE = g => core.games.find(x => x.id === g)?.base || g; // même sauvegarde : jeu de base + extensions
const GROUP = { sw: 'sw', swisle: 'sw', swcrown: 'sw', sv: 'sv', svmask: 'sv', svdisk: 'sv', za: 'za', zadlc: 'za' };

// ---------- A. Pokédex régionaux : appartenance et numéros ----------
const pdexOf = {}; // jeu -> { sousDexIndex: pokedexId }
const DEX_ALIAS = { frlgsw: 'frlg' }; // pokedata n'a pas de Pokédex propre à la version Switch
const islandNames = { 'Mele-Mele': 'melemele', Akala: 'akala', 'Ula-Ula': 'ulaula', Poni: 'poni' };
for (const g of GID) {
  const own = pdDexes.filter(d => d.game_id === (DEX_ALIAS[g] || g)).sort((a, b) => +a.sort_order - +b.sort_order);
  if (g === 'xy') pdexOf[g] = { main: ['xy-kalos-central', 'xy-kalos-coastal', 'xy-kalos-mountain'] };
  else {
    const mainId = own.find(d => d.id.endsWith('-alola') || own.length === 1)?.id || own[0]?.id;
    pdexOf[g] = { main: [mainId] };
    if (g === 'sm' || g === 'usum') pdexOf[g].islands = (core.games.find(x => x.id === g).info || []).map(n => g + '-' + islandNames[n.replace(/ (original|mis à jour)$/, '')]);
  }
}
const entry = {}; // pokedexId -> Map(species -> number)
for (const r of pdEntries) (entry[r.pokedex_id] || (entry[r.pokedex_id] = new Map())).set(+r.species_id, +r.number);
let nDexSp = 0, nDexNum = 0;
for (const g of GID) {
  const d = dex[g], ids = pdexOf[g].main;
  // numéros du Pokédex : e = [espèce, (sous-dex, n)...]
  for (let di = 0; di < ids.length; di++) {
    const pdm = entry[ids[di]] || new Map(), pkm = new Map();
    for (const r of d.e) for (let i = 1; i < r.length; i += 2) if (r[i] === (ids.length > 1 ? di : r[i])) { if (ids.length > 1 ? r[i] === di : true) pkm.set(r[0], r[i + 1]); }
    const alias = DEX_ALIAS[g] ? ' (comparé à ' + ids[di] + ', pokedata n’a pas de Pokédex propre à la version Switch)' : '';
    for (const [s, n] of pkm) { nDexSp++; if (!pdm.has(s)) add('dex-espece-pokedex-seule' + (alias ? '-frlgsw' : ''), alias ? 'perimetre' : 'ecart', 'Espèce dans le Pokédex régional du Pokédex mais pas dans celui de pokedata', g + '/' + ids[di] + ' ' + nm(s) + ' n°' + n); else { nDexNum++; if (pdm.get(s) !== n) add('dex-numero', 'ecart', 'Numéro régional différent', g + '/' + ids[di] + ' ' + nm(s) + ' : Pokédex ' + n + ' / pokedata ' + pdm.get(s)); } }
    for (const [s, n] of pdm) if (!pkm.has(s)) add('dex-espece-pokedata-seule' + (alias ? '-frlgsw' : ''), alias ? 'perimetre' : 'ecart', 'Espèce dans le Pokédex régional de pokedata mais pas dans celui du Pokédex', g + '/' + ids[di] + ' ' + nm(s) + ' n°' + n + alias);
  }
  // îles de Alola
  if (pdexOf[g].islands) {
    const ids2 = pdexOf[g].islands;
    ids2.forEach((pid, di) => {
      const pdm = entry[pid] || new Map(), pkm = new Map();
      for (let s = 1; s <= 1025; s++) { const a = sp(s).gm?.[g + '*']; if (a) for (let i = 0; i < a.length; i += 2) if (a[i] === di) pkm.set(s, a[i + 1]); }
      for (const [s, n] of pkm) { if (!pdm.has(s)) add('dex-ile-pokedex-seule', 'ecart', 'Espèce dans un Pokédex d’île du Pokédex mais pas dans pokedata', pid + ' ' + nm(s) + ' n°' + n); else if (pdm.get(s) !== n) add('dex-ile-numero', 'ecart', 'Numéro de Pokédex d’île différent', pid + ' ' + nm(s) + ' : Pokédex ' + n + ' / pokedata ' + pdm.get(s)); else nDexNum++; }
      for (const [s, n] of pdm) if (!pkm.has(s)) add('dex-ile-pokedata-seule', 'ecart', 'Espèce dans un Pokédex d’île de pokedata mais pas du Pokédex', pid + ' ' + nm(s) + ' n°' + n);
    });
  }
  // Pokédex de pokedata sans équivalent
}
const usedDexIds = new Set(Object.values(pdexOf).flatMap(o => [...o.main, ...(o.islands || [])]));
for (const d of pdDexes) if (!usedDexIds.has(d.id)) add('dex-pokedata-non-compare', 'perimetre', 'Pokédex de pokedata non rattaché à un jeu du Pokédex', d.id);

// ---------- B. présence : disponibilité (availability) ----------
const AV = new Map(); // forme|jeu -> { dex, obt, st:Set }
for (const r of avail) {
  const g = verGame[r.version_id]; if (!Object.hasOwn(GI, g)) continue; // go, home, champions : hors Pokédex par jeu
  const k = r.form_id + '|' + g; let o = AV.get(k); if (!o) AV.set(k, o = { dex: false, obt: false, st: new Set() });
  if (r.in_regional_dex === '1') o.dex = true; if (r.status !== 'unobtainable') o.obt = true; o.st.add(r.status);
}
add('frlgsw-sans-availability', 'perimetre', 'Jeu du Pokédex sans ligne availability dans pokedata (versions firered-switch / leafgreen-switch vides) : présence non comparable, seul le Pokédex régional l’est', 'frlgsw');
// Cohérence interne de pokedata : in_regional_dex (availability) contre pokedex_entry
const gamesDex = g => pdexOf[g].main.filter(p => entry[p]);
for (const g of GID) {
  if (g === 'frlgsw') continue;
  const inEntry = new Set(gamesDex(g).flatMap(p => [...entry[p].keys()]));
  for (const [k, o] of AV) {
    const [fid, gg] = k.split('|'); if (gg !== g || fid !== String(pdForm[fid]?.species_id)) continue;
    const sid = +fid;
    if (o.dex && !inEntry.has(sid)) add('pokedata-incoherent-flag-sans-entree', GROUP[g] && g !== GROUP[g] ? 'bruit' : 'ecart', 'pokedata : availability.in_regional_dex = 1 sans entrée dans pokedex_entry du jeu' + (GROUP[g] && g !== GROUP[g] ? ' (extension : le dex de la sauvegarde complète est cumulé)' : ''), g + ' ' + nm(sid) + ' [' + [...o.st].join('+') + ']');
    if (!o.dex && inEntry.has(sid)) add('pokedata-incoherent-entree-sans-flag', 'ecart', 'pokedata : entrée dans pokedex_entry mais in_regional_dex = 0 dans availability', g + ' ' + nm(sid) + ' [' + [...o.st].join('+') + ']');
  }
}
// Unités de comparaison : jeu, ou sauvegarde complète (jeu + extensions) quand pokedata cumule le dex et les statuts
const UNITS = []; const seen = new Set();
for (const g of GID) { if (g === 'frlgsw') continue; const u = GROUP[g] || g; if (seen.has(u)) continue; seen.add(u); UNITS.push({ u, games: GID.filter(h => (GROUP[h] || h) === u) }); }
const bit = (p, g) => Math.floor(p.gb / 2 ** GI[g]) % 2 === 1;
let nB2 = 0, nB3 = 0;
const E = core.e;
for (const p of E) {
  const f = pdForm[p.k]; if (!f) continue;
  const isDefault = p.k === String(p.id), cat = f.category;
  for (const { u, games } of UNITS) {
    const rows = games.map(g => AV.get(p.k + '|' + g)).filter(Boolean); const rg = games.filter(g => AV.get(p.k + '|' + g)?.obt).join('+');
    const obt = rows.some(r => r.obt), sts = [...new Set(rows.flatMap(r => [...r.st]))].join('+');
    const pkGb = games.some(g => bit(p, g));
    const pkHors = isDefault && games.some(g => dex[g].x?.includes(p.id) || sp(p.id).hx?.includes(g) || (GROUP[g] && hors[GROUP[g]]?.has(p.id)));
    const pkInDex = isDefault && games.some(g => dex[g].e.some(r => r[0] === p.id));
    const where = '@' + u;
    if (isDefault) {
      nB2++;
      const pk = pkGb || pkHors || pkInDex;
      if (pk && !obt) {
        if (false) add('obtenable-pokedex-seul-deoxys-evenement', 'ecart', 'Le Pokédex place Deoxys comme obtenable (événement Ticket Aurora, liste « Hors dex ») ; pokedata n’a pas de statut obtenable', p.k + ' ' + p.n + ' ' + where);
        else if (pdForms.some(x => +x.species_id === p.id && x.id !== p.k && games.some(g => AV.get(x.id + '|' + g)?.obt))) add('conv-espece-par-autre-forme', 'bruit', 'Le Pokédex marque l’espèce (dex ou hors dex, au niveau espèce) ; dans ce jeu pokedata n’a que d’autres formes de l’espèce (forme régionale ou propre au jeu)', p.k + ' ' + p.n + ' ' + where);
        else add('obtenable-pokedex-seul', 'ecart', 'Le Pokédex marque l’espèce présente ou hors dex ; pokedata n’a aucun statut obtenable', p.k + ' ' + p.n + ' ' + where + (sts ? ' [' + sts + ']' : ''));
      }
      if (!pk && obt) add('obtenable-pokedata-seul', 'ecart', 'pokedata dit l’espèce obtenable dans le jeu ; le Pokédex ne la marque ni présente ni hors dex', p.k + ' ' + p.n + ' ' + where + ' [' + sts + ']');
    } else {
      nB3++;
      if (pkGb && !obt) {
        if (!rows.length && (cat === 'cosmetic' || cat === 'battle-only')) add('conv-forme-cosmetique-sans-availability', 'bruit', 'Forme cosmétique ou de combat marquée présente au Pokédex ; pokedata n’a pas de ligne availability propre (elle suit la base)', p.k + ' ' + where);
        else add('forme-pokedex-seule', 'ecart', 'Le Pokédex marque la forme présente ; pokedata n’a aucun statut obtenable pour elle dans le jeu', p.k + ' ' + p.n + ' ' + where + (sts ? ' [' + sts + ']' : ''));
      }
      if (!pkGb && obt) {
        const spInDex = games.some(g => dex[g].e.some(r => r[0] === p.id));
        const native = spInDex && rows.some(r => ['wild', 'evolve', 'breed', 'gift', 'npc-trade'].some(x => r.st.has(x)));
        if (native) add('forme-pokedata-seule-native@' + cat, 'ecart', 'pokedata : forme obtenable dans le jeu (rencontre, évolution, reproduction, cadeau ou échange en jeu — catégorie « ' + cat + ' ») ; le Pokédex ne la marque pas présente', p.k + ' ' + p.n + ' ' + where + ' (' + rg + ') [' + sts + ']');
        else add('perimetre-forme-hors-dex-ou-transfert', 'perimetre', 'pokedata : forme obtenable seulement hors du dex régional du jeu (espèce hors dex) ou par transfert, échange entre versions, événement ou changement de forme ; le Pokédex ne suit le « hors dex » que pour la forme par défaut', p.k + ' ' + where + ' [' + sts + ']');
      }
    }
  }
}

// ---------- sorties ----------
const kinds = { ecart: 0, bruit: 0, perimetre: 0 };
for (const c of Object.values(cats)) kinds[c.kind] += c.count;
const order = { ecart: 0, bruit: 1, perimetre: 2 };
const sorted = Object.values(cats).sort((a, b) => order[a.kind] - order[b.kind] || b.count - a.count);
fs.mkdirSync(OUT, { recursive: true });
const meta = { pokedata_data_version: dataVersion, pokedata_schema: upd[upd.length - 1].schema_version, compare: { jeux: GID.length, especes_dex_comparees: nDexSp, numeros_compares: nDexNum, formes: E.length, comparaisons_obtenable_espece_unite: nB2, comparaisons_formes_unite: nB3, availability_lignes: avail.length }, totaux: kinds };
fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify({ ...meta, categories: sorted.map(c => ({ id: c.id, kind: c.kind, label: c.label, count: c.count, items: c.items })) }, null, 1) + '\n');
const T = { ecart: 'Écarts à examiner', bruit: 'Bruit de convention (non compté comme erreur)', perimetre: 'Périmètre différent' };
const L = ['# Contrôle Pokédex ↔ pokedata — lot 2 (présence en jeu et Pokédex régionaux)', '', 'Rapport généré par `node build/compare-pokedata-2.mjs` (lecture seule).', ''];
L.push('- Version de pokedata comparée : **' + dataVersion + '** (schéma ' + meta.pokedata_schema + ')');
L.push('- Pokédex régionaux : ' + nDexSp + ' appartenances (espèce, dex) comparées sur ' + GID.length + ' jeux, ' + nDexNum + ' numéros comparés');
L.push('- Présence : ' + nB2 + ' couples (espèce, jeu ou sauvegarde) comparés pour l’obtenable (dex + hors dex ↔ availability non « unobtainable »), ' + nB3 + ' couples (forme, jeu ou sauvegarde) pour les formes ; sauvegarde = jeu + extensions (sw/swisle/swcrown, sv/svmask/svdisk, za/zadlc)');
L.push('- Lignes : ' + kinds.ecart + ' écarts, ' + kinds.bruit + ' de bruit de convention, ' + kinds.perimetre + ' de périmètre', '');
for (const kind of ['ecart', 'bruit', 'perimetre']) {
  const cs = sorted.filter(c => c.kind === kind); if (!cs.length) continue;
  L.push('## ' + T[kind], '', '| Catégorie | Nb | Exemples |', '|---|---|---|');
  for (const c of cs) L.push('| ' + c.label + ' (`' + c.id + '`) | ' + c.count + ' | ' + c.items.slice(0, kind === 'ecart' ? 12 : 3).map(x => x.replace(/\|/g, '/')).join(' ; ') + ' |');
  L.push('');
}
const man = path.join(OUT, 'analyse.md');
if (fs.existsSync(man)) L.push(fs.readFileSync(man, 'utf8'));
fs.writeFileSync(path.join(OUT, 'rapport.md'), L.join('\n') + '\n');
console.log('pokedata', dataVersion, JSON.stringify(meta.compare), JSON.stringify(kinds));
for (const c of sorted) console.log(c.kind.padEnd(10) + String(c.count).padStart(6), c.id);
