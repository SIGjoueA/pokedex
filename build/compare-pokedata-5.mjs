// Lot 5 (phase A) : contrôle en lecture seule des capacités et apprentissages Pokédex vs pokedata (hors GO).
// Usage : node build/compare-pokedata-5.mjs   (lit docs/data du worktree et /workspace/pokedata-ro, écrit build/cache/ctrl-5/rapport.{json,md})
// Pokédex : moves.json id -> [nom FR, type, catégorie p/s/n, puissance, précision, PP, [[vo, {t,p,a,pp}]…]] ;
//   valeurs par jeu = règle de moveInfo (app.js) : on applique les changements passés dont vo > jeu.vo ; avant la gén. IV la catégorie dépend du type.
//   Apprentissages : sp.f[k].ls (liste) + .lm[jeu] -> index ; f.mvOf = héritage (formes femelles, etc.). ls = {l:[[cap,niv]], m:[cap CT], e:[cap œuf], t:[cap tuteur], o:[[cap, méthode]]}.
//   Z-A / Méga-Dimension : aucun apprentissage dans le Pokédex (app.js : « Pas encore de données de capacités pour ce jeu »).
// pokedata : move.csv, move_game.csv (capacité × jeu), translation.csv (noms FR), learnset.csv (forme × jeu × capacité × méthode × niveau), machine.csv.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PD = process.env.POKEDATA_RO || '/workspace/pokedata-ro';
const OUT = path.join(ROOT, 'build/cache/ctrl-5');
fs.mkdirSync(OUT, { recursive: true });
const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
function csv(file) {
  const txt = fs.readFileSync(file, 'utf8');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const h = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}

// ---------- pokedata ----------
const pdMoves = Object.fromEntries(csv(PD + '/db/data/move.csv').map(r => [r.id, r]));
const pdMG = {};
for (const r of csv(PD + '/db/data/move_game.csv')) (pdMG[r.game_id] ||= {})[r.move_id] = r;
const pdName = {};
for (const r of csv(PD + '/db/data/translation.csv')) if (r.entity_type === 'move' && r.field === 'name' && r.language_id === 'fr' && !r.game_id) pdName[r.entity_id] = r.text;
const pdLS = {};
const pdMethods = {};
for (const r of csv(PD + '/db/data/learnset.csv')) {
  const f = ((pdLS[r.game_id] ||= {})[r.form_id] ||= {});
  const m = (f[r.method_id] ||= new Map());
  (m.get(+r.move_id) || m.set(+r.move_id, new Set()).get(+r.move_id)).add(+r.level);
  ((pdMethods[r.game_id] ||= {})[r.method_id] = (pdMethods[r.game_id][r.method_id] || 0) + 1);
}
const pdForms = Object.fromEntries(csv(PD + '/db/data/form.csv').map(r => [r.id, r]));
const pdMachine = {};
for (const r of csv(PD + '/db/data/machine.csv')) ((pdMachine[r.game_id] ||= {})[r.move_id] ||= []).push(r.label);

