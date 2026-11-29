// v60.41 : Méga-Mélodelfe attaquant des raids GO (Pouvoir Lunaire+, simulation docs/sim.js).
// Idempotent : node fix-v60-41.mjs
// Ne pas lancer build-data.mjs ni test.mjs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { applyElite } from './rank-elite.mjs';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const D = path.join(ROOT, 'docs/data');
const K = '36-mega';
const PLUS = 'MOONBLAST_PLUS';
const PLUS_FR = 'Pouvoir Lunaire+';
const GO_BLOCK = {
  a: 253, d: 205, s: 216, m50: 4266, m51: 4316,
  t: ['fairy', 'flying'], bd: 1,
  fm: ['CHARGE_BEAM_FAST', 'ZEN_HEADBUTT_FAST', 'CHARM_FAST', 'FAIRY_WIND_FAST'],
  cm: ['DAZZLING_GLEAM', 'PSYCHIC', 'MOONBLAST', 'METEOR_MASH', 'SWIFT', 'DRAINING_KISS', PLUS],
  fe: ['POUND_FAST'],
  th: [10000, 25], r: 1, sh: ['mega']
};
const MOVE_RAID = [PLUS_FR, 'fairy', 160, 100, 4000, 0];
const MOVE_PVP = [80, 50, 0]; // PvPoke / Game Master combatMove
const log = [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function writeJson(p, o) { fs.writeFileSync(p, JSON.stringify(o)); }

// ---- 1. go.json : Pouvoir Lunaire+ ----
const goPath = path.join(D, 'go.json');
const go = JSON.parse(fs.readFileSync(goPath, 'utf8'));
if (!same(go.moves[PLUS], MOVE_RAID)) {
  go.moves[PLUS] = MOVE_RAID;
  log.push(go.moves[PLUS] ? 'go.json : Pouvoir Lunaire+ mis à jour' : 'go.json : Pouvoir Lunaire+ ajouté');
  writeJson(goPath, go);
} else log.push('go.json : Pouvoir Lunaire+ déjà à jour');

// ---- 2. pvp-moves.json : stats combats de dresseurs ----
const pvpPath = path.join(D, 'pvp-moves.json');
const pvp = JSON.parse(fs.readFileSync(pvpPath, 'utf8'));
if (!same(pvp.m[PLUS], MOVE_PVP)) {
  pvp.m[PLUS] = MOVE_PVP;
  writeJson(pvpPath, pvp);
  log.push('pvp-moves.json : Pouvoir Lunaire+ (80 / 50) ajouté');
} else log.push('pvp-moves.json : Pouvoir Lunaire+ déjà à jour');

// ---- 3. fiche sp/36.json ----
const spPath = path.join(D, 'sp/36.json');
const sp = JSON.parse(fs.readFileSync(spPath, 'utf8'));
if (!sp.f[K]) throw new Error('forme 36-mega absente de sp/36.json');
if (!same(sp.f[K].go, GO_BLOCK)) {
  sp.f[K].go = { ...GO_BLOCK };
  writeJson(spPath, sp);
  log.push('sp/36.json : données GO de Méga-Mélodelfe écrites (253/205/216, PC 4266/4316)');
} else log.push('sp/36.json : données GO déjà à jour');

// ---- 4. go-templates.json ----
const tplPath = path.join(ROOT, 'build/go-templates.json');
const tpl = JSON.parse(fs.readFileSync(tplPath, 'utf8'));
const TPL = ['V0036_POKEMON_CLEFABLE_NORMAL', 'TEMP_EVOLUTION_MEGA'];
if (!same(tpl.keys[K], TPL)) {
  const keys = {};
  for (const [k, v] of Object.entries(tpl.keys)) {
    keys[k] = v;
    if (k === '36') keys[K] = TPL;
  }
  if (!keys[K]) keys[K] = TPL;
  tpl.keys = keys;
  fs.writeFileSync(tplPath, JSON.stringify(tpl, null, 2) + '\n');
  log.push('go-templates.json : 36-mega relié au Game Master');
} else log.push('go-templates.json : 36-mega déjà relié');

// ---- 5. Simulation docs/sim.js contre tous les boss de rank-raid.json ----
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'docs/sim.js'), 'utf8'));
const S = globalThis.PKSIM;
S.setMoves(go.moves);

