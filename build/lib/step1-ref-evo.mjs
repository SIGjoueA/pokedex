// Etape 1 Phase B-lite : Referentiels & Evolutions (moves.json, ref.json, tm.json, evo.json, core.json.chains)
// Source unique de verite : SQLite pokedata verrouillee par build/pokedata-lock.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './pokedata.mjs';

const CLS_MAP = { physical: 'p', special: 's', status: 'n' };

const TYPE_FR = {
  normal: 'Normal', fire: 'Feu', water: 'Eau', grass: 'Plante', electric: 'Électrik',
  ice: 'Glace', fighting: 'Combat', poison: 'Poison', ground: 'Sol', flying: 'Vol',
  psychic: 'Psy', bug: 'Insecte', rock: 'Roche', ghost: 'Spectre', dragon: 'Dragon',
  dark: 'Ténèbres', steel: 'Acier', fairy: 'Fée',
};

const VERSION_FR = {
  32: 'Soleil / Ultra-Soleil',
  33: 'Lune / Ultra-Lune',
  44: 'Épée',
  45: 'Bouclier',
  50: 'Écarlate',
  51: 'Violet',
};

const LOC_COND_FR = {
  'ultra-space': 'dans l’Ultra-Dimension',
  'moss-rock': 'près d’une Roche Moussue',
  'ice-rock': 'près d’une Roche Glacée',
  'magnetic-field': 'dans un champ magnétique spécial',
  'mount-lanakila': 'au Mont Lanakila',
  'union-circle': 'en Club Union (multijoueur)',
};

const REL_STATS_FR = {
  'atk>def': 'Attaque > Défense',
  'atk<def': 'Attaque < Défense',
  'atk=def': 'Attaque = Défense',
};

const GO_ITEM_FR = {
  ITEM_GEN4_EVOLUTION_STONE: 'Pierre Sinnoh',
  ITEM_GEN5_EVOLUTION_STONE: 'Pierre Unys',
  ITEM_DRAGON_SCALE: 'Écaille Draco',
  ITEM_KINGS_ROCK: 'Roche Royale',
  ITEM_METAL_COAT: 'Peau Métal',
  ITEM_SUN_STONE: 'Pierre Soleil',
  ITEM_UP_GRADE: 'Améliorator',
  ITEM_OTHER_EVOLUTION_STONE_MAPLE_A: 'Pomme Sucrée',
  ITEM_OTHER_EVOLUTION_STONE_MAPLE_B: 'Pomme Acidulée',
  ITEM_OTHER_EVOLUTION_STONE_MAPLE_C: 'Pomme Nectar',
  ITEM_OTHER_EVOLUTION_STONE_A: 'Pièces de Mordudor',
  ITEM_BEANS: 'Cellules de Zygarde',
};

const GO_LURE_FR = {
  ITEM_TROY_DISK_MOSSY: 'Module Leurre Moussu',
  ITEM_TROY_DISK_GLACIAL: 'Module Leurre Glacial',
  ITEM_TROY_DISK_MAGNETIC: 'Module Leurre Magnétique',
  ITEM_TROY_DISK_RAINY: 'Module Leurre Pluvieux',
};

