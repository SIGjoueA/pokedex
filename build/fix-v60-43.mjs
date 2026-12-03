// v60.43 : Sabelette d’Alola (27-alola) et Magicarpe (129) comme boss 3★ des Combats Max
// (Lundis Max du 21/12 et du 28/12/2026). Idempotent.
// Ajoute les deux entrées à max-bosses.json (paramètres communs 3★) et à B3 de max-bosses-build.mjs.
// Si rank-max.json a déjà les deux boss avec le pool de chargées retenu, ne relance pas la simulation.
// Sinon, à partir de screenshots/max-v1/final/sim-p50-l40-v60.20.json (ou v60.42 / v60.43 déjà partiel),
// simule les movesets manquants via docs/sim.js, régénère rank-max.json et les listes des fiches
// (dex-boss-lists.mjs --max-only, pour ne pas écraser les listes raids).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const MB_PATH = path.join(ROOT, 'build/max-bosses.json');
const BUILD_PATH = path.join(ROOT, 'build/max-bosses-build.mjs');
const RM_PATH = path.join(ROOT, 'docs/data/rank-max.json');
const APPROX = [
  'paramètres communs à tous les boss 3★ (feuille No-Floats-Left, fin 2024)',
  'attaques ×9 après 300 s : à confirmer'
];
const COMMON = { en: null, tier: 3, cpm: 0.5, hp: 10000, limit: 480, enrageAt: 300, atkMult: 1, rate: 10, date: '2024-09-18', enrage: 9, meMult: 1, meDec: 0, approx: APPROX };
const BOSSES = [
  { key: '27-alola', fr: 'Sabelette d’Alola', moves: ['BLIZZARD', 'GYRO_BALL', 'NIGHT_SLASH'] },
  { key: '129', fr: 'Magicarpe', moves: ['STRUGGLE'] },
];
const paramsOk = b => b && b.tier === 3 && b.cpm === 0.5 && b.hp === 10000 && b.limit === 480
  && b.enrageAt === 300 && b.atkMult === 1 && b.rate === 10 && b.enrage === 9 && b.meMult === 1 && b.meDec === 0;

const mb = JSON.parse(fs.readFileSync(MB_PATH, 'utf8'));
let mbChanged = false;
for (const spec of BOSSES) {
  const already = mb.bosses.find(b => b.key === spec.key);
  if (!already) {
    const idx = mb.bosses.reduce((n, b, i) => b.tier === 3 ? i : n, -1);
    mb.bosses.splice(idx + 1, 0, { key: spec.key, fr: spec.fr, ...COMMON });
    mbChanged = true;
    console.log('v60.43 :', spec.key, 'ajouté à max-bosses.json');
  } else if (!paramsOk(already)) throw new Error('v60.43 : entrée ' + spec.key + ' déjà présente mais paramètres incorrects');
}
if (mbChanged) fs.writeFileSync(MB_PATH, JSON.stringify(mb, null, 1) + '\n');
else console.log('v60.43 : max-bosses.json déjà à jour');

let build = fs.readFileSync(BUILD_PATH, 'utf8');
if (!/\[\s*'27-alola'\s*,\s*'Sabelette d[’']Alola'\s*\]/.test(build) || !/\[\s*'129'\s*,\s*'Magicarpe'\s*\]/.test(build)) {
  const old = "['133','Évoli']];";
  if (!build.includes(old)) throw new Error('v60.43 : ancre B3 introuvable dans max-bosses-build.mjs');
  build = build.replace(old, "['133','Évoli'],['27-alola','Sabelette d’Alola'],['129','Magicarpe']];");
  fs.writeFileSync(BUILD_PATH, build);
  console.log('v60.43 : 27-alola et 129 ajoutés à B3');
} else console.log('v60.43 : B3 déjà à jour');

const rm = JSON.parse(fs.readFileSync(RM_PATH, 'utf8'));
const ready = BOSSES.every(spec => {
  const j = rm.B.findIndex(b => b[0] === spec.key);
  return j >= 0 && JSON.stringify(rm.BS[j][10]) === JSON.stringify(spec.moves);
});
if (ready) {
  console.log('v60.43 : rank-max.json a déjà Sabelette d’Alola et Magicarpe, simulation inchangée');
  process.exit(0);
}