// ---------- Pokédex ----------
const D = ROOT + '/docs/data/';
const core = json(D + 'core.json'), GAMES = core.games, MOVES = json(D + 'moves.json'), TM = json(D + 'tm.json'), REF = json(D + 'ref.json');
const ENTRIES = core.e, BY = Object.fromEntries(ENTRIES.map(e => [e.k, e]));
const SP = {};
for (const fn of fs.readdirSync(D + 'sp')) { const s = json(D + 'sp/' + fn); SP[s.id] = s; }
const PHYS = new Set(['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel']);
function pkMove(id, gm) {
  const m = MOVES[id]; if (!m) return null;
  let [name, type, cls, power, acc, pp, past] = m;
  if (past) for (const [vo, o] of [...past].sort((a, b) => b[0] - a[0])) if (vo > gm.vo) { if (o.t) type = o.t; if (o.p !== undefined) power = o.p; if (o.a !== undefined) acc = o.a; if (o.pp !== undefined) pp = o.pp; }
  if (gm.g <= 3 && cls !== 'n') cls = PHYS.has(type) ? 'p' : 's';
  return { name, type, cls, power: power ?? null, acc: acc ?? null, pp: pp ?? null };
}
const CLS = { physical: 'p', special: 's', status: 'n' };
const num = s => (s === '' || s === undefined ? null : +s);
const normName = s => (s || '').normalize('NFC').replace(/[’‘\`]/g, "'").trim();

// jeux pokedata correspondant à un jeu Pokédex (les extensions partagent les apprentissages du jeu de base, vérifié identique côté Pokédex)
const PDG = { frlgsw: 'frlg', svmask: 'sv', svdisk: 'sv', swisle: 'sw', swcrown: 'sw', zadlc: 'za' };
const pdg = g => PDG[g] || g;
// Xerneas : pokedata 716 = Mode Paisible (Pokédex 716-neutral), pokedata 716-active = Mode Déchaîné (Pokédex 716)
const pdForm = k => (k === '716' ? '716-active' : k === '716-neutral' ? '716' : k);

// ---------- 1. dictionnaire des capacités ----------
const dictGames = GAMES.filter(g => pdMG[pdg(g.id)] && !['svmask', 'svdisk', 'swisle', 'swcrown', 'frlgsw', 'zadlc'].includes(g.id));
const dictDiff = [];
const dictVol = { capacites_pokedex: Object.keys(MOVES).length, capacites_pokedata_normales: Object.values(pdMoves).filter(m => m.kind === 'normal').length, comparaisons: 0, jeux: dictGames.map(g => g.id) };
const nameDiff = [];
for (const [id, m] of Object.entries(MOVES)) if (pdName[id] !== undefined && normName(pdName[id]) !== normName(m[0])) nameDiff.push({ id, pk: m[0], pd: pdName[id] });
const pkIds = new Set(Object.keys(MOVES));
const pdOnlyMoves = Object.values(pdMoves).filter(m => m.kind === 'normal' && !pkIds.has(m.id)).map(m => ({ id: m.id, slug: m.slug, nom: pdName[m.id] || null, dans_apprentissages: Object.values(pdLS).some(gf => Object.values(gf).some(f => Object.values(f).some(mm => mm.has(+m.id)))) }));
for (const g of dictGames) {
  const pg = pdg(g.id);
  for (const id of Object.keys(MOVES)) {
    const a = pkMove(id, g), b = pdMG[pg][id];
    if (!b) { dictDiff.push({ g: g.id, id, nom: a.name, champ: 'absent-pokedata' }); continue; }
    dictVol.comparaisons++;
    const bv = { type: b.type_id, cls: CLS[b.damage_class], power: num(b.power), acc: num(b.accuracy), pp: num(b.pp) };
    for (const f of ['type', 'cls', 'power', 'acc', 'pp']) if (a[f] !== bv[f]) dictDiff.push({ g: g.id, id, nom: a.name, champ: f, pk: a[f], pd: bv[f], pd_utilisable: b.is_usable });
  }
  for (const id of Object.keys(pdMG[pg])) if (!pkIds.has(id) && pdMoves[id]?.kind === 'normal') dictDiff.push({ g: g.id, id, nom: pdName[id] || pdMoves[id].slug, champ: 'absent-pokedex', pd_utilisable: pdMG[pg][id].is_usable });
}

// ---------- 2. apprentissages ----------
const METH = { l: 'level-up', m: 'machine', e: 'egg', t: 'tutor' };
function pkLearn(k, g) {
  const e = BY[k], sp = SP[e.id], f = sp.f[k]; if (!f) return null;
  const src = f.mvOf ? sp.f[f.mvOf] : f;
  if (!src || !src.lm || src.lm[g] === undefined) return null;
  const ls = src.ls[src.lm[g]], out = {};
  for (const [key, meth] of Object.entries(METH)) if (ls[key]) {
    const m = (out[meth] ||= new Map());
    for (const x of ls[key]) { const [mv, lv] = key === 'l' ? x : [x, 0]; (m.get(mv) || m.set(mv, new Set()).get(mv)).add(lv); }
  }
  if (ls.o) for (const [mv, mi] of ls.o) { const m = (out['autre:' + REF.mm[mi]] ||= new Map()); (m.get(mv) || m.set(mv, new Set()).get(mv)).add(0); }
  return out;
}
const learnGames = GAMES.map(g => g.id);
const rows = [];
const perGame = {};
const vol = { couples_pokedex_avec_apprentissage: 0, couples_pokedata_avec_apprentissage: 0, couples_compares: 0, lignes_comparees: 0 };
const gbit = Object.fromEntries(GAMES.map((g, i) => [g.id, i]));
const present = (e, g) => !!((e.gb >>> gbit[g]) & 1);
const setEq = (a, b) => a.size === b.size && [...a].every(x => b.has(x));

for (const e of ENTRIES) {
  const k = e.k;
  for (const g of learnGames) {
    const pg = pdg(g), pf = pdForm(k);
    const A = pkLearn(k, g);
    const B = (pdLS[pg] || {})[pf] || null;
    const st = perGame[g] ||= { pk: 0, pd: 0, compares: 0, pk_seul_couple: 0, pd_seul_couple: 0, identiques: 0, differents: 0, lignes_pk_seul: 0, lignes_pd_seul: 0, niveaux_differents: 0, methodes_pd: pdMethods[pg] || {} };
    if (A) { vol.couples_pokedex_avec_apprentissage++; st.pk++; }
    if (B) { vol.couples_pokedata_avec_apprentissage++; st.pd++; }
    if (!A && !B) continue;
    if (A && !B) { st.pk_seul_couple++; rows.push({ type: 'couple-pokedex-seul', g, k, n: e.n, present: present(e, g), pd_forme: !!pdForms[pf] }); continue; }
    if (!A && B) { st.pd_seul_couple++; rows.push({ type: 'couple-pokedata-seul', g, k, n: e.n, present: present(e, g), methodes: Object.fromEntries(Object.entries(B).map(([m, s]) => [m, s.size])) }); continue; }
    vol.couples_compares++; st.compares++;
    const meths = new Set([...Object.keys(A), ...Object.keys(B)]);
    let diff = false;
    for (const meth of meths) {
      const a = A[meth] || new Map(), b = B[meth] || new Map();
      vol.lignes_comparees += new Set([...a.keys(), ...b.keys()]).size;
      const pkOnly = [...a.keys()].filter(x => !b.has(x)), pdOnly = [...b.keys()].filter(x => !a.has(x));
      const lvl = meth === 'level-up' ? [...a.keys()].filter(x => b.has(x) && !setEq(a.get(x), b.get(x))) : [];
      if (pkOnly.length) { diff = true; st.lignes_pk_seul += pkOnly.length; rows.push({ type: 'ligne-pokedex-seul', g, k, n: e.n, meth, moves: pkOnly.map(x => [x, MOVES[x]?.[0] || pdName[x] || '?', [...a.get(x)]]) }); }
      if (pdOnly.length) { diff = true; st.lignes_pd_seul += pdOnly.length; rows.push({ type: 'ligne-pokedata-seul', g, k, n: e.n, meth, moves: pdOnly.map(x => [x, MOVES[x]?.[0] || pdName[x] || '?', [...b.get(x)]]) }); }
      if (lvl.length) { diff = true; st.niveaux_differents += lvl.length; rows.push({ type: 'niveau-different', g, k, n: e.n, meth, moves: lvl.map(x => [x, MOVES[x]?.[0] || '?', [...a.get(x)], [...b.get(x)]]) }); }
    }
    if (diff) st.differents++; else st.identiques++;
  }
}

// CT : numéros
const tmDiff = [];
for (const g of Object.keys(TM)) {
  const pg = pdg(g); if (!pdMachine[pg] || ['svmask', 'svdisk', 'swisle', 'swcrown', 'frlgsw'].includes(g)) continue;
  const norm = l => l.replace(/^HM/, 'CS').replace(/^TM/, 'CT').replace(/^TR/, 'DT');
  for (const [mv, lab] of Object.entries(TM[g])) { const p = (pdMachine[pg][mv] || []).map(norm); if (!p.includes(lab)) tmDiff.push({ g, mv, pk: lab, pd: p }); }
  for (const mv of Object.keys(pdMachine[pg])) if (!(mv in TM[g])) tmDiff.push({ g, mv, pk: null, pd: pdMachine[pg][mv] });
}

const kinds = {}; for (const r of rows) kinds[r.type] = (kinds[r.type] || 0) + 1;
const dkind = {}; for (const r of dictDiff) dkind[r.champ] = (dkind[r.champ] || 0) + 1;
const meta = { pokedex: 'origin/main 491d119 (v60.46 d91)', pokedata_data_version: process.env.PDV || '2026.12.17.1', pokedata_schema: '1.12.0', volumes: { ...dictVol, ...vol }, ecarts_dictionnaire: dkind, noms_fr_differents: nameDiff.length, capacites_pokedata_absentes_pokedex: pdOnlyMoves, ecarts_apprentissages: kinds, ecarts_numeros_ct: tmDiff.length };
fs.writeFileSync(OUT + '/rapport.json', JSON.stringify({ meta, noms_fr_differents: nameDiff, dictionnaire: dictDiff, par_jeu: perGame, apprentissages: rows, numeros_ct: tmDiff }, null, 1));
const md = ['# Lot 5 — capacités et apprentissages (contrôle lecture seule, hors GO)', '', '- Pokédex : ' + meta.pokedex, '- pokedata : ' + meta.pokedata_data_version + ' (schéma ' + meta.pokedata_schema + ')', '', '## Volumes', '', ...Object.entries(meta.volumes).map(([k, v]) => '- ' + k + ' : ' + (Array.isArray(v) ? v.join(', ') : v)), '', '## Dictionnaire des capacités', '', '| Écart | Nb |', '|---|---|', ...Object.entries(dkind).map(([k, v]) => '| ' + k + ' | ' + v + ' |'), '| noms FR différents | ' + nameDiff.length + ' |', '', 'Capacités pokedata absentes du Pokédex : ' + pdOnlyMoves.map(m => m.id + ' ' + (m.nom || m.slug) + (m.dans_apprentissages ? ' (dans des apprentissages)' : '')).join(', '), '', '## Apprentissages', '', '| Type | Nb |', '|---|---|', ...Object.entries(kinds).map(([k, v]) => '| ' + k + ' | ' + v + ' |'), '', '## Par jeu', '', '| Jeu | PK | PD | Comparés | Couple PK seul | Couple PD seul | Identiques | Différents | Lignes PK seul | Lignes PD seul | Niveaux ≠ |', '|---|---|---|---|---|---|---|---|---|---|---|', ...Object.entries(perGame).map(([g, p]) => '| ' + [g, p.pk, p.pd, p.compares, p.pk_seul_couple, p.pd_seul_couple, p.identiques, p.differents, p.lignes_pk_seul, p.lignes_pd_seul, p.niveaux_differents].join(' | ') + ' |'), '', '## Numéros de CT différents : ' + tmDiff.length, ''];
fs.writeFileSync(OUT + '/rapport.md', md.join('\n'));
console.log(JSON.stringify(meta, null, 1));
console.table(perGame);
