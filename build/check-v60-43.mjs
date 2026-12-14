// v60.43 : contrôles ciblés (ne lance ni build-data.mjs, ni test.mjs, ni update-tera7.mjs, ni audit.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const P = f => path.join(ROOT, f);
let pass = 0, fail = 0;
const ok = (label, cond, detail = '') => { if (cond) { pass++; console.log('  ok  ', label); } else { fail++; console.log('  FAIL', label, detail); } };
const txt = f => fs.readFileSync(P(f), 'utf8');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });

// JSON valides
const files = ['docs/data/rank-max.json', 'docs/data/raid-moves.json', 'build/max-bosses.json', 'docs/notes.json', 'docs/data/boss-schedule.json', 'docs/data/rank-sv-raid.json', 'build/cache/v60-43/rank-max-avant-v60-42.json', 'build/cache/v60-43/raid-moves-avant-v60-42.json'];
const J = {};
for (const f of files) { try { J[f] = JSON.parse(txt(f)); ok('JSON valide : ' + f, true); } catch (e) { ok('JSON valide : ' + f, false, e.message); } }
const rm = J['docs/data/rank-max.json'], rd = J['docs/data/raid-moves.json'], mb = J['build/max-bosses.json'];

// 133 absent des boss
ok('133 absent de max-bosses.json', !mb.bosses.some(b => b.key === '133'));
ok('133 absent de B3 (max-bosses-build.mjs)', !/\['133'\s*,\s*'Évoli'\]/.test(txt('build/max-bosses-build.mjs')));
ok('133 absent de B (rank-max)', !rm.B.some(b => b[0] === '133'));
ok('133 absent de mb (raid-moves, listes des fiches)', !rd.mb.some(b => b[0] === '133'));
ok('aucune liste bm des fiches ne cite un indice de boss hors mb', Object.values(rd.bm).every(o => Object.values(o).every(gs => gs.every(g => g[2].every(x => x[0] < rd.mb.length)))));
ok('56 boss : nb 56, nbh 38, nbl 18 ; mxb 56', rm.nb === 56 && rm.nbh === 38 && rm.nbl === 18 && rm.B.length === 56 && rd.mxb === 56);

// attaquant conservé
ok("E['133'] toujours présent (LAST_RESORT, BODY_SLAM)", JSON.stringify(rm.E['133']) === JSON.stringify(['LAST_RESORT', 'BODY_SLAM']));
ok('Évoli attaquant toujours dans F', rm.F.includes('133'));

// autres boss inchangés : fichiers identiques à l’état d’avant la v60.42
const pre = f => git('show', '50aa4b9^:' + f);
ok('rank-max.json identique à l’état d’avant la v60.42', txt('docs/data/rank-max.json') === pre('docs/data/rank-max.json'));
ok('raid-moves.json identique à l’état d’avant la v60.42', txt('docs/data/raid-moves.json') === pre('docs/data/raid-moves.json'));
ok('max-bosses.json identique (contenu) à l’état d’avant la v60.42', JSON.stringify(mb) === JSON.stringify(JSON.parse(pre('build/max-bosses.json'))));
ok('max-bosses-build.mjs identique à l’état d’avant la v60.42', txt('build/max-bosses-build.mjs') === pre('build/max-bosses-build.mjs'));
{ const dec = (r, rows) => rows.map(x => r.F[x[0]]);
  const cur42 = JSON.parse(git('show', '50aa4b9:docs/data/rank-max.json'));
  const j = cur42.B.findIndex(b => b[0] === '133');
  const same = ['A', 'T', 'H'].every(ro => ['b', 'x'].every(k => JSON.stringify(cur42.R[ro][k].filter((_, i) => i !== j).map(L => dec(cur42, L))) === JSON.stringify(rm.R[ro][k].map(L => dec(rm, L)))));
  ok('classements par boss (A/T/H, tops et rangs 21–60) des 56 autres boss identiques à ceux de la v60.42', same);
  ok('boss autres que 133 : même liste et même ordre qu’en v60.42', JSON.stringify(cur42.B.filter(b => b[0] !== '133')) === JSON.stringify(rm.B));
}

// reconstruction
const apply = txt('build/apply-v34.mjs');
ok('apply-v34 lance fix-v60-43', /^node\('fix-v60-43\.mjs'\);/m.test(apply));
ok('apply-v34 ne lance plus fix-v60-42', !/^node\('fix-v60-42\.mjs'\);/m.test(apply));
ok('dex-boss-lists sur la sim v60.20', txt('build/dex-boss-lists.mjs').includes('sim-p50-l40-v60.20.json') && !txt('build/dex-boss-lists.mjs').includes('v60.42.json'));
{ const before = git('status', '--porcelain');
  const out1 = execFileSync('node', [P('build/fix-v60-43.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const out2 = execFileSync('node', [P('build/fix-v60-43.mjs')], { cwd: ROOT, encoding: 'utf8' });
  ok('fix-v60-43 idempotent (deux passages sans changement)', /déjà à jour/.test(out1) && /déjà à jour/.test(out2) && git('status', '--porcelain') === before, out1 + out2);
}

// versions et notes
const sw = txt('docs/sw.js');
ok('sw.js VERSION v60.43', /const VERSION = 'v60\.43'/.test(sw));
ok('sw.js DATA_VERSION d88', /const DATA_VERSION = 'd88'/.test(sw));
{ const n = (sw.match(/const NOTES = '([^']*)'/) || [])[1] || ''; ok('sw.js NOTES ≤ 160 caractères, en « vous »', n.length > 0 && n.length <= 160 && /vous/.test(n), n.length + ' ' + n); }
const notes = J['docs/notes.json'];
ok('notes.json : v60.43 en tête, v60.42 conservée', notes[0].v === 'v60.43' && notes.some(x => x.v === 'v60.42'));

// fichiers hors périmètre
const changed = git('diff', '--name-only', 'origin/main').trim().split('\n').filter(Boolean);
ok('rank-sv-raid.json non modifié', !changed.includes('docs/data/rank-sv-raid.json'));
ok('boss-schedule.json non modifié', !changed.includes('docs/data/boss-schedule.json'));
ok('app.js non modifié', !changed.includes('docs/app.js'));

// nom à ne jamais écrire dans les fichiers suivis : seules les lignes AJOUTÉES par le diff de cette version (par rapport à origin/main) sont comptées
{ const NAME = 'Ya' + 'nn', re = new RegExp('\\b' + NAME + '\\b');
  const added = git('diff', 'origin/main', '--').split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++'));
  for (const f of git('ls-files', '--others', '--exclude-standard').trim().split('\n').filter(Boolean)) if (fs.existsSync(P(f)) && fs.statSync(P(f)).isFile()) added.push(...txt(f).split('\n').map(l => '+' + l));
  const hits = added.filter(l => re.test(l));
  ok('aucune occurrence de ce nom ajoutée par le diff de la v60.43 (fichiers modifiés et nouveaux, vs origin/main)', hits.length === 0, hits.length + ' ligne(s)');
}
console.log('check-v60-43 : ' + pass + ' ok, ' + fail + ' échec(s)');
process.exit(fail ? 1 : 0);
