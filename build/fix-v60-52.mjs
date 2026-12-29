// v60.52 : Méga-Momartik, boss et attaquant des raids GO (Ball’Météo+), Journée Super Méga-Raids du 09/01/2027.
// Idempotent : node build/fix-v60-52.mjs. Modifie les classements existants sans les régénérer (conserve v60.41).
// Sources : pokedata 2026.12.29.2, Game Master du 28/12/2026 (TEMP_EVOLUTION_MEGA_V0478_POKEMON_FROSLASS),
// annonce officielle https://pokemongo.com/fr/news/froslass-super-mega-raid-day-2027, PvPoke.
// pokedata : 478-mega pointe vers TEMP_EVOLUTION_MEGA_V0478_POKEMON_FROSLASS via go_pokemon.extra.mega_move ; go_move.move_id = 311 (Ball’Météo).
// Il n’y a pas de ligne go_learnset pour cette attaque « + », réservée à la forme Méga.
// Ne pas lancer build-data.mjs ni test.mjs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { applyElite } from './rank-elite.mjs';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const D = path.join(ROOT, 'docs/data');
const K = '478-mega';
const PLUS = 'WEATHER_BALL_PLUS';
const PLUS_FR = 'Ball’Météo+';
const RELEASE = '2027-01-09';
const GO_BLOCK = {
  a: 289, d: 194, s: 172, m50: 4243, m51: 4294,
  t: ['ice', 'ghost'], bd: 3,
  fm: ['POWDER_SNOW_FAST', 'HEX_FAST'],
  cm: ['AVALANCHE', 'CRUNCH', 'SHADOW_BALL', 'TRIPLE_AXEL', PLUS],
  th: [50000, 50], r: 0, rf: RELEASE, sh: ['mega'], shf: RELEASE
};
const MOVE_RAID = [PLUS_FR, 'ice', 125, 100, 1500, 0];
const MOVE_PVP = [50, 35, 0]; // Game Master combatMove
const USE = 0.6, XN = 80, XMIN = 0.4;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const pct = x => Math.round(x * 1000) / 10;
const bossOf = (rr, j) => { const b = rr.BS[j]; return { a: b[0], d: b[1], t: rr.B[j][3], fm: b[2], cm: b[3], cpm: b[4], shadow: !!b[5] }; };
const cmpRank = (a, b) => b[3] - a[3] || b[4] - a[4] || b[5] - a[5];

function simulateAttacker(S, j, B) {
  const fasts = [...GO_BLOCK.fm, ...(GO_BLOCK.fe || [])];
  const charges = [...GO_BLOCK.cm, ...(GO_BLOCK.ce || [])];
  const atk = { a: GO_BLOCK.a, d: GO_BLOCK.d, s: GO_BLOCK.s, t: GO_BLOCK.t, sh: false, lv: 40, iv: [15, 15, 15] };
  let best = { score: 0, f: fasts[0], c: charges[0] };
  let bestPP = { score: 0, f: fasts[0], c: charges[0] };
  for (const f of fasts) for (const c of charges) {
    const score = S.raidScore({ ...atk, f, c }, B);
    if (score > best.score) best = { score, f, c };
    const scoreP = S.raidScore({ ...atk, f, c, pp: 1.3 }, B);
    if (scoreP > bestPP.score) bestPP = { score: scoreP, f, c };
  }
  return { ...best, pp: bestPP };
}

if (!isMainThread) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'docs/sim.js'), 'utf8'));
  const S = globalThis.PKSIM;
  S.setMoves(workerData.moves);
  const boss = [], counters = [];
  for (const x of workerData.bosses) boss.push({ j: x.j, r: simulateAttacker(S, x.j, x.B) });
  for (const x of workerData.counters) {
    let best = { i: x.i, k: x.k, sh: x.sh, kind: x.kind, score: 0, f: x.sets[0][0], c: x.sets[0][1] };
    for (const [f, c] of x.sets) {
      const score = Math.round(S.raidScore({ a: x.a, d: x.d, s: x.s, t: x.t, f, c, sh: !!x.sh, lv: 40, iv: [15, 15, 15] }, workerData.B) * 1000) / 1000;
      if (score > best.score) best = { ...best, score, f, c };
    }
    counters.push(best);
  }
  parentPort.postMessage({ boss, counters });
} else {
  await main();
}

