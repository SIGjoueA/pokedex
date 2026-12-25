// Phase B-lite — Etape 4 : lieux et rencontres depuis pokedata (version figee).
// Synchronise f.pl[game] dans docs/data/sp/*.json pour tous les jeux couverts par pokedata
// (en utilisant directement les noms francais de pokedata, sans table de renommage lieu par lieu),
// preserve strictement les jeux absents de pokedata (frlgsw) ainsi que f.pln, f.rd, f.enOf et tout
// le reste (capacites, GO, dex regionaux, stats), puis regenere docs/data/loc-index.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './pokedata.mjs';
import { buildLocIndex, locIndexToJSON } from '../fix-v60-39.mjs';

const JAPAN_ONLY_VERSIONS = new Set(['red-japan', 'green-japan', 'blue-japan']);

// Libelles generiques des 30 methodes de rencontre (UI, pas des noms de lieux)
const METHOD_FR = {
  walk: 'Hautes herbes / grotte',
  wild: 'Sauvage',
  overworld: 'Monde extérieur',
  surf: 'Surf',
  fishing: 'Pêche',
  'old-rod': 'Canne',
  'good-rod': 'Super Canne',
  'super-rod': 'Méga Canne',
  'feebas-tile-fishing': 'Pêche (case Barpau)',
  'rock-smash': 'Éclate-Roc',
  headbutt: 'Coup d’Boule',
  'honey-tree': 'Arbre à Miel',
  'berry-trees': 'Arbre à baies',
  'bug-contest': 'Concours de Capture d’Insectes',
  horde: 'Horde',
  sos: 'Appel à l’aide (SOS)',
  ambush: 'Embuscade',
  dexnav: 'Navi-Dex',
  'friend-safari': 'Safari des Amis',
  'hidden-grotto': 'Trouée cachée',
  'grand-underground': 'Grands Souterrains',
  'dynamax-adventure': 'Expédition Dynamax',
  distortion: 'Faille spatio-temporelle',
  outbreak: 'Apparition massive',
  'massive-outbreak': 'Mégapparitions',
  landmark: 'Point d’intérêt',
  gift: 'Donné',
  'gift-egg': 'Œuf donné',
  'npc-trade': 'Échange PNJ',
  static: 'Rencontre fixe',
  roaming: 'Pokémon fuyard',
};

// Sous-lieux portes par extra.sub_location (libelle FR, pas de slug brut)
const SUB_LOCATION_FR = {
  'league-club-room': 'Club de la Ligue',
};

// Libelles generiques des 14 conditions de rencontre
const COND_FR = {
  'swarm-yes': 'essaim',
  'time-morning': 'matin',
  'time-day': 'jour',
  'time-evening': 'soir',
  'time-night': 'nuit',
  'weather-normal': 'temps normal',
  'weather-overcast': 'nuageux',
  'weather-raining': 'pluie',
  'weather-thunderstorm': 'orage',
  'weather-intense-sun': 'soleil intense',
  'weather-snowing': 'neige',
  'weather-snowstorm': 'blizzard',
  'weather-sandstorm': 'tempête de sable',
  'weather-fog': 'brouillard',
};

// Normalisation typographique generique (pas de renommage lieu par lieu)
const normPlace = (s) => String(s).replace(/nº/g, 'n°');

function mapFormToPokedexKey(formId, speciesId, coreKeys) {
  // Xerneas : pokedata porte les rencontres sur '716', et 716-neutral herite de '716' (enOf)
  if (formId === '716') return '716';
  if (coreKeys.has(formId)) return formId;
  if (formId === '718-10-power-construct') return '718-10';
  if (formId === '718-50-power-construct') return '718';
  if (formId === '20-totem-alola') return '20-alola';
  if (formId === '105-totem') return '105-alola';
  const base = String(speciesId);
  if (coreKeys.has(base)) return base;
  return null;
}

function writeIfChanged(path, text) {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return false;
  writeFileSync(path, text, 'utf8');
  return true;
}

