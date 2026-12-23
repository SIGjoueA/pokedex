// Lecteur pokedata verrouille (Phase B-lite, etape 0).
// Telecharge l'archive SQLite figee dans build/cache/pokedata/, verifie le sha256 du lock,
// decompresse et ouvre la base en lecture seule via node:sqlite (aucune dependance npm).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const BUILD = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = resolve(BUILD, '..');
export const LOCK_PATH = join(BUILD, 'pokedata-lock.json');
export const CACHE_DIR = join(BUILD, 'cache', 'pokedata');
export const DATA_DIR = join(ROOT, 'docs', 'data');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

export function readLock() {
  const lock = JSON.parse(readFileSync(LOCK_PATH, 'utf8'));
  for (const k of ['data_version', 'schema_version', 'url', 'sha256_gz', 'sha256_sqlite'])
    if (!lock[k]) throw new Error('pokedata-lock.json : champ manquant ' + k);
  return lock;
}

/** Garantit la presence de la .sqlite verifiee dans le cache et renvoie son chemin. */
export async function ensureSqlite(lock = readLock(), { log = () => {} } = {}) {
  mkdirSync(CACHE_DIR, { recursive: true });
  const base = 'pokedata-' + lock.data_version;
  const gz = join(CACHE_DIR, base + '.sqlite.gz');
  const db = join(CACHE_DIR, base + '.sqlite');
  if (existsSync(db) && sha256(readFileSync(db)) === lock.sha256_sqlite) return db;
  if (!existsSync(gz)) {
    log('Telechargement ' + lock.url);
    const res = await fetch(lock.url);
    if (!res.ok) throw new Error('Telechargement pokedata : HTTP ' + res.status);
    writeFileSync(gz, Buffer.from(await res.arrayBuffer()));
  }
  const gzBuf = readFileSync(gz);
  const h = sha256(gzBuf);
  if (h !== lock.sha256_gz) throw new Error('sha256 .sqlite.gz invalide : ' + h + ' (attendu ' + lock.sha256_gz + ')');
  const raw = gunzipSync(gzBuf);
  const h2 = sha256(raw);
  if (h2 !== lock.sha256_sqlite) throw new Error('sha256 .sqlite invalide : ' + h2 + ' (attendu ' + lock.sha256_sqlite + ')');
  writeFileSync(db, raw);
  return db;
}

/** Ouvre la base verrouillee en lecture seule et controle meta.data_version / schema_version. */
export async function openPokedata(opts = {}) {
  const lock = readLock();
  const path = await ensureSqlite(lock, opts);
  const db = new DatabaseSync(path, { readOnly: true });
  const meta = Object.fromEntries(db.prepare('select key, value from meta').all().map((r) => [r.key, r.value]));
  if (meta.data_version !== lock.data_version) throw new Error('meta.data_version ' + meta.data_version + ' != lock ' + lock.data_version);
  if (meta.schema_version !== lock.schema_version) throw new Error('meta.schema_version ' + meta.schema_version + ' != lock ' + lock.schema_version);
  return { db, lock, meta, path };
}

// --- Correspondance des cles Pokedex (core.json e[].k) <-> pokedata (form.id) ---
// Identite partout, sauf Xerneas ou les deux formes sont croisees :
//   Pokedex "716"         = Mode Dechaine (forme affichee par defaut)  -> pokedata "716-active" (xerneas-active)
//   Pokedex "716-neutral" = Mode Paisible                              -> pokedata "716"        (xerneas-neutral, is_default)
export const KEY_OVERRIDES = Object.freeze({ '716': '716-active', '716-neutral': '716' });
const REVERSE = Object.freeze(Object.fromEntries(Object.entries(KEY_OVERRIDES).map(([a, b]) => [b, a])));

export const toPokedataId = (k) => KEY_OVERRIDES[k] ?? k;
export const toPokedexKey = (id) => REVERSE[id] ?? id;

/** Resout toutes les cles de core.json ; renvoie { resolved, missing, collisions, map }. */
export function resolveCoreKeys(db, core = JSON.parse(readFileSync(join(DATA_DIR, 'core.json'), 'utf8'))) {
  const forms = new Map(db.prepare('select id, species_id, slug from form').all().map((r) => [r.id, r]));
  const map = new Map(); const missing = []; const seen = new Map(); const collisions = [];
  for (const e of core.e) {
    const id = toPokedataId(e.k);
    const f = forms.get(id);
    if (!f) { missing.push(e.k); continue; }
    if (f.species_id !== e.id) { missing.push(e.k + ' (espece ' + f.species_id + ' != ' + e.id + ')'); continue; }
    if (seen.has(id)) collisions.push(seen.get(id) + ' / ' + e.k + ' -> ' + id);
    seen.set(id, e.k);
    map.set(e.k, id);
  }
  return { total: core.e.length, resolved: map.size, missing, collisions, map };
}

// --- Diff JSON avant/apres sur docs/data/ (pour les etapes 1 a 6) ---
function flatten(v, p = '', out = new Map()) {
  if (v && typeof v === 'object') {
    const ks = Array.isArray(v) ? v.map((_, i) => i) : Object.keys(v);
    if (!ks.length) out.set(p, JSON.stringify(v));
    for (const k of ks) flatten(v[k], p ? p + '/' + k : String(k), out);
  } else out.set(p, JSON.stringify(v));
  return out;
}

/** Compare deux valeurs JSON : { added, removed, changed, samples }. */
export function diffJson(before, after, { sample = 5 } = {}) {
  const a = flatten(before), b = flatten(after);
  const r = { added: 0, removed: 0, changed: 0, samples: [] };
  for (const [k, v] of a) {
    if (!b.has(k)) { r.removed++; if (r.samples.length < sample) r.samples.push('- ' + k); }
    else if (b.get(k) !== v) { r.changed++; if (r.samples.length < sample) r.samples.push('~ ' + k + ' : ' + v.slice(0, 60) + ' -> ' + b.get(k).slice(0, 60)); }
  }
  for (const k of b.keys()) if (!a.has(k)) { r.added++; if (r.samples.length < sample) r.samples.push('+ ' + k); }
  return r;
}

/** Diff d'un repertoire de JSON (ex. docs/data/ vs un dossier genere) : resume par fichier. */
export function diffDataDirs(beforeDir, afterDir, opts = {}) {
  const list = (d) => existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.json')) : [];
  const files = [...new Set([...list(beforeDir), ...list(afterDir)])].sort();
  const rows = [];
  for (const f of files) {
    const pa = join(beforeDir, f), pb = join(afterDir, f);
    const ea = existsSync(pa), eb = existsSync(pb);
    const sizeBefore = ea ? statSync(pa).size : 0, sizeAfter = eb ? statSync(pb).size : 0;
    if (ea && eb && readFileSync(pa).equals(readFileSync(pb))) continue;
    const d = diffJson(ea ? JSON.parse(readFileSync(pa, 'utf8')) : null, eb ? JSON.parse(readFileSync(pb, 'utf8')) : null, opts);
    rows.push({ file: f, status: !ea ? 'nouveau' : !eb ? 'supprime' : 'modifie', ...d, sizeBefore, sizeAfter });
  }
  return rows;
}

export function formatDiff(rows) {
  if (!rows.length) return 'Aucune difference.';
  return rows.map((r) => r.file + ' [' + r.status + '] +' + r.added + ' -' + r.removed + ' ~' + r.changed +
    ' (' + r.sizeBefore + ' -> ' + r.sizeAfter + ' o)' + (r.samples.length ? '\n    ' + r.samples.join('\n    ') : '')).join('\n');
}
