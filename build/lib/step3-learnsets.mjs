// Etape 3 Phase B-lite : capacites par jeu (sp/*.json : ls / lm) depuis la SQLite pokedata verrouillee,
// derivation des capacites Oeuf des formes evoluees (option A : ancetre le plus proche),
// puis regeneration de docs/data/learn-index.json (meme algorithme que build/fix-v60-37.mjs).
// v60.53 : za / zadlc ajoutes (niveau + CT de pokedata ; zadlc absent de pokedata, reprend za comme les autres DLC),
// seulement pour les formes disponibles dans ce jeu (f.av), y compris les Megas Z-A sans ls/lm jusqu'ici.
// Capacites « Plus » de Z-A (maitrise des memes capacites de niveau) : pas de rubrique dans le Pokedex, non reprises.
// Non touches : lieux, Pokedex regionaux, contenu rotatif GO,
// champs hors ls/lm de sp/*.json, liens mvOf, capacites speciales o.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './pokedata.mjs';
import { buildLearnIndex, learnIndexToJSON } from '../fix-v60-37.mjs';

const SKIP_GAMES = new Set(); // v60.53 : za / zadlc ne sont plus exclus
const ZA_GAMES = ['za', 'zadlc'];
// Jeux DLC / reeditions absents de pokedata : reprennent les capacites du jeu de base.
const MIRROR = { swisle: 'sw', swcrown: 'sw', svmask: 'sv', svdisk: 'sv', frlgsw: 'frlg' };
// Formes sans learnset dans pokedata pour ce jeu, conservees telles quelles.
const KEEP = new Set(['351-sunny|rs', '351-sunny|e', '351-rainy|rs', '351-rainy|e', '351-snowy|rs', '351-snowy|e', '658-ash|svdisk']);
// Megas et formes de combat sans Oeuf dans pokedata : heritent de leur forme de base.
const BASE_FORM_EGG = new Set(['115-mega', '127-mega', '142-mega', '214-mega', '302-mega', '303-mega', '359-mega', '531-mega', '778-busted', '845-gulping', '845-gorging',
  '351-sunny', '351-rainy', '351-snowy']);
// Learnsets LA presents dans pokedata mais absents du Pokedex.
const ADD_LA = new Set(['233', '487', '902-female']);

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const numSort = (a, b) => a - b;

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
function serializeLike(originalRaw, value) {
  if (originalRaw != null) {
    if (JSON.stringify(value) === originalRaw) return originalRaw;
    if (spaced(escAscii(JSON.stringify(value))) === originalRaw) return spaced(escAscii(JSON.stringify(value)));
    if (/^\{"[^"]+": /.test(originalRaw)) return spaced(escAscii(JSON.stringify(value)));
  }
  return JSON.stringify(value);
}

const samePairs = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  const s = (x) => x.map((p) => p.join('@')).sort().join(',');
  return s(a) === s(b);
};
const sameSet = (a, b) => {
  if (!a || !b) return false;
  const s = (x) => [...new Set(x)].sort(numSort).join(',');
  return s(a) === s(b);
};
// Egalite semantique d'un learnset (ordre des cles ignore).
function sameSlot(a, b) {
  if (!a || !b) return false;
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  if (!eq(ka, kb)) return false;
  return ka.every((k) => eq(a[k], b[k]));
}

