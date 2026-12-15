// v60.45 : contrôles ciblés (ne lance ni build-data.mjs, ni test.mjs, ni update-tera7.mjs, ni audit.mjs).
// Usage : node build/check-v60-45.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildLocIndex, readLocSources, locIndexToJSON } from './fix-v60-39.mjs';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const P = f => path.join(ROOT, f);
let pass = 0, fail = 0;
const ok = (label, cond, detail = '') => { if (cond) { pass++; console.log('  ok  ', label); } else { fail++; console.log('  FAIL', label, detail); } };
const txt = f => fs.readFileSync(P(f), 'utf8');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20 });
const BASE = 'origin/main'; // v60.44 (fa3aacf)
const J = f => JSON.parse(txt(f)), B = f => JSON.parse(git('show', BASE + ':' + f));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function diffs(a, b, p = '', out = []) {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || a === null || b === null) { if (!eq(a, b)) out.push([p, a, b]); return out; }
  if (Array.isArray(a)) { if (a.length !== b.length) { out.push([p, a, b]); return out; } a.forEach((x, i) => diffs(x, b[i], p + '/' + i, out)); return out; }
  if (typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!(k in a) || !(k in b)) out.push([p + '/' + k, a[k], b[k]]); else diffs(a[k], b[k], p + '/' + k, out); } return out; }
  if (a !== b) out.push([p, a, b]);
  return out;
}
const core = J('docs/data/core.json'), core0 = B('docs/data/core.json');
const G = core.games.map(g => g.id), GI = Object.fromEntries(G.map((g, i) => [g, i]));
const games = gb => G.filter((g, i) => Math.floor(gb / 2 ** i) % 2 === 1);
const sp = id => J('docs/data/sp/' + id + '.json'), sp0 = id => B('docs/data/sp/' + id + '.json');
const DLC = { 479: ['479-heat', '479-wash', '479-frost', '479-fan', '479-mow'], 849: ['849-low-key'], 931: ['931-blue-plumage', '931-yellow-plumage', '931-white-plumage'], 978: ['978-droopy', '978-stretchy'] };
const KEYS11 = Object.values(DLC).flat();
const ent = k => core.e.find(e => e.k === k);

