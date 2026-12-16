#!/usr/bin/env node
// Contrôle lot 3, en lecture seule : évolutions du Pokédex (docs/data/evo.json) comparées à pokedata (evolution, evolution_method).
// Usage : node build/compare-pokedata-3.mjs [--pokedata=/workspace/pokedata-ro] [--out=build/cache/ctrl-3]
// Convention Pokédex : evo.json = arêtes [de, vers, détails[], GO?] ; clés de forme (évolutions propres aux formes régionales).
//   détail = {v, df, g, x[]} ; v = ordre de groupe de versions (core.games[].evo) ; pour un jeu, on garde les détails v <= ordre,
//   le plus récent par clé g (même règle que pickDetails dans app.js). x = texte FR de la méthode.
//   GO = 4e élément : c bonbons, i objet, km, dn, g sexe, q...
// pokedata : evolution (from_form_id -> to_form_id), evolution_method par jeu (trigger, min_level, item_id, held_item_id,
//   known_move_id, known_move_type_id, time_of_day, gender, conditions JSON) ; GO = game_id go, trigger go-candy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const PD = arg('pokedata', '/workspace/pokedata-ro'), OUT = path.resolve(ROOT, arg('out', 'build/cache/ctrl-3'));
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
const core = json('core.json'), GAMES = core.games, ORDER = Object.fromEntries(GAMES.map(g => [g.id, g.evo]));
const pkEvo = json('evo.json');
const pdEv = csv('evolution'), pdM = csv('evolution_method');
const names = {};
for (const r of csv('translation')) if (r.language_id === 'fr' && ['item', 'move', 'species'].includes(r.entity_type) && r.field === 'name' && !r.game_id) names[r.entity_type + ':' + r.entity_id] = r.text;
const itemFr = id => names['item:' + id] || ('objet#' + id), moveFr = id => names['move:' + id] || ('capacité#' + id);
const pkName = {}; for (const e of core.e) pkName[e.k] = e.n;
const lab = k => (pkName[k] || k) + ' (' + k + ')';

