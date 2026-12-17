// Lot 4 (phase A) : contrôle en lecture seule des lieux et rencontres Pokédex vs pokedata.
// Usage : node build/compare-pokedata-4.mjs   (lit docs/data du worktree et /workspace/pokedata-ro, écrit build/cache/ctrl-4/)
// Pokédex : fiche « Où le trouver » = f.pl[jeu] (Poképédia) sinon héritage de la base (sauf formes régionales / Mégas),
//   sinon f.pln[jeu] (texte d'obtention), sinon f.en[jeu] (PokéAPI, indices dans loc.json a/m/c). Filtre Lieu = loc-index.json.
// pokedata : encounter.csv (forme × version × zone × méthode), location_area → location, noms FR dans translation.csv,
//   correspondance anciens noms du Pokédex = external_id.csv système pokedex-legacy ; availability.csv = statuts d'obtention.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PD = process.env.POKEDATA_RO || '/workspace/pokedata-ro';
const OUT = path.join(ROOT, 'build/cache/ctrl-4');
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
const version = Object.fromEntries(csv(PD + '/db/data/version.csv').map(r => [r.id, r.game_id]));
const area2loc = Object.fromEntries(csv(PD + '/db/data/location_area.csv').map(r => [r.id, r.location_id]));
const frName = {};
for (const r of csv(PD + '/db/data/translation.csv')) if (r.entity_type === 'location' && r.field === 'name' && r.language_id === 'fr') (frName[r.entity_id] ||= {})[r.game_id || '*'] = r.text;
const legacy = {};
for (const r of csv(PD + '/db/data/external_id.csv')) if (r.entity_type === 'location' && r.system === 'pokedex-legacy') legacy[r.entity_id] = JSON.parse(r.value);
const locGames = {};
for (const r of csv(PD + '/db/data/location_game.csv')) (locGames[r.game_id] ||= new Set()).add(r.location_id);
const pdForms = Object.fromEntries(csv(PD + '/db/data/form.csv').map(r => [r.id, r]));

const pdEnc = {}; // game -> form -> Map(loc -> Set(methods))
for (const r of csv(PD + '/db/data/encounter.csv')) {
  const g = version[r.version_id]; const loc = area2loc[r.area_id] || r.area_id;
  const f = ((pdEnc[g] ||= {})[r.form_id] ||= new Map());
  (f.get(loc) || f.set(loc, new Set()).get(loc)).add(r.method_id);
}
const pdAv = {}; // game -> form -> Set(status)
for (const r of csv(PD + '/db/data/availability.csv')) {
  const g = version[r.version_id] || r.version_id;
  (((pdAv[g] ||= {})[r.form_id] ||= new Set())).add(r.status);
}

// ---------- Pokédex ----------
const D = ROOT + '/docs/data/';
const core = json(D + 'core.json'), GAMES = core.games, LOCJ = json(D + 'loc.json'), LIDX = json(D + 'loc-index.json');
const ENTRIES = Object.values(core.e), BY = Object.fromEntries(ENTRIES.map(e => [e.k, e]));
const SP = {};
for (const fn of fs.readdirSync(D + 'sp')) { const s = json(D + 'sp/' + fn); SP[s.id] = s; }
const gbit = Object.fromEntries(GAMES.map((g, i) => [g.id, i]));
const present = (e, g) => !!((e.gb >>> gbit[g]) & 1);

const idxByForm = {};
for (const [id, arr] of Object.entries(LIDX.L)) for (let j = 0; j < arr.length; j += 2) {
  const k = LIDX.k[arr[j]];
  for (let b = 0; b < LIDX.g.length; b++) if (arr[j + 1] & (1 << b)) (((idxByForm[k] ||= {})[LIDX.g[b]] ||= new Set())).add(LIDX.n[id]);
}

function fiche(k, g) {
  const e = BY[k], sp = SP[e.id], f = sp.f[k];
  if (!f) return { src: 'aucune', places: [], texts: [] };
  let pl = null;
  if (f.pl && f.pl[g]) pl = f.pl[g];
  else if (!(e.c === 'reg' || e.mb)) { const b = sp.f[f.enOf || String(sp.id)]; if (b && b.pl && b.pl[g]) pl = b.pl[g]; }
  if (pl && pl.length) return { src: 'pl', places: pl.map(r => r[0]), texts: pl.map(r => r[1] || '') };
  const B = (e.c !== 'reg' ? (sp.f[String(sp.id)] || {}).pln : null) || {}, F = f.pln || {};
  const al = { svmask: 'sv', svdisk: 'sv', swisle: 'sw', swcrown: 'sw', zadlc: 'za' }[g];
  const na = F[g] || (al && F[al]) || B[g] || (al && B[al]);
  if (na) return { src: 'pln', places: [], texts: [na] };
  const src = f.en ? f : (f.enOf && sp.f[f.enOf]) || f;
  const rows = (src.en && src.en[g]) || [];
  if (rows.length) return { src: 'en', places: rows.map(r => LOCJ.a[r[0]]), texts: rows.map(r => LOCJ.m[r[1]] || '') };
  return { src: 'aucune', places: [], texts: [] };
}