function save(p, o, indent) {
  const old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  const nl = old.endsWith('\n') ? '\n' : '';
  const text = JSON.stringify(o, null, indent) + nl;
  if (old !== text && (!old || !same(JSON.parse(old), o))) fs.writeFileSync(p, text);
}

async function main() {
  const spPath = path.join(D, 'sp/478.json');
  const sp = read(spPath);
  if (!sp.f[K]) throw new Error('forme 478-mega absente de sp/478.json');

  // Sortie annoncée : l’appli affiche la forme comme sortie à partir du 09/01/2027.
  const ovPath = path.join(ROOT, 'build/go-overrides.json');
  const ov = read(ovPath);
  const laterReleased = ov.megaReleased.keys.includes(K);
  const block = laterReleased ? { ...GO_BLOCK, r: 1 } : { ...GO_BLOCK };
  if (laterReleased) { delete block.rf; delete block.shf; }
  else {
    ov.upcoming ||= { keys: {} };
    ov.upcoming.keys[K] = { from: RELEASE, shinyFrom: RELEASE };
    save(ovPath, ov, 1);
  }

  const goPath = path.join(D, 'go.json'), go = read(goPath);
  go.moves[PLUS] = MOVE_RAID;
  save(goPath, go);

  const pvpPath = path.join(D, 'pvp-moves.json'), pvp = read(pvpPath);
  pvp.m[PLUS] = MOVE_PVP;
  save(pvpPath, pvp);

  sp.f[K].go = block;
  save(spPath, sp);

  const corePath = path.join(D, 'core.json'), core = read(corePath);
  const entry = core.e.find(e => e.k === K);
  if (!entry) throw new Error('forme 478-mega absente de core.json');
  if (laterReleased) { entry.go = 1; delete entry.gof; }
  else { delete entry.go; entry.gof = RELEASE; }
  save(corePath, core);

  const tplPath = path.join(ROOT, 'build/go-templates.json');
  const tplText = fs.readFileSync(tplPath, 'utf8'), tpl = JSON.parse(tplText);
  const TPL = ['V0478_POKEMON_FROSLASS_NORMAL', 'TEMP_EVOLUTION_MEGA'];
  if (!tpl.keys[K]) {
    const baseLine = '"478":' + JSON.stringify(tpl.keys['478']) + ',';
    if (!tpl.keys['478'] || !tplText.includes(baseLine)) throw new Error('modèle 478 absent de go-templates.json');
    fs.writeFileSync(tplPath, tplText.replace(baseLine, baseLine + '\n' + JSON.stringify(K) + ':' + JSON.stringify(TPL) + ','));
  } else if (!same(tpl.keys[K], TPL)) throw new Error('modèle 478-mega inattendu');

  const rbPath = path.join(ROOT, 'build/raid-bosses.json'), rb = read(rbPath);
  const tier = rb.tiers['Super Méga'];
  const BOSS = {
    k: K, n: 'Méga-Momartik', tier: 'Super Méga', hp: tier.hp, cpm: tier.cpm,
    src: 'Super Méga-Raid : Journée Super Méga-Raids du 09/01/2027, 14h–17h (annonce officielle pokemongo.com, Leek Duck, Pokémon GO Hub, Game Master du 28/12/2026). PV : 25 000, CPM 0,7903 — valeurs par défaut du niveau Super Méga (build/raid-bosses.json → tiers) ; 25 000 PV aussi chez PogoHelp (lu le 29/12/2026). Statistiques 289/194/172 et type Glace/Spectre : pokedata 2026.12.29.2, Game Master du 28/12/2026 et PvPoke. Attaques du boss : celles de Momartik sans Ball’Météo+ (pokedata, Game Master, PogoHelp). Nombre de boucliers non confirmé : non affiché.',
    hpNote: '25 000 PV — niveau Super Méga (feuille Flyfunner, toutes les Super Méga) et PogoHelp',
    go: { t: [...GO_BLOCK.t], a: GO_BLOCK.a, d: GO_BLOCK.d, s: GO_BLOCK.s, fm: [...GO_BLOCK.fm], cm: GO_BLOCK.cm.filter(m => m !== PLUS) },
    _note: 'v60.52 : attaques du boss figées sur celles de la forme de base, sans Ball’Météo+ (liste de raid PogoHelp).'
  };
  const existingBoss = rb.bosses.findIndex(b => b.k === K);
  if (existingBoss >= 0) rb.bosses[existingBoss] = { ...rb.bosses[existingBoss], ...BOSS, ...(rb.bosses[existingBoss].shields ? { shields: rb.bosses[existingBoss].shields } : {}) };
  else rb.bosses.push(BOSS);
  save(rbPath, rb, 1);

  const docRbPath = path.join(D, 'raid-bosses.json'), docRb = read(docRbPath);
  const key = x => x;
  docRb.b = [...new Set(rb.bosses.map(x => x.k.replace(/-(mega|primal)(-[xy])?$|-crowned$/, '')))].sort((a, b) => {
    const na = parseInt(a, 10), nb = parseInt(b, 10);
    return na - nb || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
  });
  save(docRbPath, docRb);

  const rrPath = path.join(D, 'rank-raid.json'), rr = read(rrPath);
  const rmPath = path.join(D, 'raid-moves.json'), rm = read(rmPath);
  const inRank = rr.B.some(b => b[0] === K), inMoves = rm.rb.some(b => b[0] === K);
  if (inRank && inMoves && rr.F.some(f => f[0] === K && f[1] === 0) && rm.bl[K]) {
    console.log('v60.52 : Méga-Momartik déjà à jour dans les classements.');
    return;
  }
  if (inRank || inMoves || rr.F.some(f => f[0] === K)) throw new Error('état partiel des classements : restaurer les fichiers avant de relancer');
  if (rr.B.length + 1 !== rb.bosses.length || rr.B.some((b, j) => b.k !== undefined || b[0] !== rb.bosses[j].k)) throw new Error('raid-bosses.json ≠ rank-raid.json');

  const cache = {}, spOf = k => (cache[parseInt(k, 10)] ??= read(path.join(D, 'sp', parseInt(k, 10) + '.json'))).f[k];
  const input = read(path.join(ROOT, 'build/raid-attackers-v60-52.json'));
  const B = { a: BOSS.go.a, d: BOSS.go.d, t: BOSS.go.t, fm: BOSS.go.fm, cm: BOSS.go.cm, cpm: BOSS.cpm, shadow: false };
  const fasts = [...GO_BLOCK.fm], charges = [...GO_BLOCK.cm];
  const attackers = input.a.map(([k, sh, kind, fsI, csI]) => ({ k, sh, kind, sets: fsI.flatMap(f => csI.map(c => [input.mv[f], input.mv[c]])) }));
  attackers.push({ k: K, sh: 0, kind: 'm', sets: fasts.flatMap(f => charges.map(c => [f, c])) });
  const counters = attackers.map((x, i) => {
    const a = spOf(x.k).go;
    return { ...x, i, a: a.a, d: a.d, s: a.s, t: rr.TY[x.k] || a.t };
  });

  const N = 6, chunks = Array.from({ length: N }, () => ({ bosses: [], counters: [], moves: go.moves, B }));
  rr.B.forEach((_, j) => chunks[j % N].bosses.push({ j, B: bossOf(rr, j) }));
  chunks[0].bosses.push({ j: rr.B.length, B });
  counters.forEach((x, i) => chunks[i % N].counters.push(x));
  const results = await Promise.all(chunks.map(chunk => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: chunk });
    let received = false;
    w.on('message', m => { received = true; resolve(m); });
    w.on('error', reject);
    w.on('exit', code => { if (!received) reject(new Error('simulation interrompue (' + code + ')')); });
  })));
  const per = [];
  const scores = [];
  for (const m of results) {
    for (const x of m.boss) per[x.j] = x.r;
    for (const x of m.counters) scores[x.i] = x;
  }

  const mi = k => { const i = rr.mv.indexOf(k); if (i >= 0) return i; rr.mv.push(k); return rr.mv.length - 1; };
  const form = (k, sh) => { let i = rr.F.findIndex(x => x[0] === k && x[1] === sh); if (i < 0) { rr.F.push([k, sh]); i = rr.F.length - 1; } return i; };
  const previousElite = structuredClone(rr.E);
  const oldN = rr.B.length, newJ = oldN;
  const fi = form(K, 0);

  // Méga-Momartik attaquant contre les boss existants (même règle que v60.41).
  const changedTops = { n: new Map(), s: new Map() };
  for (const pool of ['n', 's']) {
    const P = rr.P[pool];
    for (let j = 0; j < oldN; j++) {
      const sc = per[j].score;
      if (sc > rr.TOP[pool][j] + 1e-9) {
        const ratio = rr.TOP[pool][j] / sc;
        changedTops[pool].set(j, { old: rr.TOP[pool][j], now: sc });
        rr.TOP[pool][j] = sc;
        const scale = row => { const r = row.slice(); r[3] = pct((r[3] / 100) * ratio); return r; };
        P.b[j] = P.b[j].map(scale);
        P.x[j] = P.x[j].map(scale);
        console.log('TOP ' + pool + ' boss ' + rr.B[j][1] + ' : Méga-Momartik n° 1');
      }
      per[j].pct = sc / rr.TOP[pool][j];
    }
  }

  function recount(idx) {
    let n1 = 0, nu = 0, best = 0;
    const sets = {};
    for (const j of idx) {
      const r = { ...per[j], pct: per[j].score / currentTop[j] };
      if (r.pct < USE) continue;
      const merged = [...rr.P[currentPool].b[j], ...(rr.P[currentPool].x[j] || [])];
      const first = merged[0]?.[0] === fi && Math.abs(r.score - currentTop[j]) <= 1e-3;
      if (first) n1++;
      nu++;
      best = Math.max(best, r.pct);
      const id = r.f + '|' + r.c;
      sets[id] = (sets[id] || 0) + (first ? 1000 : 0) + r.pct;
    }
    const bestSet = Object.entries(sets).sort((a, b) => b[1] - a[1])[0];
    const [f, c] = bestSet ? bestSet[0].split('|') : [per[0].f, per[0].c];
    return { f, c, row: [fi, mi(f), mi(c), n1, nu, pct(best)] };
  }

  for (const pool of ['n', 's']) {
    const P = rr.P[pool];
    for (let j = 0; j < oldN; j++) {
      const row = [fi, mi(per[j].f), mi(per[j].c), pct(per[j].score / rr.TOP[pool][j])];
      const before = [...P.b[j], ...(P.x[j] || [])];
      const all = [...before, row].sort((a, b) => b[3] - a[3]);
      // Les égalités conservent l’ordre existant ; seule une entrée réellement retenue modifie la liste.
      const kept = all.indexOf(row);
      if (kept < XN && (kept < 20 || row[3] / 100 >= XMIN)) {
        P.b[j] = all.slice(0, 20);
        P.x[j] = all.slice(20, XN).filter(r => r[3] / 100 >= XMIN);
      }
    }
  }

  // Nouveau boss : tous les attaquants de la simulation, Méga-Mélodelfe comprise.
  rr.B.push([K, BOSS.n, BOSS.tier, BOSS.go.t, ...(rb.bosses[newJ].shields ? [rb.bosses[newJ].shields] : [])]);
  rr.BS.push([B.a, B.d, B.fm, B.cm, B.cpm, 0]);
  rr.nb = rr.B.length;
  const lists = {};
  for (const pool of ['n', 's']) {
    const L = scores.filter(x => pool === 's' || !x.sh).sort((a, b) => b.score - a.score);
    const top = L[0].score;
    rr.TOP[pool].push(top);
    lists[pool] = L;
    const rows = L.slice(0, XN).map(x => [form(x.k, x.sh), mi(x.f), mi(x.c), pct(x.score / top)]);
    rr.P[pool].b.push(rows.slice(0, 20));
    rr.P[pool].x.push(rows.slice(20, XN).filter(r => r[3] / 100 >= XMIN));
  }

  var currentTop, currentPool;
  for (const pool of ['n', 's']) {
    const P = rr.P[pool];
    currentTop = rr.TOP[pool]; currentPool = pool;
    const L = lists[pool], top = rr.TOP[pool][newJ];
    const update = (list, idx, limit, kind) => {
      const out = list.map(row => {
        const r = row.slice();
        // Méga-Momartik ne devrait pas dépasser le meilleur attaquant d’un boss existant ;
        // si cela arrive, corriger les cumuls des autres attaquants à partir des listes conservées.
        for (const [j] of changedTops[pool]) {
          if (!idx.includes(j) || j === newJ) continue;
          const merged = [...P.b[j], ...(P.x[j] || [])];
          const x = merged.find(y => y[0] === r[0]);
          if (!x) continue;
          const prev = changedTops[pool].get(j);
          const oldPct = x[3] / 100 * prev.now / prev.old;
          if (oldPct >= 100 - 1e-9 && r[3] > 0) r[3]--;
          if (oldPct >= USE && x[3] / 100 < USE && r[4] > 0) r[4]--;
          if (r[5] === 100) {
            let m = 0;
            for (const q of idx) if (q !== newJ) for (const y of [...P.b[q], ...(P.x[q] || [])]) if (y[0] === r[0]) m = Math.max(m, y[3]);
            r[5] = m;
          }
        }
        const id = rr.F[r[0]];
        const pos = L.findIndex(x => x.k === id[0] && x.sh === id[1]);
        if (idx.includes(newJ) && pos >= 0 && L[pos].score / top >= USE) {
          if (pos === 0) r[3]++;
          r[4]++;
          r[5] = Math.max(r[5], pct(L[pos].score / top));
        }
        return r;
      });

      // Attaquants qui entrent dans le classement cumulé grâce au nouveau boss.
      if (idx.includes(newJ)) {
        const have = new Set(out.map(r => rr.F[r[0]].join('|')));
        for (let pos = 0; pos < L.length; pos++) {
          const x = L[pos];
          if (x.k === K || x.score / top < USE || have.has(rr.F[x.k === K ? 0 : rr.F.findIndex(f => f[0] === x.k && f[1] === x.sh)]?.join('|'))) continue;
          const old = rr.F.findIndex(f => f[0] === x.k && f[1] === x.sh);
          let n1 = pos === 0 ? 1 : 0, nu = 1, best = x.score / top;
          const sets = { [x.f + '|' + x.c]: (pos === 0 ? 1000 : 0) + x.score / top };
          for (const j of idx) {
            if (j === newJ || old < 0) continue;
            const merged = [...P.b[j], ...(P.x[j] || [])];
            const p = merged.findIndex(y => y[0] === old);
            if (p < 0) continue;
            const y = merged[p], r = y[3] / 100;
            if (r < USE) continue;
            if (p === 0) n1++;
            nu++; best = Math.max(best, r);
            const id = rr.mv[y[1]] + '|' + rr.mv[y[2]];
            sets[id] = (sets[id] || 0) + (p === 0 ? 1000 : 0) + r;
          }
          const candidate = [old, 0, 0, n1, nu, pct(best)];
          const sorted = [...out].sort(cmpRank);
          if (sorted.length < limit || cmpRank(candidate, sorted[limit - 1]) < 0) {
            const [f, c] = Object.entries(sets).sort((a, b) => b[1] - a[1])[0][0].split('|');
            candidate[0] = form(x.k, x.sh); candidate[1] = mi(f); candidate[2] = mi(c);
            out.push(candidate);
            console.log('Classement ' + pool + ' ' + kind + ' : ' + x.k + (x.sh ? ' obscur' : '') + ' entre dans le classement');
          }
        }
        const rec = recount(idx);
        if (rec.row[4] > 0) out.push(rec.row);
      }
      return out.sort(cmpRank).slice(0, limit);
    };
    const all = rr.B.map((_, j) => j);
    P.g = update(P.g, all, 100, 'global');
    for (const [t, cur] of Object.entries(P.t)) {
      if (!GO_BLOCK.t.includes(t)) continue;
      const idx = rr.B.flatMap((b, j) => b[3].includes(t) ? [j] : []);
      P.t[t] = [cur[0] + 1, update(cur[1], idx, 30, t)];
    }
    // Si Méga-Momartik change le meilleur score d’un boss existant, les autres cumuls restent cohérents.
    if (changedTops[pool].size) console.warn('Attention : vérifier les classements cumulés après changement du meilleur attaquant.');
  }

  save(rrPath, rr);
  applyElite(['rank-raid.json']);
  // Ne pas modifier les attaques exclusives des autres formes : seule Méga-Momartik est ajoutée ici.
  const ranked = read(rrPath);
  ranked.E = { ...previousElite };
  const ownElite = [...(block.fe || []), ...(block.ce || [])];
  if (ownElite.length) ranked.E[K] = ownElite;
  save(rrPath, ranked);

  // Fiches : nouveau boss ajouté aux listes « Selon le boss » (règle de build/dex-boss-lists.mjs).
  const rmi = k => { const i = rm.mvk.indexOf(k); if (i >= 0) return i; rm.mvk.push(k); return rm.mvk.length - 1; };
  rm.rb.push([K, BOSS.n, BOSS.tier]);
  const allTop = Math.max(...scores.map(x => x.score));
  const nmTop = Math.max(...scores.filter(x => x.kind !== 'm').map(x => x.score));
  for (const x of scores) {
    if (x.k === K) continue;
    const top = x.kind === 'm' ? allTop : nmTop;
    if (x.score < USE * top) continue;
    const p = x.sh ? 'o' : 'n';
    const groups = ((rm.bl[x.k] ||= {})[p] ||= []);
    let g = groups.find(g => rm.mvk[g[0]] === x.f && rm.mvk[g[1]] === x.c);
    if (!g) { g = [rmi(x.f), rmi(x.c), []]; groups.push(g); }
    g[2].push([newJ, Math.round(x.score / top * 100)]);
    groups.sort((a, b) => b[2].length - a[2].length);
  }

  const groups = new Map();
  let nUseful = 0;
  const setCount = {};
  for (let j = 0; j < rr.B.length; j++) {
    const r = per[j], ratio = r.score / rr.TOP.n[j];
    if (ratio < USE) continue;
    nUseful++;
    const id = r.f + '|' + r.c;
    setCount[id] = (setCount[id] || 0) + 1;
    if (!groups.has(id)) groups.set(id, [rmi(r.f), rmi(r.c), []]);
    groups.get(id)[2].push([j, Math.round(ratio * 100)]);
  }
  const blN = [...groups.values()].sort((a, b) => b[2].length - a[2].length);
  rm.bl[K] = { n: blN };
  const [mf, mc] = (Object.entries(setCount).sort((a, b) => b[1] - a[1])[0]?.[0] || (fasts[0] + '|' + PLUS)).split('|');
  const fr = k => go.moves[k][0];
  const pp = per[0]?.pp;
  rm.r[K] = { n: {
    m: [fr(mf), fr(mc)], n: nUseful, w: setCount[mf + '|' + mc] || 0,
    l: blN.map(([f, c, L]) => [go.moves[rm.mvk[c]][1], fr(rm.mvk[f]), fr(rm.mvk[c]), L.map(([j]) => rr.B[j][1])]),
    p: fr(pp?.f || mf) + ' + ' + fr(pp?.c || PLUS)
  } };
  save(rmPath, rm);

  const dir = path.join(ROOT, 'build/cache/v60-52');
  fs.mkdirSync(dir, { recursive: true });
  const report = {
    date: '2026-12-29', attacker: K, stats: block,
    bestMoveset: { f: mf, c: mc, fr: fr(mf) + ' + ' + fr(mc) },
    useful: nUseful, bosses: rr.B.length,
    counters: Object.fromEntries(['n', 's'].map(pool => [pool, lists[pool].slice(0, 10).map(x => ({ ...x, pct: pct(x.score / rr.TOP[pool][newJ]) }))])),
    perBoss: per.map((r, j) => ({ k: rr.B[j][0], n: rr.B[j][1], tier: rr.B[j][2], score: Math.round(r.score * 1000) / 1000, pct: pct(r.score / rr.TOP.n[j]), f: r.f, c: r.c, useful: r.score / rr.TOP.n[j] >= USE }))
  };
  fs.writeFileSync(path.join(dir, 'classement.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('v60.52 : Méga-Momartik ajouté ; utile comme attaquant contre ' + nUseful + ' / ' + rr.B.length + ' boss.');
}