// ---------- 1. Floette Fleur Éternelle ----------
{ const f = sp(670).f['670-eternal'], f0 = sp0(670).f['670-eternal'];
  ok('Floette Éternelle : f.av = Méga-Dimension + Z-A', eq([...f.av].sort(), ['za', 'zadlc']), JSON.stringify(f.av));
  ok('Floette Éternelle : X/Y et Ultra-Soleil/Ultra-Lune retirés (f.av et gb)', !f.av.includes('xy') && !f.av.includes('usum') && !games(ent('670-eternal').gb).some(g => g === 'xy' || g === 'usum') && eq([...f0.av].sort(), ['usum', 'xy']));
  ok('Floette Éternelle : gb = Z-A + Méga-Dimension seulement', eq(games(ent('670-eternal').gb), ['zadlc', 'za']), games(ent('670-eternal').gb).join());
  ok('Floette Éternelle : stats, talents, apprentissages, lieux inchangés', eq({ ...f, av: 0 }, { ...f0, av: 0 }));
}
// ---------- 2. 11 formes de Méga-Dimension ----------
for (const [id, keys] of Object.entries(DLC)) for (const k of keys) {
  const f = sp(+id).f[k], f0 = sp0(+id).f[k];
  ok(k + ' : Méga-Dimension ajouté, Z-A absent, autres jeux inchangés', f.av.includes('zadlc') && !f.av.includes('za') && eq(f.av.filter(g => g !== 'zadlc').slice().sort(), f0.av.slice().sort()), JSON.stringify(f0.av) + ' -> ' + JSON.stringify(f.av));
  ok(k + ' : gb aligné sur f.av, zadlc présent, za absent', eq(games(ent(k).gb).slice().sort(), f.av.slice().sort()) && games(ent(k).gb).includes('zadlc') && !games(ent(k).gb).includes('za'));
  const b = sp(+id).f[String(id)];
  ok(k + ' : même jeux Z-A que sa forme de base (zadlc oui, za non, sauf 978 : voir note)', b.av.includes('zadlc') && (+id === 978 || !b.av.includes('za')));
}
ok('formes de base 479, 849, 931, 978, 670 : présence inchangée', [479, 849, 931, 978, 670].every(id => eq(sp(id).f[String(id)].av, sp0(id).f[String(id)].av) && ent(String(id)).gb === core0.e.find(e => e.k === String(id)).gb));
ok('les 5 espèces sont dans le Pokédex Z-A Méga-Dimension (479, 849, 931, 978) / Z-A (670)', (() => { const d = n => new Set(J('docs/data/dex/' + n + '.json').e.map(r => r[0])); return [479, 849, 931, 978].every(i => d('zadlc').has(i)) && d('za').has(670) && [479, 849, 931, 978].every(i => !d('za').has(i)); })());
// ---------- gb aligné sur av partout ----------
{ let bad = 0;
  for (const e of core.e) { const f = sp(e.id).f[e.k]; if (!f) continue; const gb = G.reduce((m, g, i) => m + ((f.av || []).includes(g) ? 2 ** i : 0), 0); if (gb !== e.gb) bad++; }
  ok('core.e.gb aligné sur f.av pour toutes les formes', bad === 0, bad + ' écart(s)');
}
// ---------- diff ciblé ----------
const changed = git('diff', '--name-only', BASE).trim().split('\n').filter(Boolean);
const untracked = git('ls-files', '--others', '--exclude-standard').trim().split('\n').filter(Boolean).filter(f => f !== 'build/compare-pokedata.mjs' && !f.startsWith('review/'));
const allowed = new Set(['README.md', 'build/apply-v34.mjs', 'build/audit.mjs', 'build/fix-v60-45.mjs', 'build/check-v60-45.mjs', 'build/cache/v60-45/sources.md', 'docs/sw.js', 'docs/notes.json',
  'docs/data/core.json', 'docs/data/loc-index.json', ...[479, 670, 849, 931, 978].map(id => 'docs/data/sp/' + id + '.json')]);
{ const extra = [...changed, ...untracked].filter(f => !allowed.has(f));
  ok('seuls les fichiers prévus sont modifiés ou ajoutés', extra.length === 0, extra.join(', '));
}
ok('app.js non modifié (la règle des formes par contexte s’applique telle quelle)', !changed.includes('docs/app.js'));
for (const f of ['docs/data/rank-sv-raid.json', 'docs/data/boss-schedule.json', 'docs/data/rank-max.json', 'docs/data/raid-moves.json', 'docs/data/learn-index.json', 'docs/data/ref.json']) ok(f + ' non modifié', !changed.includes(f));
{ const d = diffs(core0, core), want = new Set([...KEYS11, '670-eternal'].map(k => '/e/' + core.e.findIndex(e => e.k === k) + '/gb'));
  ok('core.json : seuls les gb des 12 formes changent', d.length === 12 && d.every(([p]) => want.has(p)), d.map(x => x[0]).join(', '));
}
for (const id of [479, 670, 849, 931, 978]) {
  const d = diffs(sp0(id), sp(id)), keys = id === 670 ? ['670-eternal'] : DLC[id];
  ok('sp/' + id + '.json : seul f.av de ' + keys.join(', ') + ' change', d.length > 0 && d.every(([q]) => keys.some(k => q === '/f/' + k + '/av' || q.startsWith('/f/' + k + '/av/'))), d.map(x => x[0]).join(', '));
}
{ const lo = J('docs/data/loc-index.json'), d = diffs(B('docs/data/loc-index.json'), lo);
  ok('loc-index.json : seuls la liste des clés (k, décalée par les formes qui apparaissent) et les lieux (L) changent', d.length > 0 && d.every(([p]) => p.startsWith('/L/') || p.startsWith('/k')), d.length + ' chemin(s)');
  const dec = x => { const m = new Map(); for (const [pi, arr] of Object.entries(x.L)) for (let j = 0; j < arr.length; j += 2) m.set(pi + '|' + x.k[arr[j]], arr[j + 1]); return m; };
  const m0 = dec(B('docs/data/loc-index.json')), m1 = dec(lo), bad = [], seen = [];
  for (const key of new Set([...m0.keys(), ...m1.keys()])) {
    const a = m0.get(key) || 0, b = m1.get(key) || 0; if (a === b) continue;
    const k = key.split('|')[1], rem = G.filter((g, i) => Math.floor(a / 2 ** i) % 2 && !(Math.floor(b / 2 ** i) % 2)), add = G.filter((g, i) => Math.floor(b / 2 ** i) % 2 && !(Math.floor(a / 2 ** i) % 2));
    seen.push(k);
    const good = k === '670-eternal' ? (add.every(g => g === 'za' || g === 'zadlc') && rem.every(g => g === 'xy' || g === 'usum')) : (KEYS11.includes(k) && eq(add, ['zadlc']) && rem.length === 0);
    if (!good) bad.push(k + ' -' + rem + ' +' + add);
  }
  ok('loc-index : seuls les 12 formes changent de présence (ajouts zadlc / za, retraits xy / usum pour Floette Éternelle)', bad.length === 0 && seen.length > 0, bad.join(', ') + ' | vus : ' + [...new Set(seen)].join(','));
  ok('loc-index.json = régénéré depuis les fiches (fix-v60-39)', locIndexToJSON(buildLocIndex(readLocSources())) === txt('docs/data/loc-index.json'));
}
// ---------- compteur de collection : reproduction du filtre de render() (app.js, « progress of the selected game ») ----------
function counts(dataRoot) {
  const c = JSON.parse(fs.readFileSync(path.join(dataRoot, 'docs/data/core.json'), 'utf8')), E = c.e, GX = Object.fromEntries(c.games.map((g, i) => [g.id, i]));
  const RG = { alola: ['sm', 'usum'], galar: ['sw', 'swisle', 'swcrown'], hisui: ['la'], paldea: ['sv', 'svmask', 'svdisk'] }, ROG = {}; for (const [r, gs] of Object.entries(RG)) gs.forEach(g => ROG[g] = r);
  const regionOf = q => q.k === '550-white-striped' ? 'hisui' : (q.k.match(/-(alola|galar|hisui|paldea)(?:-(?!cap)|$)/) || [])[1] || null;
  const inG = (p, gi) => !!((p.gb >> gi) & 1), FORMS = {}; for (const p of E) (FORMS[p.id] ||= []).push(p);
  const isZa = x => x === 'za' || x === 'zadlc', isCombat = (p, x) => !!p.bo || (p.mb && !isZa(x));
  const rep = (p, g, gi) => { const r = ROG[g]; return !!r && (FORMS[p.id] || []).some(q => q.k !== p.k && q.c && !q.bo && regionOf(q) === r && inG(q, gi)); };
  const out = {};
  for (const ctx of ['za', 'zadlc', 'xy', 'usum']) {
    const d = JSON.parse(fs.readFileSync(path.join(dataRoot, 'docs/data/dex/' + ctx + '.json'), 'utf8')), order = new Set(d.e.map(r => r[0]).concat(d.x || [])), nreq = new Set(d.nr || []), gi = GX[ctx];
    const ok1 = p => !isCombat(p, ctx) && order.has(p.id) && !nreq.has(p.id) && (!p.c || inG(p, gi)) && (p.c || inG(p, gi) || !rep(p, ctx, gi));
    out[ctx] = { pokemon: E.filter(p => !p.c && ok1(p)).length, formes: E.filter(ok1).length };
  }
  return out;
}
{ const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'v6045-base-'));
  execFileSync('sh', ['-c', 'git archive ' + BASE + ' docs | tar -x -C "$1"', 'sh', tmp], { cwd: ROOT });
  const a = counts(tmp), b = counts(ROOT); fs.rmSync(tmp, { recursive: true, force: true });
  console.log('  compteur avant :', JSON.stringify(a), '\n  compteur après :', JSON.stringify(b));
  ok('compteur Z-A : vue sans formes inchangée (232), vue Formes +1 (Floette Éternelle)', a.za.pokemon === b.za.pokemon && b.za.formes === a.za.formes + 1, JSON.stringify([a.za, b.za]));
  ok('compteur Méga-Dimension : vue sans formes inchangée, vue Formes +11', a.zadlc.pokemon === b.zadlc.pokemon && b.zadlc.formes === a.zadlc.formes + 11, JSON.stringify([a.zadlc, b.zadlc]));
  ok('compteurs X/Y et Ultra-Soleil/Ultra-Lune : vue sans formes inchangée, vue Formes -1', a.xy.pokemon === b.xy.pokemon && b.xy.formes === a.xy.formes - 1 && a.usum.pokemon === b.usum.pokemon && b.usum.formes === a.usum.formes - 1);
}
// ---------- règle des formes par contexte (FLINK) : non modifiée, ces espèces ont des marques séparées ----------
{ const app = txt('docs/app.js');
  const flink = (app.match(/const FLINK = (\{[^}]*\})/) || [])[1] || '';
  ok('FLINK : ni 479, 670, 849, 931 ni 978 (marques séparées par forme dans tous les contextes)', flink.length > 0 && ![479, 670, 849, 931, 978].some(i => new RegExp('\\b' + i + ':').test(flink)), flink);
  ok('FSHORT contient 479 (bouton « Cocher toutes les formes ») et pas 670, 849, 931, 978', /const FSHORT = new Set\(\[[^\]]*\b479\b/.test(app) && ![670, 849, 931, 978].some(i => new RegExp('const FSHORT = new Set\\(\\[[^\\]]*\\b' + i + '\\b').test(app)));
}
// ---------- reconstruction ----------
{ const apply = txt('build/apply-v34.mjs'), fix = txt('build/fix-v60-45.mjs');
  ok('apply-v34 lance fix-v60-45', /^node\('fix-v60-45\.mjs'\);/m.test(apply));
  ok('apply-v34 ne lance plus fix-v60-44 directement ; fix-v60-45 lance fix-v60-44', !/^node\('fix-v60-44\.mjs'\);/m.test(apply) && /fix-v60-44\.mjs/.test(fix));
  ok('apply-v34 ne lance ni fix-v60-43 ni fix-v60-42 directement', !/^node\('fix-v60-4[23]\.mjs'\);/m.test(apply));
  const before = git('status', '--porcelain');
  const o1 = execFileSync('node', [P('build/fix-v60-45.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const o2 = execFileSync('node', [P('build/fix-v60-45.mjs')], { cwd: ROOT, encoding: 'utf8' });
  ok('fix-v60-45 idempotent (deux passages sans changement)', /v60\.45 : déjà à jour/.test(o1) && /v60\.45 : déjà à jour/.test(o2) && git('status', '--porcelain') === before, o1 + o2);
  ok('v60.44 et v60.43 conservées (Hexagel, Deoxys, Évoli)', eq(sp(615).f['615'].ps, [[6, [70, 50, 30, 95, 135, 105]]]) && !sp(386).f['386'].av.includes('e') && !J('build/max-bosses.json').bosses.some(b => b.key === '133'));
}
// ---------- versions et notes ----------
{ const sw = txt('docs/sw.js');
  ok('sw.js VERSION v60.45', /const VERSION = 'v60\.45'/.test(sw));
  ok('sw.js DATA_VERSION d90', /const DATA_VERSION = 'd90'/.test(sw));
  const n = (sw.match(/const NOTES = '([^']*)'/) || [])[1] || '';
  ok('sw.js NOTES ≤ 160 caractères, en « vous », finit par « Retéléchargez le pack hors-ligne (d90). »', n.length > 0 && n.length <= 160 && /Retéléchargez le pack hors-ligne \(d90\)\.$/.test(n), n.length + ' ' + n);
  const notes = J('docs/notes.json');
  ok('notes.json : v60.45 en tête, v60.44 conservée', notes[0].v === 'v60.45' && notes[1].v === 'v60.44');
  ok('README : v60.45 citée', /\*\*v60\.45\*\*/.test(txt('README.md')) && /## v60\.45/.test(txt('README.md')));
}
{ const NAME = 'Ya' + 'nn', re = new RegExp('\\b' + NAME + '\\b');
  const added = git('diff', BASE, '--').split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++'));
  for (const f of untracked) if (fs.existsSync(P(f)) && fs.statSync(P(f)).isFile()) added.push(...txt(f).split('\n').map(l => '+' + l));
  const hits = added.filter(l => re.test(l));
  ok('aucune occurrence de ce nom ajoutée (fichiers modifiés et nouveaux, vs origin/main)', hits.length === 0, hits.length + ' ligne(s)');
}
console.log('check-v60-45 : ' + pass + ' ok, ' + fail + ' échec(s)');
process.exit(fail ? 1 : 0);
