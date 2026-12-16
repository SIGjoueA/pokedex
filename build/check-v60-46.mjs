// v60.46 : contrôles ciblés (ne lance ni build-data.mjs, ni test.mjs, ni update-tera7.mjs, ni audit.mjs).
// Usage : node build/check-v60-46.mjs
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
const BASE = 'origin/main'; // v60.45 (7b7fccf)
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
const ent = k => core.e.find(e => e.k === k), ent0 = k => core0.e.find(e => e.k === k);
const ZT = [254, 257, 260, 358, 380, 381, 384, 398, 485, 491, 623, 740, 768, 801, 807, 952, 970, 978, 998];
const ZM = { 254: '254-mega', 257: '257-mega', 260: '260-mega', 380: '380-mega', 381: '381-mega', 384: '384-mega' };
const dexIds = n => new Set(J('docs/data/dex/' + n + '.json').e.map(r => r[0]));

// ---------- 1. Magearna Couleur du Passé ----------
{ const f = sp(801).f['801-original'], f0 = sp0(801).f['801-original'];
  ok('Magearna Couleur du Passé : avant, f.av = Soleil/Lune + Ultra-Soleil/Ultra-Lune', eq([...f0.av].sort(), ['sm', 'usum']), JSON.stringify(f0.av));
  ok('Magearna Couleur du Passé : f.av vide (obtenable seulement par Pokémon HOME)', f.av.length === 0, JSON.stringify(f.av));
  ok('Magearna Couleur du Passé : gb sans sm ni usum, gb = 0', !games(ent('801-original').gb).includes('sm') && !games(ent('801-original').gb).includes('usum') && ent('801-original').gb === 0);
  ok('Magearna Couleur du Passé : stats, talents, apprentissages, lieux inchangés', eq({ ...f, av: 0 }, { ...f0, av: 0 }));
  ok('Magearna de base : Soleil/Lune et Ultra-Soleil/Ultra-Lune conservés, Méga-Dimension conservé', ['sm', 'usum', 'zadlc'].every(g => sp(801).f['801'].av.includes(g)));
}
// ---------- 2. 19 espèces + 6 Mégas ----------
for (const id of ZT) {
  const f = sp(id).f[String(id)], f0 = sp0(id).f[String(id)];
  ok(id + ' ' + ent(String(id)).n + ' : za retiré, zadlc gardé, autres jeux inchangés', f0.av.includes('za') && !f.av.includes('za') && f.av.includes('zadlc') && eq(f.av.slice().sort(), f0.av.filter(g => g !== 'za').slice().sort()), JSON.stringify(f0.av) + ' -> ' + JSON.stringify(f.av));
  ok(id + ' : gb aligné sur f.av (za absent, zadlc présent)', eq(games(ent(String(id)).gb).slice().sort(), f.av.slice().sort()) && !games(ent(String(id)).gb).includes('za'));
  const allowedKeys = new Set([String(id), ...(ZM[id] ? [ZM[id]] : []), ...(id === 801 ? ['801-original'] : [])]);
  for (const [k, fm] of Object.entries(sp(id).f)) {
    if (allowedKeys.has(k)) continue;
    ok(id + ' / ' + k + ' : forme inchangée et sans za', eq(fm, sp0(id).f[k]) && !(fm.av || []).includes('za'));
  }
  if (ZM[id]) {
    const m = sp(id).f[ZM[id]], m0 = sp0(id).f[ZM[id]];
    ok(ZM[id] + ' : za retiré, zadlc gardé, autres jeux inchangés', m0.av.includes('za') && !m.av.includes('za') && m.av.includes('zadlc') && eq(m.av.slice().sort(), m0.av.filter(g => g !== 'za').slice().sort()), JSON.stringify(m0.av) + ' -> ' + JSON.stringify(m.av));
    ok(ZM[id] + ' : gb aligné sur f.av', eq(games(ent(ZM[id]).gb).slice().sort(), m.av.slice().sort()));
  }
  const e = ent(String(id));
  if (e.fe) ok(id + ' : variante femelle ' + e.fe.k + ' : za retiré de fe.gb, reste = avant sans za', !games(e.fe.gb).includes('za') && eq(games(e.fe.gb).slice().sort(), games(ent0(String(id)).fe.gb).filter(g => g !== 'za').sort()));
}
ok('les 19 espèces sont dans le Pokédex Méga-Dimension et pas dans le Pokédex de Lumiose', (() => { const z = dexIds('za'), zd = dexIds('zadlc'); return ZT.every(i => zd.has(i) && !z.has(i)); })());
ok('aucune autre forme ne perd za : seules les 19 espèces, les 6 Mégas et 2 variantes femelles changent de gb', (() => {
  const ch = core.e.filter(e => e.gb !== ent0(e.k).gb).map(e => e.k), fe = core.e.filter(e => e.fe && ent0(e.k).fe && e.fe.gb !== ent0(e.k).fe.gb).map(e => e.fe.k);
  const want = new Set([...ZT.map(String), ...Object.values(ZM), '801-original']);
  return ch.length === want.size && ch.every(k => want.has(k)) && eq(fe.sort(), ['257-female', '398-female']);
})());
// formes qui n’avaient pas za avant et n’en ont pas après, dans ces espèces
ok('autres Mégas de ces espèces (Éoko, Étouraptor, Heatran, Darkrai, Golemastoc, Crabominable, Sarmuraï, Magearna ×2, Zeraora, Scovilain, Floréclat, Nigirigon ×3, Glaivodo) : zadlc seulement, inchangés', core.e.filter(e => ZT.includes(e.id) && e.mb && !Object.values(ZM).includes(e.k)).every(e => e.gb === ent0(e.k).gb && !games(e.gb).includes('za') && games(e.gb).includes('zadlc')));
// ---------- gb aligné sur av partout ----------
{ let bad = 0;
  for (const e of core.e) { const f = sp(e.id).f[e.k]; if (!f) continue; const gb = G.reduce((m, g, i) => m + ((f.av || []).includes(g) ? 2 ** i : 0), 0); if (gb !== e.gb) bad++; }
  ok('core.e.gb aligné sur f.av pour toutes les formes', bad === 0, bad + ' écart(s)');
  const G4 = core.games.reduce((m, g, i) => m + (g.g >= 4 ? 2 ** i : 0), 0);
  ok('variantes femelles : fe.gb = gb de la base (gén. IV et plus), règle fix-v44c', core.e.filter(e => e.fe).every(e => e.fe.gb === (e.gb & G4)));
}
// ---------- diff ciblé ----------
const changed = git('diff', '--name-only', BASE).trim().split('\n').filter(Boolean);
const untracked = git('ls-files', '--others', '--exclude-standard').trim().split('\n').filter(Boolean).filter(f => f !== 'build/compare-pokedata.mjs' && !f.startsWith('review/'));
const allowed = new Set(['README.md', 'build/apply-v34.mjs', 'build/audit.mjs', 'build/fix-v60-46.mjs', 'build/check-v60-46.mjs', 'build/cache/v60-46/sources.md', 'docs/sw.js', 'docs/notes.json',
  'docs/data/core.json', 'docs/data/loc-index.json', ...ZT.map(id => 'docs/data/sp/' + id + '.json')]);
{ const extra = [...changed, ...untracked].filter(f => !allowed.has(f));
  ok('seuls les fichiers prévus sont modifiés ou ajoutés', extra.length === 0, extra.join(', '));
}
ok('app.js non modifié (logique Méga Z-A et formes par contexte inchangées)', !changed.includes('docs/app.js'));
for (const f of ['docs/data/rank-sv-raid.json', 'docs/data/boss-schedule.json', 'docs/data/rank-max.json', 'docs/data/raid-moves.json', 'docs/data/learn-index.json', 'docs/data/ref.json']) ok(f + ' non modifié', !changed.includes(f));
{ const d = diffs(core0, core);
  const want = new Set([...ZT.map(String), ...Object.values(ZM), '801-original'].map(k => '/e/' + core.e.findIndex(e => e.k === k) + '/gb'));
  for (const id of [257, 398]) want.add('/e/' + core.e.findIndex(e => e.k === String(id)) + '/fe/gb');
  ok('core.json : seuls les gb des 19 espèces, 6 Mégas, 801-original et 2 fe.gb changent', d.length === want.size && d.every(([p]) => want.has(p)), d.length + ' : ' + d.map(x => x[0]).join(', '));
}
for (const id of ZT) {
  const d = diffs(sp0(id), sp(id)), keys = [String(id), ...(ZM[id] ? [ZM[id]] : []), ...(id === 801 ? ['801-original'] : [])];
  if (id === 807) { ok('sp/807.json : seuls f.av de 807 et son lieu pl (za → zadlc) changent', d.length > 0 && d.every(([q]) => q === '/f/807/av' || q.startsWith('/f/807/av/') || q.startsWith('/f/807/pl')), d.map(x => x[0]).join(', ')); continue; }
  ok('sp/' + id + '.json : seul f.av de ' + keys.join(', ') + ' change', d.length > 0 && d.every(([q]) => keys.some(k => q === '/f/' + k + '/av' || q.startsWith('/f/' + k + '/av/'))), d.map(x => x[0]).join(', '));
}
{ const lo = J('docs/data/loc-index.json'), a = B('docs/data/loc-index.json');
  ok('loc-index.json = régénéré depuis les fiches (fix-v60-39)', locIndexToJSON(buildLocIndex(readLocSources())) === txt('docs/data/loc-index.json'));
  const dec = x => { const m = new Map(); for (const [pi, arr] of Object.entries(x.L)) for (let j = 0; j < arr.length; j += 2) m.set(x.n[pi] + '|' + x.k[arr[j]], arr[j + 1]); return m; };
  const m0 = dec(a), m1 = dec(lo), seen = [];
  for (const key of new Set([...m0.keys(), ...m1.keys()])) {
    const x = m0.get(key) || 0, y = m1.get(key) || 0; if (x === y) continue;
    const k = key.split('|')[1], rem = G.filter((g, i) => Math.floor(x / 2 ** i) % 2 && !(Math.floor(y / 2 ** i) % 2)), add = G.filter((g, i) => Math.floor(y / 2 ** i) % 2 && !(Math.floor(x / 2 ** i) % 2));
    seen.push(k + ' -' + rem + ' +' + add);
  }
  console.log('  loc-index, changements :', seen.join(' ; ') || 'aucun', '| clés retirées :', a.k.filter(k => !lo.k.includes(k)).join(','), '| lieux retirés :', a.n.filter(k => !lo.n.includes(k)).join(','));
  ok('loc-index : sm retiré pour 801-original ; Zeraora (807) passe de za à zadlc ; aucun autre changement', seen.length === 2 && seen.some(s => s.startsWith('801-original -sm') && /\+\s*$/.test(s)) && seen.includes('807 -za +zadlc'), seen.join(' ; '));
  ok('Zeraora : lieu « Extra Illumis » sous pl.zadlc, plus sous pl.za', eq(sp(807).f['807'].pl, { zadlc: [['Extra Illumis', 'Rencontre · Niv. 85 · unique']] }) && eq(sp0(807).f['807'].pl, { za: [['Extra Illumis', 'Rencontre · Niv. 85 · unique']] }), JSON.stringify(sp(807).f['807'].pl));
  ok('loc-index : « Extra Illumis » de Zeraora présent sous Méga-Dimension seulement', (() => { const v = m1.get('Extra Illumis|807') || 0; return G.filter((g, i) => Math.floor(v / 2 ** i) % 2).join() === 'zadlc' && lo.k.includes('807') && lo.n.includes('Extra Illumis'); })(), String(m1.get('Extra Illumis|807')));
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
  for (const ctx of ['za', 'zadlc', 'sm', 'usum']) {
    const d = JSON.parse(fs.readFileSync(path.join(dataRoot, 'docs/data/dex/' + ctx + '.json'), 'utf8')), order = new Set(d.e.map(r => r[0]).concat(d.x || [])), nreq = new Set(d.nr || []), gi = GX[ctx];
    const ok1 = p => !isCombat(p, ctx) && order.has(p.id) && !nreq.has(p.id) && (!p.c || inG(p, gi)) && (p.c || inG(p, gi) || !rep(p, ctx, gi));
    out[ctx] = { pokemon: E.filter(p => !p.c && ok1(p)).length, formes: E.filter(ok1).length };
  }
  const ZA = ['za', 'zadlc'].map(g => GX[g]);
  const megas = E.filter(p => p.mb && ZA.some(gi => inG(p, gi))), keys = new Set();
  for (const m of megas) { keys.add(m.k); if (m.mb) keys.add(m.mb); if (m.mb2) keys.add(m.mb2); }
  out.zamega = { total: E.filter(p => keys.has(p.k) && !isCombat(p, 'za')).length, megas: megas.length };
  return out;
}
{ const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'v6046-base-'));
  execFileSync('sh', ['-c', 'git archive ' + BASE + ' docs | tar -x -C "$1"', 'sh', tmp], { cwd: ROOT });
  const a = counts(tmp), b = counts(ROOT); fs.rmSync(tmp, { recursive: true, force: true });
  console.log('  compteur avant :', JSON.stringify(a), '\n  compteur après :', JSON.stringify(b));
  ok('compteur Z-A : inchangé (les 19 espèces ne sont pas dans le Pokédex de Lumiose, donc pas comptées)', eq(a.za, b.za));
  ok('compteur Méga-Dimension : inchangé', eq(a.zadlc, b.zadlc));
  ok('compteur Méga-Dex Z-A : inchangé (les 6 Mégas gardent zadlc)', eq(a.zamega, b.zamega));
  ok('compteurs Soleil/Lune et Ultra-Soleil/Ultra-Lune : vue sans formes inchangée, vue Formes -1 (Magearna Couleur du Passé)', a.sm.pokemon === b.sm.pokemon && b.sm.formes === a.sm.formes - 1 && a.usum.pokemon === b.usum.pokemon && b.usum.formes === a.usum.formes - 1);
}
// ---------- logique Méga Z-A (app.js) ----------
{ const app = txt('docs/app.js');
  ok('app.js : megaTrackGames = jeux Z-A / Méga-Dimension de la Méga ; Z-A et Méga-Dimension même sauvegarde (zadlc.base = za)', /const megaTrackGames = p => gamesOf\(p\)\.filter\(g => ZA_IDS\.has\(g\)\);/.test(app) && core.games.find(g => g.id === 'zadlc').base === 'za');
  ok('les 6 Mégas restent suivis en Z-A (gardent zadlc, même sauvegarde que Z-A) et dans le Méga-Dex', Object.values(ZM).every(k => games(ent(k).gb).some(g => g === 'za' || g === 'zadlc')));
  ok('bouton Gemme : megaInGame compare le groupe de sauvegarde, donc actif en Z-A pour une Méga gardée en zadlc', /const megaInGame = \(q, c\) => !!\(c && GAME_BY\[c\] && gamesOf\(q\)\.some\(g => saveOf\(g\) === saveOf\(c\)\)\);/.test(app));
  const flink = (app.match(/const FLINK = (\{[^}]*\})/) || [])[1] || '';
  ok('FLINK : aucune des 19 espèces (marques séparées par forme)', flink.length > 0 && !ZT.some(i => new RegExp('\\b' + i + ':').test(flink)), flink);
}
// ---------- reconstruction ----------
{ const apply = txt('build/apply-v34.mjs'), fix = txt('build/fix-v60-46.mjs');
  ok('apply-v34 lance fix-v60-46', /^node\('fix-v60-46\.mjs'\);/m.test(apply));
  ok('apply-v34 ne lance plus fix-v60-45 directement ; fix-v60-46 lance fix-v60-45', !/^node\('fix-v60-45\.mjs'\);/m.test(apply) && /fix-v60-45\.mjs/.test(fix));
  ok('apply-v34 ne lance ni fix-v60-44 ni fix-v60-43 directement', !/^node\('fix-v60-4[34]\.mjs'\);/m.test(apply));
  const before = git('status', '--porcelain');
  const o1 = execFileSync('node', [P('build/fix-v60-46.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const o2 = execFileSync('node', [P('build/fix-v60-46.mjs')], { cwd: ROOT, encoding: 'utf8' });
  ok('fix-v60-46 idempotent (deux passages sans changement)', /v60\.46 : déjà à jour/.test(o1) && /v60\.46 : déjà à jour/.test(o2) && git('status', '--porcelain') === before, o1 + o2);
  ok('v60.45 conservée (Floette Éternelle en Z-A, 11 formes en Méga-Dimension)', eq(sp(670).f['670-eternal'].av.slice().sort(), ['za', 'zadlc']) && sp(479).f['479-heat'].av.includes('zadlc'));
}
// ---------- versions et notes ----------
{ const sw = txt('docs/sw.js');
  ok('sw.js VERSION v60.46', /const VERSION = 'v60\.46'/.test(sw));
  ok('sw.js DATA_VERSION d91', /const DATA_VERSION = 'd91'/.test(sw));
  const n = (sw.match(/const NOTES = '([^']*)'/) || [])[1] || '';
  ok('sw.js NOTES ≤ 160 caractères, en « vous », finit par « Retéléchargez le pack hors-ligne (d91). »', n.length > 0 && n.length <= 160 && /Retéléchargez le pack hors-ligne \(d91\)\.$/.test(n), n.length + ' ' + n);
  const notes = J('docs/notes.json');
  ok('notes.json : v60.46 en tête, v60.45 conservée', notes[0].v === 'v60.46' && notes[1].v === 'v60.45');
  ok('README : v60.46 citée', /\*\*v60\.46\*\*/.test(txt('README.md')) && /## v60\.46/.test(txt('README.md')));
}
{ const NAME = 'Ya' + 'nn', re = new RegExp('\\b' + NAME + '\\b');
  const added = git('diff', BASE, '--').split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++'));
  for (const f of untracked) if (fs.existsSync(P(f)) && fs.statSync(P(f)).isFile()) added.push(...txt(f).split('\n').map(l => '+' + l));
  const hits = added.filter(l => re.test(l));
  ok('aucune occurrence de ce nom ajoutée (fichiers modifiés et nouveaux, vs origin/main)', hits.length === 0, hits.length + ' ligne(s)');
}
console.log('check-v60-46 : ' + pass + ' ok, ' + fail + ' échec(s)');
process.exit(fail ? 1 : 0);