const srcs = [
  path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.43.json'),
  path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.42.json'),
  path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.20.json'),
];
const src = srcs.find(p => fs.existsSync(p));
if (!src) throw new Error('v60.43 : simulation source introuvable');

vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'docs/sim.js'), 'utf8'));
const S = globalThis.PKSIM;
S.setMoves(JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data/go.json'))).moves);
const X = JSON.parse(fs.readFileSync(src));
const MB = JSON.parse(fs.readFileSync(MB_PATH));
const inline = MB.inline || {};
const gocache = {};
const goOf = k => {
  if (gocache[k] !== undefined) return gocache[k];
  if (inline[k]) return (gocache[k] = inline[k]);
  const sp = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/data/sp', parseInt(k, 10) + '.json')));
  const g = sp.f[k]?.go;
  if (!g) throw new Error('v60.43 : pas de données GO pour ' + k);
  return (gocache[k] = g);
};
const also = { key: '133', fr: 'Évoli', moves: ['DIG', 'SWIFT', 'LAST_RESORT', 'BODY_SLAM'] };
for (const spec of [also, ...BOSSES]) {
  if (X.res[spec.key] && X.bosses.some(b => b.key === spec.key)) continue;
  const go = goOf(spec.key);
  const b = MB.bosses.find(x => x.key === spec.key);
  if (!b) throw new Error('v60.43 : ' + spec.key + ' absent de max-bosses.json');
  const B = { a: go.a, d: go.d, t: go.t, hp: b.hp, cpm: b.cpm, atkMult: b.atkMult, meMult: b.meMult, rate: b.rate, limit: b.limit, enrageAt: b.enrageAt, enrage: b.enrage, moves: spec.moves, meDec: b.meDec };
  const res = {};
  for (let i = 0; i < X.sets.length; i++) {
    const s = X.sets[i], g = goOf(s.k);
    const r = S.maxEval({ a: g.a, d: g.d, s: g.s, t: g.t, f: s.f, c: s.c, k: s.k }, B);
    if (!r) throw new Error('v60.43 : maxEval nul pour ' + spec.key + ' / ' + s.k);
    res[i] = r;
  }
  const boss = { key: spec.key, fr: spec.fr, tier: 3, meDec: b.meDec, hp: b.hp, cpm: b.cpm, rate: b.rate, t: go.t, moves: spec.moves, approx: b.approx };
  if (!X.bosses.some(x => x.key === spec.key)) {
    const idx = X.bosses.reduce((n, x, i) => x.tier === 3 ? i : n, -1);
    X.bosses.splice(idx + 1, 0, boss);
  }
  X.res[spec.key] = res;
  console.log('v60.43 : simulation', spec.key, X.sets.length, 'movesets');
}
const special = ['133', '27-alola', '129'];
const others = X.bosses.filter(b => !special.includes(b.key));
const added = special.map(k => X.bosses.find(b => b.key === k)).filter(Boolean);
const last3 = others.reduce((n, b, i) => b.tier === 3 ? i : n, -1);
X.bosses = [...others.slice(0, last3 + 1), ...added, ...others.slice(last3 + 1)];
const out = path.join(ROOT, 'screenshots/max-v1/final/sim-p50-l40-v60.43.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(X));

const lists = path.join(ROOT, 'build/dex-boss-lists.mjs');
let lst = fs.readFileSync(lists, 'utf8');
if (!lst.includes('sim-p50-l40-v60.43.json')) {
  lst = lst.replace(/sim-p50-l40-v60\.\d+\.json/g, 'sim-p50-l40-v60.43.json');
  fs.writeFileSync(lists, lst);
}
const run = (script, args = []) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'build', script), ...args], { stdio: 'inherit' });
  if (r.status) throw new Error('v60.43 : échec ' + script);
};
run('rank-max.mjs', [out]);
run('dex-boss-lists.mjs', ['--max-only']);
console.log('v60.43 : rank-max.json et listes des fiches régénérés');