const GO_QUEST_FR = {
  ANNIHILAPE_EVOLUTION_QUEST: 'Vaincre 30 Pokémon de type Spectre / Psy en combat',
  BISHARP_KINGAMBIT_EVOLUTION_QUEST: 'Gagner 15 combats (raids/Dynamax) avec des Pokémon de type Ténèbres / Acier',
  BRAMBLEGHAST_EVOLUTION_QUEST: 'Marcher 20 km avec ce Pokémon comme compagnon',
  CHANSEY_EVOLUTION_QUEST: 'Marcher 15 km avec ce Pokémon comme compagnon',
  CHARCADET_ARMAROUGE_EVOLUTION_QUEST: 'Vaincre 30 Pokémon de type Psy en combat',
  CHARCADET_CERULEDGE_EVOLUTION_QUEST: 'Vaincre 30 Pokémon de type Spectre en combat',
  DIPPLIN_EVOLUTION_QUEST: 'Capturer 7 Pokémon de type Dragon',
  ESPEON_EVOLUTION_QUEST: 'Marcher 10 km avec ce Pokémon comme compagnon',
  FLORGES_EVOLUTION_QUEST: 'Gagner 20 cœurs avec ce Pokémon comme compagnon',
  KUBFU_RAPID_STRIKE_EVOLUTION_QUEST: 'Gagner 30 combats (raids/Dynamax) avec des Pokémon de type Eau',
  KUBFU_SINGLE_STRIKE_EVOLUTION_QUEST: 'Gagner 30 combats (raids/Dynamax) avec des Pokémon de type Ténèbres',
  MILOTIC_EVOLUTION_QUEST: 'Marcher 20 km avec ce Pokémon comme compagnon',
  MR_MIME_EVOLUTION_QUEST: 'Marcher 15 km avec ce Pokémon comme compagnon',
  NAGANADEL_EVOLUTION_QUEST: 'Capturer 20 Pokémon de type Dragon',
  OVERQWIL_EVOLUTION_QUEST: 'Gagner 10 raids',
  PANCHAM_EVOLUTION_QUEST: 'Capturer 32 Pokémon de type Ténèbres',
  PAWMOT_EVOLUTION_QUEST: 'Marcher 25 km avec ce Pokémon comme compagnon',
  RUNERIGUS_EVOLUTION_QUEST: 'Gagner 10 raids',
  SIRFETCHD_EVOLUTION_QUEST: 'Réussir 10 lancers « Excellent »',
  SLOWBRO_G_EVOLUTION_QUEST: 'Capturer 30 Pokémon de type Poison',
  SLOWKING_G_EVOLUTION_QUEST: 'Capturer 30 Pokémon de type Psy',
  SNEASLER_EVOLUTION_QUEST: 'Marcher 7 km avec ce Pokémon comme compagnon',
  SNOM_FROSMOTH_EVOLUTION_QUEST: 'Gagner 10 cœurs avec ce Pokémon comme compagnon',
  SPRITZEE_EVOLUTION_QUEST: 'Utiliser 1 Encens',
  SUDOWOODO_EVOLUTION_QUEST: 'Marcher 15 km avec ce Pokémon comme compagnon',
  SWIRLIX_EVOLUTION_QUEST: 'Donner 25 friandises à ce Pokémon comme compagnon',
  SWOOBAT_EVOLUTION_QUEST: 'Marcher 1 km avec ce Pokémon comme compagnon',
  SYLVEON_EVOLUTION_QUEST: 'Gagner 70 cœurs avec ce Pokémon comme compagnon',
  UMBREON_EVOLUTION_QUEST: 'Marcher 10 km avec ce Pokémon comme compagnon',
};

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, v) => writeFileSync(p, JSON.stringify(v));

function trMap(db, entityType, field = 'name') {
  const m = new Map();
  for (const r of db.prepare(
    "select entity_id, text from translation where entity_type=? and field=? and language_id='fr' and game_id is null"
  ).all(entityType, field)) m.set(r.entity_id, r.text);
  return m;
}

