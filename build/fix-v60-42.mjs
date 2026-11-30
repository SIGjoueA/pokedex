// v60.42 : Évoli (133) comme boss 3★ des Combats Max (Lundi Max du 14 au 20/12/2026).
// Idempotent : ajoute 133 à max-bosses.json (paramètres communs 3★) et à B3 de max-bosses-build.mjs.
// Si rank-max.json a déjà le boss 133 avec le pool de chargées retenu, ne relance pas la simulation.
// Sinon, à partir de screenshots/max-v1/final/sim-p50-l40-v60.20.json (ou v60.42 déjà partiel),
// simule tous les movesets via docs/sim.js, régénère rank-max.json et les listes des fiches (dex-boss-lists.mjs).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const MB_PATH = path.join(ROOT, 'build/max-bosses.json');
const BUILD_PATH = path.join(ROOT, 'build/max-bosses-build.mjs');
const RM_PATH = path.join(ROOT, 'docs/data/rank-max.json');
const ENTRY = {
  key: '133', fr: 'Évoli', en: null, tier: 3, cpm: 0.5, hp: 10000, limit: 480, enrageAt: 300,
  atkMult: 1, rate: 10, date: '2024-09-18', enrage: 9, meMult: 1, meDec: 0,
  approx: [
    'paramètres communs à tous les boss 3★ (feuille No-Floats-Left, fin 2024)',
    'attaques ×9 après 300 s : à confirmer'
  ]
};
const MOVES = ['DIG', 'SWIFT', 'LAST_RESORT', 'BODY_SLAM'];

const mb = JSON.parse(fs.readFileSync(MB_PATH, 'utf8'));
const already = mb.bosses.find(b => b.key === '133');
if (!already) {
  const idx = mb.bosses.reduce((n, b, i) => b.tier === 3 ? i : n, -1);
  mb.bosses.splice(idx + 1, 0, ENTRY);
  fs.writeFileSync(MB_PATH, JSON.stringify(mb, null, 1) + '\n');
  console.log('v60.42 : 133 ajouté à max-bosses.json');
} else {
  const ok = already.tier === 3 && already.cpm === 0.5 && already.hp === 10000 && already.limit === 480
    && already.enrageAt === 300 && already.atkMult === 1 && already.rate === 10 && already.enrage === 9
    && already.meMult === 1 && already.meDec === 0;
  if (!ok) throw new Error('v60.42 : entrée 133 déjà présente mais paramètres incorrects');
  console.log('v60.42 : max-bosses.json déjà à jour');
}

let build = fs.readFileSync(BUILD_PATH, 'utf8');
if (!/\[\s*'133'\s*,\s*'Évoli'\s*\]/.test(build)) {
  const old = "['530','Minotaupe']];";
  if (!build.includes(old)) throw new Error('v60.42 : ancre B3 introuvable dans max-bosses-build.mjs');
  build = build.replace(old, "['530','Minotaupe'],['133','Évoli']];");
  fs.writeFileSync(BUILD_PATH, build);
  console.log('v60.42 : 133 ajouté à B3');
} else console.log('v60.42 : B3 déjà à jour');

const rm = JSON.parse(fs.readFileSync(RM_PATH, 'utf8'));
const j = rm.B.findIndex(b => b[0] === '133');
const movesOk = j >= 0 && JSON.stringify(rm.BS[j][10]) === JSON.stringify(MOVES);
if (movesOk) {
  console.log('v60.42 : rank-max.json a déjà Évoli, simulation inchangée');
  process.exit(0);
}

const srcs = [
  path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.42.json'),
  path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.20.json'),
];
const src = srcs.find(p => fs.existsSync(p));
if (!src) throw new Error('v60.42 : simulation source introuvable (sim-p50-l40-v60.20.json ou v60.42)');

vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'docs/sim.js'), 'utf8'));
const S = globalThis.PKSIM;
S.setMoves(JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data/go.json'))).moves);
const X = JSON.parse(fs.readFileSync(src));
const go = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data/sp/133.json'))).f['133'].go;
const b = JSON.parse(fs.readFileSync(MB_PATH)).bosses.find(x => x.key === '133');
const B = { a: go.a, d: go.d, t: go.t, hp: b.hp, cpm: b.cpm, atkMult: b.atkMult, meMult: b.meMult, rate: b.rate, limit: b.limit, enrageAt: b.enrageAt, enrage: b.enrage, moves: MOVES, meDec: b.meDec };
const inline = JSON.parse(fs.readFileSync(MB_PATH)).inline || {};
const cache = {};
const goOf = k => {
  if (cache[k] !== undefined) return cache[k];
  if (inline[k]) return (cache[k] = inline[k]);
  const sp = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data/sp', parseInt(k, 10) + '.json')));
  const g = sp.f[k]?.go;
  if (!g) throw new Error('v60.42 : pas de données GO pour ' + k);
  return (cache[k] = g);
};
if (!X.res['133'] || !X.bosses.some(x => x.key === '133')) {
  const res = {};
  for (let i = 0; i < X.sets.length; i++) {
    const s = X.sets[i], g = goOf(s.k);
    const r = S.maxEval({ a: g.a, d: g.d, s: g.s, t: g.t, f: s.f, c: s.c, k: s.k }, B);
    if (!r) throw new Error('v60.42 : maxEval nul pour ' + s.k);
    res[i] = r;
  }
  const boss = { key: '133', fr: 'Évoli', tier: 3, meDec: b.meDec, hp: b.hp, cpm: b.cpm, rate: b.rate, t: go.t, moves: MOVES, approx: b.approx };
  if (!X.bosses.some(x => x.key === '133')) {
    const idx = X.bosses.reduce((n, x, i) => x.tier === 3 ? i : n, -1);
    X.bosses.splice(idx + 1, 0, boss);
  }
  X.res['133'] = res;
  const out = path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.42.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(X));
  console.log('v60.42 : simulation Évoli écrite', X.sets.length, 'movesets,', X.bosses.length, 'boss');
} else console.log('v60.42 : simulation Évoli déjà présente');

const sim = path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.42.json');
if (!fs.existsSync(sim)) fs.copyFileSync(src, sim);
const lists = path.join(ROOT, 'build/dex-boss-lists.mjs');
let lst = fs.readFileSync(lists, 'utf8');
if (!lst.includes('sim-p50-l40-v60.42.json')) {
  lst = lst.replace(/sim-p50-l40-v60\.\d+\.json/g, 'sim-p50-l40-v60.42.json');
  fs.writeFileSync(lists, lst);
}
const run = (script, args = []) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'build', script), ...args], { stdio: 'inherit' });
  if (r.status) throw new Error('v60.42 : échec ' + script);
};
run('rank-max.mjs', [sim]);
run('dex-boss-lists.mjs', ['--max-only']);
console.log('v60.42 : rank-max.json et listes des fiches régénérés');