export async function runStep3({ db, lock, outDir, dryRun, log = console.log }) {
  mkdirSync(join(outDir, 'sp'), { recursive: true });
  const stats = {};
  const FE_KEYS = new Set(JSON.parse(readFileSync(join(DATA_DIR, 'core.json'), 'utf8')).e.filter((e) => e.fe).map((e) => e.fe.k));
  const bump = (k, n = 1) => { stats[k] = (stats[k] || 0) + n; };
  const written = [];

  // ---------- pokedata ----------
  const L = new Map(); // form|game -> { method -> rows }
  for (const r of db.prepare('select form_id, game_id, move_id, method_id, level, sort_order from learnset order by level, sort_order, move_id, rowid').all()) {
    const k = r.form_id + '|' + r.game_id;
    if (!L.has(k)) L.set(k, {});
    const o = L.get(k);
    (o[r.method_id] ||= []).push(r);
  }
  const rowsOf = (pid, bg, meth) => (L.get(pid + '|' + bg) || {})[meth] || [];
  const hasLearnset = (pid, bg) => L.has(pid + '|' + bg);

  const egg = new Map(); // form|game -> [move_id] (ordre pokedata)
  const eggGames = new Set();
  for (const r of db.prepare("select form_id, game_id, move_id from learnset where method_id='egg' order by sort_order, move_id").all()) {
    const k = r.form_id + '|' + r.game_id;
    if (!egg.has(k)) egg.set(k, []);
    if (!egg.get(k).includes(r.move_id)) egg.get(k).push(r.move_id);
    eggGames.add(r.game_id);
  }
  const pre = new Map(); // to -> [{ f, g:Set }]
  for (const e of db.prepare('select e.from_form_id f, e.to_form_id t, group_concat(distinct m.game_id) g from evolution e left join evolution_method m on m.evolution_id=e.id group by e.id').all()) {
    if (!pre.has(e.t)) pre.set(e.t, []);
    pre.get(e.t).push({ f: e.f, g: new Set((e.g || '').split(',')) });
  }
  const forms = new Map(db.prepare('select id, category, base_form_id from form').all().map((r) => [r.id, r]));

  // Capacites Oeuf derivees (option A) : propres si presentes, sinon celles de l'ancetre le plus proche qui en a.
  const eggMemo = new Map();
  function derivedEgg(pid, g, bg, depth = 0) {
    const mk = pid + '|' + g;
    if (eggMemo.has(mk)) return eggMemo.get(mk);
    const own = egg.get(pid + '|' + bg);
    let res;
    if (own && own.length) res = { moves: own, from: pid };
    else if (BASE_FORM_EGG.has(pid)) {
      const base = (forms.get(pid) || {}).base_form_id || String(parseInt(pid, 10));
      const b = depth < 5 ? derivedEgg(base, g, bg, depth + 1) : { moves: [] };
      res = { moves: b.moves, from: b.moves.length ? base : null, baseForm: true };
    } else {
      // Parcours en largeur des ancetres (evolutions possibles dans ce jeu ou son jeu de base).
      let frontier = [pid]; const seen = new Set([pid]); let found = [];
      while (frontier.length && !found.length) {
        const next = [];
        for (const x of frontier) for (const p of pre.get(x) || []) {
          if (!(p.g.has(g) || p.g.has(bg))) continue;
          if (seen.has(p.f)) continue;
          seen.add(p.f);
          next.push(p.f);
          const e = egg.get(p.f + '|' + bg);
          if (e && e.length) found.push({ f: p.f, moves: e });
        }
        frontier = next;
      }
      if (found.length === 1) res = { moves: found[0].moves, from: found[0].f, inherited: true };
      else if (found.length > 1) {
        const u = [];
        for (const f of found) for (const m of f.moves) if (!u.includes(m)) u.push(m);
        res = { moves: u, from: found.map((f) => f.f).join('+'), inherited: true, multi: true };
      } else res = { moves: [], from: null };
    }
    eggMemo.set(mk, res);
    return res;
  }

  // ---------- sp/*.json ----------
  const SP_DIR = join(DATA_DIR, 'sp');
  const files = readdirSync(SP_DIR).filter((f) => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const core = readJson(join(DATA_DIR, 'core.json'));
  const gameOrder = core.games.map((g) => g.id);
  const resultForms = [];
  const detail = { added: [], removed: [], reminder: 0, reminderForms: new Set(), eggInheritedForms: new Set(), eggInheritedEntries: 0, laTutorForms: new Set(), laTutorEntries: 0, keptNoPk: [], eggKept: [] };

  for (const file of files) {
    const raw = readFileSync(join(SP_DIR, file), 'utf8');
    const sp = JSON.parse(raw);
    for (const [k, fo] of Object.entries(sp.f)) {
      if (fo.mvOf) continue;
      if (!fo.ls || !fo.lm) {
        // v60.53 : formes sans capacites jusqu'ici (Megas de Z-A...) : seulement za / zadlc, si disponibles.
        // Les images femelles rattachees (core fe, ex. Mega-Mistigrix femelle) restent sans ls (regle v44).
        if (FE_KEYS.has(k)) continue;
        const add = ZA_GAMES.filter((g) => (fo.av || []).includes(g) && hasLearnset(k, 'za'));
        if (!add.length) continue;
        const ls = [], lm = {};
        for (const g of add) {
          const slot = zaSlot(k);
          let i = ls.findIndex((x) => sameSlot(x, slot) && eq(x, slot));
          if (i < 0) { i = ls.length; ls.push(slot); }
          lm[g] = i;
          for (const fld of ['l', 'm']) if (slot[fld]) bump(g + ' ' + fld + ' + (nouveau learnset)', slot[fld].length);
        }
        fo.ls = ls; fo.lm = lm;
        bump('formes modifiees');
        bump('formes sans ls/lm : capacites Z-A ajoutees');
        const out0 = keepNewline(raw, serializeLike(raw, sp));
        if (out0 !== raw) { writeFileSync(join(outDir, 'sp', file), out0); written.push('sp/' + file); }
        continue;
      }
      const pid = k; // Xerneas : Pokedex "716" lit pokedata "716" (learnsets), pas "716-active".
      const oldLm = fo.lm, oldLs = fo.ls;
      const games = Object.keys(oldLm);
      if (ADD_LA.has(k) && !games.includes('la') && hasLearnset(pid, 'la')) {
        games.push('la');
        games.sort((a, b) => gameOrder.indexOf(a) - gameOrder.indexOf(b));
        bump('la learnsets ajoutes');
        detail.added.push(k + ':la');
      }
      // v60.53 : za / zadlc ajoutes si la forme y est disponible et si pokedata a le learnset Z-A.
      for (const g of ZA_GAMES) {
        if (!games.includes(g) && (fo.av || []).includes(g) && hasLearnset(pid, 'za')) {
          games.push(g);
          games.sort((a, b) => gameOrder.indexOf(a) - gameOrder.indexOf(b));
          bump(g + ' learnsets ajoutes');
        }
      }
      const newByGame = {};
      for (const g of games) {
        const old = g in oldLm ? oldLs[oldLm[g]] : undefined;
        if (SKIP_GAMES.has(g) || KEEP.has(k + '|' + g)) { newByGame[g] = old; continue; }
        const bg = ZA_GAMES.includes(g) ? 'za' : (MIRROR[g] || g);
        if (!hasLearnset(pid, bg)) {
          newByGame[g] = old;
          if (old) detail.keptNoPk.push(k + ':' + g);
          continue;
        }
        const slot = {};
        // Niveau
        const seenL = new Set();
        let lvl = [];
        for (const r of rowsOf(pid, bg, 'level-up')) {
          const key = r.move_id + '@' + r.level;
          if (seenL.has(key)) continue;
          seenL.add(key);
          lvl.push([r.move_id, r.level]);
        }
        // Rappel (SV, mirroir DLC) : niveau 0 (« — ») dans l'onglet Niveau, si absent de l.
        const rem = rowsOf(pid, bg, 'reminder').map((r) => r.move_id);
        if (rem.length) {
          const inL = new Set(lvl.map((x) => x[0]));
          const add = [...new Set(rem)].filter((m) => !inL.has(m)).sort(numSort).map((m) => [m, 0]);
          if (add.length) {
            lvl = [...add, ...lvl];
            detail.reminder += add.length;
            detail.reminderForms.add(k + '/' + g);
          }
        }
        if (old && old.l && samePairs(old.l, lvl)) lvl = old.l;
        if (lvl.length) slot.l = lvl;
        // CT / CS
        let mac = [...new Set(rowsOf(pid, bg, 'machine').map((r) => r.move_id))].sort(numSort);
        if (old && old.m && sameSet(old.m, mac) && old.m.length === mac.length) mac = old.m;
        if (mac.length) slot.m = mac;
        // Oeuf
        if (eggGames.has(bg)) {
          const d = derivedEgg(pid, g, bg);
          let e = [...d.moves];
          if (old && old.e && sameSet(old.e, e) && old.e.length === e.length) e = old.e;
          if (e.length) slot.e = e;
          if (d.inherited && e.length && !(old && old.e && old.e.length)) { detail.eggInheritedForms.add(k + '/' + g); detail.eggInheritedEntries += e.length; }
          if (d.multi) bump('oeuf ancetres multiples');
        } else if (old && old.e) {
          slot.e = old.e; // jeu sans capacites Oeuf dans pokedata : conserve
        }
        // Oeuf du Pokedex absent de pokedata et non derivable (ex. 120 en Or/Argent, casquettes de Pikachu,
        // 724-hisui dont l evolution n existe qu en LA) : conserve, sauf les capacites de rappel deplacees en niveau 0.
        if (!slot.e && old && old.e && old.e.length) {
          const remSet = new Set(rowsOf(pid, bg, 'reminder').map((r) => r.move_id));
          const keep = old.e.filter((m) => !remSet.has(m));
          if (keep.length) { slot.e = keep; detail.eggKept.push(k + '/' + g + '[' + keep + ']'); }
        }
        // Tuteur
        let tut = [...new Set(rowsOf(pid, bg, 'tutor').map((r) => r.move_id))].sort(numSort);
        if (g === 'la' && tut.length) {
          const oldT = new Set((old && old.t) || []);
          const added = tut.filter((m) => !oldT.has(m)).length;
          if (added) { detail.laTutorForms.add(k); detail.laTutorEntries += added; }
        }
        if (old && old.t && sameSet(old.t, tut) && old.t.length === tut.length) tut = old.t;
        if (tut.length) slot.t = tut;
        // Speciales
        if (old && old.o) slot.o = old.o;
        // Conserve l'objet existant s'il est equivalent (ordre des cles compris).
        newByGame[g] = old && sameSlot(old, slot) ? old : reorderLike(old, slot);
      }
      // v60.53 : si les jeux deja presents gardent exactement leur learnset, on conserve ls/lm tels quels
      // (ordre des slots et des cles) et on ajoute seulement za / zadlc, en fin de ls et de lm.
      const oldGamesSame = Object.keys(oldLm).every((g) => {
        const a = oldLs[oldLm[g]], b = newByGame[g];
        return b === a || (a && b && sameSlot(a, b) && eq(a, b));
      }) && games.every((g) => g in oldLm || ZA_GAMES.includes(g));
      if (oldGamesSame) {
        const keepLs = oldLs.slice(), keepLm = { ...oldLm };
        for (const g of games) {
          if (g in oldLm) continue;
          const s = newByGame[g];
          if (!s) continue;
          let i = keepLs.findIndex((x) => sameSlot(x, s) && eq(x, s));
          if (i < 0) { i = keepLs.length; keepLs.push(s); }
          keepLm[g] = i;
        }
        if (!eq(keepLm, oldLm)) {
          for (const g of games) {
            if (g in oldLm) continue;
            const b = newByGame[g];
            if (b) for (const fld of ['l', 'm']) if (b[fld]) bump(g + ' ' + fld + ' + (nouveau learnset)', b[fld].length);
          }
          fo.ls = keepLs;
          fo.lm = keepLm;
          bump('formes modifiees');
        }
        continue;
      }
      // Deduplication ls / reconstruction lm
      const newLs = [], newLm = {};
      const idxOf = new Map();
      for (const g of games) {
        const s = newByGame[g];
        if (!s) continue;
        let i = newLs.findIndex((x) => x === s || sameSlot(x, s) && eq(x, s));
        if (i < 0) { i = newLs.length; newLs.push(s); }
        newLm[g] = i;
      }
      // Si rien n'a change, garder exactement ls/lm d'origine.
      const same = eq(Object.keys(newLm), Object.keys(oldLm)) && games.every((g) => !(g in oldLm) || (newLm[g] === oldLm[g])) &&
        newLs.length === oldLs.length && newLs.every((s, i) => s === oldLs[i]);
      if (!same) {
        // Statistiques par jeu / methode
        for (const g of games) {
          const a = g in oldLm ? oldLs[oldLm[g]] : null, b = newByGame[g];
          if (!b) continue;
          for (const fld of ['l', 'm', 'e', 't']) {
            const A = new Set(((a && a[fld]) || []).map((x) => Array.isArray(x) ? x[0] : x));
            const B = new Set((b[fld] || []).map((x) => Array.isArray(x) ? x[0] : x));
            const ad = [...B].filter((x) => !A.has(x)).length, rm = [...A].filter((x) => !B.has(x)).length;
            if (ad) bump(g + ' ' + fld + ' +', ad);
            if (rm) bump(g + ' ' + fld + ' -', rm);
            if (fld === 'l' && a && b.l && !ad && !rm && !eq(a.l, b.l)) bump(g + ' l niveaux/ordre modifies');
          }
          if (!a) for (const fld of ['l', 'm', 'e', 't']) if (b[fld]) bump(g + ' ' + fld + ' + (nouveau learnset)', b[fld].length);
        }
        fo.ls = newLs;
        fo.lm = newLm;
        bump('formes modifiees');
      }
    }
    const out = keepNewline(raw, serializeLike(raw, sp));
    if (out !== raw) { writeFileSync(join(outDir, 'sp', file), out); written.push('sp/' + file); }
    resultForms.push(sp);
  }

  // v60.53 : learnset Z-A d'une forme (niveau + CT), meme construction que la boucle principale.
  function zaSlot(pid) {
    const rows = L.get(pid + '|za') || {};
    const slot = {};
    const seenL = new Set();
    const lvl = [];
    for (const r of rows['level-up'] || []) {
      const key = r.move_id + '@' + r.level;
      if (seenL.has(key)) continue;
      seenL.add(key);
      lvl.push([r.move_id, r.level]);
    }
    if (lvl.length) slot.l = lvl;
    const mac = [...new Set((rows.machine || []).map((r) => r.move_id))].sort(numSort);
    if (mac.length) slot.m = mac;
    return slot;
  }
  function keepNewline(raw, out) {
    return raw.endsWith('\n') && !out.endsWith('\n') ? out + '\n' : out;
  }

  // ---------- learn-index.json ----------
  {
    const moves = readJson(join(DATA_DIR, 'moves.json'));
    const ref = readJson(join(DATA_DIR, 'ref.json'));
    const json = learnIndexToJSON(buildLearnIndex({ core, moves, ref, forms: resultForms }));
    const p = join(DATA_DIR, 'learn-index.json');
    const prev = existsSync(p) ? readFileSync(p, 'utf8') : null;
    if (prev !== json) { writeFileSync(join(outDir, 'learn-index.json'), json); written.push('learn-index.json'); }
  }

  log('Etape 3 : ' + written.length + ' fichier(s) ecrit(s)' + (dryRun ? ' (dry-run)' : ''));
  for (const k of Object.keys(stats).sort()) log('  ' + k + ' : ' + stats[k]);
  log('  rappels SV ajoutes en niveau 0 : ' + detail.reminder + ' (' + detail.reminderForms.size + ' forme x jeu)');
  log('  formes evoluees x jeu recevant des Oeuf herites : ' + detail.eggInheritedForms.size + ' (' + detail.eggInheritedEntries + ' entrees)');
  log('  tuteurs LA ajoutes : ' + detail.laTutorEntries + ' entrees sur ' + detail.laTutorForms.size + ' formes');
  log('  learnsets LA ajoutes : ' + detail.added.join(' '));
  log('  oeuf Pokedex conserve faute de source pokedata : ' + detail.eggKept.length + ' ' + detail.eggKept.join(' '));
  log('  lm sans pokedata conserves : ' + detail.keptNoPk.length + ' ' + detail.keptNoPk.join(' '));
  return written;
}

// Ordre des cles : celui de l'ancien objet pour les cles conservees, nouvelles cles dans l'ordre l, m, e, t, o.
function reorderLike(old, slot) {
  const canon = ['l', 'm', 'e', 't', 'o'];
  const order = old ? [...Object.keys(old).filter((k) => k in slot), ...canon.filter((k) => k in slot && !(k in old))] : canon.filter((k) => k in slot);
  const out = {};
  for (const k of order) out[k] = slot[k];
  for (const k of Object.keys(slot)) if (!(k in out)) out[k] = slot[k];
  return out;
}