const rrPath = path.join(D, 'rank-raid.json');
const rr = JSON.parse(fs.readFileSync(rrPath, 'utf8'));
const USE = 0.6, XN = 80, XMIN = 0.4;
const mi = k => { const i = rr.mv.indexOf(k); if (i >= 0) return i; rr.mv.push(k); return rr.mv.length - 1; };
let fi = rr.F.findIndex(x => x[0] === K && x[1] === 0);
if (fi < 0) { rr.F.push([K, 0]); fi = rr.F.length - 1; log.push('rank-raid.json : forme 36-mega ajoutée'); }

const fasts = [...GO_BLOCK.fm, ...GO_BLOCK.fe];
const charges = [...GO_BLOCK.cm];
const atk = { a: GO_BLOCK.a, d: GO_BLOCK.d, s: GO_BLOCK.s, t: GO_BLOCK.t, sh: false, lv: 40, iv: [15, 15, 15] };

const per = { n: [], s: [] }; // per boss: { score, f, c, pctN, pctS }
const t0 = Date.now();
for (let j = 0; j < rr.B.length; j++) {
  const bs = rr.BS[j];
  const B = { a: bs[0], d: bs[1], t: rr.B[j][3], fm: bs[2], cm: bs[3], cpm: bs[4], shadow: !!bs[5] };
  let best = { score: 0, f: fasts[0], c: charges[0] };
  let bestPP = { score: 0, f: fasts[0], c: charges[0] };
  for (const f of fasts) for (const c of charges) {
    const score = S.raidScore({ ...atk, f, c }, B);
    if (score > best.score) best = { score, f, c };
    const scoreP = S.raidScore({ ...atk, f, c, pp: 1.3 }, B);
    if (scoreP > bestPP.score) bestPP = { score: scoreP, f, c };
  }
  per.n[j] = { ...best, pp: bestPP };
  per.s[j] = { ...best, pp: bestPP }; // pas d’obscur
  if ((j + 1) % 30 === 0 || j === rr.B.length - 1) {
    console.log(`sim ${j + 1}/${rr.B.length} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
}

function pct(x) { return Math.round(x * 1000) / 10; }

// Si Méga-Mélodelfe devient n° 1 d’un boss, on met à jour TOP et on recalcule les % déjà stockés.
for (const pool of ['n', 's']) {
  const tops = rr.TOP[pool];
  for (let j = 0; j < rr.B.length; j++) {
    const sc = per[pool][j].score;
    if (sc > tops[j] + 1e-9) {
      const old = tops[j];
      const ratio = old / sc;
      tops[j] = sc;
      const scale = row => { row[3] = pct((row[3] / 100) * ratio); return row; };
      rr.P[pool].b[j] = rr.P[pool].b[j].map(r => scale(r.slice()));
      if (rr.P[pool].x) rr.P[pool].x[j] = rr.P[pool].x[j].map(r => scale(r.slice()));
      log.push(`TOP ${pool} boss ${rr.B[j][1]} (${rr.B[j][2]}) : Méga-Mélodelfe n° 1, % recalculés`);
    }
    per[pool][j].pct = sc / tops[j];
  }
}

function insertBossLists(pool) {
  const P = rr.P[pool];
  for (let j = 0; j < rr.B.length; j++) {
    const row = [fi, mi(per[pool][j].f), mi(per[pool][j].c), pct(per[pool][j].pct)];
    const all = [...P.b[j], ...(P.x[j] || [])].filter(r => r[0] !== fi);
    all.push(row);
    all.sort((a, b) => b[3] - a[3]);
    P.b[j] = all.slice(0, 20);
    P.x[j] = all.slice(20, XN).filter(r => r[3] / 100 >= XMIN);
  }
}

function recount(pool, idx) {
  const P = rr.P[pool];
  let n1 = 0, nu = 0, best = 0, sets = {};
  for (const j of idx) {
    const r = per[pool][j];
    if (r.pct < USE) continue;
    const merged = [...P.b[j], ...(P.x[j] || [])];
    const pos = merged.findIndex(x => x[0] === fi);
    if (pos === 0) n1++;
    nu++;
    best = Math.max(best, r.pct);
    const i = `${r.f}|${r.c}`;
    sets[i] = (sets[i] || 0) + (pos === 0 ? 1000 : 0) + r.pct;
  }
  const bestSet = Object.entries(sets).sort((a, b) => b[1] - a[1])[0];
  const [f, c] = bestSet ? bestSet[0].split('|') : [per[pool][0].f, per[pool][0].c];
  return { n1, nu, best, f, c, row: [fi, mi(f), mi(c), n1, nu, pct(best)] };
}

function insertRank(list, row, limit) {
  const rest = list.filter(r => r[0] !== fi);
  rest.push(row);
  rest.sort((a, b) => b[3] - a[3] || b[4] - a[4] || b[5] - a[5]);
  return rest.slice(0, limit);
}

for (const pool of ['n', 's']) {
  insertBossLists(pool);
  const all = rr.B.map((_, j) => j);
  const g = recount(pool, all);
  rr.P[pool].g = insertRank(rr.P[pool].g, g.row, 100);
  const types = {};
  rr.B.forEach((b, j) => b[3].forEach(t => (types[t] ||= []).push(j)));
  for (const [t, idx] of Object.entries(types)) {
    const rec = recount(pool, idx);
    const cur = rr.P[pool].t[t];
    const nb = cur ? cur[0] : idx.length;
    const rows = cur ? cur[1].slice() : [];
    rr.P[pool].t[t] = [nb, insertRank(rows, rec.row, 30)];
  }
}

writeJson(rrPath, rr);
applyElite(['rank-raid.json']);
log.push('rank-raid.json : classement recomputé avec Méga-Mélodelfe (sim.js, niv. 40, Méga de base)');

// ---- 6. raid-moves.json : liste « Selon le boss » de la fiche ----
const rmPath = path.join(D, 'raid-moves.json');
const rm = JSON.parse(fs.readFileSync(rmPath, 'utf8'));
const rmi = k => { const i = rm.mvk.indexOf(k); if (i >= 0) return i; rm.mvk.push(k); return rm.mvk.length - 1; };
const groups = new Map();
let nUseful = 0;
const setCount = {};
for (let j = 0; j < rr.B.length; j++) {
  const r = per.n[j];
  if (r.pct < USE) continue;
  nUseful++;
  const key = r.f + '|' + r.c;
  setCount[key] = (setCount[key] || 0) + 1;
  if (!groups.has(key)) groups.set(key, [rmi(r.f), rmi(r.c), []]);
  groups.get(key)[2].push([j, Math.round(r.pct * 100)]);
}
const blN = [...groups.values()].sort((a, b) => b[2].length - a[2].length);
rm.bl ||= {};
rm.bl[K] = { n: blN };
const mainKey = Object.entries(setCount).sort((a, b) => b[1] - a[1])[0]?.[0] || (fasts[0] + '|' + PLUS);
const [mf, mc] = mainKey.split('|');
const n1 = setCount[mainKey] || 0; // boss utiles où ce moveset est le meilleur de la forme
const fr = k => go.moves[k][0] + ((GO_BLOCK.fe || []).includes(k) || (GO_BLOCK.ce || []).includes(k) ? '†' : '');
const pp = per.n[0]?.pp;
const pLine = `${fr(pp?.f || mf)} + ${fr(pp?.c || mc)}`.replace(/†/g, '†');
const l = blN.map(([fi2, ci2, L]) => {
  const f = rm.mvk[fi2], c = rm.mvk[ci2];
  const names = L.map(([j]) => rr.B[j][1] + (rr.B[j][2] && !/Méga|Super|5★|6★/.test(rr.B[j][2]) ? '' : ''));
  return [go.moves[c][1], fr(f).replace('†', ''), fr(c).replace('†', ''), L.map(([j]) => {
    const b = rr.B[j];
    return b[1] + (b[2] === 'obscur' || /obscur/i.test(b[2]) ? '' : '');
  })];
});
// r.n.l : noms de boss pour le résumé par type (comme les autres Méga)
rm.r ||= {};
rm.r[K] = {
  n: {
    m: [fr(mf).replace('†', ''), fr(mc).replace('†', '')],
    n: nUseful,
    w: n1,
    l: blN.map(([fi2, ci2, L]) => {
      const f = rm.mvk[fi2], c = rm.mvk[ci2];
      return [go.moves[c][1], fr(f), fr(c), L.map(([j]) => {
        const b = rr.B[j];
        return b[1];
      })];
    }),
    p: `${fr(pp?.f || mf)} + ${fr(pp?.c || PLUS)}`
  }
};
writeJson(rmPath, rm);
log.push(`raid-moves.json : utile contre ${nUseful} / ${rr.B.length} boss (moveset principal ${fr(mf)} + ${fr(mc)})`);

// ---- 7. Rapport de classement ----
const rr2 = JSON.parse(fs.readFileSync(rrPath, 'utf8')); // après applyElite
const fairyForms = [];
for (const [i, [k, sh]] of rr2.F.entries()) {
  if (sh) continue;
  const id = parseInt(k, 10);
  let t;
  try { t = JSON.parse(fs.readFileSync(path.join(D, `sp/${id}.json`), 'utf8')).f[k]?.go?.t; } catch { t = null; }
  if (t && t.includes('fairy')) fairyForms.push(k);
}
const gRow = rr2.P.n.g.findIndex(r => r[0] === fi);
const g = gRow >= 0 ? rr2.P.n.g[gRow] : recount('n', rr.B.map((_, j) => j)).row;
const fairyRank = [];
for (const k of fairyForms) {
  const i = rr2.F.findIndex(x => x[0] === k && x[1] === 0);
  const row = rr2.P.n.g.find(r => r[0] === i) || null;
  fairyRank.push({ k, i, row, n1: row ? row[3] : -1, nu: row ? row[4] : -1, best: row ? row[5] : -1 });
}
// Classement Fée : d’après les boss faibles à Fée (ténèbres, dragon, combat), même ordre n1 / nu / best
const weakToFairy = rr.B.map((b, j) => [b, j]).filter(([b]) => b[3].some(t => t === 'dark' || t === 'dragon' || t === 'fighting')).map(([, j]) => j);
const recFairy = recount('n', weakToFairy);
const typeRanks = {};
for (const t of ['dark', 'dragon', 'fighting', 'fairy']) {
  const L = rr2.P.n.t[t]?.[1] || [];
  const p = L.findIndex(r => r[0] === fi);
  typeRanks[t] = p >= 0 ? { rank: p + 1, row: L[p], nBoss: rr2.P.n.t[t][0] } : null;
}

const report = {
  date: '2026-11-29',
  attacker: K,
  stats: GO_BLOCK,
  bestMoveset: { f: mf, c: mc, fr: `${fr(mf)} + ${fr(mc)}` },
  superMaxMoveset: { f: pp?.f, c: pp?.c, fr: `${fr(pp?.f || mf)} + ${fr(pp?.c || mc)}` },
  useful: nUseful,
  bosses: rr.B.length,
  n1all: n1,
  global: gRow >= 0 ? { rank: gRow + 1, n1: g[3], nu: g[4], best: g[5], outOf: rr2.P.n.g.length } : { rank: null, note: 'hors top 100', n1: g[3], nu: g[4], best: g[5] },
  typeBoss: typeRanks,
  vsWeakToFairy: { nBoss: weakToFairy.length, n1: recFairy.n1, nu: recFairy.nu, best: recFairy.best, moveset: `${fr(recFairy.f)} + ${fr(recFairy.c)}` },
  fairyAttackersInTop100: fairyRank.filter(x => x.row).sort((a, b) => b.n1 - a.n1 || b.nu - a.nu || b.best - a.best).map((x, i) => ({ rankAmongListed: i + 1, k: x.k, n1: x.n1, nu: x.nu, best: x.best })),
  perBoss: per.n.map((r, j) => ({ k: rr.B[j][0], n: rr.B[j][1], tier: rr.B[j][2], types: rr.B[j][3], score: Math.round(r.score * 1000) / 1000, pct: pct(r.pct), f: r.f, c: r.c, useful: r.pct >= USE }))
};
const cache = path.join(ROOT, 'build/cache/v60-41');
fs.mkdirSync(cache, { recursive: true });
fs.writeFileSync(path.join(cache, 'classement.json'), JSON.stringify(report, null, 2) + '\n');

log.forEach(l => console.log('• ' + l));
console.log('Global :', report.global);
console.log('Utile :', nUseful, '/', rr.B.length, '· n° 1 :', n1, '· moveset', report.bestMoveset.fr);
console.log('Rapport : build/cache/v60-41/classement.json');
