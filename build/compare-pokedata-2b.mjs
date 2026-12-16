#!/usr/bin/env node
// Contrôle lot 2b, en lecture seule : présence des formes jeu par jeu, Pokédex (sp.f[k].av = core.e.gb) comparé à
// pokedata games.{jeu}.obtainable (vue v_form_game_obtainable : au moins un statut availability autre que « unobtainable »).
// obtainable est recalculé depuis db/data (identique à la release sqlite et à l'API publique). Les statuts availability
// servent seulement à classer (transfert seul, changement de forme...).
// Usage : node build/compare-pokedata-2b.mjs [--pokedata=/workspace/pokedata-ro] [--out=build/cache/ctrl-2b]
// Ne modifie rien dans docs/ ni dans pokedata.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const PD = arg('pokedata', '/workspace/pokedata-ro'), OUT = path.resolve(ROOT, arg('out', 'build/cache/ctrl-2b'));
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
const upd = csv('update_log'), last = upd[upd.length - 1];
const core = json('core.json'), G = core.games.map(g => g.id), GI = Object.fromEntries(G.map((g, i) => [g, i]));
const spCache = {}; const sp = id => spCache[id] || (spCache[id] = json('sp/' + id + '.json'));
const dex = Object.fromEntries(G.map(g => [g, json('dex/' + g + '.json')]));
const dexSet = Object.fromEntries(G.map(g => [g, new Set(dex[g].e.map(r => r[0]))]));
const hors = Object.fromEntries(G.map(g => [g, new Set(dex[g].x || [])]));
for (const [f, gs] of [['hors-sv', ['sv', 'svmask', 'svdisk']], ['hors-sw', ['sw', 'swisle', 'swcrown']]]) for (const x of json('dex/' + f + '.json').x) for (const g of gs) hors[g].add(x);
const verGame = Object.fromEntries(csv('version').map(v => [v.id, v.game_id]));
const pdForm = Object.fromEntries(csv('form').map(f => [f.id, f]));
const ST = new Map(), DET = new Map();
for (const a of csv('availability')) {
  const k = a.form_id + '|' + verGame[a.version_id];
  if (!ST.has(k)) { ST.set(k, new Set()); DET.set(k, new Set()); }
  ST.get(k).add(a.status); if (a.detail) DET.get(k).add(a.detail);
}
const covered = new Set([...ST.keys()].map(k => k.split('|')[1]));
const OBT = new Map(); // forme|jeu -> true/false/null (null : availability ne couvre pas le jeu, frlgsw)
for (const r of csv('form_game')) {
  const k = r.form_id + '|' + r.game_id;
  OBT.set(k, !covered.has(r.game_id) ? null : [...(ST.get(k) || [])].some(s => s !== 'unobtainable'));
}
const BASE = { swisle: 'sw', swcrown: 'sw', svmask: 'sv', svdisk: 'sv', zadlc: 'za' };
const group = g => G.filter(h => (BASE[h] || h) === (BASE[g] || g));
const E = core.e, byKey = Object.fromEntries(E.map(e => [e.k, e]));
const gb = Object.fromEntries(E.map(e => [e.k, new Set(G.filter(g => Math.floor(e.gb / 2 ** GI[g]) % 2 === 1))]));
// av des fiches = gb
let avDiff = 0; for (const e of E) { const f = sp(e.id).f?.[e.k]; const av = new Set(f?.av || []); if (av.size !== gb[e.k].size || [...av].some(g => !gb[e.k].has(g))) avDiff++; }
const isDefault = e => e.k === String(e.id);
const spPresent = (sid, g) => gb[String(sid)]?.has(g) || dexSet[g].has(sid) || hors[g].has(sid) || (sp(sid).hx || []).includes(g);
const BATTLE = k => /-(gmax|eternamax)$/.test(k) || ['999-roaming', '1007-sprinting-build', '1007-gliding-build', '1008-drive-mode', '1008-glide-mode'].includes(k);
const rows = [];
let nCmp = 0;
for (const e of E) {
  const k = e.k, sid = e.id, d = isDefault(e);
  for (const g of G) {
    if (g === 'frlgsw') continue;
    nCmp++;
    const o = OBT.has(k + '|' + g) ? OBT.get(k + '|' + g) : 'sans-form_game';
    const p = d ? (gb[k].has(g) || spPresent(sid, g)) : gb[k].has(g);
    const st = [...(ST.get(k + '|' + g) || [])].sort(), sts = st.join('+');
    const base = { forme: k, nom: e.n, jeu: g, defaut: d, obtainable: o, statuts: sts, detail: [...(DET.get(k + '|' + g) || [])].join(' / ') };
    if (p && o !== true) {
      let c;
      if (o === 'sans-form_game') c = !pdForm[k] ? 'clé absente de pokedata (mapping, ex. Xerneas)' : 'forme sans ligne form_game dans ce jeu (cosmétique ou cas particulier : suit la base)';
      else if (d) c = 'espèce représentée par une autre forme (dex au niveau espèce : LA, Deoxys) — convention lot 1/lot 2';
      else if (BATTLE(k)) c = 'forme de combat ou de monture';
      else c = 'ÉCART À EXAMINER : Pokédex présent, pokedata non obtenable';
      rows.push({ sens: 'Pokédex présent / pokedata non obtenable', ...base, classe: c });
    } else if (!p && o === true) {
      const gg = group(g);
      const sib = gg.some(h => h !== g && (gb[k].has(h) || (d && spPresent(sid, h))));
      let c;
      if (st.length && st.every(s => s === 'transfer')) c = 'transfert seul (HOME, Banque…)';
      else if (sib) c = 'extension de la même sauvegarde (forme présente dans un autre jeu du groupe)';
      else if (BATTLE(k)) c = 'forme de combat ou de monture';
      else if (!d && !gg.some(h => gb[String(sid)]?.has(h) || dexSet[h].has(sid))) c = 'forme d’une espèce hors dex ou absente (le Pokédex ne suit le hors dex qu’au niveau espèce)';
      else if (st.length && st.every(s => s === 'form-change')) c = 'changement de forme en combat seulement';
      else c = 'ÉCART À EXAMINER : pokedata obtenable, Pokédex absent';
      rows.push({ sens: 'pokedata obtenable / Pokédex absent', ...base, classe: c });
    } else if (p && o === true && st.length && st.every(s => s === 'transfer')) {
      rows.push({ sens: 'les deux présents, mais transfert seul côté pokedata', ...base, classe: dexSet[g].has(sid) ? 'espèce dans le Pokédex régional du jeu' : 'espèce hors du Pokédex régional du jeu' });
    }
  }
}
// Espèces marquées za, hors dex/za.json
const zaHors = E.filter(e => isDefault(e) && gb[e.k].has('za') && !dexSet.za.has(e.id)).map(e => {
  const k = e.k; const st = [...(ST.get(k + '|za') || [])].sort();
  return { espece: e.id, nom: e.n, zadlc: gb[k].has('zadlc'), zadlc_dex: dexSet.zadlc.has(e.id), statuts_za: st.join('+'), detail_za: [...(DET.get(k + '|za') || [])].join(' / '), obtainable_za: OBT.get(k + '|za') };
});
fs.mkdirSync(OUT, { recursive: true });
const counts = {};
for (const r of rows) { const key = r.sens + ' | ' + r.classe; counts[key] = (counts[key] || 0) + 1; }
const meta = { pokedata_data_version: last.data_version, pokedata_schema: last.schema_version, formes_pokedex: E.length, comparaisons_forme_jeu: nCmp, av_differents_de_gb: avDiff, comptes: counts };
fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify({ ...meta, especes_za_hors_dex_za: zaHors, lignes: rows }, null, 1) + '\n');
const L = ['# Contrôle Pokédex ↔ pokedata — lot 2b (formes jeu par jeu, champ obtainable)', '', 'Généré par `node build/compare-pokedata-2b.mjs` (lecture seule).', '',
  `- pokedata : **${last.data_version}** (schéma ${last.schema_version})`, `- Formes du Pokédex : ${E.length} ; comparaisons forme × jeu : ${nCmp} (frlgsw exclu : obtainable absent)`,
  `- sp.f[k].av différent de core.e.gb : ${avDiff}`, '', '## Comptes', '', '| Sens | Classe | Nb |', '|---|---|---|'];