/** 1. moves.json : { [id]: [name_fr, type, cls, power, acc, pp, past?] } */
function buildMoves(db, core) {
  const cur = readJson(join(DATA_DIR, 'moves.json'));
  const voByGame = Object.fromEntries(core.games.map((g) => [g.id, g.vo]));
  const names = trMap(db, 'move', 'name');
  const rowsByMove = new Map();
  for (const r of db.prepare(
    'select move_id, game_id, type_id, damage_class, power, accuracy, pp from move_game'
  ).all()) {
    const vo = voByGame[r.game_id];
    if (vo === undefined) continue;
    let list = rowsByMove.get(r.move_id);
    if (!list) rowsByMove.set(r.move_id, (list = []));
    list.push({ ...r, vo });
  }

  const out = {};
  const missingMoveGame = [];
  const tmMoveIds = new Set(db.prepare('select distinct move_id from machine').all().map((r) => String(r.move_id)));
  for (const mv of db.prepare('select id, kind from move order by id').all()) {
    const id = String(mv.id);
    const list = rowsByMove.get(mv.id);
    if (!cur[id] && !tmMoveIds.has(id)) continue;
    const name = names.get(id) || (cur[id] && cur[id][0]) || ('#' + id);
    if (!list || !list.length) {
      missingMoveGame.push(id);
      if (cur[id]) out[id] = [name, ...cur[id].slice(1)];
      continue;
    }
    // Sort by vo ascending; dedupe same vo keeping last
    list.sort((a, b) => a.vo - b.vo);
    const seq = [];
    for (const r of list) {
      if (seq.length && seq[seq.length - 1].vo === r.vo) seq[seq.length - 1] = r;
      else seq.push(r);
    }
    const last = seq[seq.length - 1];
    const past = [];
    for (let i = 1; i < seq.length; i++) {
      const prev = seq[i - 1], now = seq[i];
      const diff = {};
      if (prev.type_id !== now.type_id) diff.t = prev.type_id;
      if (prev.power !== now.power) diff.p = prev.power;
      if (prev.accuracy !== now.accuracy) diff.a = prev.accuracy;
      if (prev.pp !== now.pp) diff.pp = prev.pp;
      if (prev.damage_class !== now.damage_class) diff.c = CLS_MAP[prev.damage_class];
      if (Object.keys(diff).length) past.push([now.vo, diff]);
    }
    const entry = [name, last.type_id, CLS_MAP[last.damage_class] || 'n', last.power, last.accuracy, last.pp];
    if (past.length) entry.push(past);
    out[id] = entry;
  }
  return { data: out, meta: { count: Object.keys(out).length, missingMoveGame } };
}

/** 2. ref.json : { ab, it, mm, eg } */
// pokedata fait foi (contrat 2/5) : noms, descriptions FR et generations des talents, noms FR des objets.
// Seul repli local restant : un objet de ref.it absent de pokedata.item (voir itPreserved).
function buildRef(db) {
  const cur = readJson(join(DATA_DIR, 'ref.json'));
  const abNames = trMap(db, 'ability', 'name');
  const abDesc = trMap(db, 'ability', 'flavor');
  const itNames = trMap(db, 'item', 'name');

  const ab = {};
  const abNoDesc = [];
  for (const r of db.prepare('select id, generation_id from ability order by id').all()) {
    const id = String(r.id);
    const name = abNames.get(id);
    if (!name) throw new Error('ref.json : nom FR absent dans pokedata pour le talent ' + id);
    const desc = abDesc.get(id) || '';
    if (!desc) abNoDesc.push(id);
    ab[id] = [name, desc, r.generation_id];
  }

  const it = {};
  const itPreserved = [];
  const pdItIds = new Set(db.prepare('select id from item order by id').all().map((r) => String(r.id)));
  for (const id of Object.keys(cur.it)) {
    if (pdItIds.has(id)) {
      const name = itNames.get(id);
      if (!name) throw new Error('ref.json : nom FR absent dans pokedata pour l objet ' + id);
      it[id] = name;
    } else {
      it[id] = cur.it[id];
      itPreserved.push(id);
    }
  }

  // mm (indexed by sp/*.json -> step 3) and eg (UI labels) preserved as-is
  return {
    data: { ab, it, mm: cur.mm, eg: cur.eg },
    meta: { abCount: Object.keys(ab).length, abNoDesc, itCount: Object.keys(it).length, itPreserved },
  };
}

/** 3. tm.json : { [game_id]: { [move_id]: 'CT01' | 'CS03' | 'DT12' | 'CT108' } } */
function formatTmLabel(label) {
  const m = label.match(/^(TM|HM|TR)(\d+)$/);
  if (!m) return label;
  const pref = { TM: 'CT', HM: 'CS', TR: 'DT' }[m[1]];
  // 3-digit numbers (sv TM001..TM229, za TM001..TM160) strip leading zeros to match app convention
  const num = String(Number(m[2])).padStart(2, '0');
  return pref + num;
}

