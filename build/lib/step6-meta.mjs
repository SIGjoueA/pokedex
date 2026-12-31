// Phase B-lite — Etape 6 : finitions des metadonnees depuis pokedata (version figee).
// Synchronise, forme par forme, dans docs/data/sp/*.json :
//   f.t (types), f.s (stats de base), f.h (taille, m), f.w (poids, kg), f.a (talents)
// et, par espece : gn (categorie FR), gr (sexe), cr (taux de capture), hc (cycles d'eclosion),
//   bh (bonheur de base), eg (groupes d'oeufs), gw (croissance).
// Puis docs/data/core.json : e[].t et e[].s alignes sur la forme correspondante de sp.
// Choix du jeu de reference :
//   - frlgsw (donnees Gen. 3, avant le type Fee) toujours exclu ;
//   - types, taille, poids : jeu le plus recent ou la forme a des donnees ;
//   - stats : Z-A / Mega-Dimension exclus si la forme existe dans un autre jeu (stats Z-A ajustees
//     pour compenser l'absence de talents) ; formes propres a Z-A dont la stat est ajustee : valeur de l'appli conservee ;
//   - talents : jeu le plus recent qui a des talents (ni Let's Go, ni Legendes Arceus, ni Z-A) ; sinon valeur de l'appli ;
//   - taux de capture : dernier jeu principal hors Legendes Arceus et hors Z-A (taux propres a ces jeux) ;
//   - bonheur de base : convention de l'appli = valeur d'avant la Gen. 8 (70 par defaut) ; especes de la Gen. 8+ : valeur la plus recente.
// Valeurs de l'appli conservees : Gigamax / Infinimax (taille et poids officiels ; pokedata reprend la forme normale, §22),
//   stats des formes de combat et montures (bo), hors perimetre ; categories FR absentes de pokedata.
// Formes femelles cosmetiques absentes de pokedata : valeurs de leur forme de base.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR, toPokedataId } from './pokedata.mjs';

const ZA = new Set(['za', 'zadlc']);
const NO_ABILITIES = new Set(['frlgsw', 'lgpe', 'la', 'za', 'zadlc']);
const NOT_MAINLINE_CATCH = new Set(['frlgsw', 'la', 'za', 'zadlc']);
// Stats Z-A ajustees (absence de talents) pour des formes qui n'existent que dans Z-A : valeur officielle conservee.
const ZA_ADJUSTED_STATS = new Set(['121-mega']); // Mega-Staross : Attaque 140 en Z-A, 100 officielle (Bulbapedia, Pokepedia)
const GROWTH_MAP = { 'medium-fast': 'medium', erratic: 'slow-then-very-fast', fluctuating: 'fast-then-very-slow' };
const EGG_FR = {
  monster: 'Monstrueux', water1: 'Aquatique 1', bug: 'Insectoïde', flying: 'Aérien', ground: 'Terrestre', field: 'Terrestre',
  fairy: 'Féerique', grass: 'Végétal', plant: 'Végétal', 'human-like': 'Humanoïde', humanshape: 'Humanoïde', water3: 'Aquatique 3',
  mineral: 'Minéral', amorphous: 'Amorphe', indeterminate: 'Amorphe', water2: 'Aquatique 2', ditto: 'Métamorph', dragon: 'Draconique',
  'no-eggs': 'Inconnu', undiscovered: 'Inconnu',
};