for (const [k, v] of Object.entries(counts).sort()) { const [a, b] = k.split(' | '); L.push(`| ${a} | ${b} | ${v} |`); }
L.push('', '## Lignes à examiner et transfert seul avec présence côté Pokédex', '');
for (const r of rows.filter(r => r.classe.startsWith('ÉCART') || r.classe === 'forme de combat ou de monture' || r.sens.startsWith('les deux'))) L.push(`- ${r.sens} : ${r.forme} ${r.nom} @${r.jeu} [${r.statuts}${r.detail ? ' ; ' + r.detail : ''}] — ${r.classe}`);
L.push('', '## Espèces (forme par défaut) marquées za dans le Pokédex mais absentes de dex/za.json', '', '| Espèce | Nom | zadlc | dex zadlc | statuts pokedata en za | détail |', '|---|---|---|---|---|---|');
for (const z of zaHors) L.push(`| ${z.espece} | ${z.nom} | ${z.zadlc ? 'oui' : 'non'} | ${z.zadlc_dex ? 'oui' : 'non'} | ${z.statuts_za} | ${z.detail_za} |`);
const man = path.join(OUT, 'analyse.md'); if (fs.existsSync(man)) L.push('', fs.readFileSync(man, 'utf8'));
fs.writeFileSync(path.join(OUT, 'rapport.md'), L.join('\n') + '\n');
console.log(JSON.stringify(meta, null, 1));