function buildTm(db, core) {
  const cur = readJson(join(DATA_DIR, 'tm.json'));
  const baseByGame = new Map(db.prepare('select id, base_game_id from game').all().map((r) => [r.id, r.base_game_id]));
  const byGame = new Map();
  for (const r of db.prepare('select game_id, label, move_id from machine order by game_id, label').all()) {
    let m = byGame.get(r.game_id);
    if (!m) byGame.set(r.game_id, (m = {}));
    m[String(r.move_id)] = formatTmLabel(r.label);
  }
  const out = {};
  for (const gid of Object.keys(cur)) {
    const src = byGame.has(gid) ? gid : baseByGame.get(gid);
    out[gid] = byGame.has(src) ? { ...byGame.get(src) } : {};
  }
  return { data: out, meta: { games: Object.keys(out).length } };
}

/** 4. evo.json : [ [from, to, details[], goObj?], ... ] */
function formatMainMethod(m, toKey, fromKey, itemFr, moveFr, speciesFr) {
  const c = m.conditions ? JSON.parse(m.conditions) : {};
  const parts = [];
  const item = (id) => itemFr.get(String(id)) || ('objet #' + id);
  const move = (id) => moveFr.get(String(id)) || ('capacité #' + id);
  const spName = (id) => speciesFr.get(String(id)) || ('#' + id);

  switch (m.trigger) {
    case 'level-up': {
      if (m.min_level != null) parts.push('Niv. ' + m.min_level);
      else if (c.high_friendship || m.min_friendship != null) {
        const thr = m.min_friendship != null ? ' (≥ ' + m.min_friendship + ')' : '';
        parts.push('Montée de niveau avec un bonheur élevé' + thr);
      } else if (c.affection_points != null || m.min_affection != null) {
        parts.push('Montée de niveau avec un lien d’affection élevé');
      } else if (c.min_beauty != null) {
        parts.push('Montée de niveau avec une beauté ≥ ' + c.min_beauty);
      } else if (c.location && LOC_COND_FR[c.location]) {
        parts.push('Montée de niveau ' + LOC_COND_FR[c.location]);
      } else {
        parts.push('Montée de niveau');
      }
      break;
    }
    case 'use-item':
      parts.push('Utiliser ' + (m.item_id != null ? item(m.item_id) : 'un objet'));
      break;
    case 'trade':
      parts.push(c.trade_with_species ? 'Échange contre ' + spName(c.trade_with_species) : 'Échange');
      break;
    case 'shed':
      parts.push((m.min_level != null ? 'Niv. ' + m.min_level + ' : ' : '') + 'place libre dans l’équipe et Poké Ball dans le sac');
      break;
    case 'spin':
      parts.push('Tourner sur soi-même' + (m.held_item_id ? ' en tenant ' + item(m.held_item_id) : ''));
      break;
    case 'tower':
      parts.push(c.tower === 'waters' ? 'Tour de l’Eau' : c.tower === 'darkness' ? 'Tour des Ténèbres' : 'Tour');
      break;
    case 'three-critical-hits':
      parts.push('Infliger 3 coups critiques en un seul combat');
      break;
    case 'take-damage':
      parts.push('Subir ' + (c.hp_lost || 49) + ' PV de dégâts en un combat puis passer sous l’arche');
      break;
    case 'agile-style':
      parts.push('Utiliser ' + (m.known_move_id ? move(m.known_move_id) : 'la capacité') + ' ' + (c.times || 20) + ' fois en Style Rapide');
      break;
    case 'strong-style':
      parts.push('Utiliser ' + (m.known_move_id ? move(m.known_move_id) : 'la capacité') + ' ' + (c.times || 20) + ' fois en Style Puissant');
      break;
    case 'recoil-damage':
      parts.push('Subir ' + (c.recoil_hp || 294) + ' PV de dégâts de recul sans tomber K.O.');
      break;
    case 'walk':
      parts.push('Marcher ' + (c.steps || 1000) + ' pas en mode En Avant puis monter de niveau');
      break;
    case 'other':
      if (c.defeat_same_species_holding_leaders_crest) {
        parts.push('Vaincre ' + c.defeat_same_species_holding_leaders_crest + ' Scalproie tenant un Emblème du Général puis monter de niveau');
      } else if (c.times) {
        parts.push('Utiliser ' + (m.known_move_id ? move(m.known_move_id) : 'la capacité requise') + ' ' + c.times + ' fois puis monter de niveau');
      } else if (c.collect) {
        parts.push('Collecter ' + c.collect + ' Pièces de Mordudor puis monter de niveau');
      } else {
        parts.push('Condition spéciale');
      }
      break;
    default:
      parts.push(m.trigger);
  }

  // Secondary conditions
  if (m.trigger === 'level-up' && m.min_level != null) {
    if (c.high_friendship || m.min_friendship != null) parts.push('bonheur élevé');
    if (c.affection_points != null || m.min_affection != null) parts.push('affection élevée');
    if (c.min_beauty != null) parts.push('beauté ≥ ' + c.min_beauty);
    if (c.location && LOC_COND_FR[c.location]) parts.push(LOC_COND_FR[c.location]);
  }
  if (m.held_item_id != null && m.trigger !== 'spin') parts.push('en tenant ' + item(m.held_item_id));
  if (m.item_id != null && m.trigger !== 'use-item') parts.push('avec ' + item(m.item_id));
  if (m.known_move_id != null && !['agile-style', 'strong-style', 'other'].includes(m.trigger)) {
    parts.push('en connaissant ' + move(m.known_move_id));
  }
  if (m.known_move_type_id) parts.push('en connaissant une capacité de type ' + (TYPE_FR[m.known_move_type_id] || m.known_move_type_id));
  if (m.time_of_day) {
    const td = { day: 'de jour', night: 'de nuit', dusk: 'au crépuscule', morning: 'le matin', evening: 'le soir' }[m.time_of_day] || m.time_of_day;
    parts.push(td);
  }
  if (m.gender) parts.push(m.gender === 'male' ? 'mâle uniquement' : 'femelle uniquement');
  if (c.relative_stats && REL_STATS_FR[c.relative_stats]) parts.push(REL_STATS_FR[c.relative_stats]);
  if (c.party_species) parts.push('avec ' + spName(c.party_species) + ' dans l’équipe');
  if (c.party_type) parts.push('avec un Pokémon de type ' + (TYPE_FR[c.party_type] || c.party_type) + ' dans l’équipe');
  if (c.overworld_rain) parts.push('par temps de pluie');
  if (c.upside_down) parts.push('en retournant la console');
  if (c.full_moon) parts.push('à la pleine lune');
  if (c.nature) parts.push(c.nature === 'amped' ? 'nature Aigüe' : c.nature === 'low-key' ? 'nature Grave' : 'nature ' + c.nature);
  if (c.version && VERSION_FR[c.version]) parts.push('dans ' + VERSION_FR[c.version]);
  if (c.collect && m.trigger !== 'other') parts.push('avec ' + c.collect + ' Pièces de Mordudor');
  if (c.in_battle) parts.push('en combat');
  if (c.personality) {
    if (c.personality === 'ec%100==0') parts.push('forme rare (1 %)');
    else if (c.personality === 'ec%100!=0') parts.push('forme courante (99 %)');
    else if (c.personality === 'ec%10<5' || c.personality === 'ec%10>=5') parts.push('selon la personnalité (50 %)');
  }
  // Regional target suffix when evolving from non-regional form into regional form
  if (toKey.endsWith('-alola') && !fromKey.endsWith('-alola')) parts.push('à Alola');
  else if (toKey.endsWith('-galar') && !fromKey.endsWith('-galar')) parts.push('à Galar');
  else if (toKey.endsWith('-hisui') && !fromKey.endsWith('-hisui')) parts.push('à Hisui');

  return parts;
}

