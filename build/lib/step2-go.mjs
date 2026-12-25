// Etape 2 Phase B-lite : socle Pokemon GO (go.json.moves/ts, sp/*.json f[cle].go, core.json e[].go, shadow.json)
// Source unique de verite : SQLite pokedata verrouillee par build/pokedata-lock.json.
// Contenu rotatif conserve intact : go.json cl/egg, champs rotatifs de f.go (eg, rg, cl, dit, ...),
// boss-schedule.json, rank-*.json, costumes.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './pokedata.mjs';

const RELEASE_VARIANTS = new Set(['normal', 'mega', 'shiny']);
const MOVE_FIELDS = ['fm', 'cm', 'fe', 'ce'];

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Serialisation identique au fichier d'origine (compact ; 678/876 : ASCII echappe + espaces).
const escAscii = (s) => s.replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
function spaced(s) {
  let out = '', inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { out += c; if (c === '\\') out += s[++i]; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    out += c;
    if (!inStr && (c === ',' || c === ':')) out += ' ';
  }
  return out;
}
function serializeLike(originalRaw, value, fallback = 'compact') {
  if (originalRaw != null) {
    if (JSON.stringify(value) === originalRaw) return originalRaw;
    if (JSON.stringify(value, null, 1) + '\n' === originalRaw) return JSON.stringify(value, null, 1) + '\n';
    if (spaced(escAscii(JSON.stringify(value))) === originalRaw) return spaced(escAscii(JSON.stringify(value)));
    if (/^\{\s*\n/.test(originalRaw)) return JSON.stringify(value, null, 1) + '\n';
    if (/^\{"[^"]+": /.test(originalRaw)) return spaced(escAscii(JSON.stringify(value)));
    return JSON.stringify(value);
  }
  return fallback === 'pretty' ? JSON.stringify(value, null, 1) + '\n' : JSON.stringify(value);
}

// Place ou met a jour une cle en conservant l'ordre ; before = cles avant lesquelles inserer une nouvelle cle.
function setKey(obj, key, value, before = []) {
  if (key in obj) { obj[key] = value; return; }
  const entries = Object.entries(obj);
  const idx = entries.findIndex(([k]) => before.includes(k));
  const next = {};
  entries.forEach(([k, v], i) => { if (i === idx) next[key] = value; next[k] = v; });
  if (idx < 0) next[key] = value;
  for (const k of Object.keys(obj)) delete obj[k];
  Object.assign(obj, next);
}

// Conserve l'ordre existant des capacites gardees, ajoute les nouvelles dans l'ordre pokedata.
function mergeOrder(existing, target) {
  const t = new Set(target);
  const kept = (existing || []).filter((m) => t.has(m));
  const ks = new Set(kept);
  return [...kept, ...target.filter((m) => !ks.has(m))];
}

export async function runStep2({ db, lock, outDir, dryRun, log = console.log }) {
  mkdirSync(outDir, { recursive: true });
  const stats = {};
  const bump = (k, n = 1) => { stats[k] = (stats[k] || 0) + n; };
  const written = [];
  const emit = (rel, value, srcRaw, fallback) => {
    const out = serializeLike(srcRaw, value, fallback);
    const dest = join(outDir, rel);
    mkdirSync(join(dest, '..'), { recursive: true });
    if (srcRaw != null && out === srcRaw) return false;
    writeFileSync(dest, out);
    written.push(rel);
    return true;
  };
  const srcRaw = (rel) => { const p = join(DATA_DIR, rel); return existsSync(p) ? readFileSync(p, 'utf8') : null; };

  // ---------- pokedata ----------
  const pk = new Map(db.prepare('select * from go_pokemon where valid_to is null').all().map((r) => [r.form_id, r]));
  const rel = new Map();
  for (const r of db.prepare("select form_id, variant, released_on from go_release where release_status = 'released' or (release_status is null and released_on is not null)").all()) {
    if (!rel.has(r.form_id)) rel.set(r.form_id, new Map());
    rel.get(r.form_id).set(r.variant, r.released_on);
  }
  const kind = new Map(db.prepare('select id, kind from go_move').all().map((r) => [r.id, r.kind]));
  const learn = new Map();
  for (const r of db.prepare('select form_id, go_move_id, status from go_learnset where valid_to is null order by rowid').all()) {
    if (!learn.has(r.form_id)) learn.set(r.form_id, []);
    learn.get(r.form_id).push(r);
  }
  const cpm = new Map(db.prepare('select level, cpm from go_cp_multiplier').all().map((r) => [r.level, r.cpm]));
  const maxCp = (p, lvl) => Math.max(10, Math.floor((p.base_atk + 15) * Math.sqrt(p.base_def + 15) * Math.sqrt(p.base_sta + 15) * cpm.get(lvl) ** 2 / 10));
  const isReleased = (id) => { const s = rel.get(id); return !!s && [...s.keys()].some((v) => RELEASE_VARIANTS.has(v)); };
  const shinyOut = (id) => !!(rel.get(id) && rel.get(id).has('shiny'));

  // ---------- go.json : moves + ts ----------
  const goRaw = srcRaw('go.json');
  const go = JSON.parse(goRaw);
  const tsPd = db.prepare('select max(valid_from) m from go_pokemon').get().m;
  const frName = new Map(db.prepare("select entity_id, text from translation where entity_type = 'move' and field = 'name' and language_id = 'fr' and game_id is null and version_id is null").all().map((r) => [String(r.entity_id), r.text]));
  const pdMoves = db.prepare(`select m.id, m.move_id, m.kind, s.type_id, s.pve_power, s.pve_energy, s.pve_duration_ms
    from go_move m join go_move_stats s on s.go_move_id = m.id and s.valid_to is null order by m.rowid`).all();
  const pdMoveById = new Map(pdMoves.map((r) => [r.id, r]));
  const moveEntry = (r, prev) => {
    let name = r.move_id != null ? frName.get(String(r.move_id)) : null;
    if (name && /_PLUS_PLUS$/.test(r.id)) name += '++';
    else if (name && /_PLUS$/.test(r.id)) name += '+';
    if (!name) name = prev ? prev[0] : r.id;
    return [name, r.type_id, r.pve_power, Math.abs(r.pve_energy ?? 0), r.pve_duration_ms, r.kind === 'fast' ? 1 : 0];
  };
  const movesBefore = Object.keys(go.moves).length;
  for (const [k, prev] of Object.entries(go.moves)) {
    if (k.endsWith('_PLUS')) { bump('movesPlusConserves'); continue; }
    const r = pdMoveById.get(k);
    if (!r) { bump('movesSansPokedata'); continue; }
    const next = moveEntry(r, prev);
    if (!eq(next, prev)) { bump('movesMaj'); go.moves[k] = next; }
  }
  // Capacites pokedata absentes de go.json : ajoutees seulement si un learnset GO les utilise.
  const learnedMoves = new Set([...learn.values()].flat().map((r) => r.go_move_id));
  const addedMoves = [];
  for (const r of pdMoves) {
    if (go.moves[r.id] || !learnedMoves.has(r.id)) continue;
    go.moves[r.id] = moveEntry(r, null);
    addedMoves.push(r.id);
  }
  if (go.ts !== tsPd) bump('tsMaj');
  go.ts = tsPd;

  // ---------- sp/*.json : f[cle].go ----------
  const spDir = join(DATA_DIR, 'sp');
  const spFiles = readdirSync(spDir).filter((f) => f.endsWith('.json')).sort();
  const formGo = new Map(); // cle -> go (apres sync), pour reference
  const releaseChanges = { ajoutees: [], retirees: [] };
  const shinyChanges = { ajoutes: [], retires: [] };
  const spOut = new Map();
  const isGmax = (k) => /-gmax$/.test(k) || /-gigantamax$/.test(k);

  const syncForm = (k, f) => {
    const g = f.go;
    if (isGmax(k)) { if (g) bump('gigamaxIntacts'); return; }
    // Correspondance : Xerneas 716 -> 716 (direct) ; femelles : leur ligne pokedata sinon forme de base.
    let id = k;
    let inherited = false;
    if (/-female$/.test(k) && !pk.has(k) && !rel.has(k)) { id = k.replace(/-female$/, ''); inherited = true; }
    const p = pk.get(id);
    const released = isReleased(id) ? 1 : 0;
    if (!g && !(p && released)) return;
    if (!g) { f.go = {}; bump('fichesGoCreees'); }
    const go_ = f.go;
    const hadGo = !!g;

    if (p) {
      const vals = { a: p.base_atk, d: p.base_def, s: p.base_sta, m50: maxCp(p, 50), m51: maxCp(p, 51),
        t: [p.type1_id, p.type2_id].filter(Boolean) };
      for (const [key, v] of Object.entries(vals)) {
        if (!eq(go_[key], v)) { bump('statsTypesMaj'); go_[key] = v; }
      }
      // bd / th : ne pas ecraser avec NULL (Megas / Primas notamment).
      if (p.buddy_km != null) { if (go_.bd !== p.buddy_km) { bump('bdMaj'); setKey(go_, 'bd', p.buddy_km, ['fm', 'cm', 'th', 'r']); } }
      if (p.third_move_stardust != null || p.third_move_candy != null) {
        const th = [p.third_move_stardust, p.third_move_candy];
        if (!eq(go_.th, th)) { bump('thMaj'); setKey(go_, 'th', th, ['shm', 'pum', 'cl', 'r']); }
      }
    } else bump('sansGoPokemon');

    // Attaques : seulement si pokedata a un learnset (sinon Megas / Primas / femelles gardent leurs listes).
    let L = learn.get(id);
    if (L) {
      const pick = (sts, kd) => L.filter((x) => sts.includes(x.status) && kind.get(x.go_move_id) === kd).map((x) => x.go_move_id);
      const targets = { fm: pick(['normal'], 'fast'), cm: pick(['normal'], 'charged'), fe: pick(['elite', 'legacy'], 'fast'), ce: pick(['elite', 'legacy'], 'charged') };
      for (const fld of MOVE_FIELDS) {
        const tgt = targets[fld];
        const cur = go_[fld];
        if (!tgt.length) {
          if (cur !== undefined && (fld === 'fe' || fld === 'ce')) { delete go_[fld]; bump('attaquesMaj'); }
          else if (cur !== undefined && cur.length) { go_[fld] = []; bump('attaquesMaj'); }
          continue;
        }
        const next = mergeOrder(cur, tgt);
        if (!eq(cur, next)) {
          bump('attaquesMaj');
          if (cur === undefined) setKey(go_, fld, next, fld === 'fe' ? ['ce', 'th', 'shm', 'pum', 'cl', 'r'] : ['th', 'shm', 'pum', 'cl', 'r']);
          else go_[fld] = next;
        }
      }
      for (const [fld, st] of [['shm', 'shadow-only'], ['pum', 'purified-only']]) {
        const m = L.find((x) => x.status === st);
        if (m) { if (go_[fld] !== m.go_move_id) { bump('shmPumMaj'); setKey(go_, fld, m.go_move_id, ['cl', 'r']); } }
        else if (go_[fld] !== undefined) { delete go_[fld]; bump('shmPumMaj'); }
      }
    }

    // Sortie
    if (go_.r !== released) {
      (released ? releaseChanges.ajoutees : releaseChanges.retirees).push(k);
      go_.r = released;
    } else if (!('r' in go_)) go_.r = released;

    // Shiny
    if (shinyOut(id)) {
      if (go_.sh === undefined) { setKey(go_, 'sh', [], ['eg', 'rg', 'rgm', 'dit']); shinyChanges.ajoutes.push(k); }
    } else if (go_.sh !== undefined) { delete go_.sh; shinyChanges.retires.push(k); }
    if (!hadGo) releaseChanges.ajoutees.push(k + ' (fiche creee)');
    formGo.set(k, go_);
  };

  const releaseByKey = new Map();
  for (const file of spFiles) {
    const raw = srcRaw('sp/' + file);
    const sp = JSON.parse(raw);
    const before = JSON.stringify(sp);
    for (const [k, f] of Object.entries(sp.f || {})) {
      syncForm(k, f);
      if (f.go && !isGmax(k)) releaseByKey.set(k, f.go.r);
      else if (f.go) releaseByKey.set(k, f.go.r);
    }
    if (JSON.stringify(sp) !== before) spOut.set(file, { sp, raw });
  }

  // ---------- core.json : e[].go ----------
  const coreRaw = srcRaw('core.json');
  const core = JSON.parse(coreRaw);
  const coreChanges = { ajoutees: [], retirees: [] };
  for (const e of core.e) {
    if (isGmax(e.k) || e.c === 'gmax') continue;
    if (!releaseByKey.has(e.k)) continue;
    const r = releaseByKey.get(e.k);
    if (r === 1) { if (e.go !== 1) { e.go = 1; coreChanges.ajoutees.push(e.k); } }
    else if (e.go !== undefined) { delete e.go; coreChanges.retirees.push(e.k); }
  }

  // ---------- shadow.json ----------
  const shRaw = srcRaw('shadow.json');
  const shadow = JSON.parse(shRaw);
  const parents = new Map();
  for (const r of db.prepare('select from_form_id f, to_form_id t from evolution').all()) {
    if (!parents.has(r.t)) parents.set(r.t, []);
    parents.get(r.t).push(r.f);
  }
  const directSS = (id) => !!(rel.get(id) && rel.get(id).has('shadow-shiny'));
  const ancestorSS = (id, seen = new Set()) => {
    for (const p of parents.get(id) || []) {
      if (seen.has(p)) continue;
      seen.add(p);
      if (directSS(p) || ancestorSS(p, seen)) return true;
    }
    return false;
  };
  const shadowIds = [...rel.keys()].filter((id) => rel.get(id).has('shadow') && !/-apex$/.test(id));
  const order = Object.keys(shadow.s);
  const newS = {};
  const shadowStat = { ajoutes: [], retires: [], dates: 0, shinyAjoutes: [], shinyRetires: [], apex: [] };
  const keysOrdered = [...order.filter((k) => shadowIds.includes(k)), ...shadowIds.filter((k) => !order.includes(k)).sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b))];
  for (const k of keysOrdered) {
    const prev = shadow.s[k];
    const entry = {};
    const d = rel.get(k).get('shadow');
    entry.d = d ?? (prev ? prev.d : null);
    if (prev && prev.d !== entry.d) shadowStat.dates++;
    if (directSS(k) || ancestorSS(k)) entry.sh = 1;
    const apex = rel.get(k + '-apex');
    if (apex && apex.has('shadow')) { entry.apex = 1; shadowStat.apex.push(k); }
    else if (prev && prev.apex && !apex) entry.apex = prev.apex;
    if (!prev) shadowStat.ajoutes.push(k);
    if (prev && !!prev.sh && !entry.sh) shadowStat.shinyRetires.push(k);
    if ((!prev || !prev.sh) && entry.sh) shadowStat.shinyAjoutes.push(k);
    newS[k] = entry;
  }
  for (const k of order) if (!shadowIds.includes(k)) shadowStat.retires.push(k);
  shadow.s = newS;
  shadow.n = Object.keys(newS).length;
  shadow.ns = Object.values(newS).filter((x) => x.sh).length;

  // ---------- ecriture ----------
  emit('go.json', go, goRaw);
  emit('core.json', core, coreRaw);
  emit('shadow.json', shadow, shRaw, 'pretty');
  for (const [file, { sp, raw }] of spOut) emit('sp/' + file, sp, raw);

  log('Etape 2 (' + (dryRun ? 'dry-run -> ' + outDir : 'ecriture -> ' + outDir) + ') pokedata ' + lock.data_version + ' :');
  log('  go.json : ' + movesBefore + ' -> ' + Object.keys(go.moves).length + ' capacites (maj ' + (stats.movesMaj || 0) + ', ajoutees ' + addedMoves.length + (addedMoves.length ? ' : ' + addedMoves.join(', ') : '') + ', *_PLUS conservees ' + (stats.movesPlusConserves || 0) + '), ts ' + go.ts);
  log('  sorties sp : ajoutees ' + releaseChanges.ajoutees.length + ' [' + releaseChanges.ajoutees.join(', ') + '], retirees ' + releaseChanges.retirees.length + ' [' + releaseChanges.retirees.join(', ') + ']');
  log('  sorties core.go : ajoutees ' + coreChanges.ajoutees.length + ' [' + coreChanges.ajoutees.join(', ') + '], retirees ' + coreChanges.retirees.length + ' [' + coreChanges.retirees.join(', ') + ']');
  log('  shiny : ajoutes ' + shinyChanges.ajoutes.length + ' [' + shinyChanges.ajoutes.join(', ') + '], retires ' + shinyChanges.retires.length + ' [' + shinyChanges.retires.join(', ') + ']');
  log('  stats/types maj ' + (stats.statsTypesMaj || 0) + ', bd maj ' + (stats.bdMaj || 0) + ', th maj ' + (stats.thMaj || 0) + ', attaques maj ' + (stats.attaquesMaj || 0) + ', shm/pum maj ' + (stats.shmPumMaj || 0) + ', Gigamax intacts ' + (stats.gigamaxIntacts || 0) + ', fiches GO creees ' + (stats.fichesGoCreees || 0));
  log('  shadow.json : n ' + shadow.n + ', ns ' + shadow.ns + ', ajoutes [' + shadowStat.ajoutes.join(', ') + '], retires [' + shadowStat.retires.join(', ') + '], dates modifiees ' + shadowStat.dates + ', shadow-shiny retires ' + shadowStat.shinyRetires.length + ' [' + shadowStat.shinyRetires.join(', ') + '], ajoutes ' + shadowStat.shinyAjoutes.length + ', apex [' + shadowStat.apex.join(', ') + ']');
  log('  fichiers ecrits : ' + written.length);
  return written;
}