function writeIfChanged(path, text) {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false;
  writeFileSync(path, text, 'utf8');
  return true;
}
function trailingNL(path, fallback = '') {
  if (!existsSync(path)) return fallback;
  return readFileSync(path, 'utf8').endsWith('\n') ? '\n' : '';
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export async function runStep6({ db, lock, outDir, dryRun, check = false }) {
  const games = db.prepare('select id, generation_id, sort_order from game order by sort_order').all();
  const gorder = new Map(games.map((g) => [g.id, g.sort_order]));
  const ggen = new Map(games.map((g) => [g.id, g.generation_id]));
  const forms = new Map(db.prepare('select id, species_id, category, base_form_id from form').all().map((r) => [r.id, r]));
  const fg = new Map();
  for (const r of db.prepare('select * from form_game').all()) { if (!fg.has(r.form_id)) fg.set(r.form_id, new Map()); fg.get(r.form_id).set(r.game_id, r); }
  const fa = new Map();
  for (const r of db.prepare('select * from form_ability').all()) {
    if (!fa.has(r.form_id)) fa.set(r.form_id, new Map());
    const m = fa.get(r.form_id); if (!m.has(r.game_id)) m.set(r.game_id, []); m.get(r.game_id).push(r);
  }
  const species = new Map(db.prepare('select * from species').all().map((r) => [r.id, r]));
  const egg = new Map();
  for (const r of db.prepare('select species_id, egg_group_id from species_egg_group order by species_id, egg_group_id').all()) {
    if (!egg.has(r.species_id)) egg.set(r.species_id, []); egg.get(r.species_id).push(r.egg_group_id);
  }
  const genus = new Map(db.prepare("select entity_id, text from translation where entity_type='species' and field='genus' and language_id='fr'").all().map((r) => [Number(r.entity_id), r.text]));

  const coreInPath = join(DATA_DIR, 'core.json');
  const core = JSON.parse(readFileSync(coreInPath, 'utf8'));
  const coreBy = new Map(core.e.map((e) => [e.k, e]));
  const desc = (m, excl) => m ? [...m.keys()].filter((g) => g !== 'frlgsw' && !(excl && excl.has(g))).sort((a, b) => gorder.get(b) - gorder.get(a)) : [];

  const pdIdFor = (k) => {
    const id = toPokedataId(k);
    if (forms.has(id)) return id;
    if (k.endsWith('-female')) { const base = k.slice(0, -7); if (forms.has(base)) return base; }
    return null;
  };

  const changes = []; // { scope, key, name, field, before, after, game }
  const kept = [];    // valeurs de l'appli conservees malgre une difference
  const record = (scope, key, name, field, before, after, game) => { if (!same(before, after)) changes.push({ scope, key, name, field, before, after, game }); };

  const spInDir = join(DATA_DIR, 'sp');
  const spOutDir = join(outDir, 'sp');
  if (dryRun) mkdirSync(spOutDir, { recursive: true });
  const spFiles = readdirSync(spInDir).filter((f) => f.endsWith('.json')).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const formAfter = new Map();
  let changedSp = 0;

  for (const fn of spFiles) {
    const inPath = join(spInDir, fn);
    const sp = JSON.parse(readFileSync(inPath, 'utf8'));
    const sid = sp.id;

    // --- niveau espece ---
    const p = species.get(sid);
    if (p) {
      const gn = genus.get(sid);
      if (gn == null) { if (sp.gn != null) kept.push({ key: String(sid), name: sp.f[String(sid)]?.n, field: 'gn', app: sp.gn, reason: 'categorie FR absente de pokedata' }); }
      else record('sp', String(sid), sp.f[String(sid)]?.n, 'gn', sp.gn, gn, null), sp.gn = gn;
      if (p.gender_rate != null) { record('sp', String(sid), sp.f[String(sid)]?.n, 'gr', sp.gr, p.gender_rate, null); sp.gr = p.gender_rate; }
      if (p.hatch_cycles != null) { record('sp', String(sid), sp.f[String(sid)]?.n, 'hc', sp.hc, p.hatch_cycles, null); sp.hc = p.hatch_cycles; }
      if (p.growth_rate_id) { const gw = GROWTH_MAP[p.growth_rate_id] ?? p.growth_rate_id; record('sp', String(sid), sp.f[String(sid)]?.n, 'gw', sp.gw, gw, null); sp.gw = gw; }
      if (egg.has(sid)) {
        const want = egg.get(sid).map((x) => EGG_FR[x] ?? x);
        const cur = (sp.eg || []).slice().sort();
        if (!same(want.slice().sort(), cur)) { record('sp', String(sid), sp.f[String(sid)]?.n, 'eg', sp.eg, want, null); sp.eg = want; }
      }
      const m = fg.get(String(sid));
      if (m) {
        const gs = desc(m);
        const gc = gs.find((g) => !NOT_MAINLINE_CATCH.has(g) && m.get(g).catch_rate != null);
        if (gc) { const v = m.get(gc).catch_rate; record('sp', String(sid), sp.f[String(sid)]?.n, 'cr', sp.cr, v, gc); sp.cr = v; }
        const pre8 = gs.find((g) => gorder.get(g) < 180 && m.get(g).base_friendship != null);
        const lat = gs.find((g) => m.get(g).base_friendship != null);
        const gb = pre8 ?? lat;
        if (gb) { const v = m.get(gb).base_friendship; record('sp', String(sid), sp.f[String(sid)]?.n, 'bh', sp.bh, v, gb); sp.bh = v; }
      }
    }

    // --- niveau forme ---
    for (const [k, f] of Object.entries(sp.f)) {
      const id = pdIdFor(k);
      const ce = coreBy.get(k);
      const isGmax = (ce && ce.c === 'gmax') || k.endsWith('-gmax') || k === '890-eternamax';
      const isBattle = Boolean(ce && ce.bo);
      if (id && fg.has(id)) {
        const m = fg.get(id);
        const gs = desc(m);
        if (gs.length) {
          const g = gs[0];
          const r = m.get(g);
          const t = [r.type1_id, r.type2_id].filter(Boolean);
          record('f', k, f.n, 't', f.t, t, g); f.t = t;
          const nonZa = gs.filter((x) => !ZA.has(x));
          const gst = nonZa.length ? nonZa[0] : gs[0];
          const rs = m.get(gst);
          const s = [rs.hp, rs.atk, rs.def, rs.spa, rs.spd, rs.spe];
          if (s.every((x) => x != null)) {
            if (!same(s, f.s) && (ZA_ADJUSTED_STATS.has(k) || isBattle)) kept.push({ key: k, name: f.n, field: 's', app: f.s, pd: s, game: gst, reason: ZA_ADJUSTED_STATS.has(k) ? 'stat Z-A ajustee (talents absents)' : 'forme de combat / monture hors perimetre' });
            else { record('f', k, f.n, 's', f.s, s, gst); f.s = s; }
          }
          const gh = gs.find((x) => m.get(x).height_dm != null);
          if (gh && !isGmax) {
            const rh = m.get(gh);
            const h = ggen.get(gh) === 5 ? rh.height_dm / 10 : rh.height_dm / 100;
            record('f', k, f.n, 'h', f.h, h, gh); f.h = h;
            if (rh.weight_hg != null) { const w = rh.weight_hg / 10; record('f', k, f.n, 'w', f.w, w, gh); f.w = w; }
          } else if (gh && isGmax) {
            const rh = m.get(gh);
            const h = ggen.get(gh) === 5 ? rh.height_dm / 10 : rh.height_dm / 100;
            if (h !== f.h || (rh.weight_hg != null && rh.weight_hg / 10 !== f.w)) kept.push({ key: k, name: f.n, field: 'h/w', app: [f.h, f.w], pd: [h, rh.weight_hg / 10], reason: 'Gigamax / Infinimax : pokedata reprend la forme normale (§22)' });
          }
        }
      }
      if (id) {
        const gal = fa.has(id) ? [...fa.get(id).keys()].filter((g) => !NO_ABILITIES.has(g)).sort((a, b) => gorder.get(b) - gorder.get(a)) : [];
        if (gal.length) {
          const ga = gal[0];
          const list = fa.get(id).get(ga).slice()
            .sort((x, y) => (x.slot === 'hidden') - (y.slot === 'hidden') || String(x.slot).localeCompare(String(y.slot)))
            .map((x) => [x.ability_id, x.slot === 'hidden' ? 1 : 0]);
          record('f', k, f.n, 'a', f.a, list, ga); f.a = list;
        } else if (f.a && f.a.length) kept.push({ key: k, name: f.n, field: 'a', app: f.a, reason: 'aucun talent dans pokedata (Mega de Z-A)' });
      }
      formAfter.set(k, f);
    }

    const outPath = join(spOutDir, fn);
    const json = JSON.stringify(sp) + trailingNL(inPath, '\n');
    if (dryRun) { writeFileSync(outPath, json, 'utf8'); if (json !== readFileSync(inPath, 'utf8')) changedSp++; }
    else if (!check && writeIfChanged(outPath, json)) changedSp++;
    else if (check && json !== readFileSync(inPath, 'utf8')) changedSp++;
  }

  // --- core.json : t / s alignes sur sp ---
  let changedCore = 0;
  for (const e of core.e) {
    const f = formAfter.get(e.k); if (!f) continue;
    if (!same(e.t, f.t)) { record('core', e.k, e.n, 't', e.t, f.t, null); e.t = f.t.slice(); changedCore++; }
    if (!same(e.s, f.s)) { record('core', e.k, e.n, 's', e.s, f.s, null); e.s = f.s.slice(); changedCore++; }
  }
  const coreOut = join(outDir, 'core.json');
  const coreJson = JSON.stringify(core) + trailingNL(coreInPath, '');
  if (dryRun) { mkdirSync(outDir, { recursive: true }); writeFileSync(coreOut, coreJson, 'utf8'); }
  else if (!check) writeIfChanged(coreOut, coreJson);

  const byField = {};
  for (const c of changes) { const key = (c.scope === 'core' ? 'core.' : '') + c.field; byField[key] = (byField[key] || 0) + 1; }
  const mode = check ? 'check' : dryRun ? 'dry-run' : 'ecriture';
  console.log('Etape 6 (' + mode + ' -> ' + (check ? 'aucune ecriture' : outDir) + ') pokedata ' + lock.data_version + ' :');
  console.log('  changements par champ : ' + (Object.keys(byField).length ? JSON.stringify(byField) : 'aucun'));
  for (const c of changes) console.log('  ~ ' + c.scope + ' ' + c.key + ' (' + c.name + ') ' + c.field + ' : ' + JSON.stringify(c.before) + ' -> ' + JSON.stringify(c.after) + (c.game ? ' [' + c.game + ']' : ''));
  console.log('  valeurs de l\'appli conservees : ' + kept.length);
  for (const k of kept) console.log('  = ' + k.key + ' (' + k.name + ') ' + k.field + ' appli ' + JSON.stringify(k.app) + (k.pd !== undefined ? ' pokedata ' + JSON.stringify(k.pd) : '') + ' — ' + k.reason);
  console.log('  sp/*.json : ' + changedSp + ' fiches ' + (check ? 'differentes' : 'modifiees') + ' ; core.json : ' + changedCore + ' champs');
  if (check && (changedSp || changedCore)) process.exitCode = 1;
  return { changes, kept };
}