// ---------- normalisation et correspondance des noms ----------
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const norm = s => fold(s).normalize('NFC').replace(/[’‘`]/g, "'").replace(/n[°º]/g, 'nº').replace(/\s+/g, ' ').trim().toLowerCase();
const ORD = { '1er': '1ᵉʳ', '2e': '2ᵉ', '3e': '3ᵉ', '4e': '4ᵉ', '5e': '5ᵉ', '6e': '6ᵉ', '6er': '6ᵉ', '7e': '7ᵉ', '8e': '8ᵉ', '8er': '8ᵉ', '9e': '9ᵉ', '9er': '9ᵉ' };
const pdNameIdx = {};
for (const g of Object.keys(locGames)) { const m = {}; for (const loc of locGames[g]) { const n = (frName[loc] || {})[g] || (frName[loc] || {})['*']; if (n) (m[norm(n)] ||= []).push(loc); } pdNameIdx[g] = m; }
const legacyIdx = {};
for (const g of Object.keys(locGames)) { const m = {}; for (const loc of locGames[g]) for (const a of legacy[loc] || []) (m[norm(a)] ||= []).push(loc); legacyIdx[g] = m; }

const mapStats = {};
function bump(g, kind) { ((mapStats[g] ||= {})[kind] = (mapStats[g][kind] || 0) + 1); }
const SYN = { // variantes d'écriture Pokédex -> nom pokedata (même lieu)
  'gare des terres sauvages': 'gare terres sauvages', 'tour dresseurs': 'tour dresseurs (exterieur)', 'ile du lointain': 'ile lointaine', 'grotte ruinemaniac': 'grotte du ruinophile', 'tunnel ruinemaniac': 'tunnel du ruinophile',
  'ile nouvellelune': 'île nouvellune', 'île nouvellelune': 'île nouvellune', 'ile du lointain': 'île lointaine',
};
const REGION_OF = { rb: 'kanto', y: 'kanto', frlg: 'kanto', frlgsw: 'kanto', lgpe: 'kanto', gs: 'johto', c: 'johto', rs: 'hoenn', e: 'hoenn', oras: 'hoenn', dp: 'sinnoh', pt: 'sinnoh', bdsp: 'sinnoh', bw: 'unova', b2w2: 'unova', xy: 'kalos', za: 'kalos', zadlc: 'kalos', sm: 'alola', usum: 'alola', sw: 'galar', swisle: 'galar', swcrown: 'galar', la: 'hisui', sv: 'paldea', svmask: 'paldea', svdisk: 'paldea' };
const REGWORD = { unys: 'unova', alola: 'alola', johto: 'johto', kanto: 'kanto', hoenn: 'hoenn', sinnoh: 'sinnoh', galar: 'galar' };
function lookup(gg, c) {
  const L = legacyIdx[gg] || {}, N = pdNameIdx[gg] || {};
  let n = norm(c); if (n in SYN) { if (SYN[n] === null) return null; n = norm(SYN[n]); }
  return L[n] || N[n] || null;
}
function mapName(g, raw) {
  const gg = g === 'frlgsw' ? 'frlg' : g;
  const direct = lookup(gg, raw);
  if (direct) { const L = legacyIdx[gg] || {}; return { locs: direct, how: L[norm(raw)] ? 'alias' : 'nom-fr' }; }
  // Méga-Dimension : pokedata range presque toutes les rencontres sous « Extra Illumis » ; les dimensions par étoiles/type sont un découpage propre au Pokédex
  if (g === 'zadlc' && /^Dimension (sauvage|inconnue)/.test(raw)) return { locs: ['hyperspace-lumiose'], how: 'regle' };
  const cands = [];
  let s = raw.replace(/ \((lieu)\)/g, '').replace(/ — pendant la mission/, '');
  s = s.replace(/ \((Septentria|Institut Myrtille|Extra Illumis|Kalos|Couronneige|Isolarmure|Terres Sauvages)\)/g, '');
  // BDSP : « X (Cachettes de Pokémon) » = « Grands Souterrains (X) »
  const mH = s.match(/^(.+?) \(Cachettes de Pokémon\)$/);
  if (mH) cands.push(`Grands Souterrains (${mH[1]})`);
  cands.push(s);
  const mArr = s.match(/^(.+?) — (\d+(?:er|e)) arrondissement$/);
  if (mArr) cands.push(`${ORD[mArr[2]] || mArr[2]} arrondissement de ${mArr[1]}`);
  if (/^Distorsion Spatio-Temporelle/.test(s)) cands.push('Distorsion Spatio-Temporelle');
  // LA : « Région — sous-lieu » -> sous-lieu pokedata
  if (s.includes(' — ')) { const parts = s.split(' — '); cands.push(parts[parts.length - 1].replace(/, rare$/, '')); cands.push(parts[0]); }
  // suffixe régional entre parenthèses : ne le retirer que s'il désigne la région du jeu (« Route 4 (Unys) » en HGSS = Unys, pas Kanto)
  const mR = s.match(/ \((Unys|Alola|Johto|Kanto|Hoenn|Sinnoh|Galar)\)$/);
  if (mR && REGWORD[norm(mR[1])] === REGION_OF[g]) cands.push(s.replace(/ \([^)]*\)$/, ''));
  // SwSh : antres et zones d'une même zone (« Plaine Rocheuse (Antre C) », « Lac Poké Ball (B) ») -> zone
  if (['sw', 'swisle', 'swcrown'].includes(g)) { cands.push(s.replace(/ \((Antre [A-Z]|[A-Z]|Zone principale|Zone \d)\)$/, '')); }
  if (['sw', 'swisle', 'swcrown'].includes(g)) { const b = s.replace(/ \((Galar)\)/, '').replace(/ — .+$/, ''); cands.push(b); cands.push(b.replace(/ \((Antre [A-Z]|[A-Z]|Zone principale|Zone \d)\)$/, '')); }
  cands.push(s.replace(/ — .+$/, ''));
  cands.push(s.replace(/ \([^)]*\)( \([^)]*\))?$/, ''));
  if (!mR) cands.push(s.replace(/ \(.*\)$/, ''));
  for (const c of cands) { const r = lookup(gg, c); if (r) return { locs: r, how: 'regle' }; }
  return { locs: [], how: 'non-rattache' };
}

// ---------- comparaison ----------
const PDGAMES = new Set(Object.keys(pdEnc));
const games = LIDX.g.slice();
const rows = [];
const vol = { formes: ENTRIES.length, couples_forme_jeu: 0, couples_presents_pokedex: 0, couples_avec_lieux_pokedex: 0, couples_avec_rencontres_pokedata: 0, lieux_pokedex_compares: 0, lieux_pokedata_compares: 0 };
const perGame = {};
// Xerneas : les rencontres pokedata sont sous la forme 716 (Mode Paisible) ; côté Pokédex la fiche 716 (Mode Déchaîné) porte les lieux, 716-neutral suit.
function pdKey(k) { if (k === '716-neutral') return '716'; return pdForms[k] ? k : null; }

for (const e of ENTRIES) {
  const k = e.k;
  for (const g of games) {
    vol.couples_forme_jeu++;
    const pg = perGame[g] ||= { presents: 0, pk_lieux: 0, pd_lieux: 0, pk_seul_info: 0, pd_seul_info: 0, lieux_communs: 0, lieux_pk_seul: 0, lieux_pd_seul: 0, pk_sans_lieu_texte: {}, src: {} };
    const pres = present(e, g); if (pres) { vol.couples_presents_pokedex++; pg.presents++; }
    const fi = fiche(k, g);
    const idx = (idxByForm[k] || {})[g] || new Set();
    const pkPlaces = new Set([...fi.places, ...idx]); const idxOnly = [...idx].filter(x => !fi.places.includes(x));
    pg.src[fi.src] = (pg.src[fi.src] || 0) + (pres ? 1 : 0);
    const pk = pdKey(k);
    const GG = g === 'frlgsw' ? 'frlg' : g;
    const pdLocs = (pk && pdEnc[GG] && pdEnc[GG][pk]) || new Map();
    const pdCovered = PDGAMES.has(GG);
    if (pkPlaces.size) { vol.couples_avec_lieux_pokedex++; pg.pk_lieux++; }
    if (pdLocs.size) { vol.couples_avec_rencontres_pokedata++; pg.pd_lieux++; }
    const av = (pk && (pdAv[GG] || {})[pk]) || new Set();
    if (!pres) continue;
    if (!pkPlaces.size && fi.src === 'pln') { const t = fi.texts[0].replace(/\d+/g, 'N').split(/[:.]/)[0].slice(0, 40); pg.pk_sans_lieu_texte[t] = (pg.pk_sans_lieu_texte[t] || 0) + 1; }
    if (!pdCovered) continue;
    if (pkPlaces.size && !pdLocs.size) { pg.pk_seul_info++; rows.push({ type: 'info-pokedex-seul', g, k, n: e.n, src: fi.src, idxOnly, pk: [...pkPlaces].slice(0, 8), textes: fi.texts.slice(0, 4), pd_statuts: [...av] }); }
    if (!pkPlaces.size && pdLocs.size) { pg.pd_seul_info++; rows.push({ type: 'info-pokedata-seul', g, k, n: e.n, src: fi.src, texte: fi.texts.join(' | ').slice(0, 160), pd: [...pdLocs.keys()].slice(0, 8).map(l => (frName[l] || {})[GG] || (frName[l] || {})['*'] || l), pd_methodes: [...new Set([...pdLocs.values()].flatMap(s => [...s]))], pd_statuts: [...av] }); }
    if (!pkPlaces.size || !pdLocs.size) continue;
    const pkMapped = new Map();
    const pkUn = [];
    for (const p of pkPlaces) { const m = mapName(g, p); bump(g, m.how); if (!m.locs.length) pkUn.push(p); for (const l of m.locs) (pkMapped.get(l) || pkMapped.set(l, []).get(l)).push(p); }
    const pdSet = new Set(pdLocs.keys());
    const common = [...pkMapped.keys()].filter(l => pdSet.has(l));
    const pkOnly = [...pkMapped.keys()].filter(l => !pdSet.has(l));
    const pdOnly = [...pdSet].filter(l => !pkMapped.has(l));
    vol.lieux_pokedex_compares += pkMapped.size + pkUn.length; vol.lieux_pokedata_compares += pdSet.size;
    pg.lieux_communs += common.length; pg.lieux_pk_seul += pkOnly.length + pkUn.length; pg.lieux_pd_seul += pdOnly.length;
    const nm = l => (frName[l] || {})[GG] || (frName[l] || {})['*'] || l;
    if (pkOnly.length || pkUn.length) rows.push({ type: 'lieu-pokedex-seul', g, k, n: e.n, src: fi.src, idxOnly, lieux: [...pkOnly.map(l => nm(l) + ' <- ' + pkMapped.get(l).join('/')), ...pkUn.map(x => x + ' (non rattaché)')], communs: common.length });
    if (pdOnly.length) rows.push({ type: 'lieu-pokedata-seul', g, k, n: e.n, src: fi.src, idxOnly, lieux: pdOnly.map(l => nm(l) + ' [' + [...pdLocs.get(l)].join(',') + ']'), communs: common.length });
  }
}

const kinds = {}; for (const r of rows) kinds[r.type] = (kinds[r.type] || 0) + 1;
const meta = { pokedex: 'origin/main 491d119 (v60.46 d91)', pokedata_data_version: '2026.12.17.1', pokedata_schema: '1.12.0', volumes: vol, ecarts: kinds };
fs.writeFileSync(OUT + '/rapport.json', JSON.stringify({ meta, par_jeu: perGame, rattachement_noms: mapStats, ecarts: rows }, null, 1));
const md = ['# Lot 4 — lieux et rencontres (contrôle lecture seule)', '', `- Pokédex : ${meta.pokedex}`, `- pokedata : ${meta.pokedata_data_version} (schéma ${meta.pokedata_schema})`, '', '## Volumes', '', ...Object.entries(vol).map(([k, v]) => `- ${k} : ${v}`), '', '## Écarts bruts', '', '| Type | Nb |', '|---|---|', ...Object.entries(kinds).map(([k, v]) => `| ${k} | ${v} |`), '', '## Par jeu', '', '| Jeu | Présents | PK lieux | PD lieux | Info PK seul | Info PD seul | Lieux communs | Lieux PK seul | Lieux PD seul |', '|---|---|---|---|---|---|---|---|---|', ...Object.entries(perGame).map(([g, p]) => `| ${g} | ${p.presents} | ${p.pk_lieux} | ${p.pd_lieux} | ${p.pk_seul_info} | ${p.pd_seul_info} | ${p.lieux_communs} | ${p.lieux_pk_seul} | ${p.lieux_pd_seul} |`), '', '## Rattachement des noms', '', ...Object.entries(mapStats).map(([g, m]) => `- ${g} : ` + Object.entries(m).map(([a, b]) => `${a} ${b}`).join(', ')), ''];
fs.writeFileSync(OUT + '/rapport.md', md.join('\n'));
console.log(JSON.stringify(meta, null, 1));
console.table(Object.fromEntries(Object.entries(perGame).map(([g, p]) => [g, { pres: p.presents, pk: p.pk_lieux, pd: p.pd_lieux, pkSeul: p.pk_seul_info, pdSeul: p.pd_seul_info, com: p.lieux_communs, lPk: p.lieux_pk_seul, lPd: p.lieux_pd_seul }])));
console.log(mapStats);