function formatGoMethod(m, moveFr) {
  const c = m.conditions ? JSON.parse(m.conditions) : {};
  const o = {};
  if (c.candy !== undefined) o.c = c.candy;
  if (c.go_item) o.i = GO_ITEM_FR[c.go_item] || c.go_item;
  if (c.go_item_cost !== undefined) o.ic = c.go_item_cost;
  if (c.buddy_km !== undefined) o.km = c.buddy_km;
  if (c.must_be_buddy) o.mb = 1;
  if (c.lure) o.l = GO_LURE_FR[c.lure] || c.lure;
  if (m.time_of_day) {
    const dn = { day: 'jour', night: 'nuit', dusk: 'crépuscule' }[m.time_of_day];
    if (dn) o.dn = dn;
  }
  if (c.full_moon) o.fm = 1;
  if (c.upside_down) o.ud = 1;
  if (m.gender) o.g = m.gender === 'male' ? 'mâle' : 'femelle';
  if (m.known_move_id != null) o.mv = moveFr.get(String(m.known_move_id)) || ('#' + m.known_move_id);
  if (Array.isArray(c.quest) && c.quest.length) {
    const qs = c.quest.map((q) => GO_QUEST_FR[q] || q);
    o.q = qs.join(' ; ');
  }
  if (c.trade_free) o.nt = 1;
  return o;
}

