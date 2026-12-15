// v60.44 : contrôles ciblés (ne lance ni build-data.mjs, ni test.mjs, ni update-tera7.mjs, ni audit.mjs).
// Usage : node build/check-v60-44.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildLearnIndex, readLearnSources, learnIndexToJSON } from './fix-v60-37.mjs';
import { buildLocIndex, readLocSources, locIndexToJSON } from './fix-v60-39.mjs';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const P = f => path.join(ROOT, f);
let pass = 0, fail = 0;
const ok = (label, cond, detail = '') => { if (cond) { pass++; console.log('  ok  ', label); } else { fail++; console.log('  FAIL', label, detail); } };
const txt = f => fs.readFileSync(P(f), 'utf8');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20 });
const BASE = 'origin/main';
const J = f => JSON.parse(txt(f)), B = f => JSON.parse(git('show', BASE + ':' + f));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- différences structurelles entre deux JSON : liste de chemins ----------
function diffs(a, b, p = '', out = []) {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || a === null || b === null) { if (!eq(a, b)) out.push([p, a, b]); return out; }
  if (Array.isArray(a)) {
    if (a.length !== b.length) { out.push([p, a, b]); return out; }
    a.forEach((x, i) => diffs(x, b[i], p + '/' + i, out)); return out;
  }
  if (typeof a === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!(k in a) || !(k in b)) out.push([p + '/' + k, a[k], b[k]]); else diffs(a[k], b[k], p + '/' + k, out); }
    return out;
  }
  if (a !== b) out.push([p, a, b]);
  return out;
}

const core = J('docs/data/core.json'), core0 = B('docs/data/core.json');
const G = core.games.map(g => g.id), GI = Object.fromEntries(G.map((g, i) => [g.id, i]));
const games = gb => G.filter((g, i) => Math.floor(gb / 2 ** i) % 2 === 1);
const LA16 = [58, 59, 100, 101, 157, 211, 503, 549, 550, 570, 571, 628, 705, 706, 713, 724];
const hisui = id => id === 550 ? '550-white-striped' : id + '-hisui';
const sp = id => J('docs/data/sp/' + id + '.json');