// ---------- Pokédex : détails retenus pour un jeu ----------
function pickDetails(d, order) {
  const cand = d.filter(x => x.v <= order), best = {};
  for (const x of cand) if (!(x.g in best) || x.v > best[x.g]) best[x.g] = x.v;
  return cand.filter(x => x.v === best[x.g]);
}
const norm = s => s.toLowerCase().replace(/[’']/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function pkSig(details) {
  const s = { level: new Set(), item: new Set(), held: new Set(), move: new Set(), trade: false, friend: false, time: new Set(), gender: new Set(), trig: new Set(), txt: [] };
  for (const d of details) {
    const t = d.x.join(', '); s.txt.push(t); const n = norm(t);
    let m;
    if ((m = /niv\. (\d+)/.exec(n))) s.level.add(+m[1]);
    if ((m = /utiliser ([^,]+)/.exec(t.toLowerCase()))) s.item.add(norm(m[1]).trim());
    if ((m = /en tenant ([^,]+)/.exec(t.toLowerCase()))) s.held.add(norm(m[1]).trim());
    if ((m = /en connaissant ([^,]+)/.exec(t.toLowerCase()))) s.move.add(norm(m[1]).trim());
    if (/echange/.test(n)) s.trade = true;
    if (/bonheur|affection/.test(n)) s.friend = true;
    if (/de jour/.test(n)) s.time.add('day'); if (/de nuit/.test(n)) s.time.add('night'); if (/crepuscule/.test(n)) s.time.add('dusk');
    if (/femelle uniquement/.test(n)) s.gender.add('female'); if (/male uniquement/.test(n)) s.gender.add('male');
  }
  return s;
}
function pdSig(rows) {
  const s = { level: new Set(), item: new Set(), held: new Set(), move: new Set(), trade: false, friend: false, time: new Set(), gender: new Set(), trig: new Set(), raw: [] };
  for (const r of rows) {
    const c = r.conditions ? JSON.parse(r.conditions) : {};
    s.trig.add(r.trigger);
    if (r.min_level) s.level.add(+r.min_level);
    if (r.item_id) s.item.add(norm(itemFr(r.item_id)));
    if (r.held_item_id) s.held.add(norm(itemFr(r.held_item_id)));
    if (r.known_move_id) s.move.add(norm(moveFr(r.known_move_id)));
    if (r.known_move_type_id) s.move.add('type:' + r.known_move_type_id);
    if (r.trigger === 'trade') s.trade = true;
    if (c.high_friendship || c.affection_points) s.friend = true;
    if (r.time_of_day) s.time.add(r.time_of_day);
    if (r.gender) s.gender.add(r.gender);
    s.raw.push([r.trigger, r.min_level, r.item_id && itemFr(r.item_id), r.held_item_id && itemFr(r.held_item_id), r.known_move_id && moveFr(r.known_move_id), r.time_of_day, r.gender, r.conditions].filter(Boolean).join(' '));
  }
  return s;
}
const setEq = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const show = s => [...s].join('/') || '—';

// ---------- arêtes ----------
const pkEdges = new Map(pkEvo.map(r => [r[0] + '>' + r[1], r]));
const pdEdges = new Map(pdEv.map(r => [r.from_form_id + '>' + r.to_form_id, r]));
const meth = new Map(); // edge -> game -> rows
for (const r of pdM) {
  const e = pdEv.find(x => x.id === r.evolution_id); if (!e) continue;
  const k = e.from_form_id + '>' + e.to_form_id;
  if (!meth.has(k)) meth.set(k, {});
  (meth.get(k)[r.game_id] ||= []).push(r);
}
const issues = [];
const add = (kind, edge, game, detail) => issues.push({ kind, edge, game, detail });
const speciesOf = k => k.split('-')[0];
const pkOnly = [...pkEdges.keys()].filter(k => !pdEdges.has(k)), pdOnly = [...pdEdges.keys()].filter(k => !pkEdges.has(k));

// ---------- par jeu ----------
let nGameCmp = 0;
for (const [k, r] of pkEdges) {
  if (!pdEdges.has(k)) continue;
  const mg = meth.get(k) || {};
  for (const g of GAMES) {
    const sel = pickDetails(r[2], g.evo);
    const rows = mg[g.id] || [];
    if (!sel.length && !rows.length) continue;
    if (!sel.length && rows.length) { add('presence-pokedata-seul', k, g.id, 'pokedata : ' + pdSig(rows).raw.join(' | ')); continue; }
    if (sel.length && !rows.length) { add('presence-pokedex-seul', k, g.id, 'Pokédex : ' + sel.map(x => x.x.join(', ')).join(' | ')); continue; }
    nGameCmp++;
    const a = pkSig(sel), b = pdSig(rows);
    const diffs = [];
    if (a.level.size && b.level.size && !setEq(a.level, b.level)) diffs.push(`niveau Pokédex ${show(a.level)} / pokedata ${show(b.level)}`);
    if (!setEq(a.item, b.item) && (a.item.size || b.item.size)) diffs.push(`objet Pokédex ${show(a.item)} / pokedata ${show(b.item)}`);
    if (!setEq(a.held, b.held) && (a.held.size || b.held.size)) diffs.push(`objet tenu Pokédex ${show(a.held)} / pokedata ${show(b.held)}`);
    if (a.trade !== b.trade) diffs.push(`échange Pokédex ${a.trade ? 'oui' : 'non'} / pokedata ${b.trade ? 'oui' : 'non'}`);
    if (!setEq(a.time, b.time)) diffs.push(`moment Pokédex ${show(a.time)} / pokedata ${show(b.time)}`);
    if (!setEq(a.gender, b.gender)) diffs.push(`sexe Pokédex ${show(a.gender)} / pokedata ${show(b.gender)}`);
    if (a.friend !== b.friend) diffs.push(`amitié/affection Pokédex ${a.friend ? 'oui' : 'non'} / pokedata ${b.friend ? 'oui' : 'non'}`);
    if (diffs.length) add('methode', k, g.id, diffs.join(' ; ') + ' || Pokédex : ' + a.txt.join(' | ') + ' || pokedata : ' + b.raw.join(' | '));
  }
}

// ---------- GO ----------
let nGo = 0; const goDiff = [];
for (const [k, r] of pkEdges) {
  const rows = (meth.get(k) || {}).go || [];
  const o = r[3];
  if (!o && !rows.length) continue;
  if (!o || !rows.length) { goDiff.push({ edge: k, detail: !o ? 'GO seulement côté pokedata : ' + rows.map(x => x.conditions).join(' | ') : 'GO seulement côté Pokédex : ' + JSON.stringify(o) }); continue; }
  nGo++;
  const alts = [o, ...(o.alt || [])];
  const pkC = new Set(alts.filter(x => x.c !== undefined).map(x => +x.c));
  const pdC = new Set(rows.map(x => x.conditions && JSON.parse(x.conditions).candy).filter(x => x !== undefined).map(Number));
  if (pkC.size && pdC.size && ![...pkC].some(c => pdC.has(c))) goDiff.push({ edge: k, detail: `bonbons Pokédex ${show(pkC)} / pokedata ${show(pdC)}` });
  const pkI = alts.some(x => x.i), pdI = rows.some(x => x.conditions && /go_item|lure/.test(x.conditions));
  if (pkI !== pdI) goDiff.push({ edge: k, detail: `objet GO Pokédex ${pkI ? alts.map(x => x.i).filter(Boolean).join('/') : 'non'} / pokedata ${pdI ? rows.map(x => x.conditions).join(' | ') : 'non'}` });
}

// ---------- sortie ----------
fs.mkdirSync(OUT, { recursive: true });
const kinds = {}; for (const i of issues) kinds[i.kind] = (kinds[i.kind] || 0) + 1;
const meta = { pokedata_data_version: last.data_version, pokedata_schema: last.schema_version, aretes_pokedex: pkEdges.size, aretes_pokedata: pdEdges.size, aretes_communes: [...pkEdges.keys()].filter(k => pdEdges.has(k)).length, comparaisons_arete_jeu: nGameCmp, comparaisons_go: nGo, aretes_pokedex_seul: pkOnly, aretes_pokedata_seul: pdOnly, comptes: kinds };
fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify({ ...meta, issues, go: goDiff }, null, 1) + '\n');
const L = ['# Contrôle Pokédex ↔ pokedata — lot 3 (évolutions)', '', 'Généré par `node build/compare-pokedata-3.mjs` (lecture seule).', '',
  `- pokedata : **${last.data_version}** (schéma ${last.schema_version})`,
  `- Arêtes d'évolution : Pokédex ${pkEdges.size}, pokedata ${pdEdges.size}, communes ${meta.aretes_communes}`,
  `- Comparaisons arête × jeu (méthode) : ${nGameCmp} ; comparaisons GO : ${nGo}`, '',
  '## Arêtes présentes d’un seul côté', '', '- Pokédex seul : ' + (pkOnly.map(k => k).join(', ') || 'aucune'), '- pokedata seul : ' + (pdOnly.join(', ') || 'aucune'), '',
  '## Écarts relevés', '', '| Type | Nb |', '|---|---|', ...Object.entries(kinds).map(([k, v]) => `| ${k} | ${v} |`), ''];
for (const i of issues) L.push(`- ${i.kind} : ${lab(i.edge.split('>')[0])} → ${lab(i.edge.split('>')[1])} @${i.game} — ${i.detail}`);
L.push('', '## GO', '');
for (const d of goDiff) L.push(`- ${d.edge} — ${d.detail}`);
const man = path.join(OUT, 'analyse.md'); if (fs.existsSync(man)) L.push('', fs.readFileSync(man, 'utf8'));
fs.writeFileSync(path.join(OUT, 'rapport.md'), L.join('\n') + '\n');
console.log(JSON.stringify({ ...meta, go_diffs: goDiff.length }));