export async function runStep4({ db, outDir, dryRun }) {
  const core = JSON.parse(readFileSync(join(DATA_DIR, 'core.json'), 'utf8'));
  const loc = JSON.parse(readFileSync(join(DATA_DIR, 'loc.json'), 'utf8'));
  const coreKeys = new Set(core.e.map((e) => e.k));

  // Versions et libelles FR par jeu depuis core.json
  const gameVerNames = new Map(); // game_id -> Map(pokeapi_id -> frName)
  for (const g of core.games) {
    const m = new Map();
    for (const [vid, name] of g.ver || []) m.set(vid, name);
    gameVerNames.set(g.id, m);
  }

  // Versions par jeu dans pokedata (hors versions japonaises exclusives de rb)
  const versionsByGame = new Map();
  const verInfo = new Map();
  for (const v of db.prepare('SELECT id, game_id, pokeapi_id, sort_order FROM version ORDER BY sort_order').all()) {
    if (JAPAN_ONLY_VERSIONS.has(v.id)) continue;
    verInfo.set(v.id, v);
    if (!versionsByGame.has(v.game_id)) versionsByGame.set(v.game_id, []);
    versionsByGame.get(v.game_id).push(v.id);
  }

  // Noms FR (et fallback EN) des lieux directement depuis pokedata (translation)
  const locFrByGame = new Map(); // location_id + '|' + game_id -> text
  const locFrDefault = new Map(); // location_id -> text (game_id IS NULL)
  const locFrAny = new Map(); // location_id -> first fr text
  const locEnAny = new Map(); // location_id -> first en text
  for (const t of db.prepare("SELECT entity_id, game_id, language_id, text FROM translation WHERE entity_type='location' AND field='name' AND language_id IN ('fr','en') ORDER BY game_id IS NOT NULL, game_id").all()) {
    if (t.language_id === 'fr') {
      if (t.game_id) locFrByGame.set(t.entity_id + '|' + t.game_id, t.text);
      else if (!locFrDefault.has(t.entity_id)) locFrDefault.set(t.entity_id, t.text);
      if (!locFrAny.has(t.entity_id)) locFrAny.set(t.entity_id, t.text);
    } else if (!locEnAny.has(t.entity_id)) {
      locEnAny.set(t.entity_id, t.text);
    }
  }

  const missingFrLocs = new Set();
  const unknownSubLocs = new Set();
  function placeNameFor(locId, gameId) {
    const fr = locFrByGame.get(locId + '|' + gameId) ?? locFrDefault.get(locId) ?? locFrAny.get(locId);
    if (fr) return normPlace(fr);
    missingFrLocs.add(locId);
    const en = locEnAny.get(locId);
    if (en) return normPlace(en);
    return locId;
  }

  // Conditions par encounter_id
  const condsByEnc = new Map();
  for (const r of db.prepare('SELECT encounter_id, condition_id FROM encounter_condition_link ORDER BY encounter_id, condition_id').all()) {
    if (!condsByEnc.has(r.encounter_id)) condsByEnc.set(r.encounter_id, []);
    condsByEnc.get(r.encounter_id).push(r.condition_id);
  }

  // Jeux effectivement couverts par encounter dans pokedata
  const syncedGames = new Set();
  // Agregation : formKey -> gameId -> groupKey -> { place, method, alpha, shinyAlways, shinyLocked, eventItem, conds, minLv, maxLv, vers: Set }
  const agg = new Map();
  let rawRows = 0;

  const encRows = db.prepare(`
    SELECT e.id, e.form_id, f.species_id, e.version_id, v.game_id, la.location_id,
           e.method_id, e.min_level, e.max_level, e.is_alpha, e.shiny_locked, e.extra
    FROM encounter e
    JOIN form f ON f.id = e.form_id
    JOIN version v ON v.id = e.version_id
    JOIN location_area la ON la.id = e.area_id
  `).all();

  for (const r of encRows) {
    if (JAPAN_ONLY_VERSIONS.has(r.version_id)) continue;
    syncedGames.add(r.game_id);
    const k = mapFormToPokedexKey(r.form_id, r.species_id, coreKeys);
    if (!k) continue;
    rawRows++;

    const place = placeNameFor(r.location_id, r.game_id);
    const conds = condsByEnc.get(r.id) || [];
    let shinyAlways = false;
    let eventItem = false;
    let subLoc = null;
    if (r.extra) {
      const ex = JSON.parse(r.extra);
      if (ex.shiny === 'always') shinyAlways = true;
      if (ex.access === 'event-item') eventItem = true;
      if (ex.sub_location) {
        const sub = SUB_LOCATION_FR[ex.sub_location];
        if (sub) subLoc = sub;
        else unknownSubLocs.add(ex.sub_location);
      }
    }
    const placeLabel = subLoc ? subLoc + ' (' + place + ')' : place;

    // Regroupement par lieu + methode + attributs + conditions (fusionne les versions et plages de niveaux)
    const condKey = conds.join(',');
    const gKey = [placeLabel, r.method_id, r.is_alpha, shinyAlways ? 1 : 0, r.shiny_locked, eventItem ? 1 : 0, condKey].join('|');

    if (!agg.has(k)) agg.set(k, new Map());
    const byGame = agg.get(k);
    if (!byGame.has(r.game_id)) byGame.set(r.game_id, new Map());
    const byGroup = byGame.get(r.game_id);
    let entry = byGroup.get(gKey);
    if (!entry) {
      entry = {
        place: placeLabel,
        method: r.method_id,
        alpha: !!r.is_alpha,
        shinyAlways,
        shinyLocked: !!r.shiny_locked,
        eventItem,
        conds,
        minLv: r.min_level,
        maxLv: r.max_level,
        vers: new Set(),
      };
      byGroup.set(gKey, entry);
    } else {
      if (r.min_level != null && (entry.minLv == null || r.min_level < entry.minLv)) entry.minLv = r.min_level;
      if (r.max_level != null && (entry.maxLv == null || r.max_level > entry.maxLv)) entry.maxLv = r.max_level;
    }
    entry.vers.add(r.version_id);
  }

  // Re-fusionner les groupes identiques sauf conditions météo multiples si même lieu/méthode/niveaux/versions ?
  // Non : garder chaque condition distincte (jour/nuit, pluie, etc.), trier deterministiquement.
  function formatEntry(entry, gameId) {
    const parts = [];
    parts.push(METHOD_FR[entry.method] || entry.method);
    if (entry.alpha) parts.push('Baron');
    if (entry.minLv != null) {
      const mx = entry.maxLv != null ? entry.maxLv : entry.minLv;
      parts.push(entry.minLv === mx ? 'Niv. ' + entry.minLv : 'Niv. ' + entry.minLv + '–' + mx);
    }
    if (entry.conds.length) {
      parts.push(entry.conds.map((c) => COND_FR[c] || c).join(', '));
    }
    if (entry.shinyAlways) parts.push('Toujours chromatique');
    else if (entry.shinyLocked) parts.push('Chromatique bloqué');
    if (entry.eventItem) parts.push('Objet événementiel');

    const allVers = versionsByGame.get(gameId) || [];
    if (allVers.length > 1 && entry.vers.size > 0 && entry.vers.size < allVers.length) {
      const namesMap = gameVerNames.get(gameId) || new Map();
      const vNames = allVers
        .filter((vid) => entry.vers.has(vid))
        .map((vid) => namesMap.get(verInfo.get(vid)?.pokeapi_id) || vid);
      if (vNames.length) parts.push(vNames.join(' / '));
    }
    return [entry.place, parts.join(' · ')];
  }

  // Construire la table finale : formKey -> gameId -> [[place, detail], ...]
  const finalPl = new Map();
  for (const [k, byGame] of agg) {
    const gObj = new Map();
    for (const [gameId, byGroup] of byGame) {
      const rows = [...byGroup.values()].map((e) => formatEntry(e, gameId));
      // Dedupliquer apres formatage et trier deterministiquement
      const seen = new Set();
      const uniq = [];
      for (const r of rows) {
        const key = r[0] + '\0' + r[1];
        if (!seen.has(key)) { seen.add(key); uniq.push(r); }
      }
      uniq.sort((a, b) => a[0].localeCompare(b[0], 'fr', { numeric: true }) || a[1].localeCompare(b[1], 'fr', { numeric: true }));
      if (uniq.length) gObj.set(gameId, uniq);
    }
    if (gObj.size) finalPl.set(k, gObj);
  }

  // Appliquer sur docs/data/sp/*.json
  const spInDir = join(DATA_DIR, 'sp');
  const spOutDir = join(outDir, 'sp');
  mkdirSync(spOutDir, { recursive: true });

  const spFiles = readdirSync(spInDir).filter((f) => f.endsWith('.json')).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const formsForIndex = [];
  let changedSp = 0;

  for (const fn of spFiles) {
    const sp = JSON.parse(readFileSync(join(spInDir, fn), 'utf8'));
    for (const [k, f] of Object.entries(sp.f || {})) {
      const newByGame = finalPl.get(k);
      // Preserver les jeux non couverts par pokedata (ex. frlgsw) et les cristaux de raid evenementiels SV
      const nextPl = {};
      if (f.pl) {
        for (const [g, rows] of Object.entries(f.pl)) {
          if (!rows || !rows.length) continue;
          if (!syncedGames.has(g)) {
            nextPl[g] = rows;
          } else if (g === 'sv') {
            const evt = rows.filter((r) => r && /^Cristal de raid événementiel/.test(r[0]));
            if (evt.length) nextPl[g] = evt;
          }
        }
      }
      if (newByGame) {
        for (const [g, rows] of newByGame) {
          nextPl[g] = nextPl[g] ? [...rows, ...nextPl[g]] : rows;
        }
      }
      if (Object.keys(nextPl).length) {
        const sortedPl = {};
        for (const g of Object.keys(nextPl).sort()) sortedPl[g] = nextPl[g];
        f.pl = sortedPl;
      } else {
        delete f.pl;
      }

      // Retirer f.en pour les jeux synchronises (evite les retours sur d'anciennes donnees PokeAPI)
      if (f.en) {
        const nextEn = {};
        for (const [g, rows] of Object.entries(f.en)) {
          if (!syncedGames.has(g) && rows && rows.length) nextEn[g] = rows;
        }
        if (Object.keys(nextEn).length) f.en = nextEn;
        else delete f.en;
      }
    }
    formsForIndex.push(sp);
    const outPath = join(spOutDir, fn);
    const json = JSON.stringify(sp) + '\n';
    if (dryRun) {
      writeFileSync(outPath, json, 'utf8');
      changedSp++;
    } else if (writeIfChanged(outPath, json)) {
      changedSp++;
    }
  }

  // Regenerer loc-index.json
  const builtIdx = buildLocIndex({ core, loc, forms: formsForIndex });
  const idxJson = locIndexToJSON(builtIdx);
  const idxPath = join(outDir, 'loc-index.json');
  const idxChanged = dryRun ? (writeFileSync(idxPath, idxJson, 'utf8'), true) : writeIfChanged(idxPath, idxJson);

  console.log('Etape 4 : ' + syncedGames.size + ' jeux synchronises depuis pokedata (' + rawRows + ' lignes brutes), ' + changedSp + ' fiches sp/*.json modifiees, loc-index.json ' + (idxChanged ? 'mis a jour' : 'inchange') + ' (' + builtIdx.n.length + ' lieux).');
  if (unknownSubLocs.size) {
    console.log('  Sous-lieux sans libelle FR (' + unknownSubLocs.size + ') : ' + [...unknownSubLocs].sort().join(', '));
  }
  if (missingFrLocs.size) {
    console.log('  Lieux sans nom FR dans pokedata (' + missingFrLocs.size + ') : ' + [...missingFrLocs].sort().join(', '));
  }
  return { syncedGames: [...syncedGames].sort(), changedSp, idxChanged, locCount: builtIdx.n.length, missingFrLocs: [...missingFrLocs].sort() };
}