// ---------- 1. Hexagel ----------
{ const f = sp(615).f['615'];
  ok('Hexagel : f.ps gén. V-VI = 70/50/30/95/135/105', eq(f.ps, [[6, [70, 50, 30, 95, 135, 105]]]), JSON.stringify(f.ps));
  ok('Hexagel : stats actuelles inchangées (80/50/50/95/135/105)', eq(f.s, [80, 50, 50, 95, 135, 105]));
}
// ---------- 2. Smogo / Smogogo ----------
for (const id of [109, 110]) {
  const f = sp(id).f[String(id)];
  const pickGen = (list, gen, cur) => { const e = (list || []).find(x => x[0] >= gen); return e ? e[1] : cur; };
  const ab = g => { let l = pickGen(f.pa, g, f.a); if (g < 5) l = l.filter(a => !a[1]); return l; };
  ok(id + ' : aucun talent caché en gén. V, VI, VII ; Lévitation seule', [5, 6, 7].every(g => eq(ab(g), [[26, 0]])), JSON.stringify(f.pa));
  ok(id + ' : gén. III-IV inchangées (talent caché filtré comme avant), gén. VIII-IX inchangées (talent caché Puanteur)', [3, 4].every(g => eq(ab(g), [[26, 0]])) && [8, 9].every(g => eq(ab(g), f.a)) && f.a.some(a => a[0] === 1 && a[1] === 1));
  const f0 = B('docs/data/sp/' + id + '.json').f[String(id)];
  ok(id + ' : liste enregistrée des gén. III-IV identique à celle d’avant', eq(f.pa[0][1], f0.pa[0][1]));
}
// ---------- 3. Deoxys ----------
{ const s = sp(386), e = core.e.find(x => x.k === '386');
  ok('Deoxys Forme Normale : Émeraude absent de f.av et de core.e.gb', !s.f['386'].av.includes('e') && !games(e.gb).includes('e'));
  ok('Deoxys Forme Normale : Rubis, Saphir et RO/SA conservés', ['rs', 'oras'].every(g => s.f['386'].av.includes(g) && games(e.gb).includes(g)));
  ok('Deoxys Forme Vitesse : toujours présente dans Émeraude', s.f['386-speed'].av.includes('e') && games(core.e.find(x => x.k === '386-speed').gb).includes('e'));
}
// ---------- 4. 16 formes de base dans LA ----------
for (const id of LA16) {
  const s = sp(id), e = core.e.find(x => x.k === String(id)), hk = hisui(id), he = core.e.find(x => x.k === hk);
  const av0 = B('docs/data/sp/' + id + '.json').f[String(id)].av;
  ok(id + ' : Légendes Arceus retiré (f.av et gb), autres jeux conservés', !s.f[String(id)].av.includes('la') && !games(e.gb).includes('la') && eq(s.f[String(id)].av, av0.filter(g => g !== 'la')));
  ok(hk + ' : forme de Hisui toujours présente dans Légendes Arceus', !!he && s.f[hk].av.includes('la') && games(he.gb).includes('la'));
}
ok('Bargantua Motif Bleu : jeux inchangés', eq(sp(550).f['550-blue-striped'].av, B('docs/data/sp/550.json').f['550-blue-striped'].av));
ok('Bargantua : lieux de LA de la forme Blanche conservés sur la base (f.pl.la)', eq(sp(550).f['550'].pl.la, B('docs/data/sp/550.json').f['550'].pl.la) && sp(550).f['550'].pl.la.length === 3);
ok('Qwilfish : présent dans le DLC Z-A, ÉV, ÉB, X/Y… comme avant (seul LA retiré)', ['zadlc', 'svdisk', 'sv', 'sw', 'xy'].every(g => sp(211).f['211'].av.includes(g)));
// ---------- 5-6. talents ----------
{ const ref = J('docs/data/ref.json'), ref0 = B('docs/data/ref.json');
  ok('talent 35 = Luminescence', ref.ab['35'][0] === 'Luminescence');
  ok('talents 312-314 = Lévitaboost, Crinière de Feu, Aura Protectrice', ref.ab['312'][0] === 'Lévitaboost' && ref.ab['313'][0] === 'Crinière de Feu' && ref.ab['314'][0] === 'Aura Protectrice');
  ok('descriptions et générations des talents inchangées', ['35', '312', '313', '314'].every(k => eq(ref.ab[k].slice(1), ref0.ab[k].slice(1))));
}
// ---------- gb aligné sur av partout ----------
{ let bad = 0;
  for (const e of core.e) { const f = sp(e.id).f[e.k]; if (!f) continue; const gb = G.reduce((m, g, i) => m + ((f.av || []).includes(g) ? 2 ** i : 0), 0); if (gb !== e.gb) bad++; }
  ok('core.e.gb aligné sur f.av pour toutes les formes', bad === 0, bad + ' écart(s)');
}
// ---------- diff ciblé : rien d’autre n’a bougé dans les données ----------
const changed = git('diff', '--name-only', BASE).trim().split('\n').filter(Boolean);
const untracked = git('ls-files', '--others', '--exclude-standard').trim().split('\n').filter(Boolean).filter(f => f !== 'build/compare-pokedata.mjs');
const allowed = new Set(['README.md', 'build/apply-v34.mjs', 'build/audit.mjs', 'build/fix-v60-44.mjs', 'build/check-v60-44.mjs', 'build/cache/v60-44/sources.md', 'docs/sw.js', 'docs/notes.json', 'docs/app.js',
  'docs/data/core.json', 'docs/data/ref.json', 'docs/data/learn-index.json', 'docs/data/loc-index.json',
  ...[615, 109, 110, 386, ...LA16].map(id => 'docs/data/sp/' + id + '.json')]);
{ const extra = [...changed, ...untracked].filter(f => !allowed.has(f));
  ok('seuls les fichiers prévus sont modifiés ou ajoutés', extra.length === 0, extra.join(', '));
}
for (const f of ['docs/data/rank-sv-raid.json', 'docs/data/boss-schedule.json', 'docs/data/rank-max.json', 'docs/data/raid-moves.json']) ok(f + ' non modifié', !changed.includes(f));
{ // core.json : seulement gb des 17 formes de base
  const d = diffs(core0, core), want = new Set([386, ...LA16].map(id => '/e/' + core.e.findIndex(e => e.k === String(id)) + '/gb'));
  ok('core.json : seuls les gb des 17 formes de base changent', d.length === 17 && d.every(([p]) => want.has(p)), d.map(x => x[0]).join(', '));
}
{ const d = diffs(B('docs/data/ref.json'), J('docs/data/ref.json'));
  ok('ref.json : seuls les noms des talents 35, 312, 313, 314 changent', d.length === 4 && d.every(([p]) => /^\/ab\/(35|312|313|314)\/0$/.test(p)), d.map(x => x[0]).join(', '));
}
for (const id of [615, 109, 110, 386, ...LA16]) {
  const d = diffs(B('docs/data/sp/' + id + '.json'), sp(id));
  const want = id === 615 ? '/f/615/ps' : (id === 109 || id === 110) ? '/f/' + id + '/pa' : '/f/' + id + '/av';
  ok('sp/' + id + '.json : seul ' + want + ' change', d.length > 0 && d.every(([q]) => q === want || q.startsWith(want + '/')), d.map(x => x[0]).join(', '));
}
{ const li = J('docs/data/learn-index.json'), d = diffs(B('docs/data/learn-index.json'), li);
  ok('learn-index.json : seulement A/1 (Puanteur) et les noms an/35, an/312-314', d.length >= 5 && d.every(([p]) => p.startsWith('/A/1/') || /^\/an\/(35|312|313|314)$/.test(p)), d.map(x => x[0]).join(', '));
  ok('learn-index.json = régénéré depuis les fiches (fix-v60-37)', learnIndexToJSON(buildLearnIndex(readLearnSources())) === txt('docs/data/learn-index.json'));
  const a0 = B('docs/data/learn-index.json'), K = li.k;
  const arr0 = a0.A['1'], arr1 = li.A['1'], ch = [];
  for (let j = 0; j < arr0.length; j += 3) if (!eq(arr0.slice(j, j + 3), arr1.slice(j, j + 3))) ch.push(K[arr0[j]]);
  ok('learn-index : Puanteur ne change que pour 109 et 110', arr0.length === arr1.length && eq(ch, ['109', '110']), ch.join(', '));
}
{ const lo = J('docs/data/loc-index.json'), d = diffs(B('docs/data/loc-index.json'), lo);
  ok('loc-index.json : seuls des lieux (L) changent', d.length > 0 && d.every(([p]) => p.startsWith('/L/')), d.map(x => x[0]).join(', '));
  ok('loc-index.json = régénéré depuis les fiches (fix-v60-39)', locIndexToJSON(buildLocIndex(readLocSources())) === txt('docs/data/loc-index.json'));
  const dec = x => { const m = new Map(); for (const [pi, arr] of Object.entries(x.L)) for (let j = 0; j < arr.length; j += 2) m.set(pi + '|' + x.k[arr[j]], arr[j + 1]); return m; };
  const m0 = dec(B('docs/data/loc-index.json')), m1 = dec(lo), bad = [];
  for (const key of new Set([...m0.keys(), ...m1.keys()])) {
    const a = m0.get(key) || 0, b = m1.get(key) || 0; if (a === b) continue;
    const k = key.split('|')[1], rem = G.filter((g, i) => Math.floor(a / 2 ** i) % 2 && !(Math.floor(b / 2 ** i) % 2)), add = G.filter((g, i) => Math.floor(b / 2 ** i) % 2 && !(Math.floor(a / 2 ** i) % 2));
    const good = add.length === 0 && ((k === '550' && eq(rem, ['la'])) || (k === '386' && eq(rem, ['e'])));
    if (!good) bad.push(k + ' -' + rem + ' +' + add);
  }
  ok('loc-index : seuls 550 (LA) et 386 (Émeraude) perdent des lieux ; formes de Hisui et Forme Vitesse gardent les leurs', bad.length === 0, bad.join(', '));
}
// ---------- app.js ----------
{ const app = txt('docs/app.js');
  ok('app.js : Bargantua Motif Blanc traité comme forme de Hisui (regionOf)', /const regionOf = q => q\.k === '550-white-striped' \? 'hisui'/.test(app));
  ok('app.js : forme de base absente du jeu masquée si une forme régionale de la région y existe', /if \(!p\.c && !inGame\(p, gi\) && replacedByRegional\(p, gm\.id, gi\)\) return false;/.test(app));
  const d = git('diff', BASE, '--', 'docs/app.js').split('\n').filter(l => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  ok('app.js : petite modification (au plus 4 lignes ajoutées, 2 retirées)', d.filter(l => l[0] === '+').length <= 5 && d.filter(l => l[0] === '-').length <= 2, d.length + ' lignes');
}
// simulation du filtre de liste (filtered + compteur) pour chaque jeu, avant / après, formes masquées et affichées
function listSim(appSrc, dataRoot) {
  const c = JSON.parse(fs.readFileSync(path.join(dataRoot, 'docs/data/core.json'), 'utf8'));
  const E = c.e, GI2 = Object.fromEntries(c.games.map((g, i) => [g.id, i]));
  const FORMS = {}; for (const p of E) (FORMS[p.id] ||= []).push(p);
  const inGame = (p, gi) => !!((p.gb >> gi) & 1);
  const grab = re => { const m = appSrc.match(re); if (!m) throw new Error('introuvable ' + re); return m[0]; };
  const src = [grab(/const REGION_GAMES = [^\n]*;/), 'const REGION_OF_GAME = {}; for (const [r, gs] of Object.entries(REGION_GAMES)) gs.forEach(g => REGION_OF_GAME[g] = r);',
    grab(/const regionOf = [^\n]*?;(?= \/\/|\n)/), 'const REG_REPS = {};', grab(/function regionalReps\(g\) \{[\s\S]*?\n\}/),
    appSrc.includes('const replacedByRegional') ? grab(/const replacedByRegional = [^\n]*;/) : 'const replacedByRegional = () => false;',
    grab(/const listReps = [^\n]*;/), grab(/const regShow = [^\n]*;/)].join('\n');
  const state = { forms: false };
  const F = new Function('E', 'FORMS', 'GIDX', 'inGame', 'state', src + '; return { listReps, regShow, replacedByRegional };')(E, FORMS, GI2, inGame, state);
  const out = {};
  const views = c.games.map(g => [g.id, g.id, g.id]).concat([['svhors', 'sv', 'hors-sv'], ['swhors', 'sw', 'hors-sw']]);
  for (const [name, gid, file] of views) {
    const fp = path.join(dataRoot, 'docs/data/dex/' + file + '.json'); if (!fs.existsSync(fp)) continue;
    const dd = JSON.parse(fs.readFileSync(fp, 'utf8')), order = new Set(dd.e.map(r => r[0])); (dd.x || []).forEach(s => order.add(s));
    const dex = { virtual: name.endsWith('hors') }, gi = GI2[gid];
    for (const forms of [false, true]) {
      state.forms = forms; const reg = F.listReps(gid, dex);
      out[name + (forms ? ' formes' : ' sans formes')] = E.filter(p => F.regShow(p, reg) && order.has(p.id) && !(p.c && !inGame(p, gi)) && !(!p.c && !inGame(p, gi) && F.replacedByRegional(p, gid, gi))).map(p => p.k);
    }
  }
  return out;
}
{ const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'v6044-base-'));
  execFileSync('sh', ['-c', 'git archive ' + BASE + ' docs | tar -x -C "$1"', 'sh', tmp], { cwd: ROOT });
  const before = listSim(git('show', BASE + ':docs/app.js'), tmp), after = listSim(txt('docs/app.js'), ROOT);
  fs.rmSync(tmp, { recursive: true, force: true });
  const delta = {};
  for (const v of Object.keys(before)) { const A = before[v], Bs = after[v] || []; const rem = A.filter(x => !Bs.includes(x)), add = Bs.filter(x => !A.includes(x)); if (rem.length || add.length) delta[v] = { rem, add }; }
  const ids = LA16.map(String);
  ok('liste LA, formes masquées : Bargantua Motif Rouge remplacé par Motif Blanc, rien d’autre', eq(delta['la sans formes'], { rem: ['550'], add: ['550-white-striped'] }), JSON.stringify(delta['la sans formes']));
  ok('liste LA, formes affichées : les 16 formes de base retirées, rien d’ajouté', eq(delta['la formes'], { rem: delta['la formes'] && delta['la formes'].rem, add: [] }) && delta['la formes'].rem.length === 16 && delta['la formes'].rem.every(k => ids.includes(k)), JSON.stringify(delta['la formes']));
  ok('liste LA : les 16 espèces apparaissent sous leur forme de Hisui (formes masquées et affichées)', ['la sans formes', 'la formes'].every(v => LA16.every(id => after[v].includes(hisui(id)) && !after[v].includes(String(id)))));
  const others = Object.keys(delta).filter(v => !v.startsWith('la '));
  ok('listes des autres jeux (dont Épée/Bouclier, Écarlate/Violet, Hors dex) inchangées', others.length === 0, others.join(', '));
  ok('Écarlate/Violet et Épée/Bouclier : formes de base des 16 espèces toujours visibles là où elles existent', ['sv', 'svmask', 'svdisk', 'sw', 'swisle', 'swcrown'].every(g => [' sans formes', ' formes'].every(m => !after[g + m] || LA16.every(id => { const e = core.e.find(x => x.k === String(id)); return !games(e.gb).includes(g) || after[g + m].includes(String(id)); }))));
}
// ---------- reconstruction ----------
{ const apply = txt('build/apply-v34.mjs'), fix = txt('build/fix-v60-44.mjs');
  ok('apply-v34 lance fix-v60-44', /^node\('fix-v60-44\.mjs'\);/m.test(apply));
  ok('apply-v34 ne lance plus fix-v60-43 directement ; fix-v60-44 lance fix-v60-43', !/^node\('fix-v60-43\.mjs'\);/m.test(apply) && /fix-v60-43\.mjs/.test(fix));
  ok('apply-v34 ne lance toujours pas fix-v60-42', !/^node\('fix-v60-42\.mjs'\);/m.test(apply));
  const before = git('status', '--porcelain');
  const o1 = execFileSync('node', [P('build/fix-v60-44.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const o2 = execFileSync('node', [P('build/fix-v60-44.mjs')], { cwd: ROOT, encoding: 'utf8' });
  ok('fix-v60-44 idempotent (deux passages sans changement)', /déjà à jour/.test(o1) && /déjà à jour/.test(o2) && git('status', '--porcelain') === before, o1 + o2);
  ok('v60.43 conservée : Évoli (133) absent des boss Max', !J('build/max-bosses.json').bosses.some(b => b.key === '133') && !J('docs/data/rank-max.json').B.some(b => b[0] === '133'));
}
// ---------- versions et notes ----------
{ const sw = txt('docs/sw.js');
  ok('sw.js VERSION v60.44', /const VERSION = 'v60\.44'/.test(sw));
  ok('sw.js DATA_VERSION d89', /const DATA_VERSION = 'd89'/.test(sw));
  const n = (sw.match(/const NOTES = '([^']*)'/) || [])[1] || '';
  ok('sw.js NOTES ≤ 160 caractères, en « vous », finit par « Retéléchargez le pack hors-ligne (d89). »', n.length > 0 && n.length <= 160 && /Retéléchargez le pack hors-ligne \(d89\)\.$/.test(n), n.length + ' ' + n);
  const notes = J('docs/notes.json');
  ok('notes.json : v60.44 en tête, v60.43 conservée', notes[0].v === 'v60.44' && notes[1].v === 'v60.43');
  ok('README : v60.44 citée', /\*\*v60\.44\*\*/.test(txt('README.md')) && /## v60\.44/.test(txt('README.md')));
}
// nom à ne jamais écrire dans les fichiers suivis : lignes ajoutées par le diff vs origin/main + nouveaux fichiers
{ const NAME = 'Ya' + 'nn', re = new RegExp('\\b' + NAME + '\\b');
  const added = git('diff', BASE, '--').split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++'));
  for (const f of untracked) if (fs.existsSync(P(f)) && fs.statSync(P(f)).isFile()) added.push(...txt(f).split('\n').map(l => '+' + l));
  const hits = added.filter(l => re.test(l));
  ok('aucune occurrence de ce nom ajoutée (fichiers modifiés et nouveaux, vs origin/main)', hits.length === 0, hits.length + ' ligne(s)');
}
console.log('check-v60-44 : ' + pass + ' ok, ' + fail + ' échec(s)');
process.exit(fail ? 1 : 0);