function buildEvo(db, core) {
  const coreKeys = new Set(core.e.map((e) => e.k));
  const coreOrder = new Map(core.e.map((e, i) => [e.k, i]));
  const itemFr = trMap(db, 'item', 'name');
  const moveFr = trMap(db, 'move', 'name');
  const speciesFr = trMap(db, 'species', 'name');

  // Map game_id -> evo order (skip bdsp/frlgsw which share evo with dp/frlg)
  const evoByGame = {};
  for (const g of core.games) {
    if (g.id === 'bdsp' || g.id === 'frlgsw') continue;
    evoByGame[g.id] = g.evo;
  }

  function mapFormKey(fk) {
    if (coreKeys.has(fk)) return fk;
    if (fk.startsWith('664-')) return '664';
    if (fk.startsWith('665-')) return '665';
    if (fk === '414-sandy' || fk === '414-trash') return '414';
    if (fk === '744-own-tempo') return '744';
    if (fk === '592-female') return '592';
    if (fk === '593-female') return '593';
    if (fk === '668-female') return '668';
    return null;
  }

  // Collapse Vivillon 665-* -> 666-* to 665 -> 666 (avoid 20 redundant cosmetic pattern branches)
  const edges = new Map(); // "from|to" -> { f, t, mainByOrder: Map<v, string[][]>, goList: obj[] }
  const skippedForms = new Set();

  const evRows = db.prepare('select id, from_form_id, to_form_id from evolution order by id').all();
  const methStmt = db.prepare(
    'select game_id, variant, trigger, min_level, item_id, held_item_id, known_move_id, known_move_type_id, location_id, time_of_day, gender, min_friendship, min_affection, conditions from evolution_method where evolution_id=? order by game_id, variant'
  );

  for (const ev of evRows) {
    const f = mapFormKey(ev.from_form_id);
    let t = mapFormKey(ev.to_form_id);
    if (f === '665' && t && t.startsWith('666-')) t = '666';
    if (!f || !t || f === t) {
      if (!f) skippedForms.add(ev.from_form_id);
      if (!t) skippedForms.add(ev.to_form_id);
      continue;
    }
    const key = f + '|' + t;
    let rec = edges.get(key);
    if (!rec) edges.set(key, (rec = { f, t, mainByOrder: new Map(), goList: [] }));

    for (const m of methStmt.all(ev.id)) {
      if (m.game_id === 'go') {
        const goObj = formatGoMethod(m, moveFr);
        const sig = JSON.stringify(goObj);
        if (!rec.goList.some((x) => JSON.stringify(x) === sig)) rec.goList.push(goObj);
        continue;
      }
      const v = evoByGame[m.game_id];
      if (v === undefined) continue;
      const x = formatMainMethod(m, t, f, itemFr, moveFr, speciesFr);
      let arr = rec.mainByOrder.get(v);
      if (!arr) rec.mainByOrder.set(v, (arr = []));
      const sig = JSON.stringify(x);
      if (!arr.some((y) => JSON.stringify(y) === sig)) arr.push(x);
    }
  }

  // Build final evo.json array sorted by core.json order of (from, to)
  const list = [...edges.values()].sort((a, b) =>
    (coreOrder.get(a.f) ?? 99999) - (coreOrder.get(b.f) ?? 99999) ||
    (coreOrder.get(a.t) ?? 99999) - (coreOrder.get(b.t) ?? 99999)
  );

  const out = [];
  for (const rec of list) {
    const orders = [...rec.mainByOrder.keys()].sort((a, b) => a - b);
    const details = [];
    let prevSig = null;
    for (const v of orders) {
      const methods = rec.mainByOrder.get(v);
      const sig = JSON.stringify(methods);
      if (sig === prevSig) continue;
      prevSig = sig;
      methods.forEach((x, idx) => {
        details.push({ v, df: idx === 0 ? 1 : 0, g: '||', x });
      });
    }
    if (!details.length && !rec.goList.length) continue;
    const row = [rec.f, rec.t, details];
    if (rec.goList.length) {
      const primary = { ...rec.goList[0] };
      if (rec.goList.length > 1) primary.alt = rec.goList.slice(1);
      row.push(primary);
    }
    out.push(row);
  }

  return { data: out, meta: { edgeCount: out.length, goEdgeCount: out.filter((r) => r[3]).length, skippedForms: [...skippedForms] } };
}

/** 5. core.json.chains verification/sync */
function checkChains(db, core) {
  const chains = {};
  let changed = 0;
  for (const r of db.prepare('select id, evolution_chain_id from species order by id').all()) {
    const k = String(r.id);
    chains[k] = r.evolution_chain_id;
    if (core.chains[k] !== r.evolution_chain_id) changed++;
  }
  return { chains, changed };
}

export async function runStep1({ db, outDir, dryRun, log = console.log }) {
  mkdirSync(outDir, { recursive: true });
  const core = readJson(join(DATA_DIR, 'core.json'));

  const mv = buildMoves(db, core);
  const rf = buildRef(db);
  const tm = buildTm(db, core);
  const ev = buildEvo(db, core);
  const ch = checkChains(db, core);

  const written = [];
  const emit = (name, data) => {
    writeJson(join(outDir, name), data);
    written.push(name);
  };

  emit('moves.json', mv.data);
  emit('ref.json', rf.data);
  emit('tm.json', tm.data);
  emit('evo.json', ev.data);
  if (ch.changed > 0) {
    emit('core.json', { ...core, chains: ch.chains });
  }

  log('Etape 1 (' + (dryRun ? 'dry-run -> ' + outDir : 'ecriture -> ' + outDir) + ') :');
  log('  moves.json : ' + mv.meta.count + ' capacites (sans move_game dans pokedata : ' + mv.meta.missingMoveGame.join(', ') + ')');
  log('  ref.json   : ' + rf.meta.abCount + ' talents (sans description FR pokedata : ' + (rf.meta.abNoDesc.join(', ') || 'aucun') + '), ' + rf.meta.itCount + ' objets (repris tels quels car absents de pokedata.item : ' + (rf.meta.itPreserved.join(', ') || 'aucun') + ')');
  log('  tm.json    : ' + tm.meta.games + ' jeux');
  log('  evo.json   : ' + ev.meta.edgeCount + ' aretes (' + ev.meta.goEdgeCount + ' avec GO)');
  log('  core.chains: ' + ch.changed + ' ecart(s)');
  return written;
}
