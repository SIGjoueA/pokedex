'use strict';
const BALL = '<svg class="ball" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#fff" stroke="#222" stroke-width="2"/><path d="M1.5 12a10.5 10.5 0 0 1 21 0z" fill="#e53935" stroke="#222" stroke-width="2"/><path d="M1.5 12h21" stroke="#222" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="#fff" stroke="#222" stroke-width="2"/></svg>';
const BALL_OFF = BALL.replace('class="ball"', 'class="ball off"');
const TYPE_COLORS = {normal:'#8a8f98',fighting:'#c03a4b',flying:'#7f9bd8',poison:'#a35bc8',ground:'#b98a4b',rock:'#a89d6c',bug:'#8aaa28',ghost:'#5a6bb3',steel:'#5a8ea3',fire:'#f08030',water:'#3b8ee6',grass:'#46a846',electric:'#e0b800',psychic:'#f2587f',ice:'#4cc1c8',dragon:'#4a58d6',dark:'#5a4a52',fairy:'#e87fc5'};
const STAT_LABELS = ['PV','Attaque','Défense','Att. Spé.','Déf. Spé.','Vitesse'];
const GEN_LABELS = ['', 'I Kanto', 'II Johto', 'III Hoenn', 'IV Sinnoh', 'V Unys', 'VI Kalos', 'VII Alola', 'VIII Galar', 'IX Paldea'];
const PHYS_TYPES = new Set(['normal','fighting','flying','poison','ground','rock','bug','ghost','steel']);
const GROWTH = { slow: 'Lente', medium: 'Moyenne', fast: 'Rapide', 'medium-slow': 'Parabolique', 'slow-then-very-fast': 'Erratique', 'fast-then-very-slow': 'Fluctuante' };
const METHODS = { 'light-ball-egg': 'Œuf (Balle Lumière)', 'form-change': 'Changement de forme', 'zygarde-cube': 'Cube Zygarde', 'stadium-surfing-pikachu': 'Stadium (Pikachu surfeur)', 'colosseum-purification': 'Purification (Colosseum)', 'xd-shadow': 'Obscur (XD)', 'xd-purification': 'Purification (XD)', 'rotom-catalog': 'Catalogue Motisma' };
const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
// search key: case/accent-insensitive; keeps katakana/kanji (hiragana folded to katakana, full-width to ASCII) so Japanese and romaji names match
const norm = s => String(s || '').normalize('NFKC').replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^a-z0-9\u30a1-\u30fc\u3400-\u9fff]/g, '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(4, '0');
const pad3 = n => String(n).padStart(3, '0');
const dec = n => String(n).replace('.', ',');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = n => Number(n).toLocaleString('fr-FR');
const KEYRE = /^\d+(?:-[a-z0-9-]+)?$/;
// ids in the "favs / caught / shiny" sets: integers for base species (unchanged since v1), strings like "26-alola" for forms
const validId = x => Number.isInteger(x) || (typeof x === 'string' && KEYRE.test(x) && x.includes('-'));

// v27: one naming rule for short game names — spaced slash « / » everywhere; base games in full (minus « Pokémon : »),
// expansions = base prefix (ÉV, ÉB, Z-A) + expansion name. Applied over core.json so a cached older data file reads the same.
const GAME_SHORT = { frlgsw: 'Rouge Feu / Vert Feuille (Switch)', zadlc: 'Z-A Méga-Dimension', za: 'Légendes Z-A', svdisk: 'ÉV Disque Indigo', svmask: 'ÉV Masque Turquoise', sv: 'Écarlate / Violet', la: 'Légendes Arceus', bdsp: 'Diamant Étincelant / Perle Scintillante', swcrown: 'ÉB Couronneige', swisle: 'ÉB Isolarmure', sw: 'Épée / Bouclier', lgpe: 'Let’s Go', usum: 'Ultra-Soleil / Ultra-Lune', sm: 'Soleil / Lune', oras: 'Rubis Oméga / Saphir Alpha', xy: 'X / Y', b2w2: 'Noir 2 / Blanc 2', bw: 'Noir / Blanc', hgss: 'Or HeartGold / Argent SoulSilver', pt: 'Platine', dp: 'Diamant / Perle', e: 'Émeraude', frlg: 'Rouge Feu / Vert Feuille', rs: 'Rubis / Saphir', c: 'Cristal', gs: 'Or / Argent', y: 'Jaune', rb: 'Rouge / Bleu' };
// v27: grid / list toggle shows the view you get by tapping — list with thumbnails (from grid) / 4 squares (from list). ☰ looked like a menu.
const VIEW_LIST_IC = '<svg class="vic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><rect x="3" y="4" width="5" height="4.5" rx="1.2"/><rect x="10" y="5.25" width="11" height="2" rx="1"/><rect x="3" y="9.75" width="5" height="4.5" rx="1.2"/><rect x="10" y="11" width="11" height="2" rx="1"/><rect x="3" y="15.5" width="5" height="4.5" rx="1.2"/><rect x="10" y="16.75" width="11" height="2" rx="1"/></svg>';
const VIEW_GRID_IC = '<svg class="vic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/></svg>';
let DATA, E = [], BY_KEY = {}, FORMS = {}, GAMES = [], GAME_BY = {}, GIDX = {}, TYPE_FR = {};
let FAVS = new Set(store.get('favs', [])), CAUGHT = new Set(store.get('caught', [])), SHINY = new Set(store.get('shiny', []));
// Per-game marks (only used while a game or Pokémon GO is selected in the "Jeux" filter): strings "gameId:25" / "gameId:26-alola"
const CAUGHT_G = new Set(store.get('caught_g', [])), SHINY_G = new Set(store.get('shiny_g', []));
const state = { q: '', types: [], gen: '', cat: '', sort: 'id', game: '', vdex: '', forms: store.get('forms', false), view: store.get('view', 'grid'), dgame: 'all', rstars: [], mv: '', mvMeth: [], ab: '', loc: '' };
let listScroll = 0;
const ik = p => p.c ? p.k : p.id; // key used in the global sets
// v35: full name of a form; default forms of real alternate-form species carry their official form name (core fn: « Nigirigon Forme Courbée »)
const fullN = p => p.fn || p.n;
// v35 / v60.34 : illustration par défaut = rendu HOME auto-hébergé de cette forme (img/h/<clé>.webp, core hh) ;
// shiny HOME dans img/hs/ lorsqu’un identifiant hs existe ; le sprite officiel (img/ ou img/s/) sert de secours.
const artOf = (p, shiny) => {
  if (!p) return '';
  if (shiny && p.sh) return p.hs ? `img/hs/${p.k}.webp` : `img/s/${p.k}.webp`;
  return p.hh ? `img/h/${p.k}.webp` : `img/${p.k}.webp`;
};
const artFb = (p, shiny) => {
  if (!p) return '';
  if (shiny && p.sh) return `img/s/${p.k}.webp`;
  return `img/${p.k}.webp`;
};
function artImg(p, opts = {}) {
  const shiny = !!(opts.shiny && p && p.sh);
  const src = artOf(p, shiny), fb = artFb(p, shiny);
  const w = opts.w || 256, h = opts.h || w;
  const lazy = opts.lazy === false ? '' : ' loading="lazy"';
  const dec = opts.decoding === false ? '' : ' decoding="async"';
  const id = opts.id ? ` id="${esc(opts.id)}"` : '';
  const cls = opts.cls ? ` class="${esc(opts.cls)}"` : '';
  const onerr = src && fb && src !== fb ? ` onerror="this.onerror=null;this.src='${fb}'"` : '';
  return `<img${id} src="${src}" alt="${esc(opts.alt || '')}" width="${w}" height="${h}"${dec}${lazy}${onerr}${cls}${opts.extra || ''}>`;
}
// Tracking context: a game id (or 'go') when one is selected in the Jeux filter, otherwise null = global marks (unchanged behaviour)
// 'home' (list) = Pokémon HOME: marks = origin-mark transfers (HOME_O), shared with the game sheets.
const TRANS_G = new Set(store.get('home_g', [])), STRANS_G = new Set(store.get('homeshiny_g', [])); // TRANS_G (v8–v21 per-game transfers): kept as a frozen backup, migrated once to HOME_O
// v22: HOME transfers per ORIGIN MARK ("kalos:6", "za:3-mega"): one state shared by the game sheets (Transféré) and the HOME sheet.
// HOME_OG = subset set from a game sheet (implies Capturé in that game; removed with Capturé). Set from the HOME sheet = no Capturé (HOME trades).
const HOME_O = new Set(store.get('home_o', [])), HOME_OG = new Set(store.get('home_og', []));
// v24: « Shiny dans HOME » (one mark per form, HOME sheet), allowed once at least one origin mark is ticked
const HOME_SH = new Set(store.get('home_sh', []));
// v25: Barons (Pokémon Alpha) — Légendes Arceus / Légendes Z-A only. Per game (same save group as Capturé): BARON_G, BARONS_G (Baron shiny). HOME sheet: HOME_B, HOME_BS (per form, independent of the games).
const BARON_G = new Set(store.get('baron_g', [])), BARONS_G = new Set(store.get('barons_g', []));
const HOME_B = new Set(store.get('home_b', [])), HOME_BS = new Set(store.get('home_bs', []));
// Méga-Gemmes: ownership per save group and per stone — keys "<save>:<megaKey>" ("za:3-mega", "xy:6-mega-x", "oras:3-mega"…).
// Légendes Z-A: captured = base caught in the Z-A save + gem. Other Mega games: plain ownership mark (Megas stay battle-only, no completion effect).
// Legacy keys without a prefix (v15–v20) were Z-A gems.
const MEGA_GEMS = new Set(store.get('mega_gems', []).map(k => k.includes(':') ? k : 'za:' + k));
// Pokémon GO: Méga-énergie obtained, one mark per species (national ids as strings).
const MEGA_ENERGY = new Set(store.get('mega_energy', []).map(String));
// v38: Pokémon GO « Dynamax » mark (usable in Max Battles), one per GO sheet (entry keys). No effect on completion (like the Méga-énergie).
const DYNAMAX = new Set(store.get('go_dynamax', []).map(String));
// v60.16: Pokémon GO event costumes, optional marks (captured / shiny). No effect on GO completion, and they never tick the species « Capturé ».
const COSTUME_C = new Set(store.get('go_costumes', []).map(String));
const COSTUME_S = new Set(store.get('go_costumes_s', []).map(String));
let COSTUMES = null, COSTUMES_P = null;
const loadCostumes = () => COSTUMES_P || (COSTUMES_P = getJSON('data/costumes.json').then(d => { COSTUMES = d; updateGoCostMenu(); return d; }).catch(() => { COSTUMES_P = null; return null; }));
const saveCostumes = () => { store.set('go_costumes', [...COSTUME_C]); store.set('go_costumes_s', [...COSTUME_S]); updateGoCostMenu(); };
function updateGoCostMenu() {
  const el = $('#gocost'); if (!el) return;
  if (!COSTUMES) { el.hidden = true; el.textContent = ''; return; }
  const n = Object.values(COSTUMES.s).flat().filter(c => COSTUME_C.has(c.id)).length;
  el.hidden = false;
  el.textContent = `Costumes : ${n} / ${COSTUMES.n} (sans effet sur la complétion)`;
}
function costumeHost(p) {
  if (!p || goTemp(p) || p.c === 'gmax' || !p.go) return false;
  if (p.k === String(p.id)) return true;
  if (p.c === 'reg' || /-(alola|galar|hisui|paldea|small|large|super|average|antique)$/.test(p.k)) return true;
  return false;
}
function costumesOf(p) {
  if (!COSTUMES || !costumeHost(p)) return [];
  const list = COSTUMES.s[String(p.id)] || [];
  const REG = /-(alola|galar|hisui|paldea)$/;
  if (p.c === 'reg' || REG.test(p.k)) return list.filter(c => c.k === p.k);
  return list.filter(c => !c.k || !REG.test(c.k));
}
// v60.19: Pokémon GO Shadow (Obscur) / Purified (Purifié) marks, optional. No effect on GO completion, and they never tick the species « Capturé ».
const SHADOW_C = new Set(store.get('go_shadow', []).map(String));
const SHADOW_S = new Set(store.get('go_shadow_s', []).map(String));
const PURIFIED = new Set(store.get('go_purified', []).map(String));
let SHADOW = null, SHADOW_P = null;
const loadShadow = () => SHADOW_P || (SHADOW_P = getJSON('data/shadow.json').then(d => { SHADOW = d; updateGoShadMenu(); return d; }).catch(() => { SHADOW_P = null; return null; }));
const saveShadow = () => { store.set('go_shadow', [...SHADOW_C]); store.set('go_shadow_s', [...SHADOW_S]); store.set('go_purified', [...PURIFIED]); updateGoShadMenu(); };
function updateGoShadMenu() {
  const el = $('#goshad'); if (!el) return;
  if (!SHADOW) { el.hidden = true; el.textContent = ''; return; }
  const keys = Object.keys(SHADOW.s);
  const nO = keys.filter(k => SHADOW_C.has(k)).length, nP = keys.filter(k => PURIFIED.has(k)).length;
  el.hidden = false;
  el.textContent = `Obscur : ${nO} / ${SHADOW.n} (sans effet sur la complétion)\nPurifié : ${nP} / ${SHADOW.n} (sans effet sur la complétion)`;
}
function shadowOf(p) {
  if (!SHADOW || !p || goTemp(p) || p.c === 'gmax' || !p.go) return null;
  return SHADOW.s[p.k] || null;
}

const GMAX_IC = '<img class="gemimg" src="img/max/gigamax.webp" alt="" width="28" height="28" decoding="async">', DMAX_IC = '<img class="gemimg" src="img/max/dynamax.webp" alt="" width="28" height="28" decoding="async">';
let ENERGY_ICONS = { generic: 'img/energy/generic.webp', ids: new Set() };
let MEGA_STONES = { fallback: { item: 'key-stone', fr: 'Gemme Sésame', img: 'img/stones/key-stone.png', label: 'Méga-Gemme' }, stones: {} };
const megaStoneOf = p => {
  if (!p?.mb) return null;
  const s = MEGA_STONES.stones?.[p.k];
  if (s) return { ...s, label: s.fr, specific: true };
  const f = MEGA_STONES.fallback || {}, xyz = (p.k.match(/mega-(x|y|z)$/) || [])[1];
  return { item: f.item || 'key-stone', fr: f.fr || 'Gemme Sésame', img: f.img || 'img/stones/key-stone.png', label: (f.label || 'Méga-Gemme') + (xyz ? ' ' + xyz.toUpperCase() : ''), specific: false };
};
// One ownership state per stone (shared by every form of the species using it: Magearna ×2, Nigirigon ×3, Mistigrix ♂/♀…).
// Stones without a PokéAPI item: one per species + X/Y/Z.
const gemId = p => (MEGA_STONES.stones?.[p.k]?.item) || `${p.id}${(p.k.match(/mega-(x|y|z)$/) || ['', ''])[1] ? '-' + p.k.match(/mega-(x|y|z)$/)[1] : ''}`;
const gemMates = p => E.filter(q => q.mb && q.id === p.id && gemId(q) === gemId(p));
// Megas of a sheet: the Mega itself, or the Megas of this (base) form. One gem button per stone.
const megasOf = p => p.mb ? [p] : E.filter(q => q.mb === p.k || q.mb2 === p.k); // v44d: mb2 = second base (Méga-Mistigrix ← Mistigrix femelle)
const uniqGems = ms => { const seen = new Set(); return ms.filter(q => !seen.has(gemId(q)) && seen.add(gemId(q))); };
// The Mega exists in this game's save group (X/Y, ROSA, SL, USUL, Let's Go, Z-A, Méga-Dimension…)
const megaInGame = (q, c) => !!(c && GAME_BY[c] && gamesOf(q).some(g => saveOf(g) === saveOf(c)));
// Gem slot of the action row: every stone of the sheet, enabled only in a game where that Mega exists (greyed elsewhere: overview, HOME, other games)
const gemSlot = (p, c) => uniqGems(megasOf(p)).map(m => ({ m, on: megaInGame(m, c) }));
const gemsFor = (p, c) => gemSlot(p, c).filter(x => x.on).map(x => x.m);
const gemGrp = c => saveOf(c || 'za');
function gemBtnHTML(m, c, on, short) {
  const st = megaStoneOf(m), za = isZa(c), pressed = !!on && hasGem(m, c);
  const why = !on ? ' — à marquer dans un jeu où cette Méga existe' : za ? ' — requise avec la forme de base pour capturer cette Méga en Z-A' : ` — possédée dans ${trackName(c)} (simple marque : la Méga reste une forme de combat, sans effet sur la complétion)`;
  return `<button class="act gem" type="button" data-mega="${m.k}"${on ? '' : ' disabled'} aria-pressed="${pressed}" aria-label="${esc(st.label)}${on ? ' – ' + esc(trackName(c)) : ''}" title="${esc(st.label)} (${esc(m.n)})${st.specific ? '' : ' – sprite Gemme Sésame'}${why}"><img class="gemimg" src="${st.img}" alt="" width="28" height="28" decoding="async"><span class="t">${esc(short || st.label)}</span></button>`;
}
// Pokémon GO: species whose Mega is released in GO (needs the sheet data)
// v28: today's date (local, AAAA-MM-JJ) for GO releases announced with a date (go-overrides.json: Gigamax Duralugon…)
let fromRank = false, rankScroll = 0; // v59: a sheet opened from « Classements » goes back there (same tab, same scroll)
const TODAY = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const goRel = g => !!(g && (g.r || (g.rf && TODAY >= g.rf))); // released in GO (now, or from its announced date)
const goShinyOk = g => !(g && (g.nosh || (g.shf && TODAY < g.shf))); // shiny available in GO (Gigamax: per form)
// v28: temporary evolutions of GO (Mega Evolution, Primal Reversion) = GO forms: registered when you Mega Evolve / Primal Revert
const goTemp = p => !!(p && (p.mb || p.c === 'primal'));
const goTempBase = p => (p && BY_KEY[p.mb || p.bo]) || null;
const goTempsOf = p => goTemp(p) ? [p] : E.filter(q => q.mb === p.k || (q.c === 'primal' && q.bo === p.k));
const goMegas = p => { const sp = DET && DET.p && DET.p.id === p.id ? DET.sp : null; return sp ? goTempsOf(p).filter(q => sp.f[q.k] && goRel(sp.f[q.k].go)) : []; };
// Méga-énergie mark id: the species ("3"), or one per Mega when the species has several (X / Y / Z): "6-x", "6-y", "150-x"…
const megaXYZ = m => (m.k.match(/mega-(x|y|z)$/) || [])[1] || '';
const energyId = m => String(m.id) + (megaXYZ(m) ? '-' + megaXYZ(m) : '');
const hasEnergy = m => MEGA_ENERGY.has(energyId(m));
const energyMates = p => { const seen = new Set(); return goMegas(p).filter(m => !seen.has(energyId(m)) && seen.add(energyId(m))); };
const energyImg = m => { const id = energyId(m); return ENERGY_ICONS.ids.has(id) ? `img/energy/${id}.webp` : ENERGY_ICONS.ids.has(String(m.id)) ? `img/energy/${m.id}.webp` : ENERGY_ICONS.generic; };
function energyBtnHTML(m) {
  const base = BY_KEY[String(m.id)] || m, id = energyId(m), xyz = megaXYZ(m).toUpperCase();
  const img = energyImg(m);
  const lab = m.c === 'primal' ? 'Énergie Primo' : `Méga-énergie${xyz ? ' ' + xyz : ''}`;
  return `<button class="act energy" type="button" data-energy="${m.k}" aria-pressed="${hasEnergy(m)}" aria-label="${lab} ${esc(base.n)} – Pokémon GO" title="${lab} de ${esc(base.n)} obtenue dans Pokémon GO (${xyz ? `marque séparée pour ${esc(m.n)}` : 'une marque par espèce'})"><img class="gemimg" src="${img}" alt="" width="28" height="28" decoding="async"><span class="t"><span class="lgl">${lab}</span><span class="shl">Énergie${xyz ? ' ' + xyz : ''}</span></span></button>`;
}
function toggleEnergy(m) { const k = energyId(m); if (MEGA_ENERGY.has(k)) MEGA_ENERGY.delete(k); else MEGA_ENERGY.add(k); saveTrack(); }
// v21 marks were per species ("6"): for species with X/Y Megas, the mark applies to each of them
function migrateEnergy() {
  let ch = false;
  for (const k of [...MEGA_ENERGY]) { if (k.includes('-')) continue; const ms = E.filter(q => q.mb && String(q.id) === k && megaXYZ(q)); if (!ms.length) continue; MEGA_ENERGY.delete(k); ms.forEach(m => MEGA_ENERGY.add(energyId(m))); ch = true; }
  if (ch) store.set('mega_energy', [...MEGA_ENERGY]);
}

// v37b: Gigamax treated like Megas. A Gigamax sheet's « Gigamax » mark = its caught mark (same keys as before → old marks kept).
// Base sheets get a « Gigamax » button (after HOME / Méga-Gemme) linked both ways with the Gigamax sheet. Charmilly: one Gigamax for its 63 forms.
const isGmx = p => !!p && p.c === 'gmax' && p.k !== '890-eternamax'; // Infinimax: not catchable, keeps its plain Capturé
const gmaxBtnsOf = p => isGmx(p) || p.mb || p.bo ? [] : p.id === 869 ? E.filter(q => q.k === '869-gmax') : p.k === SAL_BASE.G ? E.filter(isSal) : E.filter(q => isGmx(q) && q.gbk === p.k); // v44: Salarsen Grave → the single Salarsen Gigamax entry («Gigamax Grave» mark)
// v44: Salarsen Gigamax = ONE entry (849-amped-gmax) with two capture marks: « Gigamax Aigüe » (its own key) and « Gigamax Grave »
// (key 849-low-key-gmax, no list entry since v44: the v37–v43 Grave entry's capture marks ARE this mark). Game shiny: shared, on the entry key.
// v47: HOME = two marks too: « Gigamax Aigüe » on the entry key, « Gigamax Grave » on 849-low-key-gmax (HOME_O origin mark + its own HOME shiny).
const SAL_A = '849-amped-gmax', SAL_G = '849-low-key-gmax', SAL_BASE = { A: '849', G: '849-low-key' };
const isSal = p => !!p && p.k === SAL_A;
const salKey = v => v === 'G' ? SAL_G : SAL_A;
const salOn = (v, c) => { const a = BY_KEY[SAL_A]; if (!a || !c || c === 'home') return false; return CAUGHT_G.has(ctxFor(a, c) + ':' + salKey(v)); };
const gmaxInGame = (g, c) => !!c && c !== 'home' && (c === 'go' ? !!(g.go || (g.gof && TODAY >= g.gof)) : !!GAME_BY[c] && gamesOf(g).some(x => saveOf(x) === saveOf(c)));
// v44c: purely visual gender differences = ONE entry (classic Pokédex). The female form is no list entry any more: core « fe » on the species
// entry (old key, games from gen. IV, GO, sprites), only for the female image (hero ♀ / ♂ button). v44d: no « ♀ » mark any more (old fem_g data left
// stored untouched, unused); Méga-Mistigrix ♂ / ♀ = one entry too (fe + second base mb2 = Mistigrix femelle). Real differences keep two entries.
const FEM_MIG = new Set(store.get('fem_mig', [])); // old female-key marks already copied (so an unticked Capturé is never brought back)
let FEM_OF = {}; // old female key ("3-female", "215-hisui-female", "678-female-mega") -> entry (boot)
const femP = p => p && p.fe ? (p.feP ||= { ...p, ...p.fe, c: 'sex', l: 'Femelle', fe: undefined }) : null; // pseudo entry for the female image
// Migration (start + after an import; idempotent, nothing removed): every mark of an old female key is copied once onto the species entry
// (Capturé / Shiny / Baron / HOME / Méga-Gemme marks). The old keys stay stored untouched.
function migrateFem() {
  if (!Object.keys(FEM_OF).length) return; let ch = false;
  const add = (set, x) => { if (!set.has(x)) { set.add(x); ch = true; } };
  const once = (tag, x) => { const t = tag + '|' + x; if (FEM_MIG.has(t)) return false; FEM_MIG.add(t); ch = true; return true; };
  const per = [['caught_g', CAUGHT_G, ''], ['shiny_g', SHINY_G, 's'], ['baron_g', BARON_G, 'b'], ['barons_g', BARONS_G, 'bs'], ['home_g', TRANS_G, 't'], ['homeshiny_g', STRANS_G, 'ts']];
  for (const [tag, set, kind] of per) for (const x of [...set]) {
    if (typeof x !== 'string') continue; const i = x.indexOf(':'), b = i > 0 && FEM_OF[x.slice(i + 1)]; if (!b || !once(tag, x)) continue;
    const y = x.slice(0, i) + ':' + b.k; add(set, y); if (!b.mb) add(CAUGHT_G, y); // Megas: Capturé stays derived (base + gem)
    if (kind === 's' || kind === 'bs' || kind === 'ts') add(SHINY_G, y); if (kind === 'bs') add(BARON_G, y); if (kind === 'ts') add(TRANS_G, y);
  }
  for (const [tag, set] of [['home_o', HOME_O], ['home_og', HOME_OG]]) for (const x of [...set]) {
    if (typeof x !== 'string') continue; const i = x.indexOf(':'), b = i > 0 && FEM_OF[x.slice(i + 1)]; if (!b || !once(tag, x)) continue;
    const y = x.slice(0, i) + ':' + b.k; if (set === HOME_O) { if (!HOME_O.has(y)) { HOME_O.add(y); if (HOME_OG.has(x)) HOME_OG.add(y); ch = true; } }
  }
  for (const [tag, set] of [['home_sh', HOME_SH], ['home_b', HOME_B], ['home_bs', HOME_BS], ['favs', FAVS], ['go_dynamax', DYNAMAX]]) for (const x of [...set]) {
    const b = FEM_OF[x]; if (!b || !once(tag, x)) continue; add(set, b.k); if (set === HOME_BS) { add(HOME_B, b.k); add(HOME_SH, b.k); }
  }
  for (const x of [...MEGA_GEMS]) { const i = x.indexOf(':'), b = i > 0 && FEM_OF[x.slice(i + 1)]; if (b && b.mb && once('mega_gems', x)) add(MEGA_GEMS, x.slice(0, i) + ':' + b.k); } // v44d
  for (const [tag, set] of [['caught', CAUGHT], ['shiny', SHINY]]) for (const x of [...set]) { const b = FEM_OF[x]; if (!b || !once(tag, x)) continue; add(set, ik(b)); }
  if (ch) { saveTrack(); store.set('fem_mig', [...FEM_MIG]); store.set('favs', [...FAVS]); store.set('caught', [...CAUGHT]); store.set('shiny', [...SHINY]); }
}
// v37c: GO Mega / Primal sheet: one « Méga-énergie » mark = registered OR energy (old marks: either one ⇒ on)
const goMegaOn = p => CAUGHT_G.has('go:' + p.k) || hasEnergy(p);
const isZa = c => c === 'za' || c === 'zadlc';
const ZA_IDS = new Set(['za', 'zadlc']);
/** Z-A Mega forms are tracked only for Z-A / Méga-Dimension (not XY/ORAS/LGPE battle megas, not GO). */
const megaTrackGames = p => gamesOf(p).filter(g => ZA_IDS.has(g));

const hasGem = (p, c = 'za') => !!(p && p.mb && [p, ...gemMates(p)].some(q => MEGA_GEMS.has(gemGrp(c) + ':' + q.k)));
const megaBaseP = p => (p && p.mb && BY_KEY[p.mb]) || null;
const megaBases = p => p && p.mb ? [p.mb, p.mb2].map(k => k && BY_KEY[k]).filter(Boolean) : []; // v44d: caught / shiny with either base
const zaMegaCaughtGames = p => {
  if (!p?.mb || !hasGem(p)) return [];
  const bc = megaBases(p).flatMap(b => CAUGHT_BY.get(b.k) || []); if (!bc.length) return [];
  return megaTrackGames(p).filter(g => bc.some(h => saveOf(h) === saveOf(g)));
};
const zaMegaShinyGames = p => {
  if (!p?.mb || !hasGem(p)) return [];
  const bs = megaBases(p).flatMap(b => SHINY_BY.get(b.k) || []); if (!bs.length) return [];
  return megaTrackGames(p).filter(g => bs.some(h => saveOf(h) === saveOf(g)));
};
const trackCtx = () => (GAME_BY[state.game] || state.game === 'go' || state.game === 'home') ? state.game : null;
const trackName = (c = trackCtx()) => { return c === 'go' ? 'Pokémon GO' : c === 'home' ? 'Pokémon HOME' : c ? GAME_BY[c].s : ''; };
const homeKind = c => c === 'go' ? 'direct' : (GAME_BY[c] && GAME_BY[c].h) || null; // direct | bank | transporter | null
const homeBall = '<svg class="ball hm" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const HOME_KIND_FR = { direct: 'transfert direct vers HOME', bank: 'via Pokémon Bank', transporter: 'via Poké Fret / Pokémon Bank', vc: 'Console virtuelle 3DS : via Poké Transporter / Pokémon Bank' };
// Pokémon HOME origin marks (icons: Bulbagarden Archives, fair use — img/origin/CREDITS.txt). One mark per game + its expansions.
// Gen 4–5 Pokémon have no origin mark in HOME: grouped as « Sans marque ». v31: gba = Rouge Feu / Vert Feuille (Switch), game « frlgsw » (HOME 4.1.0, one way).
const ORIGINS = [
  { id: 'gba', n: 'GBA', fr: 'Marque GBA (Rouge Feu / Vert Feuille sur Nintendo Switch, HOME 4.1.0)', games: ['frlgsw'] }, // v31
  { id: 'za', n: 'Z-A', fr: 'Marque Z-A (Légendes Z-A + Méga-Dimension)', games: ['za', 'zadlc'] },
  { id: 'paldea', n: 'Paldea', fr: 'Marque de Paldea (Écarlate / Violet + extensions)', games: ['sv', 'svmask', 'svdisk'] },
  { id: 'hisui', n: 'Hisui', fr: 'Marque de Hisui (Légendes Arceus)', games: ['la'] },
  { id: 'sinnoh', n: 'DÉ / PS', fr: 'Marque de Sinnoh (Diamant Étincelant / Perle Scintillante)', games: ['bdsp'] },
  { id: 'galar', n: 'Galar', fr: 'Marque de Galar (Épée / Bouclier + extensions)', games: ['sw', 'swisle', 'swcrown'] },
  { id: 'lgpe', n: 'Let’s Go', fr: 'Marque Let’s Go (Pikachu / Évoli)', games: ['lgpe'] },
  { id: 'go', n: 'GO', fr: 'Marque GO (Pokémon GO)', games: ['go'] },
  { id: 'alola', old: 1, n: 'Alola', fr: 'Trèfle (Soleil / Lune, Ultra-Soleil / Ultra-Lune)', games: ['sm', 'usum'] },
  { id: 'kalos', old: 1, n: 'Kalos', fr: 'Pentagone (X / Y, Rubis Oméga / Saphir Alpha)', games: ['xy', 'oras'] },
  { id: 'none', old: 1, n: 'Sans marque', s: 'Gén. IV–V', fr: 'Sans marque (IVᵉ–Vᵉ génération, via Poké Transfert / Pokémon Bank)', games: ['dp', 'pt', 'hgss', 'bw', 'b2w2'], noimg: 1 },
  { id: 'gb', old: 1, n: 'Game Boy', s: 'GB', fr: 'Marque Game Boy (Console virtuelle 3DS : Rouge / Bleu / Jaune / Or / Argent / Cristal)', games: ['rb', 'y', 'gs', 'c'] },
];
const ORI = Object.fromEntries(ORIGINS.map((o, i) => [o.id, { ...o, i }]));
const ORIGIN_OF = {}; ORIGINS.forEach(o => o.games.forEach(g => ORIGIN_OF[g] = o.id));
const originOf = c => ORIGIN_OF[c] || null;
// v23 (chosen rule): only Switch-era marks count for HOME gold — Let's Go, Galar, DÉ/PS, Hisui, Paldea, Z-A, GO (except Mythicals), and GBA (Rouge Feu / Vert Feuille Switch) once added.
// Old marks (Game Boy, pentagon, clover, « Sans marque ») keep their buttons and marks but do not count (Pokémon Bank closing).
// GBA originals (Rubis/Saphir/Émeraude, Rouge Feu/Vert Feuille GBA): no HOME link (h: null) → Transféré greyed, no mark; Pal Park path = « Sans marque »
const GBA_IDS = new Set(['rs', 'e', 'frlg']);
const isGoldMark = m => !!ORI[m] && !ORI[m].old;
const marksOf = games => [...new Set(games.map(originOf).filter(Boolean))].sort((a, b) => ORI[a].i - ORI[b].i);
const omIcon = m => (!m || !ORI[m] || ORI[m].noimg) ? homeBall : `<span class="om om-${m}" aria-hidden="true"></span>`;
// Battle-only (p.bo): Primo, Éternamax, in-battle forms — inherit base marks. Megas use p.mb + Méga-Gemme (Z-A). Gigamax are separately markable.
// Outside Légendes Z-A, Megas are battle-only too (inherit the base marks); in Z-A they follow the Méga-Gemme rules.
// v28: in Pokémon GO, Megas and Primals are registered forms (Mega Evolution / Primal Reversion), markable separately — not battle-only.
const megaBo = (p, c) => !!(p && p.mb && c && c !== 'home' && c !== 'go' && !isZa(c));
const boC = (p, c) => !!p.bo && !(c === 'go' && p.c === 'primal'); // battle-only in context c (Primo-Kyogre / Groudon: not in GO)
const mp = (p, c) => (boC(p, c) && BY_KEY[p.bo]) || (megaBo(p, c) && BY_KEY[p.mb]) || p;
const isCombat = (p, c) => boC(p, c) || megaBo(p, c); // not counted in totals for context c
// v28: GO counts for gold completion (jeux actuels, HOME) only for regular forms: not GO Megas / Primals / Gigamax (form totals only; Gigamax cannot leave GO)
const goGold = p => !!p.go && !p.mb && p.c !== 'gmax' && p.c !== 'primal';
// v39: Mythicals cannot leave GO for HOME, except Meltan / Melmetal (core gt)
const goMy = p => !!p.my && !p.gt;
const gkey = (c, p) => c + ':' + mp(p, c).k;
// Save groups: a game and its expansions share one save (sw + swisle + swcrown, sv + svmask + svdisk, za + zadlc). Marks are written to every game of the group where the entry exists.
const saveOf = g => (GAME_BY[g] && GAME_BY[g].base) || g;
const saveGames = g => GAMES.filter(x => saveOf(x.id) === saveOf(g)).map(x => x.id);
// v41: interchangeable forms (REVUE-FORMES-2). FLINK = games where the forms share one mark ('*' = everywhere, 'home' = HOME transfers);
// FSHORT = species with separate marks + « Cocher toutes les formes » in their Formes block (except where linked).
const FLINK = { 493: '*', 773: '*', 676: ['xy'], 649: ['bw', 'b2w2', 'home'], 483: ['home'], 484: ['home'], 487: ['home'], 646: ['home'], 800: ['home'], 888: ['home'], 889: ['home'], 898: ['home'], 1017: ['sv', 'home'] }; // v48: Ogerpon linked in Écarlate / Violet (one Ogerpon, mask = held item)
const FSHORT = new Set([386, 412, 479, 483, 484, 487, 492, 585, 586, 641, 642, 645, 646, 647, 649, 676, 718, 720, 741, 800, 888, 889, 898, 905, 1017]);
const fSibs = p => (FORMS[p.id] || []).filter(q => !q.mb && !q.bo && q.c !== 'gmax');
const fLinked = (p, c) => { const l = FLINK[p.id]; if (!l || !c || p.mb || p.bo || p.c === 'gmax') return false; return l === '*' || l.includes(c) || (!!GAME_BY[c] && l.includes(saveOf(c))); };
const fIn = (q, c) => c === 'go' ? !!q.go : GIDX[c] !== undefined && inGame(q, GIDX[c]);
const linkSet = (p, c) => fLinked(p, c) ? fSibs(p).filter(q => q === p || c === 'home' || fIn(q, c)) : [p];
const grpTargets = (c, p) => { if (!GAME_BY[c]) return [c]; const av = gamesOf(mp(p, c)); const t = saveGames(c).filter(g => av.includes(g)); return t.length ? t : [c]; };
// Entry listed in a game where it does not exist but a game of the same save does (Méga-Dex: Méga-Dimension-only species in the Z-A context) → read that game's marks (identical: marks are written to the whole save group)
const ctxFor = (p, c) => { if (!GAME_BY[c] || inGame(p, GIDX[c])) return c; const g = saveGames(c).find(x => inGame(p, GIDX[x])); return g || c; };
const sharedWith = (c, p) => grpTargets(c, p).filter(g => g !== c);
const grpsOf = av => [...new Set(av.map(saveOf))];
const grpHas = (G, have) => have.some(h => saveOf(h) === G);
const grpDone = (av, have) => { const gs = grpsOf(av); return gs.length > 0 && gs.every(G => grpHas(G, have)); };
let HOME_C = new Map(), HOME_S = new Map(), HOME_R = new Map(); // HOME_C: entry key -> [origin marks]; HOME_S: entry keys shiny in HOME
let CAUGHT_BY = new Map(), SHINY_BY = new Map(); // entry key -> [game ids incl. 'go'] with a per-game mark
function rebuildHome() {
  CAUGHT_BY = new Map(); SHINY_BY = new Map();
  for (const [set, map] of [[CAUGHT_G, CAUGHT_BY], [SHINY_G, SHINY_BY]]) for (const x of set) { const i = x.indexOf(':'); const k = x.slice(i + 1); (map.get(k) || map.set(k, []).get(k)).push(x.slice(0, i)); }
  const sg = CAUGHT_BY.get(SAL_G); if (sg) { const a = CAUGHT_BY.get(SAL_A) || []; CAUGHT_BY.set(SAL_A, [...new Set([...a, ...sg])]); CAUGHT_BY.delete(SAL_G); } // v44: Salarsen Gigamax caught = Aigüe or Grave
  HOME_C = new Map(); HOME_S = new Map(); // entry key -> [origin marks]
  const push = (map, k, m) => { if (!m) return; const a = map.get(k) || map.set(k, []).get(k); if (!a.includes(m)) a.push(m); };
  for (const x of HOME_O) { const i = x.indexOf(':'); push(HOME_C, x.slice(i + 1), x.slice(0, i)); }
  HOME_R = new Map([...HOME_C].map(([k, v]) => [k, [...v]])); // v47: raw per key (Salarsen « Gigamax Aigüe » / « Gigamax Grave » separately)
  const hg = HOME_R.get(SAL_G); if (hg) for (const m of hg) push(HOME_C, SAL_A, m); // entry level: Salarsen Gigamax in HOME = Aigüe or Grave (as in the games)
  for (const k of HOME_SH) if (HOME_R.has(k)) { HOME_S.set(k, []); if (k === SAL_G) HOME_S.set(SAL_A, []); } // v24: shiny in HOME (one mark per form)
}
rebuildHome();
// Games (incl. 'go') compatible with HOME in which an entry exists. Needs the regional dex files of the compatible games (loaded when HOME is selected).
const COMPAT = () => [...GAMES.filter(g => g.h).map(g => g.id), 'go'];
const gamesOf = p => GAMES.filter((g, i) => inGame(p, i)).map(g => g.id);
// Origin marks a Pokémon / form can carry in HOME = marks of the HOME-compatible games where it exists (+ GO, except Mythicals).
const homeAvail = p => {
  // Z-A Megas transfer only from Z-A / Méga-Dimension (not XY/LGPE battle megas, not GO)
  if (p.mb) return marksOf(megaTrackGames(p).filter(g => GAME_BY[g] && GAME_BY[g].h));
  return marksOf([...gamesOf(p).filter(g => GAME_BY[g].h), ...(goGold(p) && !goMy(p) ? ['go'] : [])]);
};
// ---- base view: read-only status derived from the per-game marks
const SWITCH_IDS = new Set(['frlgsw', 'za', 'zadlc', 'svdisk', 'svmask', 'sv', 'la', 'bdsp', 'swcrown', 'swisle', 'sw', 'lgpe']);
function baseStatus(p, av) {
  if (p.bo) { p = mp(p); av = null; }
  // Z-A Megas: capture completion = caught in every Z-A save where the Mega exists (base+gem). No GO / no anciens jeux.
  if (p.mb) {
    av = megaTrackGames(p);
    const go = (S, k) => S.has('go:' + k) ? ['go'] : []; // v28: GO Mega registered = caught (not in completion: av = Z-A only)
    const c = [...zaMegaCaughtGames(p), ...go(CAUGHT_G, p.k)], s = [...zaMegaShinyGames(p), ...go(SHINY_G, p.k)];
    return { c, s, sw: av, old: [], legacyC: false, legacyS: false, any: c.length > 0, shAny: s.length > 0,
      swDone: grpDone(av, c), oldDone: false };
  }
  av ||= gamesOf(p);
  let c = CAUGHT_BY.get(p.k) || [], s = SHINY_BY.get(p.k) || [];
  // Switch / jeux actuels tier: every Switch game where it exists, PLUS Pokémon GO when the species is in GO (same gold-ball tier, not a third level)
  const sw = [...av.filter(g => SWITCH_IDS.has(g)), ...(goGold(p) ? ['go'] : [])];
  const old = av.filter(g => !SWITCH_IDS.has(g));
  const done = grpDone; // a game and its expansions count once
  const legacyC = CAUGHT.has(ik(p)), legacyS = SHINY.has(ik(p));
  return { c, s, sw, old, legacyC, legacyS, any: c.length > 0 || legacyC, shAny: s.length > 0 || legacyS,
    swDone: done(sw, c), oldDone: done(old, c) };
}
const homeAvailF = (p, f) => p.mb ? homeAvail(p) : marksOf([...(f.av || []).filter(g => GAME_BY[g] && GAME_BY[g].h), ...(goGold(p) && !goMy(p) ? ['go'] : [])]);
// "complete" = transferred from every compatible game where it exists (DLC/extension games count only when no base game has it)
const homeGold = p => homeAvail(p).filter(isGoldMark); // marks that count for the gold HOME icon
const homeComplete = (p, av = homeAvail(p)) => { if (p.bo) { p = mp(p); av = homeAvail(p); } av = av.filter(isGoldMark); const t = HOME_C.get(p.k) || []; return av.length > 0 && av.every(m => t.includes(m)); }; // every Switch-era (+ GO) mark where it exists
const isCaught = (p, c = trackCtx()) => {
  p = mp(p, c);
  if (p.mb) {
    if (c === 'home') return HOME_C.has(p.k);
    if (c === 'go') return CAUGHT_G.has('go:' + p.k); // v28: registered in the GO Pokédex (Mega Evolved)
    if (c && isZa(c)) return zaMegaCaughtGames(p).some(g => saveOf(g) === saveOf(c));
    if (c) return false;
    return zaMegaCaughtGames(p).length > 0 || CAUGHT_G.has('go:' + p.k);
  }
  c = ctxFor(p, c);
  if (isSal(p) && c && c !== 'home' && CAUGHT_G.has(c + ':' + SAL_G)) return true; // v44: either Gigamax mark
  return c === 'home' ? HOME_C.has(p.k) : c ? CAUGHT_G.has(gkey(c, p)) : CAUGHT_BY.has(p.k) || CAUGHT.has(ik(p));
};
const isShiny = (p, c = trackCtx()) => {
  p = mp(p, c);
  if (p.mb) {
    if (c === 'home') return HOME_S.has(p.k);
    if (c === 'go') return SHINY_G.has('go:' + p.k);
    if (c && isZa(c)) return zaMegaShinyGames(p).some(g => saveOf(g) === saveOf(c));
    if (c) return false;
    return zaMegaShinyGames(p).length > 0 || SHINY_G.has('go:' + p.k);
  }
  c = ctxFor(p, c);
  return c === 'home' ? HOME_S.has(p.k) : c ? SHINY_G.has(gkey(c, p)) : SHINY_BY.has(p.k) || SHINY.has(ik(p));
};
const isTrans = (p, c = trackCtx()) => { const m = originOf(c); if (!m) return false; const k = mp(p, c).k; return HOME_O.has(m + ':' + k) || (k === SAL_A && HOME_O.has(m + ':' + SAL_G)); } // v47: Salarsen Gigamax = Aigüe or Grave HOME mark, isSTrans = (p, c = trackCtx()) => STRANS_G.has(gkey(ctxFor(mp(p, c), c), p));
// ---- v25 Barons (Alpha). Sources: Bulbapedia « Alpha Pokémon », Serebii (Legends Arceus / Z-A). Never Legendary / Mythical, Megas, battle-only variants, gift-only forms.
const ALPHA_GAMES = new Set(['la', 'za', 'zadlc']);
const ALPHA_NO = new Set(['37-alola', '38-alola', '670-eternal', '172-spiky-eared']); // PLA: Alolan Vulpix / Ninetales (gift). Z-A: Floette Fleur Éternelle (gift), Pichu Troizépi (event)
const ALPHA_MARK = { la: 'hisui', za: 'za', zadlc: 'za' }; // HOME origin mark of each Legends game
const isRegional = q => /-(alola|galar|hisui|paldea)(-(?!cap)|$)/.test(q.k);
function alphaOk(p, c) {
  if (!p || !ALPHA_GAMES.has(c) || p.mb || p.bo || ALPHA_NO.has(p.k)) return false;
  const b = BY_KEY[String(p.id)] || p; if (b.lg || b.my || p.lg || p.my) return false;
  if (!saveGames(c).some(g => inGame(p, GIDX[g]))) return false; // not in that game (or its expansion)
  // PLA: species with a Hisuian form are only wild in that form (Kantonian Growlithe, Johto Typhlosion… = transfer only), except Sneasel (both wild)
  // v34: Z-A / Méga-Dimension = only the species Poképédia lists with a Baron level (core zb); non-regional forms follow their base. Stored marks are kept, just hidden.
  if (c !== 'la' && !(p.zb || (p.c !== 'reg' && b.zb))) return false;
  if (c === 'la' && p.id !== 215 && !p.k.includes('-hisui') && (FORMS[p.id] || []).some(q => q.k.includes('-hisui'))) return false;
  return true;
}
const isBaron = (p, c = trackCtx()) => { p = mp(p, c); if (!alphaOk(p, c)) return false; return BARON_G.has(gkey(ctxFor(p, c), p)); };
const isBaronS = (p, c = trackCtx()) => { p = mp(p, c); if (!alphaOk(p, c)) return false; return BARONS_G.has(gkey(ctxFor(p, c), p)); };
const alphaHomeGames = p => ['la', 'za'].filter(c => alphaOk(p, c)); // HOME: Baron buttons only for forms that can be Alpha in PLA or Z-A
const homeBaronOn = p => alphaHomeGames(p).some(c => HOME_O.has(ALPHA_MARK[c] + ':' + p.k)); // … active only with the Hisui / Z-A mark ticked
// The sheet has its own tracking context: its game switcher (state.dgame). 'all' = overview (general infos, read-only); 'home' = Pokémon HOME sheet (origin marks).
let sheetPref = null; // game chosen in the sheet switcher during this visit to the sheets (reset on return to the list)
const sheetCtx = () => { const d = state.dgame; return d === 'home' ? 'home' : (GAME_BY[d] || d === 'go') ? d : null; };
const saveTrack = () => { store.set('caught_g', [...CAUGHT_G]); store.set('shiny_g', [...SHINY_G]); store.set('home_g', [...TRANS_G]); store.set('homeshiny_g', [...STRANS_G]); store.set('home_o', [...HOME_O]); store.set('home_og', [...HOME_OG]); store.set('mega_gems', [...MEGA_GEMS]); store.set('mega_energy', [...MEGA_ENERGY]); store.set('go_dynamax', [...DYNAMAX]); store.set('go_costumes', [...COSTUME_C]); store.set('go_costumes_s', [...COSTUME_S]); store.set('go_shadow', [...SHADOW_C]); store.set('go_shadow_s', [...SHADOW_S]); store.set('go_purified', [...PURIFIED]); rebuildHome(); for (const k of [...HOME_SH]) if (!HOME_R.has(k)) HOME_SH.delete(k); store.set('home_sh', [...HOME_SH]);
  for (const k of [...HOME_B]) if ((!BY_KEY[k] && !FEM_OF[k]) || !['hisui', 'za'].some(m => HOME_O.has(m + ':' + k))) HOME_B.delete(k); // HOME Baron needs the Hisui or Z-A mark (v34: a form no longer Baron-capable keeps its mark, hidden)
  // v47: Baron shiny marks (BARONS_G / HOME_BS) are frozen: no button, never shown or changed, kept in storage + export (future « mode Collection »)
  store.set('baron_g', [...BARON_G]); store.set('barons_g', [...BARONS_G]); store.set('home_b', [...HOME_B]); store.set('home_bs', [...HOME_BS]); rebuildHome(); }; // shiny in HOME needs ≥ 1 transfer mark
function toggleMark(p, kind, c = trackCtx(), base = null) {
  if (!c || c === 'home' || boC(p, c) || (p.mb && c !== 'go')) return; // base view, HOME, battle-only, and Z-A Megas (caught/shiny derived from base + gem)
  if (c === 'go' && kind === 'shiny' && p.c === 'gmax' && DET && DET.p === p && DET.f && !goShinyOk(DET.f.go)) return; // no shiny for this Gigamax in GO (yet)
  const on = !(kind === 'caught' ? CAUGHT_G : SHINY_G).has(gkey(c, p));
  for (const q of linkSet(p, c)) for (const g of grpTargets(c, q)) { // every game of the save group where the entry exists (v41: every linked form)
    const k = gkey(g, q);
    // chain: shiny ⇒ caught, transferred ⇒ caught, shiny transferred ⇒ shiny + transferred + caught; removing Capturé clears shiny + transfer flags of that game
    if (kind === 'caught') { if (on) CAUGHT_G.add(k); else { CAUGHT_G.delete(k); SHINY_G.delete(k); STRANS_G.delete(k); BARON_G.delete(k); } }
    else if (on) { SHINY_G.add(k); CAUGHT_G.add(k); } else { SHINY_G.delete(k); STRANS_G.delete(k); } // v25: no Capturé → no Baron (v47: Baron shiny marks frozen, untouched)
  }
  if (on && p.c === 'gmax') { const b = base || BY_KEY[p.gbk] || (FORMS[p.id] || [])[0]; // v37: Gigamax caught / shiny ⇒ its base form caught / shiny in the same game (unticking leaves the base)
    if (b && b !== p && !boC(b, c)) for (const g of grpTargets(c, b)) { const k = gkey(g, b); CAUGHT_G.add(k); if (kind === 'shiny') SHINY_G.add(k); } }
  // Removing Capturé clears the origin transfer only if it was set from a game sheet and no other game of that mark (e.g. X/Y ↔ ROSA) still has it caught.
  // A transfer ticked on the Pokémon HOME sheet (or received by trade) is never cleared by the games.
  if (c === 'go') { // v28: GO Mega / Primal registered ⇒ base form caught + its Méga-énergie (shiny ⇒ base shiny); unticking the base clears its Megas
    if (goTemp(p) && on) { const b = goTempBase(p); if (b) { CAUGHT_G.add('go:' + b.k); if (kind === 'shiny') SHINY_G.add('go:' + b.k); } MEGA_ENERGY.add(energyId(p)); }
    if (!goTemp(p) && !on) for (const m of goTempsOf(p)) { SHINY_G.delete('go:' + m.k); if (kind === 'caught') CAUGHT_G.delete('go:' + m.k); }
  }
  if (kind === 'caught' && !on) { const m = originOf(c), mk = m + ':' + p.k; if (HOME_OG.has(mk) && !ORI[m].games.some(g => CAUGHT_G.has(gkey(g, p)))) { HOME_O.delete(mk); HOME_OG.delete(mk); } }
  saveTrack();
}
// v44: Salarsen Gigamax « Gigamax Aigüe » / « Gigamax Grave » (same mark from the Gigamax sheet and from the Gigamax button of Forme Aigüe / Forme Grave).
// Tick ⇒ that base form caught in the same game. Untick: Shiny / Transféré of the entry are cleared only once neither Gigamax mark is left in that game.
function toggleSal(v, c) {
  const a = BY_KEY[SAL_A]; if (!a || !c || c === 'home' || !gmaxInGame(a, c)) return;
  const ts = grpTargets(c, a), on = !salOn(v, c);
  for (const g of ts) { const k = g + ':' + salKey(v); if (on) CAUGHT_G.add(k); else CAUGHT_G.delete(k); }
  if (on) { const b = BY_KEY[SAL_BASE[v]]; if (b) for (const g of grpTargets(c, b)) CAUGHT_G.add(gkey(g, b)); }
  else if (!salOn(v === 'G' ? 'A' : 'G', c)) {
    for (const g of ts) { const k = g + ':' + SAL_A; SHINY_G.delete(k); STRANS_G.delete(k); BARON_G.delete(k); }
  }
  if (!on) { const m = originOf(c), mk = m + ':' + salKey(v); if (m && ORI[m] && HOME_OG.has(mk) && !ORI[m].games.some(g => CAUGHT_G.has(g + ':' + salKey(v)))) { HOME_O.delete(mk); HOME_OG.delete(mk); } } // v47: per variant
  saveTrack();
}
// v44: shared Shiny on the Salarsen Gigamax sheet: ticking it with only « Gigamax Grave » marked keeps Aigüe unticked and makes Forme Grave shiny.
function toggleSalShiny(c) {
  const a = BY_KEY[SAL_A]; if (!a || !c || c === 'home') return;
  const on = !SHINY_G.has(gkey(ctxFor(a, c), a));
  if (on && salOn('G', c) && !salOn('A', c)) { toggleMark(a, 'shiny', c, BY_KEY[SAL_BASE.G]); for (const g of grpTargets(c, a)) CAUGHT_G.delete(g + ':' + SAL_A); saveTrack(); }
  else toggleMark(a, 'shiny', c);
}
// "Transféré" from a GAME sheet: sets the transfer of that game's origin mark (same state as the HOME sheet) and marks Capturé in that game.
// (shiny = legacy shiny transfer, no longer in the UI: per-game STRANS_G kept for the future HOME redesign)
function toggleTransfer(p, shiny, c = trackCtx()) {
  if (!c || c === 'home' || !homeKind(c) || p.bo || megaBo(p, c) || (c === 'go' && (goMy(p) || goTemp(p) || p.c === 'gmax'))) return; // Mythicals, Megas / Primals and Gigamax cannot be transferred from GO
  const m = originOf(c); if (!m) return;
  if (isSal(p) && !shiny) return toggleSalTransfer(p, c, m);
  const mk = m + ':' + p.k, on = shiny ? !STRANS_G.has(gkey(c, p)) : !HOME_O.has(mk);
  for (const q of linkSet(p, 'home')) { const qk = m + ':' + q.k; // v41: linked in HOME ⇒ every form gets the transfer
    if (on) { if (q === p || !HOME_O.has(qk)) { HOME_O.add(qk); HOME_OG.add(qk); } } else if (!shiny) { HOME_O.delete(qk); HOME_OG.delete(qk); } }
  for (const g of grpTargets(c, p)) {
    const k = gkey(g, p);
    if (shiny) { if (on) { STRANS_G.add(k); if (!p.mb) { if (!(isSal(p) && CAUGHT_G.has(g + ':' + SAL_G))) CAUGHT_G.add(k); SHINY_G.add(k); } } else STRANS_G.delete(k); }
    else if (on) { if (!p.mb && !(isSal(p) && CAUGHT_G.has(g + ':' + SAL_G))) CAUGHT_G.add(k); } // Megas: caught stays derived (base + gem); v44: Salarsen Gigamax already caught as Grave
    else STRANS_G.delete(k);
  }
  if (on && isZa(c) && !p.mb && !p.bo) gemMegaTransfers(p, c, true);
  saveTrack();
}
// v47: « Transféré vers HOME » on a Salarsen Gigamax game sheet = the HOME mark of each Gigamax variant ticked in that game (Aigüe, Grave or both;
// none ticked ⇒ Aigüe + Capturé « Gigamax Aigüe », as before). Pressed = every such variant has its HOME mark. Tick ⇒ the missing marks (flagged « set
// from a game »). Untick ⇒ only the marks set from a game sheet (HOME_OG); marks ticked on the HOME sheet stay, unless all of them came from there.
const salTransVs = c => { const vs = ['A', 'G'].filter(v => salOn(v, c)); return vs.length ? vs : ['A']; };
const salTransOn = c => { const m = originOf(c); return !!m && salTransVs(c).every(v => HOME_O.has(m + ':' + salKey(v))); };
function toggleSalTransfer(p, c, m) {
  const vs = salTransVs(c);
  if (!salTransOn(c)) {
    if (!salOn('A', c) && !salOn('G', c)) for (const g of grpTargets(c, p)) CAUGHT_G.add(g + ':' + SAL_A);
    for (const v of vs) { const k = m + ':' + salKey(v); if (!HOME_O.has(k)) { HOME_O.add(k); HOME_OG.add(k); } }
  } else {
    let n = 0; for (const v of ['A', 'G']) { const k = m + ':' + salKey(v); if (HOME_OG.has(k)) { HOME_O.delete(k); HOME_OG.delete(k); n++; } }
    if (!n) for (const v of vs) HOME_O.delete(m + ':' + salKey(v));
  }
  saveTrack();
}
// v25 Baron (Légendes games): Baron ⇒ Capturé. No effect on completion. v47: the « Baron shiny » button is gone (stored marks kept, frozen).
function toggleBaron(p, shiny, c = trackCtx()) {
  if (shiny || !alphaOk(p, c)) return;
  const on = !(shiny ? BARONS_G : BARON_G).has(gkey(c, p));
  for (const g of grpTargets(c, p)) {
    const k = gkey(g, p);
    if (on) { BARON_G.add(k); CAUGHT_G.add(k); if (shiny) { BARONS_G.add(k); SHINY_G.add(k); } }
    else BARON_G.delete(k);
  }
  saveTrack();
}
// HOME sheet: Baron per form, independent of the games; only with the Hisui or Z-A mark. v47: no « Baron shiny » (HOME_BS kept, frozen).
function toggleHomeBaron(p0, shiny) {
  const p = mp(p0, 'home'), k = p.k; if (shiny || p0.bo || !homeBaronOn(p)) return;
  if (HOME_B.has(k)) HOME_B.delete(k); else HOME_B.add(k);
  saveTrack();
}
// Z-A: transferring the base while owning a Mega gem also transfers that Mega
function gemMegaTransfers(p, c, fromGame) {
  for (const m of E) {
    if (m.mb !== p.k && m.mb2 !== p.k && m.mb !== String(p.id)) continue;
    if (!hasGem(m, c)) continue;
    const mk = 'za:' + m.k; HOME_O.add(mk); if (fromGame) HOME_OG.add(mk);
  }
}
// Origin mark ticked on the HOME sheet (transfer, or Pokémon received by trade in HOME): no Capturé in the origin game.
// « Shiny » on the HOME sheet: one mark per form, only when at least one origin mark is ticked
function toggleHomeShiny(p0) {
  const p = mp(p0, 'home'); if (p0.bo || p.bo || !HOME_C.has(p.k)) return;
  if (HOME_SH.has(p.k)) HOME_SH.delete(p.k); else HOME_SH.add(p.k);
  saveTrack();
}
// v24 migration (once): old per-game shiny transfers (homeshiny_g) → shiny in HOME
function migrateHomeShiny() {
  if (store.get('home_sh', null) !== null) return;
  for (const x of STRANS_G) { const k = x.slice(x.indexOf(':') + 1), p = BY_KEY[k]; HOME_SH.add(p && (p.bo || megaBo(p, x.slice(0, x.indexOf(':')))) ? mp(p).k : k); }
  saveTrack();
}
function toggleHomeOrigin(p0, m, base = null) {
  const p = mp(p0, 'home'); if (p0.bo || p.bo || !ORI[m] || (!homeAvail(p).includes(m) && !HOME_O.has(m + ':' + p.k))) return;
  const mk = m + ':' + p.k, on = !HOME_O.has(mk);
  for (const q of linkSet(p, 'home')) { const qk = m + ':' + q.k; // v41: linked in HOME
    if (on) { if (q === p || !HOME_O.has(qk)) { HOME_O.add(qk); HOME_OG.delete(qk); } } else { HOME_O.delete(qk); HOME_OG.delete(qk); } }
  if (on && m === 'za' && !p.mb) gemMegaTransfers(p, 'za', false);
  if (on && isGmx(p)) { const b = base || BY_KEY[p.gbk] || (FORMS[p.id] || [])[0]; // v47: like the games (v37), a Gigamax in HOME ⇒ its base form gets the same origin mark (unticking leaves the base)
    if (b && b !== p && !b.bo && homeAvail(b).includes(m)) for (const q of linkSet(b, 'home')) { const qk = m + ':' + q.k; if (!HOME_O.has(qk)) { HOME_O.add(qk); HOME_OG.delete(qk); } } }
  saveTrack();
}
// v47: « Gigamax » button of a base HOME sheet = the HOME mark of its Gigamax sheet (6-gmax, 869-gmax for the 63 Charmilly forms, the shared
// Salarsen Gigamax entry for « Gigamax Aigüe » / « Gigamax Grave »). Tick = its origin mark (Galar: the only game a Gigamax can come from) + this base form;
// untick = every origin mark of the Gigamax entry (its HOME shiny goes with it), the base form keeps its marks.
const gmaxHomeMark = g => { const av = homeAvail(g); return av.find(isGoldMark) || av[0] || null; };
function toggleHomeGmax(g, base) {
  if (!isGmx(g)) return;
  const t = HOME_R.get(g.k);
  if (t && t.length) { for (const m of t) { HOME_O.delete(m + ':' + g.k); HOME_OG.delete(m + ':' + g.k); } saveTrack(); return; }
  const m = gmaxHomeMark(g); if (m) toggleHomeOrigin(g, m, base);
}
// v47: Salarsen Gigamax in HOME, two marks: « Gigamax Aigüe » (entry key) / « Gigamax Grave » (849-low-key-gmax). Tick ⇒ its origin mark + Galar on
// the matching base form (Forme Aigüe / Forme Grave); untick ⇒ every origin mark of that variant (its HOME shiny goes with it), base unchanged.
const salHomeOn = v => HOME_R.has(salKey(v));
function toggleSalHome(v) {
  const a = BY_KEY[SAL_A]; if (!a) return; const key = salKey(v), t = HOME_R.get(key);
  if (t && t.length) { for (const m of t) { HOME_O.delete(m + ':' + key); HOME_OG.delete(m + ':' + key); } saveTrack(); return; }
  if (v === 'A') return toggleHomeGmax(a, BY_KEY[SAL_BASE.A]);
  const m = gmaxHomeMark(a); if (!m) return; HOME_O.add(m + ':' + key); HOME_OG.delete(m + ':' + key);
  const b = BY_KEY[SAL_BASE.G]; if (b && !b.bo && homeAvail(b).includes(m)) for (const q of linkSet(b, 'home')) { const qk = m + ':' + q.k; if (!HOME_O.has(qk)) { HOME_O.add(qk); HOME_OG.delete(qk); } }
  saveTrack();
}
function toggleSalHomeShiny(v) { const key = salKey(v); if (!HOME_R.has(key)) return; if (HOME_SH.has(key)) HOME_SH.delete(key); else HOME_SH.add(key); saveTrack(); }
// v47 migration (once, nothing removed): the shared v44–v47 HOME mark stays « Gigamax Aigüe »; copied to « Gigamax Grave » (origin marks, « set from a
// game » flag, HOME shiny) only if a « Gigamax Grave » capture mark exists in a game. Re-run on import of a backup made before this split (no sal_h47).
function migrateSalHome(force) {
  if (!force && store.get('sal_h47', 0)) return;
  const t = HOME_R.get(SAL_A) || [];
  if (t.length && [...CAUGHT_G].some(x => typeof x === 'string' && x.endsWith(':' + SAL_G))) {
    for (const m of t) { const ka = m + ':' + SAL_A, kg = m + ':' + SAL_G; if (!HOME_O.has(kg)) { HOME_O.add(kg); if (HOME_OG.has(ka)) HOME_OG.add(kg); } }
    if (HOME_SH.has(SAL_A)) HOME_SH.add(SAL_G);
  }
  store.set('sal_h47', 1); saveTrack();
}
// v22 migration (once): per-game transfers (home_g, homeshiny_g) → per origin mark, flagged "set from a game" (they implied Capturé)
function migrateOrigins() {
  if (store.get('home_o', null) !== null) return;
  for (const x of [...TRANS_G, ...STRANS_G]) { const i = x.indexOf(':'), m = originOf(x.slice(0, i)), k = x.slice(i + 1); if (!m) continue; HOME_O.add(m + ':' + k); HOME_OG.add(m + ':' + k); }
  saveTrack();
}
function toggleGem(p, c = 'za') {
  if (!p?.mb) return;
  const on = !hasGem(p, c), G = gemGrp(c);
  for (const q of [p, ...gemMates(p)]) if (on) MEGA_GEMS.add(G + ':' + q.k); else MEGA_GEMS.delete(G + ':' + q.k); // same stone → every form of the species, in this save group only
  saveTrack();
}
const transValid = x => markValid(x) && !!homeKind(x.split(':')[0]);
const markValid = x => typeof x === 'string' && /^([a-z0-9]+):\d+(-[a-z0-9-]+)?$/.test(x) && (GAME_BY[x.split(':')[0]] || x.startsWith('go:'));
// Saved marks migration (run at start and after an import): union across each save group (nothing is lost) and move marks of battle-only variants onto their base form.
// v34 migration: forms merged into their base (Papilord, Lépidonille, Pérégrain: core.mg « old key → base key »). Every saved mark of an
// old form moves to the base (union, nothing lost). Idempotent: runs at each start / after an import, only writes when something moved.
function migrateMerged() {
  const MG = (DATA && DATA.mg) || {}; if (!Object.keys(MG).length) return;
  const mapK = x => { if (typeof x !== 'string') return x; if (MG[x]) return MG[x]; const i = x.indexOf(':'); return i > 0 && MG[x.slice(i + 1)] ? x.slice(0, i + 1) + MG[x.slice(i + 1)] : x; };
  const sets = { favs: FAVS, shiny_g: SHINY_G, caught_g: CAUGHT_G, home_g: TRANS_G, homeshiny_g: STRANS_G, baron_g: BARON_G, barons_g: BARONS_G, home_o: HOME_O, home_og: HOME_OG, home_sh: HOME_SH, home_b: HOME_B, home_bs: HOME_BS };
  for (const [name, set] of [...Object.entries(sets), ['caught', CAUGHT, 1], ['shiny', SHINY, 1]].map(x => x)) {
    const ikSet = name === 'caught' || name === 'shiny'; let ch = false;
    for (const x of [...set]) { const y = mapK(x); if (y !== x) { set.delete(x); set.add(ikSet && typeof y === 'string' && /^\d+$/.test(y) ? +y : y); ch = true; } }
    if (ch) store.set(name, [...set]);
  }
}
// v44 migration (idempotent, nothing lost): the removed Salarsen Gigamax (Grave) entry. Its per-game captures stay as the « Gigamax Grave » mark (same keys);
// its shiny / Baron / favourite / old manual marks join the single entry (shared Shiny). v47: its HOME marks stay (« Gigamax Grave » in HOME).
function migrateSal() {
  let ch = false; const mv = (set, x, y) => { set.delete(x); if (!set.has(y)) set.add(y); ch = true; };
  for (const set of [SHINY_G, TRANS_G, STRANS_G, BARON_G, BARONS_G]) for (const x of [...set]) if (typeof x === 'string' && x.endsWith(':' + SAL_G)) mv(set, x, x.slice(0, -SAL_G.length) + SAL_A);
  for (const set of [HOME_B, HOME_BS, FAVS, CAUGHT, SHINY]) if (set.has(SAL_G)) mv(set, SAL_G, SAL_A); // v47: HOME_O / HOME_OG / HOME_SH on 849-low-key-gmax = the « Gigamax Grave » HOME mark (kept)
  for (const x of SHINY_G) if (x.endsWith(':' + SAL_A)) { const g = x.slice(0, -SAL_A.length - 1); if (!CAUGHT_G.has(g + ':' + SAL_A) && !CAUGHT_G.has(g + ':' + SAL_G)) { CAUGHT_G.add(g + ':' + SAL_A); ch = true; } } // shiny ⇒ caught
  if (ch) { saveTrack(); store.set('favs', [...FAVS]); store.set('caught', [...CAUGHT]); store.set('shiny', [...SHINY]); }
}
// v48 migration (idempotent, nothing removed): species newly linked in a game (Ogerpon in Écarlate / Violet + extensions) → each per-game mark
// of one linked form is copied to every linked form present in that game (union).
function migrateLinkV48() {
  let ch = false;
  for (const set of [CAUGHT_G, SHINY_G, TRANS_G, STRANS_G, BARON_G, BARONS_G]) for (const x of [...set]) {
    if (typeof x !== 'string') continue; const i = x.indexOf(':'), g = x.slice(0, i), p = BY_KEY[x.slice(i + 1)];
    if (!p || p.id !== 1017 || !GAME_BY[g] || !fLinked(p, g)) continue;
    for (const q of linkSet(p, g)) { const y = g + ':' + q.k; if (!set.has(y)) { set.add(y); ch = true; } }
  }
  if (ch) saveTrack();
}
function migrateMarks() {
  migrateMerged(); migrateSal(); migrateFem(); migrateLinkV48();
  let changed = false;
  const salG = x => x.endsWith(':' + SAL_A) && CAUGHT_G.has(x.slice(0, -SAL_A.length) + SAL_G); // v44: Salarsen Gigamax shiny with only « Gigamax Grave » = already caught
  for (const x of [...STRANS_G]) for (const set of [TRANS_G, SHINY_G, CAUGHT_G]) if (!set.has(x) && !(set === CAUGHT_G && salG(x))) { set.add(x); changed = true; }
  for (const x of [...TRANS_G, ...SHINY_G]) if (!CAUGHT_G.has(x) && !salG(x)) { CAUGHT_G.add(x); changed = true; }
  for (const pass of [0, 1]) for (const set of [CAUGHT_G, SHINY_G, TRANS_G, STRANS_G, BARON_G, BARONS_G]) {
    for (const x of [...set]) {
      const i = x.indexOf(':'), g = x.slice(0, i), k = x.slice(i + 1), p = BY_KEY[k]; if (!p) continue;
      if (boC(p, g) || megaBo(p, g)) { set.delete(x); set.add(g + ':' + mp(p, g).k); changed = true; continue; }
      if (GAME_BY[g] && saveGames(g).length > 1) for (const t of grpTargets(g, p)) if (!set.has(t + ':' + k)) { set.add(t + ':' + k); changed = true; }
    }
  }
  for (const set of [CAUGHT, SHINY]) for (const x of [...set]) { const p = BY_KEY[x]; if (p && p.bo) { set.delete(x); set.add(ik(mp(p))); changed = true; } }
  for (const set of [HOME_O, HOME_OG]) for (const x of [...set]) { // origin transfers: battle-only variants (and Megas outside Z-A) → base form
    const i = x.indexOf(':'), m = x.slice(0, i), p = BY_KEY[x.slice(i + 1)]; if (!p) continue;
    const q = p.bo ? mp(p) : (p.mb && m !== 'za' ? BY_KEY[p.mb] : null); if (q && q !== p) { set.delete(x); set.add(m + ':' + q.k); changed = true; }
  }
  if (changed) { saveTrack(); store.set('caught', [...CAUGHT]); store.set('shiny', [...SHINY]); }
}
// Virtual dexes (list filter only). « Méga-Dex » = third Légendes Z-A dex: every species with a Mega in the Z-A save group
// (Z-A + Méga-Dimension), base form + its Megas, national order. Tracking context = Légendes Z-A (same save, shared marks).
// « Hors dex » lists of games with expansions (same save): species obtainable (transfer / trade / event) but absent from every dex of the save → separate list, marks in the base game.
// Jeux list (newest first): each extra dex sits just ABOVE the latest expansion of its game group (`before`)
const VDEX = {
  zamega: { game: 'za', before: 'zadlc', mega: 1, n: 'Légendes Pokémon : Z-A – Méga-Dex', s: 'Méga-Dex Z-A' },
  svhors: { game: 'sv', before: 'svdisk', file: 'hors-sv', n: 'Écarlate / Violet (+ extensions) – Hors dex', s: 'Hors dex ÉV' },
  swhors: { game: 'sw', before: 'swcrown', file: 'hors-sw', n: 'Épée / Bouclier (+ extensions) – Hors dex', s: 'Hors dex ÉB' },
};
let MEGADEX = null;
function megaDex() {
  if (MEGADEX) return MEGADEX;
  const megas = E.filter(p => p.mb && megaTrackGames(p).length), keys = new Set();
  for (const m of megas) { keys.add(m.k); if (BY_KEY[m.mb]) keys.add(m.mb); if (BY_KEY[m.mb2]) keys.add(m.mb2); }
  const ids = [...new Set(megas.map(m => m.id))].sort((a, b) => a - b);
  return MEGADEX = { keys, order: new Map(ids.map((id, i) => [id, i])), nums: new Map(), dx: [], extra: new Set(), regional: 0, virtual: true, mega: true, species: ids.length, megas: megas.length };
}
const listDex = () => { const gm = GAME_BY[state.game]; if (!gm) return null; const v = state.vdex && VDEX[state.vdex]; return v ? (v.mega ? megaDex() : DEX['vd:' + state.vdex] || null) : DEX[gm.id] || null; };
const DEX = {}; // game id -> { order: Map(sid -> index), nums: Map(sid -> [di,num,...]), dx: [labels] }

async function getJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }

async function boot() {
  try {
    DATA = await getJSON('data/core.json');
    try { const me = await getJSON('data/mega-energy.json'); if (me?.ids) ENERGY_ICONS = { generic: me.generic || ENERGY_ICONS.generic, ids: new Set(me.ids.map(String)) }; } catch {}
    try { TRADE = await getJSON('data/trade.json'); } catch {} // v54: Pokémon obtainable only by trade, per game
    try { const ms = await getJSON('data/mega-stones.json'); if (ms?.stones) MEGA_STONES = ms; else if (ms && !ms.fallback) MEGA_STONES = { fallback: MEGA_STONES.fallback, stones: ms }; } catch {}
    try { const gx = await getJSON('data/gmax-moves.json'); if (gx?.moves) Object.assign(GMAXMV, Object.fromEntries(Object.entries(gx.moves).map(([k, v]) => [k, [v.n, v.t]]))); if (gx?.max) Object.assign(MXN_ALL, gx.max); } catch {} // v60.17
  } catch (e) {
    $('#results').innerHTML = '<p class="empty">Impossible de charger les données. Ouvrez l’application une fois avec une connexion Internet.</p>';
    return;
  }
  E = DATA.e;
  E.forEach(p => {
    BY_KEY[p.k] = p; (FORMS[p.id] ||= []).push(p);
    if (p.gof && TODAY >= p.gof) p.go = 1; // v28: GO release announced with a date (Gigamax Duralugon 2026-11-06)
    p.nn = norm(fullN(p)); p.ne = norm(p.en); p.nj = norm(p.ja); p.nr = norm(p.ro); p.tot = p.s.reduce((a, b) => a + b, 0);
  });
  E.forEach(p => { if (p.fe) FEM_OF[p.fe.k] = p; }); // v44c
  GAMES = DATA.games; GAMES.forEach((g, i) => { GAME_BY[g.id] = g; GIDX[g.id] = i; g.s = GAME_SHORT[g.id] || g.s; });
  DATA.types.forEach(t => TYPE_FR[t[0]] = t[1]);
  migrateOrigins(); migrateHomeShiny(); migrateEnergy();
  migrateMarks(); rebuildHome(); migrateSalHome();
  store.set('mega_gems', [...MEGA_GEMS]); // legacy un-prefixed gem keys → "za:"
  $('#formsbtn').setAttribute('aria-pressed', state.forms);
  buildControls();
  render(); colInit(); pkInit();
  loadCostumes().then(() => { updateGoCostMenu(); if (DET && DET.p && !$('#detail-view').hidden) renderDetail(); });
  loadShadow().then(() => { updateGoShadMenu(); if (DET && DET.p && !$('#detail-view').hidden) renderDetail(); });
  window.addEventListener('hashchange', route);
  route();
  registerSW();
  loadRaids().then(() => { if (state.cat === 'raid') render(); if (/^#\/raids/.test(location.hash)) renderRaids(); }).catch(() => { updateCatOptions(); syncMenus(); if (state.cat === 'raid') render(); if (/^#\/raids/.test(location.hash)) renderRaids(); });
}

/* ---------------- list ---------------- */
function buildControls() {
  $('#game').innerHTML = '<option value="">Jeux</option><option value="home">Pokémon HOME</option><option value="go">Pokémon GO</option>' +
    GAMES.map(g => Object.entries(VDEX).filter(([, v]) => (v.before || v.game) === g.id).map(([k, v]) => `<option value="${k}">${esc(v.n)}</option>`).join('') + `<option value="${g.id}">${esc(g.n)}</option>`).join('');
  $('#gen').innerHTML = '<option value="">Toutes gén.</option>' +
    GEN_LABELS.slice(1).map((l, i) => `<option value="${i + 1}">Gén. ${l}</option>`).join('');
  $('#typechips').innerHTML = DATA.types.map(t =>
    `<button class="chip" data-t="${t[0]}" aria-pressed="false" style="background:${TYPE_COLORS[t[0]]}">${esc(t[1])}</button>`).join('');
  $('#q').addEventListener('input', e => { state.q = e.target.value; render(); });
  initAdvSearch();
  $('#game').addEventListener('change', async e => { await setGame(e.target.value); });
  initGameMenu(); initCatMenu(); initGenMenu(); initSortMenu();
  $('#gen').addEventListener('change', e => { state.gen = e.target.value; render(); });
  $('#cat').addEventListener('change', e => { state.cat = e.target.value; if (state.cat !== 'raid') state.rstars = []; if (state.cat === 'raid') loadRaids().then(() => render()).catch(() => render()); else render(); });
  $('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
  $('#typechips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    toggleType(b.dataset.t);
  });
  $('#raidchips').addEventListener('click', e => {
    const b = e.target.closest('[data-rs]'); if (!b) return;
    const s = b.dataset.rs, i = state.rstars.indexOf(s);
    if (i >= 0) state.rstars.splice(i, 1); else state.rstars.push(s);
    render();
  });
  $('#viewbtn').addEventListener('click', () => { state.view = state.view === 'grid' ? 'list' : 'grid'; store.set('view', state.view); render(); });
  $('#formsbtn').addEventListener('click', () => { state.forms = !state.forms; store.set('forms', state.forms); $('#formsbtn').setAttribute('aria-pressed', state.forms); render(); });
  $('#reset').addEventListener('click', resetFilters);
  document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); } });
}
async function loadDex(id) {
  if (DEX[id]) return DEX[id];
  const d = await getJSON(`data/dex/${id.startsWith('vd:') ? VDEX[id.slice(3)].file : id}.json`);
  const order = new Map(), nums = new Map(), extra = new Set(d.x || []), nreq = new Set(d.nr || []); // v39: nr = listed but not required (Zarude, Isolarmure)
  d.e.forEach((row, i) => { order.set(row[0], i); nums.set(row[0], row.slice(1)); });
  // Species available in this game but absent from the regional Pokédex → end of list, national order, no regional nº
  (d.x || []).forEach((sid, i) => { if (!order.has(sid)) order.set(sid, d.e.length + i); });
  return DEX[id] = { order, nums, dx: d.dx, extra, nreq, regional: d.e.length, virtual: id.startsWith('vd:') };
}
async function setGame(v) {
  state.vdex = VDEX[v] ? v : '';
  if (VDEX[v]) v = VDEX[v].game;
  state.game = v; $('#game').value = state.vdex || v;
  if (v === 'home') {
  } else if (GAME_BY[v]) {
    try { await loadDex(v); if (state.vdex && VDEX[state.vdex].file) await loadDex('vd:' + state.vdex); } catch { state.game = ''; state.vdex = ''; $('#game').value = ''; toast('Pokédex du jeu indisponible hors-ligne : ouvrez-le une fois avec une connexion.', 'err', 6500); }
  }
  render();
}
function toggleType(t) {
  const i = state.types.indexOf(t);
  if (i >= 0) state.types.splice(i, 1);
  else { state.types.push(t); if (state.types.length > 2) state.types.shift(); }
  render();
}
function resetFilters() {
  Object.assign(state, { q: '', types: [], gen: '', cat: '', sort: 'id', game: '', vdex: '', rstars: [], mv: '', mvMeth: [], ab: '', loc: '' });
  $('#q').value = ''; $('#gen').value = ''; $('#cat').value = ''; $('#sort').value = 'id'; $('#game').value = '';
  if ($('#mvq')) { $('#mvq').value = ''; $('#mvq').classList.remove('has'); }
  if ($('#abq')) { $('#abq').value = ''; $('#abq').classList.remove('has'); }
  if ($('#locq')) { $('#locq').value = ''; $('#locq').classList.remove('has'); }
  closeSug(); updateMethChips();
  render();
}
function badge(t) { return `<span class="badge" style="background:${TYPE_COLORS[t]}">${esc(TYPE_FR[t])}</span>`; }
const inGame = (p, gi) => !!((p.gb >> gi) & 1);

// v25: in a regional dex, the regional forms of THAT region come first (forms on), and replace the common form when the Formes toggle is off.
// Alola = Soleil/Lune, Ultra-Soleil/Ultra-Lune · Galar = Épée/Bouclier + extensions · Hisui = Légendes Arceus · Paldea = Écarlate/Violet + extensions. Let’s Go = Kanto (common first). Z-A: no Kalos forms.
const REGION_GAMES = { alola: ['sm', 'usum'], galar: ['sw', 'swisle', 'swcrown'], hisui: ['la'], paldea: ['sv', 'svmask', 'svdisk'] };
const REGION_OF_GAME = {}; for (const [r, gs] of Object.entries(REGION_GAMES)) gs.forEach(g => REGION_OF_GAME[g] = r);
// v54: trade-only rows. Keyed rows (« 76-alola ») match that form only; plain ids match the default form or, in a game, the game's regional form.
// GO: exact keys (plain id = default form). f.go = optional trades (free candy evolution): subtle tile, sheet line only.
let TRADE = null; const TRADE_IDX = {};
function tradeIdx(g) {
  if (TRADE_IDX[g]) return TRADE_IDX[g];
  const m = { t: new Map(), f: new Map(), x: new Map() };
  if (TRADE) { for (const [x, r] of (TRADE.g || {})[g] || []) m.t.set(String(x), r); for (const [x, r] of (TRADE.f || {})[g] || []) m.f.set(String(x), r); for (const [x, r] of (TRADE.x || {})[g] || []) m.x.set(String(x), r); }
  return TRADE_IDX[g] = m;
}
const tradeLook = (map, p, g) => map.get(p.k) ?? (g !== 'go' && regionOf(p) && regionOf(p) === REGION_OF_GAME[g] ? map.get(String(p.id)) : undefined);
// → { r: reason, opt: optional } | null
function tradeOf(p, g) { if (!TRADE || !g || g === 'home' || g === 'all') return null; const m = tradeIdx(g), r = tradeLook(m.t, p, g); if (r) return { r, opt: false }; const o = tradeLook(m.f, p, g); return o ? { r: o, opt: true } : null; }
// v55: GO sheet: ⇄ line inside « Disponibilité », reason without its region part (already in the 🌍 line)
function goTradeLi(p) { const t = tradeOf(p, 'go'); if (!t) return ''; const tail = t.r.includes(' : ') ? t.r.slice(t.r.lastIndexOf(' : ') + 3) : t.r;
  return `<li class="trl${t.opt ? ' opt' : ''}"><span class="trk">⇄</span> ${t.opt ? 'Échange facultatif' : 'Échange requis'} : <b>${esc(tail)}</b></li>`; }
// v54: sheet line « ⇄ Échange requis » (reason) or « Indisponible » note, at the top of a game / GO sheet
function tradeBoxHTML(p, g) {
  if (g === 'go') return ''; // v55: GO folds it into Disponibilité (goTradeLi)
  const t = tradeOf(p, g), x = !t && indispoOf(p, g);
  if (t) return `<section class="box tradebox${t.opt ? ' opt' : ''}"><h2><span class="trk">⇄</span> ${t.opt ? 'Échange facultatif' : 'Échange requis'}</h2><p>${esc(t.r)}</p></section>`;
  return x ? `<section class="box tradebox indispo"><h2>Indisponible dans ce jeu</h2><p>${esc(x)}</p></section>` : '';
}
function indispoOf(p, g) { if (!TRADE || !g || g === 'go' || g === 'home' || g === 'all') return null; return tradeLook(tradeIdx(g).x, p, g) || null; }
const regionOf = q => q.k === '550-white-striped' ? 'hisui' : (q.k.match(/-(alola|galar|hisui|paldea)(?:-(?!cap)|$)/) || [])[1] || null; // v60.44 : Bargantua Motif Blanc = forme de Hisui
const REG_REPS = {};
function regionalReps(g) { // species id -> regional form shown first / instead of the common form in this game's regional dex
  if (REG_REPS[g]) return REG_REPS[g];
  const r = REGION_OF_GAME[g], m = new Map(); if (!r) return REG_REPS[g] = m;
  for (const q of E) if (q.c && !q.bo && regionOf(q) === r && inGame(q, GIDX[g]) && !m.has(q.id)) m.set(q.id, q);
  return REG_REPS[g] = m;
}
// v60.44 : la forme de base n’est pas dans ce jeu, mais une forme régionale de la région du jeu (présente dans le jeu) la remplace
const replacedByRegional = (p, gid, gi) => { const r = REGION_OF_GAME[gid]; return !!r && (FORMS[p.id] || []).some(q => q.k !== p.k && q.c && !q.bo && regionOf(q) === r && inGame(q, gi)); };
const listReps = (gid, dex) => dex && !dex.virtual && !dex.mega && REGION_OF_GAME[gid] ? regionalReps(gid) : null;
const regShow = (p, reg) => state.forms ? true : p.c ? !!(reg && reg.get(p.id) === p) : !(reg && reg.has(p.id));
// v26: Ultra-Chimères (Ultra Beasts) — the 11 species; Necrozma / Cosmog line are Legendaries, not UB
const UB_IDS = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806]);
const isUB = p => UB_IDS.has(p.id);
// v32: form categories — Méga-évolutions (Megas + Primo-Résurgences) and Gigamax (+ Éthernatos Infinimax); shown whatever the Formes toggle
const FORM_CATS = { mega: p => p.c === 'mega' || p.c === 'primal', gmax: p => p.c === 'gmax' };
const formCat = (p, cat = state.cat) => !!(FORM_CATS[cat] && FORM_CATS[cat](p));

// v60.37 : index compact data/learn-index.json (capacités + talents), chargé à la première utilisation des filtres
const METH_BITS = { l: 1, m: 2, e: 4, t: 8, o: 16 };
const METH_LAB = { l: 'Niveau', m: 'CT', e: 'Œuf', t: 'Tuteur', o: 'Autre' };
const LEARN_NO_GAME = new Set(['za', 'zadlc', 'go', 'home']);
let LEARN = null, LEARN_P = null, LEARN_FAIL = false;
let LEARN_HIT = null, LEARN_SIG = '', ABIL_HIT = null, ABIL_SIG = '';
// v60.39 : index compact data/loc-index.json (lieux), chargé à la première utilisation du filtre Lieu
const LOC_NO_GAME = new Set(['go', 'home']);
const LOC_REGIONS = [['rb', 'y', 'frlg', 'frlgsw', 'lgpe'], ['gs', 'c'], ['rs', 'e', 'oras'], ['dp', 'pt', 'bdsp'], ['bw', 'b2w2'], ['xy'], ['sm', 'usum'], ['sw', 'swisle', 'swcrown'], ['la'], ['sv', 'svmask', 'svdisk'], ['za', 'zadlc']];
let LOC = null, LOC_P = null, LOC_FAIL = false;
let LOC_HIT = null, LOC_SIG = '';
async function loadLearn() {
  if (LEARN) return LEARN;
  if (!LEARN_P) LEARN_P = getJSON('data/learn-index.json').then(d => {
    LEARN = d; LEARN_FAIL = false;
    LEARN._mn = Object.entries(d.n).map(([id, n]) => [id, n, norm(n)]);
    LEARN._an = Object.entries(d.an).map(([id, n]) => [id, n, norm(n)]);
    return d;
  }).catch(e => { LEARN_P = null; LEARN_FAIL = true; throw e; });
  return LEARN_P;
}
function learnGameIdx() {
  const id = state.game;
  if (!LEARN || !id || LEARN_NO_GAME.has(id)) return -1;
  const i = LEARN.g.indexOf(id);
  return i;
}
function moveHitSet() {
  const sig = `${state.mv}|${state.game}|${(state.mvMeth || []).join()}`;
  if (sig === LEARN_SIG && LEARN_HIT) return LEARN_HIT;
  LEARN_SIG = sig; LEARN_HIT = new Set();
  if (!state.mv || !LEARN) return LEARN_HIT;
  const arr = LEARN.L[state.mv] || LEARN.L[String(state.mv)];
  if (!arr) return LEARN_HIT;
  const gi = learnGameIdx();
  const want = (state.mvMeth && state.mvMeth.length) ? state.mvMeth.reduce((a, m) => a | (METH_BITS[m] || 0), 0) : 0;
  let i = 0;
  while (i < arr.length) {
    const ki = arr[i], n = arr[i + 1], packs = arr.slice(i + 2, i + 2 + n); i += 2 + n;
    if (packs.some(p => (gi < 0 || (p >> 5) === gi) && (!want || (p & want)))) LEARN_HIT.add(LEARN.k[ki]);
  }
  return LEARN_HIT;
}
function abilHitSet() {
  const sig = `${state.ab}|${state.game}`;
  if (sig === ABIL_SIG && ABIL_HIT) return ABIL_HIT;
  ABIL_SIG = sig; ABIL_HIT = new Set();
  if (!state.ab || !LEARN) return ABIL_HIT;
  const gm = GAME_BY[state.game];
  if (gm && (gm.g < 3 || NO_ABIL[gm.id])) return ABIL_HIT;
  const gen = gm ? gm.g : 9;
  const bit = 1 << (gen - 1);
  const arr = LEARN.A[state.ab] || LEARN.A[String(state.ab)];
  if (!arr) return ABIL_HIT;
  for (let i = 0; i < arr.length; i += 3) if (arr[i + 1] & bit) ABIL_HIT.add(LEARN.k[arr[i]]);
  return ABIL_HIT;
}

async function loadLoc() {
  if (LOC) return LOC;
  if (!LOC_P) LOC_P = getJSON('data/loc-index.json').then(d => {
    LOC = d; LOC_FAIL = false;
    const bits = d.n.map((_, i) => {
      const arr = d.L[i] || d.L[String(i)] || [];
      let b = 0;
      for (let j = 1; j < arr.length; j += 2) b |= arr[j];
      return b;
    });
    LOC._n = d.n.map((name, i) => [String(i), name, norm(name), bits[i]]);
    return d;
  }).catch(e => { LOC_P = null; LOC_FAIL = true; throw e; });
  return LOC_P;
}
function locGameIdx() {
  const id = state.game;
  if (!LOC || !id || LOC_NO_GAME.has(id)) return -1;
  const i = LOC.g.indexOf(id);
  return i;
}
function locHitSet() {
  const sig = `${state.loc}|${state.game}`;
  if (sig === LOC_SIG && LOC_HIT) return LOC_HIT;
  LOC_SIG = sig; LOC_HIT = new Set();
  if (!state.loc || !LOC) return LOC_HIT;
  const arr = LOC.L[state.loc] || LOC.L[String(state.loc)];
  if (!arr) return LOC_HIT;
  const gi = locGameIdx();
  const mask = gi < 0 ? 0 : (1 << gi);
  for (let i = 0; i < arr.length; i += 2) if (gi < 0 || (arr[i + 1] & mask)) LOC_HIT.add(LOC.k[arr[i]]);
  return LOC_HIT;
}
function locAmbiguous(id) {
  if (!LOC || id === '' || id == null) return false;
  const arr = LOC.L[id] || LOC.L[String(id)] || [];
  let bits = 0;
  for (let i = 1; i < arr.length; i += 2) bits |= arr[i];
  const has = gid => { const gi = LOC.g.indexOf(gid); return gi >= 0 && !!(bits & (1 << gi)); };
  const regs = [];
  for (const group of LOC_REGIONS) {
    if (group.some(has)) regs.push(group);
  }
  // HGSS reprend Johto et Kanto : sa seule présence n’ajoute pas une seconde région.
  const kanto = LOC_REGIONS[0], johto = LOC_REGIONS[1];
  if (has('hgss')) {
    const hasK = kanto.some(has), hasJ = johto.some(has);
    if (hasK && !hasJ) { /* déjà compté Kanto */ }
    else if (hasJ && !hasK) { /* déjà compté Johto */ }
    else if (!hasK && !hasJ) regs.push(['hgss']);
  }
  return regs.length > 1;
}
function updateMethChips() {
  const el = $('#mvmeth'); if (!el) return;
  if (!state.mv) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = Object.entries(METH_LAB).map(([id, lab]) => `<button type="button" class="chip" data-meth="${id}" aria-pressed="${state.mvMeth.includes(id)}">${lab}</button>`).join('');
}
function updateAdvNote() {
  const el = $('#advnote'); if (!el) return;
  let msg = '';
  const gm = GAME_BY[state.game];
  if (state.ab && gm && (gm.g < 3 || NO_ABIL[gm.id])) msg = gm.g < 3 ? 'Les talents n’existent pas avant la génération III.' : `Les talents n’existent pas dans ${NO_ABIL[gm.id]}.`;
  else if (state.mv && (state.game === 'za' || state.game === 'zadlc')) msg = 'Pas encore de données de capacités pour ce jeu : le filtre porte sur les autres jeux.';
  else if ((state.mv || state.loc) && (state.game === 'go' || state.game === 'home')) {
    msg = state.mv && state.loc
      ? 'Ce jeu n’a pas de liste de capacités ni de lieux ici : les filtres portent sur les jeux de la série principale.'
      : state.mv
        ? 'Ce jeu n’a pas de liste de capacités ici : le filtre porte sur les jeux de la série principale.'
        : 'Ce jeu n’a pas de liste de lieux ici : le filtre porte sur les jeux de la série principale.';
  } else if (state.loc && !state.game && locAmbiguous(state.loc)) msg = 'Sans jeu choisi, un même nom de lieu peut exister dans plusieurs régions. Choisissez un jeu pour préciser.';
  el.hidden = !msg; el.textContent = msg;
}
function advInp(kind) { return kind === 'mv' ? $('#mvq') : kind === 'ab' ? $('#abq') : $('#locq'); }
function advUl(kind) { return kind === 'mv' ? $('#mvsug') : kind === 'ab' ? $('#absug') : $('#locsug'); }
function advReady(kind) { return kind === 'loc' ? LOC : LEARN; }
function advLoad(kind) { return kind === 'loc' ? loadLoc() : loadLearn(); }
function closeSug(except) {
  for (const id of ['mvsug', 'absug', 'locsug']) {
    if (except && except.id === id) continue;
    const ul = $('#' + id); if (!ul) continue;
    ul.hidden = true; ul.innerHTML = '';
    const inp = id === 'mvsug' ? $('#mvq') : id === 'absug' ? $('#abq') : $('#locq');
    if (inp) inp.setAttribute('aria-expanded', 'false');
  }
}
function acItems(kind, q) {
  let all = kind === 'loc' ? (LOC && LOC._n) : kind === 'mv' ? (LEARN && LEARN._mn) : (LEARN && LEARN._an);
  if (!all) return [];
  if (kind === 'loc') {
    const gi = locGameIdx();
    if (gi >= 0) all = all.filter(it => it[3] & (1 << gi));
  }
  const qn = norm(q.trim());
  if (!qn) return all.slice().sort((a, b) => a[1].localeCompare(b[1], 'fr')).slice(0, 12);
  const start = [], mid = [];
  for (const it of all) {
    if (it[2].startsWith(qn)) start.push(it);
    else if (it[2].includes(qn)) mid.push(it);
  }
  const cmp = (a, b) => a[1].localeCompare(b[1], 'fr');
  start.sort(cmp); mid.sort(cmp);
  return start.concat(mid).slice(0, 12);
}
function renderSug(kind, items) {
  const ul = advUl(kind), inp = advInp(kind);
  if (!ul || !inp) return;
  if (!items.length) { ul.hidden = true; ul.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); return; }
  ul.hidden = false;
  inp.setAttribute('aria-expanded', 'true');
  ul.innerHTML = items.map((it, i) => `<li id="${kind}opt${i}" role="option" data-id="${esc(it[0])}" aria-selected="${i === 0}">${esc(it[1])}</li>`).join('');
  inp.setAttribute('aria-activedescendant', items.length ? kind + 'opt0' : '');
}
function moveSugSel(ul, dir) {
  const items = [...ul.querySelectorAll('li')]; if (!items.length) return;
  let i = items.findIndex(li => li.getAttribute('aria-selected') === 'true');
  i = Math.max(0, Math.min(items.length - 1, (i < 0 ? 0 : i) + dir));
  items.forEach((li, j) => li.setAttribute('aria-selected', j === i));
  const inp = ul.id === 'mvsug' ? $('#mvq') : ul.id === 'absug' ? $('#abq') : $('#locq');
  if (inp) inp.setAttribute('aria-activedescendant', items[i].id);
  items[i].scrollIntoView({ block: 'nearest' });
}
function pickSug(kind, id) {
  if (kind === 'mv') {
    state.mv = id ? String(id) : '';
    state.mvMeth = [];
    const inp = $('#mvq');
    inp.value = id && LEARN ? (LEARN.n[id] || LEARN.n[String(id)] || '') : '';
    inp.classList.toggle('has', !!state.mv);
    updateMethChips();
  } else if (kind === 'ab') {
    state.ab = id ? String(id) : '';
    const inp = $('#abq');
    inp.value = id && LEARN ? (LEARN.an[id] || LEARN.an[String(id)] || '') : '';
    inp.classList.toggle('has', !!state.ab);
  } else {
    state.loc = id ? String(id) : '';
    const inp = $('#locq');
    inp.value = id && LOC ? (LOC.n[id] || LOC.n[+id] || '') : '';
    inp.classList.toggle('has', !!state.loc);
  }
  closeSug();
  render();
}
function initAdvSearch() {
  const bind = kind => {
    const inp = advInp(kind);
    const ul = advUl(kind);
    if (!inp || !ul) return;
    const show = () => {
      const run = () => renderSug(kind, acItems(kind, inp.value));
      if (advReady(kind)) run(); else advLoad(kind).then(run).catch(() => render());
    };
    inp.addEventListener('focus', show);
    inp.addEventListener('input', () => {
      const cur = kind === 'mv' ? state.mv : kind === 'ab' ? state.ab : state.loc;
      const data = advReady(kind);
      const name = cur && data ? (kind === 'mv' ? data.n[cur] : kind === 'ab' ? data.an[cur] : (data.n[cur] || data.n[+cur] || '')) : '';
      if (cur && inp.value.trim() !== name) {
        if (kind === 'mv') { state.mv = ''; state.mvMeth = []; inp.classList.remove('has'); updateMethChips(); }
        else if (kind === 'ab') { state.ab = ''; inp.classList.remove('has'); }
        else { state.loc = ''; inp.classList.remove('has'); }
        render();
      }
      show();
    });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && !ul.hidden) { e.preventDefault(); moveSugSel(ul, 1); }
      else if (e.key === 'ArrowUp' && !ul.hidden) { e.preventDefault(); moveSugSel(ul, -1); }
      else if (e.key === 'Enter') {
        const sel = ul.querySelector('li[aria-selected="true"]');
        if (!ul.hidden && sel) { e.preventDefault(); pickSug(kind, sel.dataset.id); }
        else if (advReady(kind)) {
          const items = acItems(kind, inp.value);
          const exact = items.filter(it => it[2] === norm(inp.value.trim()));
          if (exact.length === 1) { e.preventDefault(); pickSug(kind, exact[0][0]); }
        }
      } else if (e.key === 'Escape') { closeSug(); inp.blur(); }
    });
    inp.addEventListener('search', () => {
      if (!inp.value) { pickSug(kind, ''); show(); }
    });
    ul.addEventListener('mousedown', e => {
      const li = e.target.closest('li[data-id]'); if (!li) return;
      e.preventDefault(); pickSug(kind, li.dataset.id);
    });
  };
  bind('mv'); bind('ab'); bind('loc');
  const meth = $('#mvmeth');
  if (meth) meth.addEventListener('click', e => {
    const b = e.target.closest('[data-meth]'); if (!b) return;
    const id = b.dataset.meth, i = state.mvMeth.indexOf(id);
    if (i >= 0) state.mvMeth.splice(i, 1); else state.mvMeth.push(id);
    updateMethChips(); render();
  });
  document.addEventListener('mousedown', e => {
    if (!e.target.closest('#advfilters')) closeSug();
  });
}

function filtered() {
  const raw = state.q.trim();
  const qn = norm(raw);
  const numeric = /^#?\d+$/.test(raw) ? parseInt(raw.replace('#', ''), 10) : null;
  const gm = GAME_BY[state.game], dex = listDex(), gi = gm ? GIDX[gm.id] : -1;
  if (gm && !dex) return [];
  const reg = gm ? listReps(gm.id, dex) : null, R = gm && REGION_OF_GAME[gm.id];
  let out = E.filter(p => {
    if (dex && dex.mega) { if (!dex.keys.has(p.k)) return false; } // Méga-Dex: base forms + Megas, whatever the forms toggle
    else if (!(FORM_CATS[state.cat] && formCat(p)) && !(state.cat === 'raid' && raidCat(p)) && !regShow(p, reg)) return false;
    if (dex && dex.mega) {
    } else if (dex) {
      if (!dex.order.has(p.id)) return false;
      if (p.c && !inGame(p, gi)) return false;
      if (!p.c && !inGame(p, gi) && replacedByRegional(p, gm.id, gi)) return false; // v60.44 : forme de base absente du jeu, seule une forme régionale de sa région y existe (Légendes Arceus : formes de Hisui)
    } else if (state.game === 'go' && !p.go) return false;
    if (numeric !== null) {
      if (dex && !dex.mega) { const n = dex.nums.get(p.id) || []; if (!n.some((x, i) => i % 2 === 1 && x === numeric) && !(dex.extra.has(p.id) && p.id === numeric)) return false; } // Hors dex: national nº
      else if (p.id !== numeric) return false;
    } else if (qn && !p.nn.includes(qn) && !p.ne.includes(qn) && !p.nj.includes(qn) && !p.nr.includes(qn)) return false;
    if (state.gen && p.g !== +state.gen) return false;
    for (const t of state.types) if (!p.t.includes(t)) return false;
    const key = ik(p);
    if (state.cat === 'raid' && !raidCat(p)) return false;
    if (state.cat === 'trade' && !(tradeOf(p, trackCtx()) && !tradeOf(p, trackCtx()).opt)) return false;
    if (state.cat === 'leg' && !p.lg) return false;
    if (state.cat === 'myth' && !p.my) return false;
    if (state.cat === 'ub' && !isUB(p)) return false;
    if (FORM_CATS[state.cat] && !formCat(p)) return false;
    if (state.cat === 'baby' && !p.ba) return false;
    if (state.cat === 'fav' && !FAVS.has(key)) return false;
    if (state.cat === 'caught' && !isCaught(p)) return false;
    if (state.cat === 'missing' && isCaught(p)) return false;
    if (state.cat === 'shiny' && !isShiny(p)) return false;
    if (state.cat === 'noshiny' && isShiny(p)) return false;
    if (state.cat === 'swdone' && !baseStatus(p).swDone) return false;
    if (state.cat === 'olddone' && !baseStatus(p).oldDone) return false;
    if (state.cat === 'swmiss') { const b = baseStatus(p); if (!b.sw.length || b.swDone) return false; } // exists in current games (Switch + GO) but not gold
    if (state.cat === 'oldmiss') { const b = baseStatus(p); if (!b.old.length || b.oldDone) return false; } // exists in old games but not complete there
    if (state.cat === 'hmiss') { const q = mp(p); if (!homeGold(q).length || homeComplete(q)) return false; } // ≥ 1 Switch-era / GO mark missing (same set as the gold HOME icon)
    if (state.cat === 'nostrans') { const q = mp(p); if (!HOME_C.has(q.k) || HOME_S.has(q.k)) return false; } // in HOME (≥ 1 origin mark) but not marked shiny in HOME
    if (TRANS_CATS.includes(state.cat) && !transCat(p, state.cat)) return false;
    if (BARON_CATS.includes(state.cat) && !baronCat(p, state.cat)) return false;
    if (state.mv && LEARN && !moveHitSet().has(p.k)) return false;
    if (state.ab && LEARN && !abilHitSet().has(p.k)) return false;
    if (state.loc && LOC && !locHitSet().has(p.k)) return false;
    return true;
  });
  const pos0 = new Map(out.map((p, i) => [p, i]));
  const rr = p => reg && regionOf(p) === R ? 0 : 1; // regional form of this region before the common form (same species)
  const pos = new Map(out.map(p => [p, rr(p) * 1e6 + pos0.get(p)]));
  const startsWith = p => p.nn.startsWith(qn) || p.ne.startsWith(qn) || p.nj.startsWith(qn) || p.nr.startsWith(qn);
  if (qn && numeric === null && state.sort === 'id') out.sort((a, b) => (startsWith(b) - startsWith(a)) || (dex ? dex.order.get(a.id) - dex.order.get(b.id) : 0) || pos.get(a) - pos.get(b));
  else {
    const key = { id: p => dex ? dex.order.get(p.id) : p.id, name: p => p.nn, total: p => -p.tot, hp: p => -p.s[0], atk: p => -p.s[1], def: p => -p.s[2], spa: p => -p.s[3], spd: p => -p.s[4], spe: p => -p.s[5] }[state.sort];
    out.sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : pos.get(a) - pos.get(b); });
  }
  return out;
}
function numHTML(p) {
  const gm = GAME_BY[state.game], dex = listDex();
  let s;
  if (dex && dex.mega) s = `#${pad(p.id)}`;
  else if (dex) {
    const n = dex.nums.get(p.id);
    if (n && n.length && dex.nreq && dex.nreq.has(p.id)) s = `<span class="rn hors" title="Listé dans ce Pokédex mais non requis pour le compléter (hors compteur)">Non requis</span> <span class="nat">#${pad(p.id)}</span>`;
    else if (n && n.length) s = `<span class="rn">${dex.dx.length > 1 ? esc(dex.dx[n[0]]) + ' ' : ''}#${pad3(n[1])}</span> <span class="nat">Nat. ${pad(p.id)}</span>`;
    else s = `<span class="rn hors" title="Absent du Pokédex régional — obtenable par transfert, échange, événement ou Méga-Gemme">Hors dex</span> <span class="nat">#${pad(p.id)}</span>`;
  } else s = `#${pad(p.id)}`;
  const tag = p.c || p.fn ? ` · ${esc(p.l || '')}` : p.lg ? ' · Légendaire' : p.my ? ' · Fabuleux' : isUB(p) ? ' · Ultra-Chimère' : '';
  return s + tag;
}
// Icons: Poké Ball (red = caught in at least one game, gold = completed) and HOME house (blue = transferred from at least one game, gold = from all compatible games)
const BALL_GOLD = BALL.replace('class="ball"', 'class="ball gold"').replace('#e53935', '#f2b705').replace(/fill="#fff"/g, 'fill="#fff6c9"');
const homeIcon = (gold, label) => `<span class="mk hm${gold ? ' gold' : ''}" role="img" aria-label="${label}" title="${label}"><svg class="hmi" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" stroke-width="2" stroke-linejoin="round"/></svg></span>`;
const HOME_T = 'Transféré vers HOME avec au moins une marque d’origine', HOME_C_T = 'Transféré avec toutes les marques d’origine Switch possibles (+ GO sauf fabuleux) : anciens jeux non comptés';
const goldBall = (lv, label) => `<span class="mk ok gold" role="img" aria-label="${label}" title="${label}">${BALL_GOLD}${lv ? `<small class="lvl">${lv}</small>` : ''}</span>`;
// v44: anciens jeux complets without jeux actuels = red ball + 🕹 badge (gold ball = current games only)
const oldBall = label => `<span class="mk ok gold" role="img" aria-label="${label}" title="${label}">${BALL}<small class="lvl">🕹</small></span>`;
const LVL_T = { sw: 'Complété jeux actuels : capturé dans tous les jeux Switch où il existe, et dans Pokémon GO s’il y est disponible', old: 'Complété dans les anciens jeux : capturé dans tous les jeux d’avant la Switch où il existe' };
// v27: legend as a list — one icon (same as on the cards / buttons) + one sentence per line.
const LG_INFO = '<span class="lgi-i" aria-hidden="true">i</span>';
const lgItem = (ic, html, cls) => `<li${cls ? ` class="${cls}"` : ''}><span class="lgi">${ic}</span><span>${html}</span></li>`;
const BASE_LEGEND = '<ul class="lgl">' + [
  lgItem(`<span class="mk ok">${BALL}</span>`, '<b>Capturé</b> dans au moins un jeu (Pokémon GO compris).'),
  lgItem(goldBall('', 'Poké Ball dorée'), '<b>Poké Ball dorée</b> : complété dans les jeux actuels — capturé dans tous les jeux Switch où il existe (un jeu et ses extensions comptent pour un) <b>et</b> dans Pokémon GO s’il y est disponible.'),
  lgItem(oldBall('Poké Ball 🕹'), '<b>Badge 🕹</b> : complété dans les anciens jeux — capturé dans tous les jeux d’avant la Switch où il existe. La Poké Ball reste rouge tant que les jeux actuels ne sont pas complets.'),
  lgItem(goldBall('🕹', 'Poké Ball dorée 🕹'), '<b>Poké Ball dorée 🕹</b> : complété dans les jeux actuels <b>et</b> les anciens jeux.'),
  lgItem('<span class="mk sh">✨</span>', '<b>Shiny</b> dans au moins un jeu.'),
  lgItem(LG_INFO, 'Pour marquer, choisissez un jeu (ou Pokémon GO) dans « Jeux ».'),
  lgItem('', 'Dans le menu Catégorie : 🔴 Poké Ball · 🟡 Poké Ball dorée (jeux actuels / Switch + GO) · 🟡🕹 anciens jeux · 🏠 HOME · 🟡🏠 HOME doré · ✨ shiny.', 'mute'),
].join('') + '</ul>';
const HOME_LEGEND = '<ul class="lgl">' + [
  lgItem(homeIcon(false, HOME_T), '<b>Transféré</b> vers HOME avec au moins une marque d’origine.'),
  lgItem(homeIcon(true, HOME_C_T), `<b>Maison dorée</b> : transféré avec <b>toutes</b> les marques Switch où il existe — ${ORIGINS.filter(o => !o.old).map(o => `${omIcon(o.id)} ${esc(o.n)}`).join(' · ')} (un jeu et ses extensions comptent pour une ; Pokémon GO compris, sauf pour les fabuleux autres que Meltan et Melmetal ; plus tard Rouge Feu / Vert Feuille Switch).`),
  lgItem(omIcon('kalos'), `<b>Anciens jeux</b> (${ORIGINS.filter(o => o.old).map(o => `${omIcon(o.id)} ${esc(o.n)}`).join(' · ')}) : boutons et marques conservés, mais ils ne comptent pas pour la dorure (fermeture de Pokémon Bank).`),
  lgItem(LG_INFO, 'Pour cocher : fiche du Pokémon → « Pokémon HOME » (une case par marque ; échanges HOME compris, sans « Capturé »), ou « Transféré » dans la fiche d’un jeu (implique « Capturé » dans ce jeu).'),
  lgItem('', 'Icônes des marques : Bulbagarden Archives (usage équitable). Menu Catégorie : 🏠 HOME · 🟡🏠 HOME doré.', 'mute'),
].join('') + '</ul>';
// ball shown on cards in the base view: red = caught somewhere, gold = Switch(+GO)-complete only, 🕹 badge = anciens jeux complets (v44: red+🕹 when only old games are complete, gold+🕹 when both)
function baseBall(p) {
  const b = baseStatus(p); if (!b.any) return '';
  if (!b.swDone && !b.oldDone) return `<span class="mk ok" aria-label="Capturé">${BALL}</span>`;
  if (!b.swDone) return oldBall(LVL_T.old); // v44: old games never gild the ball
  return goldBall(b.oldDone ? '🕹' : '', [LVL_T.sw, b.oldDone && LVL_T.old].filter(Boolean).join(' — '));
}
const SIZE_CLS = { 'Taille S': 'sz-s', 'Taille M': 'sz-m', 'Taille L': 'sz-l', 'Taille XL': 'sz-xl' };
const sizeClass = p => (p.id === 710 || p.id === 711) ? (SIZE_CLS[p.l] || 'sz-m') : '';
function cardHTML(p) {
  const key = ik(p);
  const hm = trackCtx() === 'home';
  const star = (FAVS.has(key) ? '<span class="star" aria-label="Favori">★</span>' : '') +
    (hm ? (isCaught(p) ? homeIcon(homeComplete(p, homeAvail(p)), homeComplete(p, homeAvail(p)) ? HOME_C_T : HOME_T) : '') : !trackCtx() ? baseBall(p) : isCaught(p) ? `<span class="mk ok" aria-label="Capturé">${BALL}</span>` : '') +
    (isShiny(p) ? `<span class="mk sh" aria-label="Shiny ${hm ? 'transféré' : 'capturé'}">✨</span>` : '') +
    (trackCtx() && trackCtx() !== 'home' && isTrans(p) ? homeIcon(false, HOME_T) : '');
  const tr = tradeOf(p, trackCtx()), trc = tr ? (tr.opt ? ' tradeo' : ' trade') : '';
  const trI = tr ? `<span class="trk" aria-label="${tr.opt ? 'Échange facultatif' : 'Échange requis'}" title="${esc(tr.r)}">⇄</span>` : '';
  return `<a class="card${trc}${p.c ? ' form' : ''}${sizeClass(p) ? ' ' + sizeClass(p) : ''}" href="#/p/${p.k}">${artImg(p, { w: 256 })}` +
    `<div class="info"><div class="num">${numHTML(p)}</div><div class="nm">${esc(state.forms ? fullN(p) : p.n)} ${trI}${star}</div></div>` +
    `<div class="badges">${p.t.map(badge).join('')}</div><span class="cadd" role="button" tabindex="0" data-add="${p.k}" aria-label="Ajouter ${esc(fullN(p))} à ma collection">＋</span></a>`;
}
// Catégorie filters about HOME transfers: per game (this game) or global (base / HOME view). Not offered for games that cannot send Pokémon to HOME.
const TRANS_CATS = ['trans', 'notrans', 'strans', 'hcomplete'];
function transCat(p, cat) {
  if (cat === 'strans') return HOME_S.has(mp(p).k); // v24: « Shiny dans HOME » mark (HOME sheet), any context
  const c = trackCtx();
  if (c && c !== 'home') {
    if (!homeKind(c) || (c === 'go' && goMy(mp(p)))) return false;
    const t = isTrans(p, c);
    return cat === 'trans' ? t : cat === 'notrans' ? !t : cat === 'strans' ? isSTrans(p, c) : homeComplete(p, homeAvail(p));
  }
  const q = mp(p), av = homeAvail(q); if (!av.length) return false;
  if (cat === 'hcomplete' && !av.some(isGoldMark)) return false;
  return cat === 'trans' ? HOME_C.has(q.k) : cat === 'notrans' ? !HOME_C.has(q.k) : cat === 'strans' ? HOME_S.has(q.k) : homeComplete(q, av);
}
// v25 Catégorie « Barons » block. Tous les jeux = Baron in Arceus OR Z-A OR HOME; Arceus / Z-A = that game; HOME = HOME Baron marks; greyed in other games.
// « manquants » = Alpha-capable forms only (HOME: only with the Hisui or Z-A mark ticked).
const BARON_CATS = ['baron', 'nobaron']; // v47: « Barons shiny » filters removed
function baronCat(p, cat) {
  if (p.bo || p.mb) return false;
  const c = trackCtx(), sh = cat === 'barons' || cat === 'nobarons', miss = cat.startsWith('no'), H = sh ? HOME_BS : HOME_B;
  const g = q => sh ? isBaronS(p, q) : isBaron(p, q);
  if (c === 'home') return miss ? homeBaronOn(p) && !H.has(p.k) : H.has(p.k);
  if (c) { if (!ALPHA_GAMES.has(c) || !alphaOk(p, c)) return false; return miss !== g(c); }
  const av = ['la', 'za'].filter(q => alphaOk(p, q)); if (!av.length) return false;
  const has = av.some(g) || H.has(p.k);
  return miss !== has;
}
function updateCatOptions() {
  const c = trackCtx(), game = c && c !== 'home', off = game && !homeKind(c);
  const lab = game ? { trans: '🏠 Transférés HOME (marque de ce jeu)', notrans: '🏠 Pas encore transférés HOME (marque de ce jeu)', hcomplete: '🟡🏠 Complets HOME (marques Switch + GO)' } : { trans: '🏠 Transférés HOME (au moins une marque)', notrans: '🏠 Pas encore transférés HOME (aucune marque)', hcomplete: '🟡🏠 Complets HOME (marques Switch + GO)' };
  for (const o of document.querySelectorAll('#cat option')) if (lab[o.value]) { o.textContent = lab[o.value]; o.disabled = !!off; }
  { const o = $('#cat option[value=strans]'); if (o) o.disabled = false; }
  if (off && TRANS_CATS.includes(state.cat) && state.cat !== 'strans') { state.cat = ''; $('#cat').value = ''; }
  const bOff = !!(game && !ALPHA_GAMES.has(c)); // Barons only in Légendes Arceus / Z-A (+ Tous les jeux, HOME)
  for (const v of BARON_CATS) { const o = $(`#cat option[value=${v}]`); if (o) o.disabled = bOff; }
  if (bOff && BARON_CATS.includes(state.cat)) { state.cat = ''; $('#cat').value = ''; }
  // v32: Méga-évolutions / Gigamax greyed in a game (dex) that has none of these forms
  const gm = GAME_BY[state.game], gi = gm ? GIDX[gm.id] : -1, dex = gm ? listDex() : null;
  // v40: Ultra-Chimères too (none before Soleil / Lune)
  { const o = $('#cat option[value=trade]'), has = !!(c && c !== 'home' && tradeIdx(c).t.size); if (o) o.disabled = !has; if (!has && state.cat === 'trade') { state.cat = ''; $('#cat').value = ''; } }
  { const o = $('#cat option[value=raid]'), off = !!(state.game && !RAID_GAME.has(state.game)) || RAIDS === false; if (o) o.disabled = off; if (off && state.cat === 'raid') { state.cat = ''; state.rstars = []; $('#cat').value = ''; } }
  for (const v of [...Object.keys(FORM_CATS), 'ub']) {
    const o = $(`#cat option[value=${v}]`); if (!o) continue;
    const isV = v === 'ub' ? isUB : p => formCat(p, v);
    const has = state.game === 'go' ? E.some(p => p.go && isV(p)) : !gm || !dex ? true : E.some(p => isV(p) && (dex.mega ? dex.keys.has(p.k) : inGame(p, gi) && dex.order.has(p.id)));
    o.disabled = !has;
    if (!has && state.cat === v) { state.cat = ''; $('#cat').value = ''; }
  }
}
function render() {
  updateCatOptions(); syncMenus();
  updateMethChips(); updateAdvNote();
  if ((state.mv || state.ab) && !LEARN && !LEARN_FAIL) loadLearn().then(() => render()).catch(() => render());
  if (state.loc && !LOC && !LOC_FAIL) loadLoc().then(() => render()).catch(() => render());
  const res = (((state.mv || state.ab) && !LEARN) || (state.loc && !LOC)) ? [] : filtered();
  const box = $('#results');
  box.className = state.view === 'grid' ? 'grid' : 'grid list';
  { const vb = $('#viewbtn'), g = state.view === 'grid'; if (vb.dataset.v !== state.view) { vb.innerHTML = g ? VIEW_LIST_IC : VIEW_GRID_IC; vb.dataset.v = state.view; vb.title = g ? 'Afficher en liste' : 'Afficher en grille'; vb.setAttribute('aria-label', vb.title); } }
  const loading = (GAME_BY[state.game] && !DEX[state.game]) || (state.cat === 'raid' && !RAID_F && RAIDS !== false) || ((state.mv || state.ab) && !LEARN && !LEARN_FAIL) || (state.loc && !LOC && !LOC_FAIL);
  const empty = LEARN_FAIL && (state.mv || state.ab) ? 'Index des capacités indisponible hors-ligne : ouvrez-le une fois avec une connexion, ou retéléchargez le pack hors-ligne.' : (LOC_FAIL && state.loc) ? 'Index des lieux indisponible hors-ligne : ouvrez-le une fois avec une connexion, ou retéléchargez le pack hors-ligne.' : 'Aucun Pokémon trouvé.';
  box.innerHTML = res.length ? res.map(cardHTML).join('') : `<p class="empty">${loading ? 'Chargement…' : empty}</p>`;
  const gm = GAME_BY[state.game];
  const ctx = trackCtx(); let prog;
  if (ctx) { // progress of the selected game: marks among the entries that belong to it
    const dx = DEX[ctx], gi = GIDX[ctx], vd = listDex();
    const ld = vd && vd.virtual ? vd : dx;
    const reg = ld && !ld.virtual ? listReps(ctx, ld) : null;
    const uni = vd && vd.mega ? E.filter(p => vd.keys.has(p.k) && !isCombat(p, ctx)) :
      E.filter(p => regShow(p, reg) && !isCombat(p, ctx) && (ctx === 'home' ? true : ctx === 'go' ? p.go : (ld && ld.order.has(p.id) && !(ld.nreq && ld.nreq.has(p.id)) && (!p.c || inGame(p, gi)) && (p.c || inGame(p, gi) || !replacedByRegional(p, ctx, gi)))));
    const cu = uni.filter(p => isCaught(p)).length, su = uni.filter(p => isShiny(p)).length;
    prog = ctx === 'home'
      ? `HOME : ${cu} / ${uni.length} 🏠 transférés · ${su} ✨ shiny · ${uni.filter(p => isCaught(p) && homeComplete(p, homeAvail(p))).length} 🟡🏠 complets${HOME_B.size ? ` · ${uni.filter(p => HOME_B.has(p.k)).length} Barons` : ''}`
      : `${trackName()} : ${cu} / ${uni.length} 🔴 capturés · ${su} ✨ shiny` + (ALPHA_GAMES.has(ctx) ? ` · ${uni.filter(p => isBaron(p, ctx)).length} Barons` : '') + (homeKind(ctx) ? ` · ${uni.filter(p => isTrans(p, ctx)).length} transférés vers HOME` : '');
  } else { // base view: derived from the per-game marks
    const uni = E.filter(p => (state.forms || !p.c) && !p.bo); let cu = 0, su = 0, sw = 0, old = 0, tr = 0, hc = 0;
    for (const p of uni) { const b = baseStatus(p); cu += b.any; su += b.shAny; sw += b.swDone; old += b.oldDone; tr += HOME_C.has(p.k); hc += homeComplete(p, homeAvail(p)); }
    prog = `${cu} / ${uni.length} 🔴 capturés · ${su} ✨ shiny · ${sw} 🟡 complétés jeux actuels · ${old} 🟡🕹 anciens jeux · ${tr} 🏠 transférés HOME · ${hc} 🟡🏠 complets HOME`;
  }
  // Forms view: tracked forms vs battle-only variants (shown but never counted) so the numbers add up
  const combat = state.forms ? res.filter(p => isCombat(p, ctx)).length : 0;
  const vdx = state.vdex && VDEX[state.vdex];
  const goX = ctx === 'go' && state.forms ? res.filter(p => !isCombat(p, ctx) && (goTemp(p) || p.c === 'gmax')).length : 0; // v28: GO Megas / Primals / Gigamax: form totals only, never gold completion
  const head = vdx && vdx.mega ? `${res.filter(p => !p.mb).length} Pokémon + ${res.filter(p => p.mb).length} Méga` : state.forms ? `${res.length - combat} formes${goX ? ` dont ${goX} Méga / Primo / Gigamax (hors dorure)` : ''}${combat ? ` (+ ${combat} formes de combat, non comptées)` : ''}` : `${res.length} Pokémon`;
  $('#count').textContent = `${head}${vdx ? ' · ' + vdx.s : gm ? ' · ' + gm.s : state.game === 'go' ? ' · GO' : ''} · ${prog}`;
  // v45: the legend lives in the ☰ menu (HOME legend in the HOME view, the base legend elsewhere)
  const lg = $('#legend'), lgW = ctx === 'home' ? 'home' : 'base'; if (lg.dataset.w !== lgW) { lg.dataset.w = lgW; lg.innerHTML = lgW === 'home' ? HOME_LEGEND : BASE_LEGEND; }
  document.querySelectorAll('#typechips .chip').forEach(c => c.setAttribute('aria-pressed', state.types.includes(c.dataset.t)));
  updateRaidChips();
  const active = state.q || state.types.length || state.gen || state.cat || state.sort !== 'id' || state.game || state.rstars.length || state.mv || state.ab || state.loc || (state.mvMeth && state.mvMeth.length);
  $('#reset').hidden = !active;
  requestAnimationFrame(updJump);
}

/* ---------------- shared data (loaded with the first detail page) ---------------- */
const SP = {};
let SHARED = null, GODATA = null, EVO_ADJ = null;
async function loadShared() {
  if (!SHARED) SHARED = Promise.all(['evo', 'moves', 'ref', 'tm', 'loc'].map(n => getJSON(`data/${n}.json`))).then(([evo, moves, ref, tm, loc]) => ({ evo, moves, ref, tm, loc })).catch(e => { SHARED = null; throw e; });
  return SHARED;
}
let SHINYD = null, DESC = null; // v31: data/shiny.json (shiny block, loaded with the sheet) · data/desc.json (popup texts, loaded on the first tap)
async function loadShiny() { if (!SHINYD) SHINYD = getJSON('data/shiny.json').catch(() => { SHINYD = null; return null; }); return SHINYD; }
async function loadDesc() { if (!DESC) DESC = getJSON('data/desc.json').catch(() => { DESC = null; return null; }); return DESC; }
let CRIES = null; // v29: data/cries.json { k: [latest, legacy] } ("l/6" → cries/latest/6.mp3, "o/6" → cries/legacy/6.mp3)
async function loadCries() { if (!CRIES) CRIES = getJSON('data/cries.json').catch(() => { CRIES = null; return {}; }); return CRIES; }
let CRY_CTX = null, CRY_SRC = null;
const cryUrl = f => `cries/${f[0] === 'o' ? 'legacy' : 'latest'}/${f.slice(2)}.mp3`;
// Web Audio: the context is created / resumed inside the tap (iPhone Safari unlock), the MP3 is fetched whole (service worker cache, offline after one play)
function playCry(f, btn) {
  const AC = window.AudioContext || window.webkitAudioContext;
  try { CRY_CTX ||= new AC(); if (CRY_CTX.state === 'suspended') CRY_CTX.resume(); } catch { CRY_CTX = null; }
  if (CRY_SRC) { try { CRY_SRC.stop(); } catch {} CRY_SRC = null; }
  document.querySelectorAll('.cry.on').forEach(b => b.classList.remove('on'));
  btn.classList.add('on'); const off = () => btn.classList.remove('on');
  const fail = () => { off(); toast(navigator.onLine === false ? 'Cri indisponible hors-ligne : écoutez-le une fois avec une connexion pour le garder.' : 'Impossible de lire ce cri.', 'err', 5000); };
  fetch(cryUrl(f)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(buf => {
    if (!CRY_CTX) { const au = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }))); au.onended = off; return au.play(); }
    return new Promise((ok, ko) => CRY_CTX.decodeAudioData(buf, ok, ko)).then(ab => {
      if (!btn.classList.contains('on')) return;
      const s = CRY_CTX.createBufferSource(); s.buffer = ab; s.connect(CRY_CTX.destination); s.onended = () => { if (CRY_SRC === s) CRY_SRC = null; off(); }; CRY_SRC = s; s.start();
    });
  }).catch(fail);
}
function cryBtns(p) {
  const c = CRIES && !(CRIES instanceof Promise) ? CRIES[p.k] : null; if (!c) return '';
  const [l, o] = c, same = l && o && l === o;
  return `<div class="cries">${l ? `<button class="cry" type="button" data-cry="${l}" aria-label="Écouter le cri" title="Écouter le cri (version actuelle)"><span aria-hidden="true">🔊</span> Cri</button>` : ''}${o && !same ? `<button class="cry" type="button" data-cry="${o}" aria-label="Écouter le cri d’origine" title="Cri d’origine (jeux Gén. I–V, avant la refonte des cris)"><span aria-hidden="true">🔊</span> Ancien</button>` : ''}</div>`;
}
async function loadGo() { if (!GODATA) GODATA = Promise.all([getJSON('data/go.json'), getJSON('data/pvp.json').catch(() => null), getJSON('data/pvp-moves.json').catch(() => null), getJSON('data/raid-moves.json').catch(() => null), getJSON('data/go-eggs.json').catch(() => null)]).then(([g, pv, pm, rm, eh]) => { g.pvp = pv; g.pvm = pm; g.rdm = rm; g.eh = eh; return g; }).catch(e => { GODATA = null; throw e; }); return GODATA; } // v32: + PvP ; v60.26: + historique des œufs GO
async function loadSp(id) { if (!SP[id]) SP[id] = getJSON(`data/sp/${id}.json`).catch(e => { delete SP[id]; throw e; }); return SP[id]; }

/* ---------------- detail ---------------- */
let detailTok = 0, DET = null, showShinyArt = false, showFemArt = false; // v44c: showFemArt = female image of a single-entry species (hero « ♀ » button)

function renderRaids() {
  const el = $('#raid-view'); if (!el) return;
  const hm = location.hash.match(/^#\/raids(?:\/([a-z]+))?/);
  let g = (hm && RAID_GAME.has(hm[1]) && hm[1]) || RV.g || raidGameOfList() || 'sw';
  RV.g = g;
  const head = `<div class="dtop"><div class="dnav"><a href="#/" aria-label="Retour à la liste">←</a><h1 class="rkh">Raids</h1><span class="sp"></span></div></div>`;
  if (RAIDS === false) { el.innerHTML = head + '<div class="rkwrap"><p class="note">Données de raids indisponibles hors-ligne. Téléchargez le pack de formes et de fiches, ou ouvrez cet écran une fois avec une connexion Internet.</p></div>'; document.title = 'Raids – Pokédex'; return; }
  if (!RAIDS) { el.innerHTML = head + '<div class="rkwrap"><p class="note">Chargement des raids…</p></div>'; document.title = 'Raids – Pokédex'; loadRaids().then(() => { if (/^#\/raids/.test(location.hash)) renderRaids(); }).catch(() => renderRaids()); return; }
  const stars = raidStarsFor(g);
  if (RV.s && !stars.includes(RV.s)) RV.s = '';
  const kind = (g === 'sv' || g === 'svmask' || g === 'svdisk') ? 'Téracristal' : 'Dynamax';
  const gi = RAIDS.g.indexOf(g), bitF = RV.s ? raidBit(RV.s) : 0;
  const tabs = RAIDS.g.map(id => `<button type="button" class="chip rchip" data-rg="${id}" aria-pressed="${id === g}" aria-label="${esc(RAID_LONG[id])}">${esc(RAID_SHORT[id])}</button>`).join('');
  const st = ['', ...stars].map(s => `<button type="button" class="chip rchip" data-rvs="${s}" aria-pressed="${RV.s === s}">${s === '' ? 'Toutes' : s === 'exp' ? 'Expédition' : s + '★'}</button>`).join('');
  const isEV = g === 'sv' || g === 'svmask' || g === 'svdisk';
  const showT7 = isEV && TERA7 && TERA7.raids && (!RV.s || RV.s === '7');
  const starOrder = RV.s === '7' ? [] : (RV.s ? [RV.s] : stars.filter(s => s !== '7'));
  const sections = [];
  for (const s of starOrder) {
    const bit = raidBit(s), locMap = new Map();
    for (const row of RAIDS.r) {
      if (row[1] !== gi || !(row[5] & bit)) continue;
      const [k, , zi, den, beam, , fl, xi] = row, z = RAIDS.z[zi];
      const title = den ? `${z} · ${den.includes(',') ? 'Antres' : 'Antre'} ${den} (faisceau ${beam === 'r' ? 'rouge' : 'mauve'})` : z;
      if (!locMap.has(title)) locMap.set(title, { title, evt: /événementiel/i.test(z), items: new Map() });
      const loc = locMap.get(title); if (/e/.test(fl)) loc.evt = true;
      const extra = RAIDS.x[xi] || '', prev = loc.items.get(k);
      if (!prev) loc.items.set(k, { fl, extra });
      else loc.items.set(k, { fl: prev.fl.includes('g') || /g/.test(fl) ? (prev.fl.includes('e') || /e/.test(fl) ? 'ge' : 'g') : (/e/.test(fl) || prev.fl.includes('e') ? 'e' : prev.fl), extra: raidMergeExtra(prev.extra, extra) });
    }
    const locs = [...locMap.values()].sort((a, b) => (a.evt - b.evt) || a.title.localeCompare(b.title, 'fr'));
    const uniq = new Set(); for (const l of locs) for (const k of l.items.keys()) uniq.add(k);
    sections.push({ s, locs, n: uniq.size, nLoc: locs.reduce((n, l) => n + l.items.size, 0) });
  }
  const rowHTML = (k, info) => {
    const p = BY_KEY[k], tags = [];
    if (/g/.test(info.fl)) tags.push('Gigamax');
    if (info.extra) tags.push(info.extra);
    return `<li><a class="rkrow" href="#/p/${p ? p.k : k}" data-raid="${esc(g)}">${p ? artImg(p, { w: 44 }) : '<span class="rkimg"></span>'}<span class="rkm"><b>${esc(p ? fullN(p) : k)}</b>${p ? `<span class="rkty">${p.t.map(badge).join('')}</span>` : ''}${tags.length ? `<small>${esc(tags.join(' · '))}</small>` : ''}</span></a></li>`;
  };
  let body = `<div class="rkwrap rvwrap"><div class="rvctl"><p class="note rvlbl">Raids ${esc(kind)} — ${esc(RAID_LONG[g])}</p><div class="chips rvgames" role="tablist" aria-label="Jeu">${tabs}</div><div class="chips rvstars" role="group" aria-label="Étoiles">${st}</div></div>`;
  const shown = sections.filter(sec => sec.n);
  if (!shown.length && !showT7) body += '<p class="empty">Aucun raid ne correspond à ce filtre.</p>';
  if (isEV || g === 'sw' || g === 'swisle' || g === 'swcrown') body += svRaidsBlockHTML(g);
  if (showT7) body += tera7ViewHTML(g);
  for (const sec of shown) {
    const label = sec.s === 'exp' ? 'Expédition Dynamax' : sec.s + '★';
    const open = RV.s || shown.length <= 2 ? ' open' : (sec.s === '5' || sec.s === '6' ? ' open' : '');
    body += `<details class="rvsec"${open}><summary>${esc(label)} <span class="mute">${sec.n} Pokémon</span></summary>`;
    for (const loc of sec.locs) {
      const locOpen = loc.items.size <= 6 && (RV.s || shown.length <= 1) ? ' open' : '';
      const items = [...loc.items.entries()].sort((a, b) => ((BY_KEY[a[0]] || {}).id || 0) - ((BY_KEY[b[0]] || {}).id || 0) || a[0].localeCompare(b[0], 'en', { numeric: true }));
      body += `<details class="rvloc${loc.evt ? ' evt' : ''}"${locOpen}><summary>${esc(loc.title)} <span class="mute">${loc.items.size}</span></summary><ul class="rklist">${items.map(([k, info]) => rowHTML(k, info)).join('')}</ul></details>`;
    }
    body += '</details>';
  }
  const notes = [];
  if (g === 'sw') notes.push('Étoiles possibles selon vos Badges (Terres Sauvages) : 0 → 1★ ; 1–2 → 1–2★ ; 3 → 1–3★ ; 4–5 → 2–3★ ; 6–7 → 3–4★ ; 8 → 3–5★. Faisceau rouge = raid commun, mauve = raid rare.');
  if (g === 'sv') notes.push('Étoiles possibles selon l’avancement de votre histoire (Paldea) : début → 1–2★ ; 3 Badges → 1–3★ ; 6 Badges → 1–4★ ; après le générique → 3–5★ ; après le premier Grand Tournoi de l’Académie → 3–5★. Les raids 6★ : un par jour, après ce tournoi et 10 raids 4★ réussis.');
  if (g === 'sv' || g === 'svmask' || g === 'svdisk') notes.push('Sauf indication, le type Téra est aléatoire. « Téra par défaut » = un type naturel du Pokémon.');
  if (g === 'swcrown') notes.push('L’Expédition Dynamax se lance depuis le Grand Antre Dynamax des Terres Enneigées de la Couronne.');
  notes.push('Les taux, les IV garantis et le détail de chaque antre figurent sur la fiche du Pokémon. Raids événementiels (en grisé) : depuis le 1er novembre 2022, ils pouvaient remplacer n’importe quel antre. Les raids 7★ d’Écarlate / Violet ont leur propre section : terminés en grisé, en cours ou à venir mis en avant.');
  notes.push((g === 'sv' || g === 'svmask' || g === 'svdisk')
    ? 'Listes : <a href="https://www.pokepedia.fr/Raid_Téracristal" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR), pages des cristaux de raid.'
    : 'Antres, lettres et taux : <a href="https://www.pokepedia.fr/Antre_de_Pok%C3%A9mon" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR), pages des antres et des zones.');
  body += `<p class="note">${notes.join(' ')}</p></div>`;
  el.innerHTML = head + body;
  document.title = 'Raids ' + RAID_LONG[g] + ' – Pokédex';
}
document.addEventListener('click', e => {
  const gb = e.target.closest('#raid-view [data-rg]');
  if (gb) { const id = gb.dataset.rg; RV.g = id; RV.s = ''; const h = '#/raids/' + id; if (location.hash !== h) location.hash = h; else renderRaids(); return; }
  const sb = e.target.closest('#raid-view [data-rvs]');
  if (sb) { RV.s = sb.dataset.rvs; renderRaids(); return; }
  const modeBtn = e.target.closest('[data-svrk-mode]');
  if (modeBtn) {
    const box = modeBtn.closest('.svrkbox');
    if (box) {
      box.dataset.svrkMode = modeBtn.dataset.svrkMode;
      if (box.closest('#raid-view')) RV.svMode = box.dataset.svrkMode;
      refreshSvRankBox(box);
    }
    return;
  }
  const teraBtn = e.target.closest('[data-svrk-tera]');
  if (teraBtn) {
    const box = teraBtn.closest('.svrkbox');
    if (box) {
      box.dataset.svrkTera = teraBtn.dataset.svrkTera;
      if (box.closest('#raid-view')) RV.svTera = box.dataset.svrkTera;
      refreshSvRankBox(box);
    }
    return;
  }
  const a = e.target.closest('#raid-view a[data-raid]');
  if (a) { sheetPref = a.dataset.raid; fromRaids = true; fromRank = false; raidScroll = window.scrollY; raidBack = location.hash; }
});
document.addEventListener('change', e => {
  const sel = e.target.closest('[data-svrk-boss]');
  if (sel) {
    if (svIsMaxId(sel.value)) RV.swBoss = sel.value; else RV.svBoss = sel.value;
    RV.svTera = svDefaultTera(sel.value);
    if (/^#\/raids/.test(location.hash)) renderRaids();
    return;
  }
  const leg = e.target.closest('[data-svrk-leg]');
  if (leg) {
    const box = leg.closest('.svrkbox');
    if (!box) return;
    box.dataset.svrkLeg = leg.checked ? '1' : '';
    if (box.closest('#raid-view')) RV.svLeg = leg.checked;
    refreshSvRankBox(box);
  }
});

function route() {
  const m = location.hash.match(/^#\/p\/(\d+(?:-[a-z0-9-]+)?)/);
  const lv = $('#list-view'), dv = $('#detail-view'), rv = $('#rank-view'), rav = $('#raid-view');
  if (/^#\/raids/.test(location.hash)) { if (!lv.hidden) listScroll = window.scrollY; detailTok++; lv.hidden = true; dv.hidden = true; if (rv) rv.hidden = true; if (rav) rav.hidden = false; const back = fromRaids, y = raidScroll; fromRaids = false; window.scrollTo(0, 0); renderRaids(); if (back) window.scrollTo(0, y); return; }
  if (rav) rav.hidden = true;
  if (/^#\/classements/.test(location.hash)) { if (!lv.hidden) listScroll = window.scrollY; detailTok++; lv.hidden = true; dv.hidden = true; rv.hidden = false; document.title = 'Classements – Pokédex'; const back = fromRank, y = rankScroll; fromRank = false; window.scrollTo(0, 0); renderRank().then(() => { if (back) window.scrollTo(0, y); }); return; }
  if (rv) rv.hidden = true;
  const rp = m && (BY_KEY[m[1]] || FEM_OF[m[1]]); // v44c: an old female link (#/p/3-female) opens the species sheet, female image
  if (rp) {
    if (!lv.hidden) listScroll = window.scrollY;
    lv.hidden = true; dv.hidden = false;
    showShinyArt = false; showFemArt = !BY_KEY[m[1]];
    openDetail(rp);
    window.scrollTo(0, 0);
  } else {
    detailTok++; sheetPref = null; fromRank = false; fromRaids = false;
    dv.hidden = true; lv.hidden = false;
    document.title = 'Pokédex';
    window.scrollTo(0, listScroll);
  }
}
async function openDetail(p) {
  const tok = ++detailTok;
  state.dgame = sheetPref || (state.game === 'go' || state.game === 'home' || GAME_BY[state.game] ? state.game : 'all'); // sheet game: its own choice, else the list filter
  document.title = `${fullN(p)} #${pad(p.id)} – Pokédex`;
  $('#detail-view').innerHTML = navHTML(p) + `<div class="detail"><div class="hero${sizeClass(p) ? ' ' + sizeClass(p) : ''}" style="--c1:${TYPE_COLORS[p.t[0]]};--c2:${TYPE_COLORS[p.t[1] || p.t[0]]}"><div class="num">#${pad(p.id)}${p.c === 'sex' || p.l === 'Mâle' ? ' · ' + esc(p.l) : ''}</div>${artImg(p, { w: 256, lazy: false, alt: fullN(p) })}<h1>${esc(p.n)}</h1>${namesHTML(p)}</div><p class="note" id="dload">Chargement de la fiche…</p></div>`;
  try {
    const [sp, shared, shiny] = await Promise.all([loadSp(p.id), loadShared(), loadShiny()]); CRIES = await loadCries();
    if (tok !== detailTok) return;
    DET = { p, sp, f: sp.f[p.k], shared, shiny }; spriteMode = 'home'; closePop(); // v35: every sheet opens on its own HOME image
    pickGame(state.dgame);
    if (state.dgame === 'go') { try { DET.go = await loadGo(); } catch { state.dgame = 'all'; } if (tok !== detailTok) return; }
    renderDetail();
  } catch (e) {
    if (tok !== detailTok) return;
    const el = $('#dload'); if (el) el.innerHTML = 'Fiche détaillée indisponible hors-ligne. Ouvrez-la une fois avec une connexion Internet, ou utilisez « Télécharger les formes et fiches » en bas de la liste.';
  }
}
function availGames(f) { return (f.av || []).slice().sort((a, b) => GIDX[a] - GIDX[b]); }
// Games where this species is « Hors dex » (obtainable by transfer / trade / event, absent from the regional dex) — default form only; marks only, completion unchanged
const horsGames = (p, sp) => (sp && sp.hx && p.k === String(p.id) ? sp.hx.filter(g => GAME_BY[g]).sort((a, b) => GIDX[a] - GIDX[b]) : []);
function pickGame(g) {
  const f = DET.f;
  const ok = g === 'all' || g === 'home' || (g === 'go' && goRel(f.go)) || (GAME_BY[g] && ((f.av || []).includes(g) || horsGames(DET.p, DET.sp).includes(g)));
  const sib = !ok && GAME_BY[g] ? availGames(f).find(x => saveOf(x) === saveOf(g)) : null; // same save (Z-A ↔ Méga-Dimension, extensions)
  state.dgame = ok ? g : sib || 'all';
}
function gameNames(ids) { return ids.map(g => g === 'go' ? 'Pokémon GO' : GAME_BY[g].s).join(', '); }
const omName = m => ORI[m] ? ORI[m].fr : m;
function homeRowsHTML(av, f, sh, k) {
  if (!av.length) return '<br>Aucune marque d’origine possible : ce Pokémon (ou cette forme) n’existe dans aucun jeu compatible avec HOME.';
  const row = m => `<li class="${f.includes(m) ? 'on' : ''}">${omIcon(m)} ${esc(omName(m))} — ${f.includes(m) ? `transféré${k && HOME_OG.has(m + ':' + k) ? ' <span class="mute">(depuis la fiche du jeu)</span>' : ''}` : 'pas transféré'}${sh.includes(m) ? ' · ✨ shiny' : ''}</li>`;
  const gold = av.filter(isGoldMark), old = av.filter(m => !isGoldMark(m)), done = gold.filter(m => f.includes(m)).length;
  return `<br><b class="hgrp">Compte pour la dorure</b> : ${gold.length ? `<b>${done} / ${gold.length}</b> marques${done === gold.length ? ` ${homeIcon(true, HOME_C_T)} complet` : ''}` : 'aucune (pas de dorure possible pour cette forme)'}` +
    (gold.length ? `<ul class="plain homerows">${gold.map(row).join('')}</ul>` : '') +
    (k && HOME_SH.has(k) ? '<div class="hshl"><span class="mk sh">✨</span> <b>Shiny dans HOME</b></div>' : '') +
    (k && HOME_B.has(k) ? `<div class="hshl">${BARON_IC} <b>Baron dans HOME</b></div>` : '') +
    (old.length ? `<b class="hgrp">Anciens jeux</b> <span class="mute">(marques conservées, ne comptent pas pour la dorure : fermeture de Pokémon Bank)</span><ul class="plain homerows old">${old.map(row).join('')}</ul>` : '');
}
function baseHTML(p0) {
  const p = mp(p0), f = DET && DET.p === p ? DET.f : null;
  const av = f && f.av ? f.av.slice().sort((a, b) => GIDX[a] - GIDX[b]) : gamesOf(p);
  const b = baseStatus(p, av), go = p.go;
  const shr = g => { const o = sharedWith(g, p); return o.length ? ` <span class="mute">· partagé avec ${esc(o.map(x => GAME_BY[x].s).join(', '))}</span>` : ''; };
  const row = g => `<li>${b.c.includes(g) ? BALL : BALL_OFF} ${esc(gameNames([g]))} — ${b.c.includes(g) ? 'capturé' : 'pas capturé'}${b.s.includes(g) ? ' · ✨ shiny' : ''}${shr(g)}</li>`;
  const sw = b.sw, old = b.old; // b.sw already includes Pokémon GO when the species is in GO
  const frac = (need, have) => { const gs = grpsOf(need); return `${gs.filter(G => grpHas(G, have)).length} / ${gs.length}`; };
  let h = `Suivi : <b>vue d’ensemble</b> (lecture seule : calculé d’après les marques de chaque jeu). Pour marquer, choisissez un jeu dans le sélecteur « Jeu » ci-dessous (ou dans la liste « Jeux »).<br>` +
    (b.any ? `${BALL} Capturé` : 'Pas encore capturé') + (b.shAny ? ' · ✨ shiny' : '') +
    (b.swDone ? ` · ${goldBall('', LVL_T.sw)} Jeux actuels complets` : '') + (b.oldDone ? ` · ${oldBall(LVL_T.old)} Anciens jeux complets` : '');
  if (b.legacyC || b.legacyS) h += `<br><span class="mute">Marque manuelle de l’ancienne version${b.legacyC ? ' (capturé)' : ''}${b.legacyS ? ' (shiny)' : ''}${b.c.length || b.s.length ? ' — remplacée par les marques par jeu' : ' — conservée tant qu’aucun jeu n’est marqué'} </span><button type="button" class="lg" title="Supprimer l’ancienne marque manuelle">Retirer</button>`;
  if (sw.length) h += `<details open><summary>Jeux actuels (Switch${go ? ' + GO' : ''}) — ${frac(sw, b.c)} <small class="mute">(un jeu et ses extensions comptent pour un ; GO compte dans ce palier)</small></summary><ul class="plain homerows">${sw.map(row).join('')}</ul></details>`;
  if (old.length) h += `<details><summary>Anciens jeux — ${frac(old, b.c)}</summary><ul class="plain homerows">${old.map(row).join('')}</ul></details>`;
  return h;
}
function trackHTML(p0) {
  const c = sheetCtx(), p = mp(p0, c), bo = p !== p0 ? p : null;
  const note = bo ? `<span class="bo">${p0.mb ? 'Méga-Évolution hors Légendes Z-A : variante de combat – suit la forme de base' : 'Variante de combat – suit la forme de base'}</span> (<a href="#/p/${bo.k}">${esc(bo.n)}</a>) : les marques se modifient sur la forme de base.<br>` : '';
  if (!c) return note + baseHTML(p0);
  if (c === 'home') {
    const f = HOME_C.get(p.k) || [], sh = HOME_S.get(p.k) || [], av = homeAvail(p);
    return note + `Suivi : <b>Pokémon HOME</b> — une marque d’origine par jeu (et ses extensions). Cochez la marque du Pokémon reçu, y compris par échange dans HOME : cela compte comme un transfert depuis ce jeu, sans le marquer « Capturé » dans le jeu. Même état que le bouton « Transféré » de la fiche du jeu.<br>` +
      `${homeIcon(false, HOME_T)} au moins une marque · ${homeIcon(true, HOME_C_T)} toutes les marques Switch possibles + GO (sauf fabuleux)` +
      homeRowsHTML(av, f, sh, p.k) + '<span class="mute credit">Icônes des marques d’origine : Bulbagarden Archives (usage équitable).</span>';
  }
  const hk = homeKind(c), sw = sharedWith(c, p);
  let h = note + `Captures et shiny suivis pour : <b>${esc(trackName(c))}</b>`;
  if (sw.length) h += ` <span class="mute shr">· partagé avec ${esc(sw.map(x => GAME_BY[x].s).join(', '))}</span>`;
  if (p0.mb && isZa(c)) {
    const bs = megaBases(p0), bc = bs.some(b => isCaught(b, c)); // v44d: Méga-Mistigrix = Mistigrix mâle ou femelle
    h += `<br><span class="mute">Z-A Méga : ${esc((megaStoneOf(p0)||{}).label || 'Méga-Gemme')} ${hasGem(p0, c) ? 'obtenue' : 'non obtenue'} · base ${bs.map(b => `<a href="#/p/${b.k}">${esc(fullN(b))}</a>`).join(' ou ')} ${bc ? 'capturée' : 'pas encore capturée'} → Méga ${isCaught(p0, c) ? 'capturée' : 'non capturée'}.</span>`;
  } else if (c !== 'go') {
    const gs = gemsFor(p0, c);
    if (gs.length) h += `<br><span class="mute gemline">Méga-Gemme${gs.length > 1 ? 's' : ''} : ${gs.map(m => `${esc(megaStoneOf(m).label)} ${hasGem(m, c) ? 'obtenue' : 'non obtenue'}`).join(' · ')}${isZa(c) ? ' (avec la forme de base capturée = Méga capturée en Z-A)' : ' (simple marque de possession dans ce jeu : les Méga y restent des formes de combat, sans effet sur la complétion)'}.</span>`;
  } else if (goTemp(p0) || p0.c === 'gmax') { // v28: GO Mega / Primal / Gigamax forms
    const b = goTemp(p0) ? goTempBase(p0) : BY_KEY[String(p0.id)], bl = b ? `<a href="#/p/${b.k}">${esc(b.n)}</a>` : 'la forme de base', gd = DET && DET.p === p0 && DET.f ? DET.f.go : null;
    if (goTemp(p0)) {
      const ms = energyMates(p0), en = ms.length ? `${p0.c === 'primal' ? 'Énergie Primo' : 'Méga-énergie' + (megaXYZ(p0) ? ' ' + megaXYZ(p0).toUpperCase() : '')} ${hasEnergy(p0) ? 'obtenue' : 'pas encore obtenue'}` : '';
      h += `<br><span class="gotemp">${p0.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} dans Pokémon GO : <b>Capturé</b> = enregistré au Pokédex GO (onglet Méga), c’est-à-dire ${p0.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} faite au moins une fois (une Méga capturée après un raid compte seulement comme « vue »). Cocher Capturé coche aussi ${bl} et l’énergie ; <b>Shiny</b> (${p0.c === 'primal' ? 'Primo' : 'Méga'} d’un Pokémon shiny) coche aussi ${bl} shiny.</span>` +
        `<br><span class="mute gemline">${en ? en + ' · ' : ''}Compte dans les totaux de formes GO, pas dans la dorure (jeux actuels, HOME). Pas de transfert : c’est une transformation temporaire, transférez la forme de base.</span>`;
    } else {
      h += `<br><span class="gotemp">Gigamax dans Pokémon GO : capturé en Combat Max (Dynamax) ; marques séparées de ${bl}. Shiny : ${!gd || !goShinyOk(gd) ? (gd && gd.shf ? `à partir du ${gd.shf.split('-').reverse().join('/')}` : 'pas encore disponible pour ce Gigamax') : 'disponible'}.</span>` +
        `<br><span class="mute gemline">Compte dans les totaux de formes GO, pas dans la dorure (jeux actuels, HOME). Un Gigamax de Pokémon GO ne peut pas être envoyé vers HOME.</span>`;
    }
    { const s = baseStatus(p0); h += `<br><span class="mute">Tous jeux confondus : ${s.any ? 'capturé' : 'pas encore capturé'}${s.shAny ? ' · shiny' : ''}.</span>`; }
    return h + '<br>Transfert vers HOME : impossible depuis Pokémon GO pour cette forme.';
  } else if (goMegas(p0).length) {
    const ms = energyMates(p0);
    h += `<br><span class="mute gemline">${ms.map(m => `${m.c === 'primal' ? 'Énergie Primo' : megaXYZ(m) ? `Méga-énergie ${megaXYZ(m).toUpperCase()}` : 'Méga-énergie'} de ${esc((BY_KEY[String(p0.id)] || p0).n)} : ${hasEnergy(m) ? 'obtenue' : 'pas encore obtenue'}`).join(' · ')} (${ms.length > 1 ? 'une marque par forme' : 'marque par espèce'}, sans effet sur la complétion ; cochée automatiquement quand vous marquez la ${ms.some(m => m.c === 'primal') ? 'Primo' : 'Méga'} capturée).</span>`;
  }
  if (c === 'go' && !goTemp(p0) && p0.c !== 'gmax') {
    const shd = shadowOf(p0);
    if (shd) {
      const on = SHADOW_C.has(p0.k), shOn = SHADOW_S.has(p0.k), pu = PURIFIED.has(p0.k);
      h += `<br><span class="mute">Obscur : ${on ? 'oui' : 'non'}${shOn ? ' · ✨ shiny' : ''} · Purifié : ${pu ? 'oui' : 'non'} <small>(sans effet sur la complétion)</small></span>`;
    }
    const cl = costumesOf(p0);
    if (cl.length) {
      const nC = cl.filter(x => COSTUME_C.has(x.id)).length, nS = cl.filter(x => COSTUME_S.has(x.id)).length;
      h += `<br><span class="mute">Costumes : ${nC} / ${cl.length} capturé${nC > 1 ? 's' : ''}${nS ? ` · ${nS} shiny` : ''} <small>(sans effet sur la complétion)</small></span>`;
    }
  }
  if (alphaOk(p, c)) h += `<br><span class="mute baronl">${BARON_IC} Baron : ${isBaron(p, c) ? 'oui' : 'non'} <small>(sans effet sur la complétion)</small></span>`;
  else if (ALPHA_GAMES.has(c) && !p0.mb && !bo) h += `<br><span class="mute baronl">Ne peut pas être Baron dans ce jeu${(BY_KEY[String(p.id)] || p).lg || (BY_KEY[String(p.id)] || p).my ? ' (légendaire / fabuleux)' : ''}.</span>`;
  { const b = baseStatus(p), avG = grpsOf([...gamesOf(p), ...(p.go ? ['go'] : [])]), n = avG.length, cN = grpsOf(b.c).filter(G => avG.includes(G)).length; h += `<br><span class="mute">Tous jeux confondus : capturé dans ${cN} jeu${cN > 1 ? 'x' : ''} sur ${n} (un jeu et ses extensions comptent pour un) · shiny dans ${grpsOf(b.s).length}.</span>`; }
  if (!hk) return h + (GBA_IDS.has(c) ? '<br><span class="gbanote">Jeu GBA : pas de transfert direct vers HOME (Pal Park → IVᵉ génération → Poké Transfert → Pokémon Bank). Un Pokémon venu par ce chemin se coche « Sans marque » sur la fiche Pokémon HOME (ancien jeu : ne compte pas pour la dorure).</span>' : '<br>Ce jeu ne peut pas envoyer directement de Pokémon vers HOME.');
  if (c === 'go' && goMy(p)) return h + '<br>Les Pokémon fabuleux (sauf Meltan et Melmetal) ne peuvent pas être transférés depuis Pokémon GO : GO n’est pas requis pour la complétion HOME de ce Pokémon.';
  const om = originOf(c);
  h += ` <span class="mute">(${HOME_KIND_FR[hk]})</span>`
  if (c === 'frlgsw') h += '<br><span class="mute">Version Switch (HOME 4.1.0, depuis le 7/10/2026) : transfert à sens unique vers HOME, rien ne peut y revenir. La version GBA reste un jeu séparé (anciens jeux).</span>';
  if (!bo) h += `<br>${omIcon(om)} ${isTrans(p, c) ? 'Transféré vers HOME' : 'Pas encore transféré vers HOME'} — ${esc(omName(om))}${isTrans(p, c) && !HOME_OG.has(om + ':' + p.k) ? ' <span class="mute">(coché depuis la fiche Pokémon HOME : n’implique pas « Capturé » ici)</span>' : ''}.`;
  return h;
}
function refreshTrack(p) {
  const el = $('#trackinfo'); if (el) el.innerHTML = trackHTML(p);
  const bar = $('#actbar'); if (!bar) return;
  const a = document.activeElement, sel = a && bar.contains(a) ? (a.dataset.mega ? `[data-mega="${a.dataset.mega}"]` : a.dataset.origin ? `[data-origin="${a.dataset.origin}"]` : a.dataset.energy ? `[data-energy="${a.dataset.energy}"]` : a.dataset.sal ? `[data-sal="${a.dataset.sal}"]` : '.' + [...a.classList].filter(x => x !== 'act')[0]) : null;
  bar.outerHTML = actbarHTML(p);
  const fb = $('#formesbox'); if (fb && DET && DET.p === p) { const h = formSwitcher(p, GAME_BY[state.dgame]); if (h) fb.outerHTML = h; } // v41: shortcut counter
  if (sel) { const b = $('#actbar ' + sel); if (b) b.focus(); }
  setBarH();
}
// Fixed action row, same order on every sheet: Capturé · Shiny · Transféré (HOME) · Méga-Gemme(s) / Méga-énergie (GO).
// Buttons that do not apply stay in place, greyed (disabled). The gem/energy slot exists only for forms that have a Mega.
// Mobile: the fixed bottom bar can wrap (HOME origin marks) → its height feeds the bottom padding of the sheet.
// v27: in-app message instead of alert() — polite live region, auto-hides, sits above the sheet's fixed bar on mobile.
let TOAST_T = 0;
function toast(msg, kind = 'ok', ms = 4500) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.className = 'toast ' + kind; t.innerHTML = `<span class="ti" aria-hidden="true">${kind === 'err' ? '!' : '✓'}</span><span class="tm">${esc(msg)}</span><button type="button" aria-label="Fermer le message">×</button>`;
  t.querySelector('button').onclick = () => { t.classList.remove('on'); };
  const b = $('#actbar'), fixed = b && b.getClientRects().length && getComputedStyle(b).position === 'fixed'; // offsetParent is null for fixed elements
  t.style.bottom = fixed ? `calc(${b.offsetHeight + 12}px + env(safe-area-inset-bottom))` : '';
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(TOAST_T); TOAST_T = setTimeout(() => t.classList.remove('on'), ms);
}
addEventListener('hashchange', () => { const t = $('#toast'); if (t) { clearTimeout(TOAST_T); t.classList.remove('on'); } }); // a message never lingers over another screen's buttons
function setBarH() { requestAnimationFrame(() => { const b = $('#actbar'), v = $('#detail-view'); if (b && v) v.style.setProperty('--barh', b.offsetHeight + 'px'); updPos(); }); }
// v25 Baron buttons (official Alpha icon, self-hosted: img/alpha/CREDITS.txt). Baron shiny = icon + ✨ badge; checked = same yellow as Shiny.
const BARON_IC = '<span class="bi" aria-hidden="true"><img src="img/alpha/baron.png" alt="" width="22" height="22"></span>';
const BARONS_IC = '<span class="bi" aria-hidden="true"><img src="img/alpha/baron.png" alt="" width="22" height="22"><span class="bsp"></span></span>'; // ✨ badge drawn in CSS (keeps menu / button text clean)
function baronBtns(on, son, dis, nm, offT) {
  const t1 = dis ? offT : `Baron (Pokémon Alpha)${nm ? ' – ' + nm : ''} : implique « Capturé »`; // v47: « Baron shiny » button removed (son unused)
  return `<button class="act baron" type="button"${dis ? ' disabled' : ''} aria-pressed="${!dis && on}" aria-label="Baron${nm ? ' – ' + esc(nm) : ''}" title="${esc(t1)}">${BARON_IC}<span class="t">Baron</span></button>`;
}
function homeBarHTML(p) {
  const q = mp(p, 'home'), av = homeAvail(q), f = HOME_C.get(q.k) || [], dis = !!p.bo, gav = av.filter(isGoldMark), done = gav.filter(m => f.includes(m)).length;
  const extra = f.filter(m => ORI[m] && !av.includes(m)); // ticked from a « hors dex » game sheet: shown so it can be unticked (no effect on completion)
  const btns = [...av, ...extra].sort((a, b) => ORI[a].i - ORI[b].i).map(m => `<button class="act ori${isGoldMark(m) ? '' : ' old'}" type="button" data-origin="${m}"${dis ? ' disabled' : ''} aria-pressed="${f.includes(m)}" aria-label="Transféré – ${esc(omName(m))}" title="${esc(omName(m))}${isGoldMark(m) ? ' (compte pour la dorure)' : ' (ancien jeu : ne compte pas pour la dorure)'} : ${dis ? 'variante de combat, suit la forme de base' : 'transféré vers HOME avec cette marque d’origine (ou reçu par échange dans HOME) — sans marquer « Capturé » dans le jeu'}">${omIcon(m)}<span class="t">${esc(ORI[m].s || ORI[m].n)}</span></button>`).join('');
  const ctx = `<b>Pokémon HOME</b> · ${!av.length ? 'aucune marque possible' : gav.length ? `dorure ${done} / ${gav.length}${done === gav.length ? ' ' + homeIcon(true, HOME_C_T) : ''}${av.length > gav.length ? ` · <span class="oldl">anciens jeux en pointillés</span>` : ''}` : 'anciens jeux seulement (pas de dorure)'}`;
  const shOn = !dis && f.length > 0, shP = HOME_SH.has(q.k);
  const shb = av.length || extra.length ? `<button class="act hsh" type="button"${shOn ? '' : ' disabled'} aria-pressed="${shOn && shP}" aria-label="Shiny dans HOME" title="${shOn ? 'Shiny dans HOME (ce Pokémon / cette forme)' : 'Cochez d’abord au moins une marque d’origine (transfert ou échange)'}"><span class="ic" aria-hidden="true">✨</span><span class="t">Shiny</span></button>` : '';
  const bOn = !dis && homeBaronOn(q), hb = !dis && alphaHomeGames(q).length ? baronBtns(HOME_B.has(q.k), HOME_BS.has(q.k), !bOn, 'HOME', `Cochez d’abord la marque ${alphaHomeGames(q).map(c => omName(ALPHA_MARK[c])).join(' ou ')} (seuls les Pokémon venus de Légendes Arceus / Z-A peuvent être Barons)`) : '';
  const gbs = dis ? '' : gmaxBtnsOf(q).map(g => { // v47: « Gigamax » at the end, linked with the HOME mark of the Gigamax sheet (as on the game / GO sheets)
    const sv = isSal(g) ? (q.k === SAL_BASE.G ? 'G' : 'A') : '', lb = sv ? `Gigamax ${sv === 'G' ? 'Grave' : 'Aigüe'}` : 'Gigamax', gm = gmaxHomeMark(g), pr = sv ? salHomeOn(sv) : HOME_R.has(g.k), on = !!gm || pr;
    const ti = on ? `${lb} dans Pokémon HOME (même marque que la fiche ${g.n}${q.id === 869 ? ', une seule fiche pour toutes les formes' : ''}${sv ? ` ; marque HOME « ${lb} », distincte de l’autre forme` : ''})${gm ? ` — cocher ajoute la marque ${omName(gm)} au Gigamax et à cette forme` : ''}` : 'Aucun jeu compatible avec HOME ne contient ce Gigamax';
    return `<button class="act hgmx gem gmx" type="button" data-hgmax="${g.k}"${sv ? ` data-hsal="${sv}"` : ''}${on ? '' : ' disabled'} aria-pressed="${pr}" aria-label="${lb} – Pokémon HOME" title="${esc(ti)}">${GMAX_IC}<span class="t">${lb}</span></button>`; }).join('');
  const sal = isSal(q) && !dis ? ['A', 'G'].map(v => { // v47: Salarsen Gigamax HOME sheet = two HOME marks (« Gigamax Aigüe » / « Gigamax Grave ») + one HOME shiny each
    const n = v === 'G' ? 'Grave' : 'Aigüe', gm = gmaxHomeMark(q), pr = salHomeOn(v), on = !!gm || pr, sp = pr && HOME_SH.has(salKey(v));
    return `<button class="act hsalg gem gmx" type="button" data-hsal="${v}"${on ? '' : ' disabled'} aria-pressed="${pr}" aria-label="Gigamax ${n} – Pokémon HOME" title="${esc(`Salarsen Gigamax Forme ${n} dans Pokémon HOME (lié au bouton « Gigamax ${n} » de la fiche HOME de Salarsen Forme ${n})${gm ? ` — cocher ajoute la marque ${omName(gm)} et coche aussi Salarsen Forme ${n}` : ''}`)}">${GMAX_IC}<span class="t">Gigamax ${n}</span></button>` +
      `<button class="act hsh hsalsh" type="button" data-hsal="${v}"${pr ? '' : ' disabled'} aria-pressed="${sp}" aria-label="Shiny Gigamax ${n} – Pokémon HOME" title="${pr ? `Shiny dans HOME (Gigamax ${n})` : `Cochez d’abord « Gigamax ${n} »`}"><span class="ic" aria-hidden="true">✨</span><span class="t">Shiny ${n}</span></button>`; }).join('') : '';
  return `<div class="actbar homebar" id="actbar" role="toolbar" aria-label="Transferts Pokémon HOME par marque d’origine"><div class="actctx">${ctx}</div><div class="acts oris">${sal ? sal : btns ? btns + shb + hb + gbs : '<span class="mute">Aucun jeu compatible avec HOME ne contient cette forme.</span>'}</div></div>`;
}
function actbarHTML(p) {
  const c = sheetCtx(), q = mp(p, c), nm = c ? trackName(c) : '';
  if (c === 'home') return homeBarHTML(p);
  const catchDis = !c || c === 'home' || boC(p, c) || (!!p.mb && c !== 'go'); // Megas: Capturé/Shiny derived (Z-A: base + gemme; elsewhere battle-only); GO (v28): markable
  const gT = c === 'go' && goTemp(p), gG = c === 'go' && p.c === 'gmax', gd = (gT || gG) && DET && DET.p === p && DET.f ? DET.f.go : null;
  const shDis = catchDis || (gG && !goShinyOk(gd)), shNo = gG && !goShinyOk(gd) ? (gd && gd.shf ? `Gigamax shiny pas encore sorti dans GO (à partir du ${gd.shf.split('-').reverse().join('/')})` : 'Pas de Gigamax shiny dans Pokémon GO pour l’instant') : '';
  const tb = gT ? goTempBase(p) : null, eL = gT ? (p.c === 'primal' ? 'Énergie Primo' : 'Méga-énergie' + (megaXYZ(p) ? ' ' + megaXYZ(p).toUpperCase() : '')) : '';
  const hk = c && c !== 'home' ? homeKind(c) : null;
  const trOn = !!(hk && !p.bo && !megaBo(p, c) && !(c === 'go' && (goMy(p) || gT || gG))); // same guard as toggleTransfer
  const sw = c && GAME_BY[c] ? sharedWith(c, q) : [];
  const trT = !c ? 'Choisissez un jeu pour marquer un transfert' : !hk ? (GBA_IDS.has(c) ? 'Jeu GBA : pas de transfert direct vers HOME (Pal Park → IVᵉ gén. → Bank : « Sans marque » sur la fiche Pokémon HOME)' : 'Ce jeu ne peut pas envoyer de Pokémon vers HOME') : (c === 'go' && goMy(p)) ? 'Fabuleux : pas de transfert depuis GO' : gG ? 'Gigamax de Pokémon GO : ne peut pas être envoyé vers HOME' : gT ? `${p.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} temporaire : transférez la forme de base` : !trOn ? 'Variante de combat : suit la forme de base' :
    `Transféré vers HOME depuis ${nm}${sw.length ? ' (et ' + sw.map(x => GAME_BY[x].s).join(', ') + ')' : ''}${p.mb ? ' (Méga : manuel, ou auto si gemme + transfert de la base)' : ''}`;
  let slot = '';
  if (c === 'go') slot = gT ? '' : energyMates(p).map(m => energyBtnHTML(m)).join(''); // one Méga-énergie per Mega when the species has X / Y
  else {
    const gs = gemSlot(p, c);
    slot = gs.map(x => { const xyz = (x.m.k.match(/mega-(x|y|z)$/) || [])[1]; return gemBtnHTML(x.m, c, x.on, gs.length > 1 ? (xyz ? 'Gemme ' + xyz.toUpperCase() : megaStoneOf(x.m).label) : isZa(c) ? 'Gemme' : 'Méga-Gemme'); }).join(''); // Z-A: short labels (room for the Baron buttons)
  }
  const gx = isGmx(p), mg = !!p.mb && c !== 'go'; // v37b: Gigamax sheet → « Gigamax » first; Mega sheet → Méga-Gemme first (no Capturé)
  const sv = isSal(gmaxBtnsOf(p)[0]) ? (p.k === SAL_BASE.G ? 'G' : 'A') : '';
  const gbs = gmaxBtnsOf(p).map(g => { const on = gmaxInGame(g, c), pr = on && (sv ? salOn(sv, c) : isCaught(g, c)); return `<button class="act gem gmx" type="button" data-gmax="${g.k}"${sv ? ` data-sal="${sv}"` : ''}${on ? '' : ' disabled'} aria-pressed="${pr}" aria-label="Gigamax${nm ? ' – ' + esc(nm) : ''}" title="${on ? esc(`Gigamax obtenu dans ${nm} (coche ${sv ? `« Gigamax ${sv === 'G' ? 'Grave' : 'Aigüe'} » sur la fiche ${g.n}` : g.n}${p.id === 869 ? ', une seule fiche pour toutes les formes' : ''}) — coche aussi cette forme`) : 'À marquer dans un jeu où ce Gigamax existe (Épée / Bouclier, Pokémon GO)'}">${GMAX_IC}<span class="t">Gigamax</span></button>`; }).join('');
  const dmx = c === 'go' && !gT && !gG && !p.bo && !!p.dmx && TODAY >= p.dmx, dmb = dmx ? `<button class="act gem dmx" type="button" data-dmax="${p.k}" aria-pressed="${DYNAMAX.has(p.k)}" aria-label="Dynamax – Pokémon GO" title="Dynamax obtenu dans Pokémon GO (utilisable en Combats Max) — coche aussi ${esc(p.n)} capturé ; sans effet sur la complétion">${DMAX_IC}<span class="t">Dynamax</span></button>` : '';
  let first = '';
  if (mg) { first = slot; slot = ''; }
  const salBtns = isSal(p) && c && c !== 'home' ? ['A', 'G'].map(v => { const n = v === 'G' ? 'Grave' : 'Aigüe', dis = catchDis || !gmaxInGame(p, c); return `<button class="act salg gem gmx" type="button" data-sal="${v}"${dis ? ' disabled' : ''} aria-pressed="${!dis && salOn(v, c)}" aria-label="Gigamax ${n}${nm ? ' – ' + esc(nm) : ''}" title="${esc(`Salarsen Gigamax Forme ${n} obtenu${nm ? ' – ' + nm : ''} (coche aussi Salarsen Forme ${n} ; lié au bouton Gigamax de sa fiche). Capturé = Aigüe ou Grave`)}">${GMAX_IC}<span class="t">Gigamax ${n}</span></button>`; }).join('') : ''; // v44
  const al = alphaOk(q, c) && !p.bo, bb = al ? baronBtns(isBaron(q, c), isBaronS(q, c), false, nm, '') : ''; // v25: Légendes Arceus / Z-A, Alpha-capable forms only
  const nB = (mg ? 2 : 3) + (salBtns ? 1 : 0) + (al ? 2 : 0) + ((first + slot + dmb + gbs).match(/class="act /g) || []).length;
  const ctx = !c ? 'Vue d’ensemble — choisissez un jeu (ou Pokémon HOME) pour marquer' : `Suivi : <b>${esc(nm)}</b>${sw.length ? ` <span class="shr">+ ${esc(sw.map(x => GAME_BY[x].s).join(', '))}</span>` : ''}`;
  return `<div class="actbar" id="actbar" role="toolbar" aria-label="Suivi${nm ? ' – ' + esc(nm) : ''}"><div class="actctx">${ctx}</div><div class="acts${nB > 6 ? ' wrap2' : ''}">
    ${mg ? first : isSal(p) && c && c !== 'home' ? salBtns : `<button class="act cg${gx ? ' gem gmx' : ''}" type="button" ${catchDis ? 'disabled' : ''} aria-pressed="${gT ? goMegaOn(p) : isCaught(p, c)}" aria-label="${gT ? eL : 'Capturé'}${nm ? ' – ' + esc(nm) : ''}" title="${gT ? esc(`Capturé = enregistré au Pokédex GO (${p.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} faite au moins une fois) — coche aussi ${tb ? tb.n : 'la forme de base'} et la ${eL}`) : gG ? 'Gigamax capturé en Combat Max – Pokémon GO (coche aussi sa forme de base)' : gx ? `Gigamax obtenu${nm ? ' – ' + esc(nm) : ''} (coche aussi sa forme de base ; lié au bouton Gigamax de sa fiche)` : p.mb ? (isZa(c) ? 'Capturé en Z-A = forme de base capturée + Méga-Gemme' : 'Méga : forme de combat, suit la forme de base') : ('Capturé' + (nm ? ' – ' + esc(nm) : ''))}">${gx ? GMAX_IC : gT ? `<img class="gemimg" src="${energyImg(p)}" alt="" width="28" height="28" decoding="async">` : isCaught(p, c) ? BALL : BALL_OFF}<span class="t">${gx ? 'Gigamax' : gT ? eL : 'Capturé'}</span></button>`}
    <button class="act sh" type="button" ${shDis ? 'disabled' : ''} aria-pressed="${!shDis && isShiny(p, c)}" aria-label="Shiny capturé${nm ? ' – ' + esc(nm) : ''}" title="${shNo ? esc(shNo) : gT ? esc(`Shiny = ${p.n} shiny enregistré (${p.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} d’un Pokémon shiny) — coche aussi ${tb ? tb.n : 'la forme de base'} shiny et la ${eL}`) : p.mb ? (isZa(c) ? 'Shiny en Z-A = forme de base shiny + Méga-Gemme' : 'Méga : forme de combat, suit la forme de base') : ('Shiny capturé' + (nm ? ' – ' + esc(nm) : ''))}"><span class="ic" aria-hidden="true">✨</span><span class="t">Shiny</span></button>
    ${bb}<button class="act tr" type="button" ${trOn ? '' : 'disabled'} aria-pressed="${trOn && (isSal(q) ? salTransOn(c) : isTrans(q, c))}" aria-label="Transféré vers HOME${nm ? ' – ' + esc(nm) : ''}" title="${esc(trT)}${hk ? ' — ' + esc(omName(originOf(c))) : ''}">${hk ? omIcon(originOf(c)) : homeBall}<span class="t">${isZa(c) ? 'Transf.' : 'Transféré'}</span></button>
    ${slot}${dmb}${gbs}</div></div>`;
}
// Sticky header: back, previous / next, favourite only.
// v30: sheet game menu = same order / separators as the list « Jeux » menu (extra lists above their game's latest expansion), regional dex number on each game.
// Values: game ids; « Hors dex » lists of games with expansions and the Méga-Dex keep their list value (svhors, swhors, zamega) and open their game (changeGame).
const menuNum = (sp, g) => { const n = sp.gm && sp.gm[g]; if (!n) return ''; const a = []; for (let i = 1; i < n.length; i += 2) a.push('#' + pad3(n[i])); return a.length > 2 ? a[0] + ' …' : a.join(' · '); };
function sheetGameOpts(p, sp, games, goOk, mode) {
  const hors = horsGames(p, sp).filter(g => !games.includes(g)), mega = megaDex().keys.has(p.k);
  const items = [['all', 'Vue d’ensemble (infos générales)', ''], ['home', 'Pokémon HOME (transferts)', '']];
  if (goOk) items.push(['go', 'Pokémon GO', '']);
  for (const g of GAMES) {
    for (const [k, v] of Object.entries(VDEX)) if ((v.before || v.game) === g.id) {
      if (v.mega && mega) items.push([k, v.n, '']); // Méga-Dex: no numbers of its own (national order), same marks as Z-A
      else if (v.file && hors.includes(v.game)) items.push([k, v.n.replace(/\s*[–—-]\s*Hors dex$/i, ''), 'Hors dex']);
    }
    if (games.includes(g.id)) items.push([g.id, g.n, menuNum(sp, g.id)]);
    else if (hors.includes(g.id) && !Object.values(VDEX).some(v => v.file && v.game === g.id)) items.push([g.id, g.n, 'Hors dex']);
  }
  const has = v => items.some(x => x[0] === v), selV = has(mode) ? mode : (Object.keys(VDEX).find(k => VDEX[k].file && VDEX[k].game === mode && has(k)) || 'all');
  return items.map(([v, l, n]) => `<option value="${v}"${n ? ` data-n="${esc(n)}"` : ''}${v === selV ? ' selected' : ''}>${esc(l)}</option>`).join('');
}
function navHTML(p, extra = '') {
  const key = ik(p);
  let prev = '', next = '';
  if (GAME_BY[state.game] && DEX[state.game]) { // follow the filtered list when a game is selected
    const seen = new Set(), list = filtered().filter(x => !seen.has(x.id) && seen.add(x.id)); const i = list.findIndex(x => x.id === p.id); // one entry per species (regional form in its region’s dex)
    if (i > 0) prev = `#/p/${list[i - 1].k}`; if (i >= 0 && i < list.length - 1) next = `#/p/${list[i + 1].k}`;
  } else { prev = p.id > 1 ? `#/p/${p.id - 1}` : ''; next = p.id < 1025 ? `#/p/${p.id + 1}` : ''; }
  return `<div class="dtop"><div class="dnav">${fromRank ? '<a href="#/classements" aria-label="Retour aux classements">←</a>' : fromRaids ? `<a href="${esc(raidBack || '#/raids')}" aria-label="Retour aux raids">←</a>` : '<a href="#/" aria-label="Retour à la liste">←</a>'}<a class="${prev ? '' : 'disabled'}" href="${prev || '#'}" aria-label="Précédent">‹</a><a class="${next ? '' : 'disabled'}" href="${next || '#'}" aria-label="Suivant">›</a><span class="sp"></span><button class="cadd2" type="button" data-add="${p.k}" aria-label="Ajouter à ma collection" title="Ajouter à ma collection">＋</button><button class="fav" type="button" aria-pressed="${FAVS.has(key)}" aria-label="Favori">${FAVS.has(key) ? '★' : '☆'}</button></div>${extra}${actbarHTML(p)}</div>`;
}
const chartFor = gen => DATA.charts[gen <= 1 ? 1 : gen <= 5 ? 2 : 6];
function effGroups(types, mode, chart, mm = null) {
  const g = {};
  if (mode === 'go') {
    for (const [atk, row] of Object.entries(chart)) {
      const st = types.reduce((sum, d) => sum + (row[d] === 2 ? 1 : row[d] === 0.5 ? -1 : row[d] === 0 ? -2 : 0), 0);
      if (st) (g[st] ||= []).push(atk);
    }
    return [[2, 'Très faible', '×2,56', 'w'], [1, 'Faible', '×1,6', 'w'], [-1, 'Résiste', '×0,625', 'r'], [-2, 'Résiste fortement', '×0,39', 'r'], [-3, 'Résiste énormément', '×0,24', 'r']]
      .map(([k, l, m, c]) => ({ label: l, mult: m, cls: c, types: g[k] || [] })).filter(x => x.types.length);
  }
  // v60.21: any multiplier (talents : ×3 / ×1,5 avec Filtre, ×1,25 / ×2,5 avec Peau Sèche, ×2 avec Boule de Poils…), strongest weakness first
  const mults = mm || typeMults(types, chart);
  for (const [t, v] of Object.entries(mults)) if (v !== 1) (g[v] ||= []).push(t);
  return Object.keys(g).map(Number).sort((a, b) => b - a)
    .map(v => ({ label: v >= 3 ? 'Très faible' : v >= 2 ? 'Faible' : v > 1 ? 'Légèrement faible' : v >= 0.5 ? 'Résiste' : v > 0 ? 'Résiste fortement' : 'Immunisé', mult: multTxt(v), cls: v > 1 ? 'w' : 'r', types: g[v] }));
}
const multTxt = v => '×' + ({ 0.5: '½', 0.25: '¼', 0.125: '⅛' }[v] || dec(v));
function effHTML(types, mode, chart, mm = null, mark = null) {
  mark ||= new Set();
  const groups = effGroups(types, mode, chart, mm);
  // v60.40 : un type devenu ×1 (Balle Fer, vents mystérieux…) doit rester visible, avec la même marque * que les autres changements
  if (mode !== 'go' && mark.size) {
    const mults = mm || typeMults(types, chart);
    const neu = [...mark].filter(t => (mults[t] ?? 1) === 1);
    if (neu.length) {
      const g = { label: 'Neutre', mult: '×1', cls: 'n', types: neu };
      const i = groups.findIndex(x => x.cls !== 'w');
      if (i < 0) groups.push(g); else groups.splice(i, 0, g);
    }
  }
  const body = groups.map(x => `<div class="eff ${x.cls}"><div class="hd">${x.label} <small>${x.mult}</small></div><div class="badges">` +
    x.types.map(t => `<a class="badge${mark.has(t) ? ' abx' : ''}" href="#" data-type="${t}" style="background:${TYPE_COLORS[t]}">${esc(TYPE_FR[t])}${mark.has(t) ? '<sup aria-hidden="true">*</sup>' : ''}</a>`).join('') + '</div></div>').join('');
  return body || '<p class="note">Aucune faiblesse ni résistance.</p>';
}
// v31 → v60.21: talents qui changent les faiblesses dans les jeux principaux (Poképédia / Bulbapedia, effets recoupés avec le simulateur Showdown).
// g = première génération où l’effet existe · t = multiplicateur par type attaquant · se = attaques super efficaces × se · wg = Garde Mystik ·
// ds = Souffle Delta (faiblesses du type Vol annulées) · ts = Téra-Carapace (PV au maximum) · c = condition affichée. Bloc pur, relu par build/audit.mjs.
// ABEFF-START
const NO_ABIL = { lgpe: 'Pokémon : Let’s Go, Pikachu et Let’s Go, Évoli', la: 'Légendes Pokémon : Arceus', za: 'Légendes Pokémon : Z-A', zadlc: 'Légendes Pokémon : Z-A' };
const ABIL_EFF = {
  26: { g: 3, t: { ground: 0 }, c: 'sauf sous Gravité ou après Anti-Air, Racines ou Balle Fer' }, // Lévitation
  297: { g: 9, t: { ground: 0 }, c: 'l’attaque le soigne' }, // Absorbe-Terre
  11: { g: 3, t: { water: 0 }, c: 'l’attaque le soigne' }, // Absorbe-Eau
  114: { g: 5, t: { water: 0 }, c: 'en génération IV, il attirait seulement les attaques Eau en combat double' }, // Lavabo
  87: { g: 4, t: { water: 0, fire: 1.25 }, c: 'l’Eau le soigne ; il perd aussi des PV au soleil' }, // Peau Sèche
  10: { g: 3, t: { electric: 0 }, c: 'l’attaque le soigne' }, // Absorbe-Volt
  78: { g: 4, t: { electric: 0 }, c: 'sa Vitesse augmente' }, // Motorisé
  31: { g: 5, t: { electric: 0 }, c: 'avant la génération V, il attirait seulement les attaques Électrik' }, // Paratonnerre
  18: { g: 3, t: { fire: 0 }, c: 'ses attaques Feu sont ensuite renforcées' }, // Torche
  273: { g: 9, t: { fire: 0 }, c: 'sa Défense augmente beaucoup' }, // Bien Cuit
  157: { g: 5, t: { grass: 0 }, c: 'son Attaque augmente' }, // Herbivore
  47: { g: 3, t: { fire: 0.5, ice: 0.5 } }, // Isograisse
  85: { g: 4, t: { fire: 0.5 } }, // Ignifugé
  199: { g: 7, t: { fire: 0.5 } }, // Aquabulle
  272: { g: 9, t: { ghost: 0.5 } }, // Sel Purificateur
  218: { g: 7, t: { fire: 2 }, c: 'les attaques directes (au contact) sont en plus divisées par 2' }, // Boule de Poils
  111: { g: 4, se: 0.75 }, 116: { g: 4, se: 0.75 }, 232: { g: 7, se: 0.75 }, // Filtre, Solide Roc, Prisme-Armure
  25: { g: 3, wg: 1, c: 'les dégâts indirects (poison, brûlure, météo, Picots…) le touchent quand même' }, // Garde Mystik
  189: { g: 6, t: { fire: 0 }, c: 'pluie battante tant qu’il est au combat : les attaques Feu échouent' }, // Mer Primaire
  190: { g: 6, t: { water: 0 }, c: 'soleil intense tant qu’il est au combat : les attaques Eau échouent' }, // Terre Finale
  191: { g: 6, ds: 1, c: 'vents mystérieux tant qu’il est au combat : le type Vol n’a plus de faiblesse' }, // Souffle Delta
  305: { g: 9, ts: 1, c: 'seulement quand ses PV sont au maximum' } // Téra-Carapace
};
// ignorés par un attaquant doté de Brise Moule, Turbo Brasier ou Téra-Voltage (pas Prisme-Armure, ni la météo de Mer Primaire / Terre Finale / Souffle Delta)
const AB_BREAK = new Set([26, 297, 11, 114, 87, 10, 78, 31, 18, 273, 157, 47, 85, 199, 272, 218, 111, 116, 25, 305]);
const r4 = v => Math.round(v * 1e4) / 1e4;
function typeMults(types, chart) { const m = {}; for (const [atk, row] of Object.entries(chart)) m[atk] = r4(types.reduce((x, d) => x * (row[d] ?? 1), 1)); return m; }
function abMults(types, chart, id) { // multipliers of every attacking type for a Pokémon of these types with this ability
  const e = ABIL_EFF[id], base = typeMults(types, chart), out = {};
  for (const [atk, b] of Object.entries(base)) {
    let m = b;
    if (e.ds && types.includes('flying') && chart[atk]?.flying === 2) m /= 2;
    if (e.t && atk in e.t) m *= e.t[atk];
    if (e.se && b > 1) m *= e.se;
    if (e.wg && b <= 1) m = 0;
    if (e.ts && m >= 1) m = 0.5;
    out[atk] = r4(m);
  }
  return out;
}
// ABEFF-END
// FIELDEFF-START
// v60.40 : conditions de combat qui changent l’efficacité ou la défense de type (météo de terrain, terrains, objets, Gravité, Téra).
// Tables de types et talents (ABEFF / v60.21) inchangés, seulement composés. Bloc pur, relu par build/audit.mjs.
const FIELD_NO_GAME = { lgpe: 1, la: 1, za: 1, zadlc: 1 };
const FIELD_BERRIES = {
  'berry-normal': { t: 'normal', n: 'Baie Zalis', g: 4, all: 1 },
  'berry-fire': { t: 'fire', n: 'Baie Chocco', g: 4 },
  'berry-water': { t: 'water', n: 'Baie Pocpoc', g: 4 },
  'berry-electric': { t: 'electric', n: 'Baie Parma', g: 4 },
  'berry-grass': { t: 'grass', n: 'Baie Ratam', g: 4 },
  'berry-ice': { t: 'ice', n: 'Baie Nanone', g: 4 },
  'berry-fighting': { t: 'fighting', n: 'Baie Pomroz', g: 4 },
  'berry-poison': { t: 'poison', n: 'Baie Kébia', g: 4 },
  'berry-ground': { t: 'ground', n: 'Baie Jouca', g: 4 },
  'berry-flying': { t: 'flying', n: 'Baie Cobaba', g: 4 },
  'berry-psychic': { t: 'psychic', n: 'Baie Yapap', g: 4 },
  'berry-bug': { t: 'bug', n: 'Baie Panga', g: 4 },
  'berry-rock': { t: 'rock', n: 'Baie Charti', g: 4 },
  'berry-ghost': { t: 'ghost', n: 'Baie Sédra', g: 4 },
  'berry-dragon': { t: 'dragon', n: 'Baie Fraigo', g: 4 },
  'berry-dark': { t: 'dark', n: 'Baie Lampou', g: 4 },
  'berry-steel': { t: 'steel', n: 'Baie Babiri', g: 4 },
  'berry-fairy': { t: 'fairy', n: 'Baie Roséli', g: 6 }
};
const FIELD_TYPES = ['normal','fighting','flying','poison','ground','rock','bug','ghost','steel','fire','water','grass','electric','psychic','ice','dragon','dark','fairy'];
function defTypesOf(types, tera) { return (tera && tera !== 'stellar') ? [tera] : types.slice(); }
function isGroundedField(defTypes, opt, abId) {
  if (opt.grav || opt.it === 'iron') return true;
  if (defTypes.includes('flying')) return false;
  if (String(abId) === '26') return false;
  if (opt.it === 'balloon') return false;
  return true;
}
function fieldTypeMults(defTypes, chart, opt, gen) {
  const grav = !!opt.grav, ring = opt.it === 'ring', iron = opt.it === 'iron';
  const ironGen4 = iron && gen < 5, ironGen5 = iron && gen >= 5;
  const m = {};
  for (const [atk, row] of Object.entries(chart)) {
    let v = 1;
    for (const d of defTypes) {
      let x = row[d] ?? 1;
      if ((grav || ironGen4 || ring) && atk === 'ground' && d === 'flying' && x === 0) x = 1;
      if (ring && x === 0) x = 1;
      v *= x;
    }
    if (ironGen5 && defTypes.includes('flying') && atk === 'ground' && v === 0 && !grav && !ring) v = 1;
    m[atk] = r4(v);
  }
  return m;
}
function fieldMults(types, chart, gen, opt, abId) {
  const defTypes = defTypesOf(types, opt.tera);
  const grounded = isGroundedField(defTypes, opt, abId);
  let mm = fieldTypeMults(defTypes, chart, opt, gen);
  const e = abId != null && abId !== '' && ABIL_EFF[abId] && ABIL_EFF[abId].g <= gen ? ABIL_EFF[abId] : null;
  if (e && !(String(abId) === '26' && grounded)) {
    const out = {};
    for (const [atk, b] of Object.entries(mm)) {
      let m = b;
      if (e.ds && defTypes.includes('flying') && chart[atk]?.flying === 2) m /= 2;
      if (e.t && atk in e.t) m *= e.t[atk];
      if (e.se && b > 1) m *= e.se;
      if (e.wg && b <= 1) m = 0;
      if (e.ts && m >= 1) m = 0.5;
      out[atk] = r4(m);
    }
    mm = out;
  }
  if (opt.it === 'balloon' && !opt.grav) mm.ground = 0;
  if (opt.wx === 'sun') mm.water = 0;
  if (opt.wx === 'rain') mm.fire = 0;
  if (opt.wx === 'winds' && defTypes.includes('flying')) {
    for (const atk of Object.keys(mm)) if (chart[atk]?.flying === 2) mm[atk] = r4(mm[atk] / 2);
  }
  if (opt.tr === 'misty' && grounded && 'dragon' in mm) mm.dragon = r4(mm.dragon * 0.5);
  const berry = FIELD_BERRIES[opt.it];
  if (berry && berry.g <= gen) {
    const cur = mm[berry.t];
    if (berry.all || cur > 1) mm[berry.t] = r4(cur * 0.5);
  }
  return mm;
}
function fieldNotes(types, gen, opt, abId) {
  const defTypes = defTypesOf(types, opt.tera);
  const grounded = isGroundedField(defTypes, opt, abId);
  const notes = [];
  if (opt.tera === 'stellar') notes.push('Le type Téra Stellaire conserve, en défense, les types d’origine de votre Pokémon.');
  else if (opt.tera) notes.push('Téracristal : en défense, votre Pokémon n’a plus que le type ' + (TYPE_FR[opt.tera] || opt.tera) + '.');
  if (opt.wx === 'rain') notes.push('En pluie battante, les capacités offensives de type Feu échouent.');
  if (opt.wx === 'sun') notes.push('En soleil intense, les capacités offensives de type Eau échouent.');
  if (opt.wx === 'winds') notes.push('Par vents mystérieux, les faiblesses du type Vol de votre Pokémon passent à ×1 ; l’autre type continue de s’appliquer.');
  if (opt.wx === 'sand') notes.push('La tempête de sable ne change pas les faiblesses : depuis la génération IV, la Déf. Spé. des types Roche est multipliée par 1,5.');
  if (opt.wx === 'snow') notes.push('La neige ne change pas les faiblesses : depuis la génération IX, la Défense des types Glace est multipliée par 1,5 (la grêle des générations précédentes n’a pas cet effet).');
  if (opt.tr === 'electric') notes.push('Le Champ Électrifié ne change pas les faiblesses. Il renforce les capacités Électrik des Pokémon au sol (×1,5 en Gén. VI–VII, ×1,3 depuis la Gén. VIII) et empêche le sommeil.');
  if (opt.tr === 'psychic') notes.push('Le Champ Psychique ne change pas les faiblesses. Il renforce les capacités Psy des Pokémon au sol (×1,5 en Gén. VI–VII, ×1,3 depuis la Gén. VIII) et empêche les capacités prioritaires de les viser.');
  if (opt.tr === 'grassy') notes.push('Le Champ Herbu ne change pas le tableau des types. Séisme, Piétisol et Ampleur voient leur puissance divisée par 2 contre un Pokémon au sol.');
  if (opt.tr === 'misty') notes.push(grounded
    ? 'Le Champ Brumeux divise par 2 les dégâts des capacités Dragon reçues par votre Pokémon (il est au sol).'
    : 'Le Champ Brumeux divise par 2 les dégâts Dragon, mais seulement si votre Pokémon est au sol. Ici, il ne l’est pas (type Vol, Lévitation ou Ballon, sans Gravité ni Balle Fer).');
  if (opt.it === 'balloon') notes.push(opt.grav
    ? 'Sous Gravité, le Ballon n’immunise plus contre le type Sol (il n’éclate pas pour autant).'
    : 'Le Ballon immunise votre Pokémon contre le type Sol, jusqu’au premier coup reçu.');
  if (opt.it === 'iron') notes.push(opt.grav
    ? 'La Balle Fer et Gravité sont tous les deux actifs : Gravité s’applique (l’autre type compte pour Sol).'
    : gen < 5
      ? 'Avec la Balle Fer, en génération IV, l’immunité Sol du type Vol est levée et l’autre type compte encore (Électhor : Sol ×2).'
      : 'Avec la Balle Fer, depuis la génération V, une attaque Sol inflige ×1 à un type Vol, quel que soit son autre type (sauf si Gravité ou le Point de Mire s’y ajoute).');
  if (opt.it === 'ring') notes.push('Le Point de Mire annule les immunités dues aux types de votre Pokémon (Sol touche le type Vol, Normal et Combat touchent le type Spectre, etc.).');
  const berry = FIELD_BERRIES[opt.it];
  if (berry) notes.push(berry.all
    ? 'La Baie Zalis divise par 2 les dégâts d’une capacité Normal, une seule fois (même si elle n’est pas super efficace).'
    : berry.n + ' divise par 2 les dégâts d’une capacité ' + (TYPE_FR[berry.t] || berry.t) + ' super efficace, une seule fois.');
  if (opt.grav) notes.push('Sous Gravité, le type Vol et Lévitation ne protègent plus contre le type Sol ; l’autre type compte.');
  return notes;
}
function clampEffOpt(gen, gm) {
  const o = { wx: EFF_OPT.wx, tr: EFF_OPT.tr, it: EFF_OPT.it, tera: EFF_OPT.tera, grav: !!EFF_OPT.grav };
  if (gm && FIELD_NO_GAME[gm.id]) return { wx: '', tr: '', it: '', tera: '', grav: false };
  if (gen < 6) { if (o.wx === 'sun' || o.wx === 'rain' || o.wx === 'winds') o.wx = ''; o.tr = ''; }
  if (gen < 2 && o.wx === 'sand') o.wx = '';
  if (gen < 9 && o.wx === 'snow') o.wx = '';
  if (gen < 9) o.tera = '';
  if (gen < 4) { o.grav = false; if (o.it === 'iron') o.it = ''; }
  if (gen < 5 && (o.it === 'balloon' || o.it === 'ring')) o.it = '';
  const berry = FIELD_BERRIES[o.it]; if (berry && berry.g > gen) o.it = '';
  return o;
}
function fieldHasEffect(opt) { return !!(opt.wx || opt.tr || opt.it || opt.tera || opt.grav); }
// FIELDEFF-END

const EFF_OPT = { wx: '', tr: '', it: '', tera: '', grav: false };
let EFF_CTX = null;
function selOpt(v, cur, label) { return `<option value="${v}"${cur === v ? ' selected' : ''}>${label}</option>`; }
function fieldControlsHTML(gen, gm) {
  if (gm && FIELD_NO_GAME[gm.id]) {
    return `<p class="note" id="efffieldnote">Ce jeu n’a pas ici de météo, de terrain, d’objet de combat, de Gravité ni de Téracristal (Let’s Go, Légendes Arceus, Z-A ou un système à part). Le tableau reste celui des types${gm && NO_ABIL[gm.id] ? ', sans talents' : ''}.</p>`;
  }
  const o = clampEffOpt(gen, gm);
  const wx = [selOpt('', o.wx, 'Aucune')];
  if (gen >= 2) wx.push(selOpt('sand', o.wx, 'Tempête de sable'));
  if (gen >= 6) { wx.push(selOpt('rain', o.wx, 'Pluie battante'), selOpt('sun', o.wx, 'Soleil intense'), selOpt('winds', o.wx, 'Vents mystérieux')); }
  if (gen >= 9) wx.push(selOpt('snow', o.wx, 'Neige'));
  const tr = [selOpt('', o.tr, 'Aucun')];
  if (gen >= 6) tr.push(selOpt('electric', o.tr, 'Champ Électrifié'), selOpt('psychic', o.tr, 'Champ Psychique'), selOpt('grassy', o.tr, 'Champ Herbu'), selOpt('misty', o.tr, 'Champ Brumeux'));
  const it = [selOpt('', o.it, 'Aucun')];
  if (gen >= 5) it.push(selOpt('balloon', o.it, 'Ballon'));
  if (gen >= 4) it.push(selOpt('iron', o.it, 'Balle Fer'));
  if (gen >= 5) it.push(selOpt('ring', o.it, 'Point de Mire'));
  const berries = Object.entries(FIELD_BERRIES).filter(([, b]) => b.g <= gen);
  if (berries.length) it.push('<optgroup label="Baies anti-type">' + berries.map(([id, b]) => selOpt(id, o.it, b.n)).join('') + '</optgroup>');
  let tera = '';
  if (gen >= 9) {
    tera = `<label>Téra <select id="efftera" aria-label="Type Téra défensif">${selOpt('', o.tera, 'Aucun')}${FIELD_TYPES.map(t => selOpt(t, o.tera, TYPE_FR[t])).join('')}${selOpt('stellar', o.tera, 'Stellaire')}</select></label>`;
  }
  const grav = gen >= 4 ? `<label class="effgrav"><input type="checkbox" id="effgrav"${o.grav ? ' checked' : ''}> Gravité</label>` : '';
  return `<div class="efffield" id="efffield">
    <p class="effhint">Vous pouvez ajouter les conditions de combat qui changent vraiment les faiblesses de votre Pokémon.</p>
    <div class="efffgrid">
      <label>Météo <select id="effwx" aria-label="Météo">${wx.join('')}</select></label>
      <label>Terrain <select id="efftr" aria-label="Terrain"${gen < 6 ? ' disabled' : ''}>${tr.join('')}</select></label>
      <label>Objet <select id="effit" aria-label="Objet tenu">${it.join('')}</select></label>
      ${tera}
    </div>
    ${grav}
    <div id="efffieldnote" class="note" hidden></div>
  </div>`;
}
function readEffForm() {
  const wx = $('#effwx'), tr = $('#efftr'), it = $('#effit'), te = $('#efftera'), gr = $('#effgrav');
  if (wx) EFF_OPT.wx = wx.value;
  if (tr) EFF_OPT.tr = tr.value;
  if (it) EFF_OPT.it = it.value;
  if (te) EFF_OPT.tera = te.value;
  if (gr) EFF_OPT.grav = !!gr.checked;
}
function currentAbId(box) {
  const b = box && box.querySelector('.abseg [data-abv][aria-pressed="true"]');
  if (b && b.dataset.abv !== '0') return b.dataset.abv;
  return (EFF_CTX && EFF_CTX.abE && EFF_CTX.abE.one) || null;
}
function refreshEff() {
  if (!EFF_CTX) return;
  const box = $('#effbox') || ($('#eff') && $('#eff').closest('section'));
  const { types, chart, gen, gm, abE } = EFF_CTX;
  const opt = clampEffOpt(gen, gm);
  const abId = currentAbId(box);
  const useAb = abId && !(abE && abE.panes && String(abId) && box && box.querySelector('.abseg [data-abv="0"][aria-pressed="true"]'));
  const id = useAb ? abId : (abE && abE.one && !abE.panes ? abE.one : null);
  const mm = fieldMults(types, chart, gen, opt, id);
  const defT = defTypesOf(types, opt.tera);
  const bare = typeMults(defT, chart);
  const mark = new Set(Object.keys(mm).filter(t => mm[t] !== bare[t]));
  const eff = $('#eff'); if (eff) eff.innerHTML = effHTML(defT, 'main', chart, mm, mark);
  const note = $('#efffieldnote');
  if (note && !FIELD_NO_GAME[gm && gm.id]) {
    const lines = fieldNotes(types, gen, opt, id);
    note.hidden = !lines.length;
    note.innerHTML = lines.map(t => `<p>${t}</p>`).join('');
  }
}


const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
// v60.21: one table per talent. A single talent (or the same twice) is applied directly; otherwise « Types seuls » (types changed by a talent marked *) + a button per talent.
function abilityEff(f, gm, ref, types, chart) {
  const gen = gm ? gm.g : 9, all = abilityList(f, gm, ref), on = id => ABIL_EFF[id] && ABIL_EFF[id].g <= gen;
  const nm = id => esc((ref.ab[id] || [])[0] || '?'), ids = [...new Set(all.map(a => a[0]))];
  const hid = id => all.some(a => a[0] === id && a[1]) && !all.some(a => a[0] === id && !a[1]);
  const base = typeMults(types, chart);
  const diff = id => { if (!on(id)) return []; const m = abMults(types, chart, id); return Object.keys(m).filter(t => m[t] !== base[t]).map(t => [t, base[t], m[t]]); };
  const rel = ids.filter(id => diff(id).length);
  const what = id => { const e = ABIL_EFF[id], d = diff(id);
    const ch = e.wg ? `seules les attaques super efficaces le touchent, les ${d.length} autres types passent à ×0`
      : e.ts ? `toute attaque qui n’est pas déjà « pas très efficace » passe à ×½ (${d.length} types)`
      : d.map(([t, a, b]) => `<b>${esc(TYPE_FR[t])}</b> ${multTxt(a)} → ${multTxt(b)}${b === 0 ? ' (immunisé)' : ''}`).join(', ');
    return ch + (e.c ? ` ; ${e.c}` : '') + '.'; };
  // overview (no game): talents of an older generation that changed the table (Ectoplasma : Lévitation jusqu’à la génération VI)
  const past = [];
  if (!gm) for (const [g2, l] of f.pa || []) for (const [id] of l) if (!ids.includes(id) && ABIL_EFF[id] && ABIL_EFF[id].g <= g2 && !past.some(x => x[0] === id)) past.push([id, g2]);
  const pastP = past.map(([id, g2]) => `<p class="abpast">Jusqu’à la génération ${ROMAN[g2]}, ce Pokémon avait le talent <b>${nm(id)}</b> : choisissez un jeu de cette époque pour en tenir compte.</p>`).join('');
  if (!rel.length) return pastP ? { one: null, mark: new Set(), mm: null, html: `<div class="abnote">${pastP}</div>` } : null;
  const brk = gen >= 4 && rel.some(id => AB_BREAK.has(id)) ? `<p class="abbrk">Un adversaire doté de Brise Moule, Turbo Brasier ou Téra-Voltage ignore ${rel.length > 1 ? 'ces talents' : 'ce talent'}${rel.some(id => !AB_BREAK.has(id)) ? ' (sauf Prisme-Armure, Mer Primaire, Terre Finale et Souffle Delta)' : ''}.</p>` : '';
  const scope = gm ? '' : '<p class="abpast">Talents actuels ; choisissez un jeu pour ceux de son époque.</p>';
  if (ids.length === 1) { // its only talent: already in the table
    const id = ids[0];
    return { one: id, mark: new Set(diff(id).map(x => x[0])), mm: abMults(types, chart, id),
      html: `<div class="abnote"><p><b>* ${nm(id)}</b> (son seul talent, déjà pris en compte ci-dessus) : ${what(id)}</p>${brk}${pastP}${scope}</div>` };
  }
  const mark = new Set(rel.flatMap(id => diff(id).map(x => x[0])));
  const other = ids.filter(id => !rel.includes(id) && !on(id)), moot = ids.filter(id => !rel.includes(id) && on(id)); // moot: Paratonnerre on a Ground type…
  const btn = (v, label, pressed) => `<button type="button" data-abv="${v}" aria-pressed="${pressed}">${label}</button>`;
  const seg = `<div class="abseg" role="group" aria-label="Tableau selon le talent">${btn(0, 'Types seuls', true)}${ids.map(id => btn(id, nm(id) + (hid(id) ? ' <small>caché</small>' : ''), false)).join('')}</div>`;
  const panes = ids.map(id => ({ id, mm: rel.includes(id) ? abMults(types, chart, id) : null, mark: new Set(diff(id).map(x => x[0])) }));
  const notes = rel.map(id => `<p><b>${nm(id)}</b>${hid(id) ? ' (talent caché)' : ''} : ${what(id)}</p>`).join('') +
    moot.map(id => `<p><b>${nm(id)}</b>${hid(id) ? ' (talent caché)' : ''} : sans effet sur ce Pokémon, ${ABIL_EFF[id].t && Object.values(ABIL_EFF[id].t).every(m => m === 0) ? 'ses types l’immunisent déjà' : 'ses types donnent déjà le même résultat'}.</p>`).join('') +
    (other.length ? `<p>${other.map(nm).join(', ')} : ${other.length > 1 ? 'ces talents ne changent' : 'ce talent ne change'} pas le tableau.</p>` : '');
  return { one: null, mark, mm: null, seg, panes,
    html: `<div class="abnote"><p class="abhd">Touchez le talent de votre Pokémon, au-dessus du tableau, pour voir ses faiblesses avec ce talent. « Types seuls » n’en tient pas compte : les types marqués * changent selon le talent.</p>${notes}${brk}${pastP}${scope}</div>` };
}
function effBlockHTML(types, chart, abE, gm, gen) { // the table(s) of « Faiblesses & résistances » for the main games
  EFF_CTX = { types, chart, gen: gen || 9, gm, abE };
  const field = fieldControlsHTML(gen || 9, gm);
  const table = `<div id="eff">${effHTML(types, 'main', chart)}</div>`;
  if (!abE) return field + table;
  if (!abE.panes) return field + `<div id="eff">${effHTML(types, 'main', chart, abE.mm, abE.mark)}</div>${abE.html}`;
  return field + `${abE.seg}<div id="eff">${effHTML(types, 'main', chart, null, abE.mark)}</div>${abE.html}`;
}
// v60.21: talent buttons of the weakness table (not remembered: each Pokémon has its own talents)
document.addEventListener('click', e => { const b = e.target.closest('.abseg [data-abv]'); if (!b) return; const box = b.closest('section');
  box.querySelectorAll('.abseg [data-abv]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  refreshEff(); });
document.addEventListener('change', e => { if (!e.target.closest('#efffield')) return; readEffForm(); refreshEff(); });
function statColor(v) { return v < 50 ? '#e5534b' : v < 80 ? '#e0a02f' : v < 110 ? '#9bc53d' : v < 150 ? '#3fbf7f' : '#35b7d6'; }
const pickGen = (list, gen, cur) => { const e = (list || []).find(x => x[0] >= gen); return e ? e[1] : cur; };
function statsHTML(arr, gen1, max = 255) {
  const idx = gen1 ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
  const lab = gen1 ? ['PV', 'Attaque', 'Défense', 'Spécial', 'Vitesse'] : STAT_LABELS;
  const tot = idx.reduce((a, i) => a + arr[i], 0);
  return idx.map((i, j) => `<div class="stat"><span class="lb">${lab[j]}</span><span class="v">${arr[i]}</span><div class="bar"><i style="width:${Math.min(100, arr[i] / max * 100)}%;background:${statColor(arr[i])}"></i></div></div>`).join('') +
    `<div class="stat total"><span class="lb">Total</span><span class="v">${tot}</span><div class="bar"><i style="width:${Math.min(100, tot / (gen1 ? 600 : 720) * 100)}%;background:var(--accent)"></i></div></div>`;
}
function formLabel(q) { return q.l || (q.c ? q.n : 'Commun'); }
// v57: Couafarel trims — where/how each trim is obtained (GO: verified Leek Duck + Bulbapedia; main games: Poképédia)
const TRIM_MAIN = { xy: 'Au Fringant Pokémon (Avenue Floréal, Illumis) ; la coupe s’efface après quelques jours ou au PC.', oras: 'Fan Club Pokémon de Poivressel ; la coupe s’efface après quelques jours ou au PC.', sm: 'salon de Malié (Ula-Ula), 500 ₽ ; la coupe s’efface après quelques jours ou au PC.', usum: 'salons de Malié (Ula-Ula) ou d’Ekaeka (Mele-Mele), 500 ₽ ; la coupe s’efface après quelques jours ou au PC.', za: 'Onraz (Jaunemont, 6e arr.), 500 ₽ ; Cœur, Étoile, Diamant dès le début, les autres via les missions 047, 062 et 087.' };
TRIM_MAIN.zadlc = TRIM_MAIN.za;
const trimMode = gm => state.dgame === 'go' ? 'go' : TRIM_MAIN[gm?.id] ? gm.id : '';
function trimHTML(p, gm) {
  if (p.id !== 676) return '';
  const m = trimMode(gm);
  if (m === 'go') return ''; // GO: zones and cost are in « Disponibilité » (go.rgf / rg / fco / fch)
  if (m) return `<p class="note trimhow">✂️ Toiletteur : ${esc(TRIM_MAIN[m])}</p>`;
  return '<p class="note trimhow">✂️ Coupes : toiletteur dans X / Y, Rubis Oméga / Saphir Alpha, Soleil / Lune, Ultra-Soleil / Ultra-Lune et Légendes Z-A ; dans GO, selon la zone (choisissez le jeu « Pokémon GO »).</p>';
}
function formSwitcher(p, gm) {
  let list = FORMS[p.id]; if (!list || list.length < 2) return '';
  const SZ = ['Taille S', 'Taille M', 'Taille L', 'Taille XL']; // Pitrouille / Banshitrouye: chips in size order
  if (list.every(q => SZ.includes(q.l))) list = [...list].sort((a, b) => SZ.indexOf(a.l) - SZ.indexOf(b.l));
  const gi = gm ? GIDX[gm.id] : -1;
  const chips = list.map(q => {
    const na = gm && q.c && !inGame(q, gi);
    return `<a class="fchip${q.k === p.k ? ' cur' : ''}${na ? ' na' : ''}" href="#/p/${q.k}" title="${esc(fullN(q))}">${artImg(q, { w: 36 })}<span>${esc(formLabel(q))}</span></a>`;
  }).join('');
  return `<section class="box" id="formesbox"><h2>Formes <small class="cnt">${list.length}</small></h2><div class="fchips${list.length > 14 ? ' many' : ''}${p.id === 676 ? ' fgrid' : ''}">${chips}</div>${gm ? '<p class="note">Formes grisées : absentes de ce jeu.</p>' : ''}${trimHTML(p, gm)}${allFormsHTML(p)}</section>`;
}
// v41: « Cocher toutes les formes » — marks Capturé for every form of the species in the sheet's game only (separate marks, S* species)
const allFormsList = (p, c = sheetCtx()) => (!c || c === 'home' || !FSHORT.has(p.id) || p.mb || p.bo || p.c === 'gmax' || fLinked(p, c)) ? [] : fSibs(p).filter(q => fIn(q, c));
function allFormsHTML(p) {
  const l = allFormsList(p); if (l.length < 2) return '';
  const c = sheetCtx(), n = l.filter(q => isCaught(q, c)).length, all = n === l.length;
  return `<div class="allforms"><button type="button" id="allforms" class="${all ? 'done' : ''}"${all ? ' disabled' : ''}>${all ? '✓ Toutes cochées' : 'Cocher toutes les formes'}</button><span class="note">Capturé : ${n} / ${l.length} formes</span></div>`;
}
function dexNumbers(sp, gid) {
  const gm = GAME_BY[gid]; const n = sp.gm[gid]; if (!n) return '';
  const parts = [];
  for (let i = 0; i < n.length; i += 2) parts.push(`${gm.dx.length > 1 ? esc(gm.dx[n[i]]) + ' ' : ''}<b>#${pad3(n[i + 1])}</b>`);
  const extra = sp.gm[gid + '*'];
  if (extra) { const ep = []; for (let i = 0; i < extra.length; i += 2) ep.push(`${esc(gm.info[extra[i]])} <b>#${pad3(extra[i + 1])}</b>`); parts.push(`<span class="mute">(îles : ${ep.join(' · ')})</span>`); }
  if (DEX[gid] && DEX[gid].nreq && DEX[gid].nreq.has(sp.id)) parts.push('<span class="mute">non requis (hors compteur)</span>');
  return parts.join(' · ');
}
const TR_NOTE = '<p class="note trnote">Traduit en français faute de données officielles (traduction automatique, peut différer du texte officiel).</p>';
// v32: Pokédex texts — Poképédia first (per version, expansions → base game, per form), then PokéAPI official French, then machine translation (marked)
const PP_CREDIT = '<p class="note ppcredit">Descriptions : <a href="https://www.pokepedia.fr" target="_blank" rel="noopener">Poképédia</a> (licence <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/fr/" target="_blank" rel="noopener">CC BY-NC-SA 3.0 FR</a>).</p>';
function flavorHTML(sp, gm, f) {
  const fp = f && f.pv, pt = sp.pt || [];
  // → [text, source] with source 'pp' (Poképédia) | 'api' (PokéAPI, French) | 'tr' (machine translation)
  const ftx = id => fp && fp[id] !== undefined ? [pt[fp[id]], 'pp'] : sp.pv && sp.pv[id] !== undefined ? [pt[sp.pv[id]], 'pp']
    : sp.fv[id] !== undefined ? [sp.ft[sp.fv[id]], 'api'] : sp.tv && sp.tv[id] !== undefined ? [sp.tt[sp.tv[id]], 'tr'] : null;
  if (!gm) { // latest available entry
    const ks = [...new Set([...Object.keys(fp || {}), ...Object.keys(sp.pv || {}), ...Object.keys(sp.fv), ...Object.keys(sp.tv || {})])].map(Number).sort((a, b) => b - a);
    for (const id of ks) { const t = ftx(id); if (t) return `<p class="desc">${esc(t[0])}</p>${t[1] === 'tr' ? TR_NOTE : t[1] === 'pp' ? PP_CREDIT : ''}`; }
    return '';
  }
  const byText = new Map(); let anyTr = false, anyPp = false;
  for (const [id, name] of gm.ver) { const t = ftx(id); if (!t) continue; const k = t[0]; if (!byText.has(k)) byText.set(k, { names: [], src: t[1] }); byText.get(k).names.push(name); anyTr ||= t[1] === 'tr'; anyPp ||= t[1] === 'pp'; }
  if (!byText.size) return `<p class="note">${(sp.pna || []).some(v => gm.ver.some(x => x[0] === v)) ? 'Pas de description du Pokédex dans ce jeu (absent du Pokédex National du jeu, selon Poképédia).' : 'Pas d’entrée de Pokédex disponible pour ce jeu (Poképédia, PokéAPI).'}</p>`;
  return [...byText].map(([t, o]) => `<p class="desc"><small>${esc(o.names.join(' / '))}${o.src === 'tr' ? ' · traduction automatique' : o.src === 'api' ? ' · PokéAPI' : ''}</small><br>${esc(t)}</p>`).join('') + (anyTr ? TR_NOTE : '') + (anyPp ? PP_CREDIT : '');
}
// v32: étymologie + distributions événementielles (Poképédia), overview only
function etyHTML(sp) {
  if (!sp.ety && !sp.evd) return { ety: '', ev: '' };
  const main = (sp.ety || []).filter(r => /^(Français|Anglais|Japonais)/.test(r[0])), rest = (sp.ety || []).filter(r => !main.includes(r));
  const row = r => `<li><b>${esc(r[0])}</b> : ${esc(r[1])}</li>`;
  const ety = sp.ety ? `<section class="box etybox"><h2>Origine du nom</h2><ul class="plain ety">${(main.length ? main : sp.ety.slice(0, 3)).map(row).join('')}</ul>${rest.length && main.length ? `<details class="etymore"><summary>Autres langues (${rest.length})</summary><ul class="plain ety">${rest.map(row).join('')}</ul></details>` : ''}<p class="note">Source : Poképédia (CC BY-NC-SA 3.0 FR).</p></section>` : '';
  const ev = sp.evd ? `<section class="box evdbox"><h2>Distributions événementielles <small class="cnt">${sp.evd.length}</small></h2><details class="evd"><summary>Voir les ${sp.evd.length} distribution${sp.evd.length > 1 ? 's' : ''}</summary><ul class="plain evl">${sp.evd.map(e => `<li><span class="yr">${esc(e[0])}</span> ${esc(e[1])}</li>`).join('')}</ul></details><p class="note">Pokémon distribués lors d’événements (souvent terminés). Source : Poképédia.</p></section>` : '';
  return { ety, ev };
}
function abilityList(f, gm, ref) { // [[abilityId, hidden]] of the form in this game ([] when abilities do not exist)
  const gen = gm ? gm.g : 9;
  if (gm && (gen < 3 || NO_ABIL[gm.id])) return []; // v60.21: no talents in Let’s Go and Légendes Arceus / Z-A either
  let list = pickGen(f.pa, gen, f.a);
  if (gen < 5) list = list.filter(a => !a[1]);
  return list.filter(a => ((ref.ab[a[0]] || [])[2] || 1) <= gen); // an ability cannot exist before the generation that introduced it
}
function abilitiesHTML(f, gm, ref) {
  const gen = gm ? gm.g : 9;
  if (gm && (gen < 3 || NO_ABIL[gm.id])) return `<p class="note">${NO_ABIL[gm.id] ? `Les talents n’existent pas dans ${NO_ABIL[gm.id]}.` : 'Les talents n’existent pas avant la génération III.'}</p>`;
  const list = abilityList(f, gm, ref);
  if (!list.length) return `<p class="note">${gm ? 'Aucun talent.' : 'Aucun talent : cette forme n’apparaît que dans des jeux sans talents (Légendes Pokémon : Z-A).'}</p>`;
  // v31: description in a popup (tap the name) — keeps the sheet short
  return { n: list.length, body: list.map(([id, hid]) => { const a = ref.ab[id]; return a ? `<div class="ab"><button type="button" class="dsc" data-dsc="a:${id}" aria-haspopup="dialog"><b>${esc(a[0])}</b><span class="ii" aria-hidden="true">ⓘ</span></button>${hid ? ' <span class="tag2">Talent caché</span>' : ''}</div>` : ''; }).join('') + '<p class="note">Touchez un talent pour sa description.</p>' };
}
// v29: wild held items of the selected game (PokéAPI held_items: item, % per version), next to the encounters. Versions with different % are listed separately.
function heldHTML(f, gm, ref) {
  if (!gm || !f.hi) return '';
  const ids = gm.ver.map(v => v[0]), vn = Object.fromEntries(gm.ver), by = new Map();
  for (const [item, rar, vs] of f.hi) for (const v of vs) if (ids.includes(v)) { const m = by.get(item) || by.set(item, new Map()).get(item); m.set(v, rar); }
  if (!by.size) return ''; // nothing held in this game
  const rows = [...by].map(([item, m]) => {
    const rs = [...new Set(m.values())], all = ids.every(v => m.has(v));
    const pct = rs.length === 1 ? `<b>${rs[0]} %</b>${all || ids.length === 1 ? '' : ` <span class="mute">(${[...m.keys()].map(v => esc(vn[v])).join(', ')} seulement)</span>`}` : [...m].map(([v, r]) => `${esc(vn[v])} <b>${r} %</b>`).join(' · ');
    return `<li><button type="button" class="dsc hin" data-dsc="i:${item}" aria-haspopup="dialog">${esc(ref.it[item] || '?')}<span class="ii" aria-hidden="true">ⓘ</span></button> <span class="hip">${pct}</span></li>`;
  });
  return `<section class="box held"><h2>Objets tenus <small class="cnt">sauvages · ${by.size}</small></h2><ul class="plain heldl">${rows.join('')}</ul><p class="note">Probabilité qu’un Pokémon sauvage tienne l’objet (PokéAPI ; objet récupérable en le capturant).</p></section>`;
}
// v29: reproduction & capture (species data; hatch steps per game: II–III & VII 256 steps / cycle, IV + DÉPS 255, V–VI 257, Épée/Bouclier & Écarlate/Violet 128)
const NO_EGG = new Set(['rb', 'y', 'lgpe', 'la', 'za', 'zadlc']);
const stepsPerCycle = gm => !gm ? null : gm.id === 'bdsp' ? 255 : gm.g >= 8 ? 128 : gm.g === 7 ? 256 : gm.g >= 5 ? 257 : gm.g === 4 ? 255 : 256;
function breedHTML(p, sp, gm) {
  if (sp.cr == null) return '';
  const noEgg = gm && NO_EGG.has(saveOf(gm.id)), undisc = !sp.eg.length || sp.eg.every(g => /Inconnu|Indéfini/i.test(g));
  const sex = sp.gr < 0 ? '<b>Asexué</b>' : sp.gr === 0 ? '<b>♂ 100 %</b>' : sp.gr === 8 ? '<b>♀ 100 %</b>' : `<b>♂ ${dec(((8 - sp.gr) / 8 * 100).toFixed(1))} %</b> · <b>♀ ${dec((sp.gr / 8 * 100).toFixed(1))} %</b>`;
  const pc = Math.min(100, Math.pow(sp.cr / 3 / 255, 0.75) * 100), pcs = pc >= 99.5 ? '100' : pc < 1 ? dec(pc.toFixed(1)) : Math.round(pc);
  const spc = stepsPerCycle(gm), st = n => fmt(sp.hc * n);
  const hatch = noEgg ? `<span class="mute">pas d’œufs dans ${esc(gm.s)}</span>` : undisc ? ((BY_KEY[String(p.id)] || p).ba ? `<b>${sp.hc} cycles</b> <span class="mute">· bébé : œuf obtenu en faisant se reproduire son évolution</span>` : '<span class="mute">ne se reproduit pas</span>') : gm ? `<b>${sp.hc} cycles</b> · ≈ ${st(spc)} pas` : `<b>${sp.hc} cycles</b> · ≈ ${st(128)} pas (Switch) · ${st(256)} (Gén. II–VII)`;
  const row = (k, v) => `<div class="br"><span class="bk">${k}</span><span class="bv">${v}</span></div>`;
  return `<section class="box breed"><h2>Reproduction &amp; capture</h2><div class="brl">` +
    row('Sexe', sex) +
    row('Taux de capture', `<b>${sp.cr}</b> / 255 <span class="mute">· ≈ ${pcs} % (Poké Ball, PV max)</span>`) +
    row('Groupes d’œufs', sp.eg.length ? sp.eg.map(g => `<b>${esc(g)}</b>`).join(' · ') : '—') +
    row('Éclosion', hatch) +
    row('Croissance', `<b>${esc(GROWTH[sp.gw] || sp.gw)}</b>`) +
    row('Bonheur de base', `<b>${sp.bh}</b>${sp.bh != null ? ' <span class="mute">/ 255</span>' : ''}`) +
    `</div><p class="note">Données de l’espèce (PokéAPI, valeurs actuelles). Capture : estimation Gén. V+ sans bonus (statut, PV bas, Ball améliorée). Pas d’éclosion approximatifs (pas par cycle selon le jeu).</p></section>`;
}


/* ---------------- v31: shiny block (game sheets) ---------------- */
// Status (✔ / ⚠ partial lock / 🔒 shiny lock) from data/shiny.json (Poképédia + Bulbapedia, cross-checked), methods table « Sans Charme / Avec Charme »
// (best in green; rows where the Charm changes nothing, e.g. raids, hidden in games that have the Charm), Charme Chroma line, sources.
const denom = x => { const m = /1\/(\d+)/.exec(x || ''); return m ? +m[1] : Infinity; };
function shinyStatus(p, gm, S) {
  const g = gm.id, M = S.m[g], L = S.l[g] || {}, base = BY_KEY[String(p.id)] || p;
  if (!M.e) return { cls: 'none', ic: '—', html: `<b>Pas de Pokémon shiny</b> dans ${esc(gm.s)} : ils apparaissent en IIᵉ génération (Or / Argent).` };
  const battle = ['mega', 'primal'].includes(p.c);
  let lk = L[p.k] || (p.c ? L[String(p.id)] : null) || L['#' + p.id];
  if (!lk && S.ok[g] && (base.lg || base.my) && !S.ok[g].includes(p.id)) lk = ['t', 'Rencontre scénarisée (légendaire / fabuleux)', ''];
  const via = battle ? ` <span class="mute">(selon le Pokémon de base : ${esc(base.n)})</span>` : '';
  if (lk && lk[0] === 't') return { cls: 'lock', ic: '🔒', lock: true, html: `<span class="shlock">SHINY LOCK</span><b>${esc(battle ? base.n : p.n)} ne peut pas être shiny</b> dans ${esc(gm.s)}.${via}<br><span class="mute">${esc(lk[1])}</span>${lk[2] ? `<br>${esc(lk[2])}` : ''}` };
  if (lk) return { cls: 'part', ic: '⚠', html: `<b>Peut être shiny</b> dans ${esc(gm.s)}, sauf une rencontre verrouillée :${via}<br><span class="shlock">LOCK</span>${esc(lk[1])}${lk[2] ? `<br><span class="mute">Ailleurs : ${esc(lk[2])}</span>` : ''}` };
  return { cls: 'ok', ic: '✔', html: `<b>Peut être shiny</b> dans ${esc(gm.s)}.${via}` };
}
function shinyHTML(p, gm) {
  const S = DET.shiny; if (!S || !S.m[gm.id]) return '';
  const M = S.m[gm.id], st = shinyStatus(p, gm, S), charm = !!M.c;
  const stHTML = `<div class="shst ${st.cls}"><span class="ic" aria-hidden="true">${st.ic}</span><span>${st.html}</span></div>`;
  if (!M.e) return `<section class="box shinybox"><h2>✨ Shiny <small class="cnt">${esc(gm.s)}</small></h2>${stHTML}</section>`;
  const rows = M.r.filter(r => !charm || r[4]);
  const bestNo = Math.min(...rows.map(r => denom(r[2]))), bestCh = Math.min(...rows.map(r => denom(r[3])));
  // compact cell (« ≈1/819 ») ; any qualifier (« par horde », « niv. 200+ … ») moves to the method's note so the table fits 360 px
  const cut = x => { if (x == null) return null; const m = x.match(/^[≈~]?(?:1\/[\d\u202f ]*\d|\d+(?:[.,]\d+)?\s?%)/); if (!m && x.length <= 10) return [x, '']; const sh = m ? m[0] : 'n.c.'; const rest = (m ? x.slice(m[0].length) : x).replace(/[()]/g, '').replace(/^\s*;?\s*/, '').replace(/\s+;/g, ' ;').trim(); return [sh, rest]; };
  const val = (c, x, best) => c == null ? '<span class="v na">—</span>' : `<span class="v${c[0] !== 'n.c.' && denom(x) === best && best < Infinity ? ' best' : ''}"${c[0] === 'n.c.' ? ' title="non chiffré"' : ''}>${esc(c[0])}</span>`;
  const extra = (a, b) => { const A = a && a[1], B = b && b[1]; if (!A && !B) return ''; if (A === B || !charm) return A || B; return [A && (charm ? `sans Charme : ${A}` : A), B && `avec Charme : ${B}`].filter(Boolean).join(' · '); };
  const table = `<div class="shm${charm ? '' : ' one'}" role="table" aria-label="Méthodes shiny"><span class="hd">Méthode</span><span class="hd">${charm ? 'Sans Charme' : 'Chance'}</span>${charm ? '<span class="hd">Avec Charme</span>' : ''}` +
    rows.map(r => { const a = cut(r[2]), b = charm ? cut(r[3]) : null, xt = extra(a, b), sm = [r[1], r[5], xt].filter(Boolean).join(' · '); return `<span class="nm">${esc(r[0])}${sm ? `<small>${esc(sm)}</small>` : ''}</span>${val(a, r[2], bestNo)}${charm ? val(b, r[3], bestCh) : ''}`; }).join('') + '</div>';
  const row = (k, v) => `<div class="br"><span class="bk">${k}</span><span class="bv">${v}</span></div>`;
  const ch = `<div class="brl shcharm">${row('Charme Chroma', charm ? `${esc(M.c[0])} <span class="mute">· ${esc(M.c[1])}</span>` : `<span class="mute">n’existe pas dans ce jeu (apparu dans Noir 2 / Blanc 2)</span>`)}${row('Taux de base', `<b>${esc(M.b)}</b> <span class="mute">par rencontre</span>`)}</div>`;
  const rules = S.g[gm.id] ? `<p class="note">Jamais shiny dans ce jeu : ${S.g[gm.id].map(esc).join(' ')}</p>` : '';
  const body = st.lock ? `${stHTML}<details class="shd"><summary>Méthodes du jeu (autres Pokémon)</summary>${table}${ch}</details>` : `${stHTML}${table}${ch}`;
  return `<section class="box shinybox"><h2>✨ Shiny <small class="cnt">${esc(gm.s)}</small></h2>${body}${M.n ? `<p class="note">${esc(M.n)}</p>` : ''}${rules}<p class="note">Chances par rencontre, arrondies${charm ? ' ; méthodes où le Charme ne change rien (raids…) non listées' : ''} ; en vert, la meilleure méthode.${S.v[gm.id] ? ` Verrous : ${esc(S.v[gm.id])}.` : ''} Sources : ${esc(S.src)}.</p></section>`;
}

/* ---------------- v31: base-form note on form sheets ---------------- */
const deFR = w => /^[aeiouyéèêâîôûh]/i.test(w) ? 'd’' + w : 'de ' + w;
function baseNoteHTML(p) {
  if (!p.c) return '';
  const b = BY_KEY[p.mb || (p.bo && p.c !== 'primal' ? p.bo : '') || String(p.id)] || BY_KEY[String(p.id)]; if (!b || b.k === p.k) return '';
  const lk = `<a href="#/p/${b.k}">${esc(b.n)}</a>`, st = MEGA_STONES.stones?.[p.k];
  const txt = p.c === 'reg' ? `Forme ${deFR(p.l)} ${deFR(b.n).replace(b.n, lk)}`
    : p.c === 'mega' ? `Méga-Évolution ${deFR(b.n).replace(b.n, lk)}, ${p.id === 384 ? 'nécessite la capacité Draco Ascension (pas de Méga-Gemme)' : st ? `nécessite la ${esc(st.fr)}` : 'nécessite sa Méga-Gemme'} (en combat, avec une Gemme Sésame / un Méga-Anneau)`
    : p.c === 'primal' ? `Primo-Résurgence ${deFR(b.n).replace(b.n, lk)}, déclenchée en combat par ${p.id === 382 ? 'la Gemme Bleue' : 'la Gemme Rouge'}`
    : p.c === 'gmax' ? `Forme Gigamax ${deFR(b.n).replace(b.n, lk)} : en combat Dynamax avec le Facteur Gigamax (Épée / Bouclier), en Combats Max (GO)`
    : p.c === 'sex' ? `Forme ${p.l === 'Femelle' ? 'femelle' : 'mâle'} ${deFR(b.n).replace(b.n, lk)}`
    : `Forme « ${esc(p.l || p.n)} » ${deFR(b.n).replace(b.n, lk)}${p.bo ? ' — forme de combat : redevient ' + lk + ' après le combat' : ''}`;
  return `<section class="box basenote"><p>${txt}.</p><p class="note"><a href="#/p/${b.k}">Fiche de ${esc(p.c === 'sex' ? fullN(b) : b.n)} →</a></p></section>`;
}

/* ---------------- v31 / v60.34 / v60.36 : styles d’illustration ---------------- */
// HOME = rendu 3D auto-hébergé (défaut, y compris shiny HOME dans img/hs). Officiel = sprite auto-hébergé (secours).
// Animé = dépôt PokéAPI sprites, seulement au toucher (autre origine, never precached, pas dans le service worker).
// Si l’animé manque, est hors-ligne ou échoue : rendu HOME, puis sprite officiel.
let spriteMode = 'home'; // v35 / v60.34 : HOME par défaut
const SPR = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/';
const pokeId = p => { const c = CRIES && CRIES[p.k] && CRIES[p.k][0]; return c ? +c.slice(2) : (p.c ? 0 : p.id); };
function spriteBtns(p) {
  return `<div class="sprsw" role="group" aria-label="Illustration">${[['home', 'HOME'], ['off', 'Officiel'], ['anim', 'Animé']].map(([v, l]) => `<button type="button" data-spr="${v}" aria-pressed="${spriteMode === v}">${l}</button>`).join('')}</div>`;
}
// v35: each form uses ITS OWN sprite (core hs / as from the PokeAPI file list); never another form's image. Missing → this form's official art.
// A token guards against a late load / error of the previous sheet or mode (no stale image when switching forms).
let SPR_TOK = 0;
function setSprite(mode, quiet) {
  const p0 = DET && DET.p, p = p0 && showFemArt && p0.fe ? femP(p0) : p0, img = $('#heroimg'); if (!p || !img) return;
  const tok = ++SPR_TOK, shiny = showShinyArt && p.sh, off = artFb(p, shiny);
  img.onerror = null; img.onload = null;
  const press = m => document.querySelectorAll('.sprsw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.spr === m));
  const back = msg => { if (tok !== SPR_TOK) return; img.onerror = null; spriteMode = 'off'; img.classList.remove('pix'); img.src = off; press('off'); if (msg && !quiet) toast(msg, 'err', 4500); };
  if (mode === 'off') return back();
  if (mode === 'home') {
    const src = artOf(p, shiny), fb = artFb(p, shiny);
    spriteMode = 'home'; press('home');
    img.classList.remove('pix');
    if (src !== fb) img.onerror = () => { if (tok !== SPR_TOK) return; img.onerror = null; img.src = fb; };
    img.src = src;
    return;
  }
  // v60.36 : si l’animé manque ou échoue, secours HOME puis sprite officiel (sans toast d’erreur si le HOME s’affiche).
  const home = artOf(p, shiny), fb = artFb(p, shiny);
  const useHome = () => {
    if (tok !== SPR_TOK) return;
    img.onerror = null;
    img.classList.remove('pix');
    if (home && home !== fb) {
      spriteMode = 'home'; press('home');
      img.onerror = () => { if (tok !== SPR_TOK) return; img.onerror = null; spriteMode = 'off'; img.src = fb; press('off'); };
      img.src = home;
    } else {
      spriteMode = 'off'; press('off');
      img.src = fb;
    }
  };
  const url = p.as && navigator.onLine !== false ? `${SPR}showdown/${shiny ? 'shiny/' : ''}${p.as}.gif` : null;
  if (!url) return useHome();
  spriteMode = 'anim'; press('anim');
  img.classList.add('pix');
  img.onerror = () => useHome();
  img.src = url;
}

/* ---------------- v31: description popups (ability / move / held item) ---------------- */
function closePop() { const o = $('#dpop'); if (o) o.remove(); document.querySelectorAll('.dsc[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
async function openPop(btn) {
  const [kind, id] = btn.dataset.dsc.split(':'), was = btn.getAttribute('aria-expanded') === 'true'; closePop(); if (was) return;
  const ref = DET.shared.ref, gm = GAME_BY[state.dgame];
  let title = '', text = '', meta = '';
  if (kind === 'a') { const a = ref.ab[id] || []; title = a[0] || '?'; text = a[1] || ''; meta = 'Talent'; }
  else {
    const d = await loadDesc(); if (!btn.isConnected) return;
    if (kind === 'm') { const m = gm ? moveInfo(id, gm, DET.shared.moves) : null, raw = DET.shared.moves[id] || []; title = (m || {}).name || raw[0] || '?'; text = d && d.m[id] || '';
      if (m) meta = `${TYPE_FR[m.type] || ''} · ${CLS_LABEL[m.cls]} · Puissance ${m.power ?? '—'} · Précision ${m.acc ?? '—'} · PP ${m.pp ?? '—'}`; }
    else { title = ref.it[id] || '?'; text = d && d.i[id] || ''; meta = 'Objet'; }
    if (!d && !text) text = navigator.onLine === false ? 'Description indisponible hors-ligne (ouvrez-la une fois avec une connexion).' : 'Description indisponible.';
  }
  const o = document.createElement('div'); o.id = 'dpop'; o.className = 'dpop'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', title);
  o.innerHTML = `<button type="button" class="dpx" aria-label="Fermer">×</button><b>${esc(title)}</b><p>${esc(text || 'Pas de description en français dans PokéAPI.')}</p>${meta ? `<small>${esc(meta)}${kind !== 'a' ? ' · texte officiel FR (PokéAPI)' : ''}</small>` : ''}`;
  document.body.appendChild(o); btn.setAttribute('aria-expanded', 'true');
  const r = btn.getBoundingClientRect(), row = (btn.closest('.mv, .ab, li') || btn).getBoundingClientRect(), W = Math.min(innerWidth - 16, 420);
  const left = Math.max(8, Math.min(row.left, innerWidth - W - 8)); o.style.width = W + 'px'; o.style.left = left + 'px';
  const bar = $('#actbar'), barTop = bar && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight, h = o.offsetHeight;
  const below = r.bottom + 6 + h <= barTop - 6; o.style.top = (scrollY + (below ? r.bottom + 6 : Math.max(r.top - 6 - h, 8))) + 'px';
  o.querySelector('.dpx').onclick = () => { closePop(); btn.focus(); };
}
document.addEventListener('click', e => {
  const sb = e.target.closest('.sprsw [data-spr]'); if (sb) { setSprite(sb.dataset.spr); return; }
  const d = e.target.closest('.dsc[data-dsc]'); if (d) { e.preventDefault(); openPop(d); return; }
  if (!e.target.closest('#dpop')) closePop();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#dpop')) { const b = $('.dsc[aria-expanded="true"]'); closePop(); if (b) b.focus(); } });
addEventListener('hashchange', closePop);

/* moves */
function moveInfo(id, gm, moves) {
  const m = moves[id]; if (!m) return null;
  let [name, type, cls, power, acc, pp, past] = m;
  if (past) for (const [vo, o] of [...past].sort((a, b) => b[0] - a[0])) if (vo > gm.vo) { if (o.t) type = o.t; if (o.p !== undefined) power = o.p; if (o.a !== undefined) acc = o.a; if (o.pp !== undefined) pp = o.pp; if (o.c) cls = o.c; }
  if (gm.g <= 3 && cls !== 'n') cls = PHYS_TYPES.has(type) ? 'p' : 's';
  return { name, type, cls, power, acc, pp };
}
const CLS_LABEL = { p: 'Physique', s: 'Spéciale', n: 'Statut' };
function moveRow(id, gm, shared, lead) {
  const m = moveInfo(id, gm, shared.moves); if (!m) return '';
  return `<div class="mv"><span class="lv">${lead ?? ''}</span><span class="mn"><button type="button" class="dsc" data-dsc="m:${id}" aria-haspopup="dialog"><b>${esc(m.name)}</b><span class="ii" aria-hidden="true">ⓘ</span></button> ${badge(m.type)} <span class="cls cls-${m.cls}">${CLS_LABEL[m.cls]}</span></span><span class="ms">Puis. ${m.power ?? '—'} · Préc. ${m.acc ?? '—'} · PP ${m.pp ?? '—'}</span></div>`;
}
let movesTab = 'l';
function movesHTML(f, sp, gm, shared) {
  const src = f.mvOf ? sp.f[f.mvOf] : f;
  const idx = src && src.lm ? src.lm[gm.id] : undefined;
  if (idx === undefined) return '<section class="box"><h2>Capacités</h2><p class="note">Aucune donnée de capacités pour ce jeu.</p></section>';
  const ls = src.ls[idx];
  const tabs = [['l', 'Niveau', ls.l], ['m', gm.g <= 7 || gm.id === 'lgpe' ? 'CT / CS' : 'CT', ls.m], ['e', 'Œuf', ls.e], ['t', 'Tuteur', ls.t], ['o', 'Autre', ls.o]].filter(t => t[2] && t[2].length);
  if (!tabs.some(t => t[0] === movesTab)) movesTab = tabs[0]?.[0];
  const cur = tabs.find(t => t[0] === movesTab);
  let rows = '';
  if (cur) {
    if (cur[0] === 'l') rows = cur[2].map(([id, lv]) => moveRow(id, gm, shared, lv <= 1 ? (lv === 1 ? 'Niv. 1' : '—') : 'Niv. ' + lv)).join('');
    else if (cur[0] === 'o') rows = cur[2].map(([id, mi]) => moveRow(id, gm, shared, METHODS[shared.ref.mm[mi]] || 'Autre')).join('');
    else if (cur[0] === 'm') {
      const tm = shared.tm[gm.id] || {}; const num = id => { const l = tm[id]; if (!l) return [9, 9999]; const m = l.match(/^(CT|CS|DT)(\d+)/); return [{ CT: 0, CS: 1, DT: 2 }[m[1]], +m[2]]; };
      rows = [...cur[2]].sort((a, b) => { const x = num(a), y = num(b); return x[0] - y[0] || x[1] - y[1]; }).map(id => moveRow(id, gm, shared, tm[id] || '')).join('');
    } else rows = cur[2].map(id => moveRow(id, gm, shared, '')).join('');
  }
  return `<section class="box"><h2>Capacités <small class="cnt">${esc(gm.s)}</small></h2>
    <div class="tabs" role="tablist">${tabs.map(t => `<button data-mtab="${t[0]}" aria-pressed="${t[0] === movesTab}" title="${t[1]} : ${t[2].length} capacit${t[2].length > 1 ? 'és' : 'é'}"><span class="tlab">${t[1]}</span><span class="cntb" aria-hidden="true">${t[2].length}</span></button>`).join('')}</div>
    <div class="mvs">${rows}</div><p class="note">Valeurs (type, puissance, précision, PP, catégorie) telles qu’elles étaient dans ce jeu (PokéAPI). Avant la génération IV, la catégorie dépend du type.</p></section>`;
}

/* encounters */
// v32: detailed locations of the Switch-era games from Poképédia (f.pl[game] = [[place, details]]); non-regional forms use the base form's list
function ppLocs(f, sp, gm) {
  const k = Object.keys(sp.f).find(x => sp.f[x] === f), e = k && BY_KEY[k];
  if (f.pl && f.pl[gm.id]) return f.pl[gm.id];
  if (e && (e.c === 'reg' || e.mb)) return null; // v34: Megas say « Méga-Évolution de … »; a non-regional form without rows for this game uses the base form's list
  const b = sp.f[f.enOf || String(sp.id)]; return b && b.pl ? b.pl[gm.id] || null : null;
}
function ppLocHTML(rows, gm) {
  const by = new Map(); for (const [pl, d] of rows) { if (!by.has(pl)) by.set(pl, []); if (d) by.get(pl).push(d); }
  const KEY = /^(Donné|Échange|Œuf|Rencontre)/;
  const gifts = [...by].filter(([, ds]) => ds.some(d => KEY.test(d)));
  const list = [...by].sort((a, b) => a[0].localeCompare(b[0], 'fr', { numeric: true })).map(([pl, ds]) => `<div class="enc"><b>${esc(pl)}</b>${ds.map(d => `<div class="ms${/^(Donné|Échange)/.test(d) ? ' gift' : ''}">${esc(d)}</div>`).join('')}</div>`).join('');
  const gl = gifts.length ? `<p class="encsum">${gifts.map(([pl, ds]) => { const d = ds.find(x => KEY.test(x)); const t = /^Donné/.test(d) ? '🎁 Cadeau' : /^Échange/.test(d) ? '🔁 Échange' : /^Œuf/.test(d) ? '🥚 Œuf' : '⭐ Rencontre fixe'; return `<span class="encchip">${t} : ${esc(pl)}</span>`; }).join(' ')}</p>` : '';
  return gl + `<details${by.size <= 8 ? ' open' : ''}><summary>${by.size} lieu${by.size > 1 ? 'x' : ''}</summary>${list}</details>` +
    '<p class="note">Lieux, niveaux et taux : <a href="https://www.pokepedia.fr" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR), données des pages de lieux. Cadeaux (« Donné ») et échanges in-game inclus.</p>';
}
// v60.22: methods written by build/fix-v60-22.mjs (not Poképédia) → neutral note, no Poképédia credit
const GEN_HOW = /^(Méga-Évolution|Primo-Résurgence|Changement de forme) /;
// v60.23: where to get the item a Méga / Primo needs in this game (mega-stones.json loc, from build/fix-v60-23.mjs; Poképédia item pages)
const EVT_ROW = /Cadeau Mystère|[Dd]istribuée?s? |\bcode\b|combats classés/;
function stoneLocHTML(k, gm) {
  const e = BY_KEY[k]; if (!e || !(e.mb || e.c === 'primal')) return '';
  const g = gm.id === 'zadlc' ? 'za' : gm.id, st = MEGA_STONES.stones?.[k], ray = e.id === 384 && e.c === 'mega', n = ray ? 'Draco Ascension' : st && st.fr;
  const L = n && MEGA_STONES.loc?.[n]?.[g]; if (!L || !L.length) return '';
  const img = !ray && st && st.img ? `<img src="${esc(st.img)}" alt="" width="24" height="24" loading="lazy">` : '';
  return `<div class="stoneloc"><h3>${img}${ray ? 'Capacité requise' : 'Objet requis'} : ${esc(n)}</h3><ul>${L.map(([v, t]) => `<li${EVT_ROW.test(t) ? ' class="evt"' : ''}>${v ? `<b>${esc(v)} :</b> ` : ''}${esc(t)}</li>`).join('')}</ul>` +
    `<p class="note">${ray ? 'Capacité' : 'Où obtenir l’objet'} : <a href="https://www.pokepedia.fr/${encodeURIComponent(ray ? 'Draco-Ascension' : n)}" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR)${ray ? '' : ', page de l’objet'}${L.some(([, t]) => EVT_ROW.test(t)) ? ' ; en grisé, distributions et événements limités dans le temps' : ''}.</p></div>`;
}
// v60.24: raids Dynamax d’Épée / Bouclier (f.rd[game] = [[zone, texte, drapeaux g = Gigamax / e = événement]], build/fix-v60-24.mjs ; Poképédia)
const RAID_G = { sw: 'Épée / Bouclier', swisle: 'Isolarmure', swcrown: 'Couronneige' };
// v60.27: raids Téracristal d’Écarlate / Violet (f.rd[sv|svmask|svdisk], build/fix-v60-27.mjs ; Poképédia)
const TERA_G = { sv: 'Écarlate / Violet', svmask: 'Masque Turquoise', svdisk: 'Disque Indigo' };
// v60.30: index compact (data/raids.json) pour le filtre « Dispo en raid » et la vue #/raids
const RAID_GAME = new Set(['sw', 'swisle', 'swcrown', 'sv', 'svmask', 'svdisk']);
const RAID_SHORT = { sw: 'ÉB', swisle: 'Isolarmure', swcrown: 'Couronneige', sv: 'ÉV', svmask: 'Turquoise', svdisk: 'Indigo' };
const RAID_LONG = { ...RAID_G, ...TERA_G };
const STAR_EXP = 1 << 6, STAR_RARE = 1 << 7, STAR_7 = 1 << 8;
const raidBit = s => s === 'exp' ? (STAR_EXP | STAR_RARE) : (s === '7' ? STAR_7 : (/^[1-6]$/.test(s) ? 1 << (+s - 1) : 0));
let RAIDS = null, RAIDS_P = null, RAID_F = null, TERA7 = null, RSV = null;
let fromRaids = false, raidScroll = 0, raidBack = '#/raids';
const RV = { g: '', s: '' };
function buildRaidF(d) {
  const f = {};
  for (const row of d.r) { const g = d.g[row[1]]; (f[row[0]] ||= {}); f[row[0]][g] = (f[row[0]][g] || 0) | row[5]; }
  RAID_F = f;
}
async function loadRaids() {
  if (RAIDS_P) return RAIDS_P;
  RAIDS_P = Promise.all([
    getJSON('data/raids.json'),
    getJSON('data/tera7.json').catch(() => null),
    getJSON('data/rank-sv-raid.json').catch(() => null)
  ]).then(([d, t7, rsv]) => { RAIDS = d; TERA7 = t7 || false; RSV = rsv || false; buildRaidF(d); applyTera7Bits(t7); return d; }).catch(e => { RAIDS_P = null; RAIDS = false; TERA7 = false; RSV = false; throw e; });
  return RAIDS_P;
}
function applyTera7Bits(t7) {
  if (!t7 || !t7.raids || !RAID_F) return;
  for (const r of t7.raids) {
    const rec = (RAID_F[r.k] ||= {});
    for (const g of ['sv', 'svmask', 'svdisk']) rec[g] = (rec[g] || 0) | STAR_7;
  }
}
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function tera7Of(k) { return (TERA7 && TERA7.raids || []).filter(r => r.k === k); }
function tera7WinStatus(w, today) { return (w.s <= today && today <= w.e) ? 'now' : (w.s > today ? 'soon' : 'past'); }
function tera7RaidStatus(r, today) {
  const st = (r.windows || []).map(w => tera7WinStatus(w, today));
  return st.includes('now') ? 'now' : (st.includes('soon') ? 'soon' : 'past');
}
function fmtT7Range(s, e) {
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const [ys, ms, ds] = s.split('-').map(Number), [ye, me, de] = e.split('-').map(Number);
  if (ys === ye && ms === me) return `${ds}–${de} ${months[ms - 1]} ${ys}`;
  if (ys === ye) return `${ds} ${months[ms - 1]} – ${de} ${months[me - 1]} ${ys}`;
  return `${ds} ${months[ms - 1]} ${ys} – ${de} ${months[me - 1]} ${ye}`;
}
function tera7HTML(k) {
  const L = tera7Of(k); if (!L.length) return { html: '', rows: 0 };
  const today = todayISO();
  const blocks = L.map(r => {
    const st = tera7RaidStatus(r, today);
    const live = (r.windows || []).filter(w => tera7WinStatus(w, today) !== 'past');
    const old = (r.windows || []).filter(w => tera7WinStatus(w, today) === 'past');
    let dates = '';
    if (live.length) {
      const lab = live.some(w => tera7WinStatus(w, today) === 'now') ? 'En cours' : 'À venir';
      dates += `<div class="ms"><b>${lab} :</b> ${live.map(w => esc(fmtT7Range(w.s, w.e))).join(' · ')}</div>`;
      if (old.length) dates += `<div class="ms">Aussi : ${old.map(w => esc(fmtT7Range(w.s, w.e))).join(' · ')}</div>`;
    } else if (old.length) dates += `<div class="ms">Terminé : ${old.map(w => esc(fmtT7Range(w.s, w.e))).join(' · ')}</div>`;
    let tal = r.talent ? esc(r.talent) : '';
    if (tal && r.ha === 'Toujours') tal += ' (talent caché)';
    else if (tal && r.ha === 'Possible') tal += ' (talent caché possible)';
    const meta = [tal ? `Talent : ${tal}` : '', r.nature ? `Nature : ${esc(r.nature)}` : ''].filter(Boolean).join(' · ');
    const moves = (r.moves || []).map(m => r.feat && m === r.feat ? `<b>${esc(m)}</b>` : esc(m)).join(', ');
    const raidM = (r.raidMoves || []).length ? `<div class="ms">En raid : ${r.raidMoves.map(esc).join(', ')}</div>` : '';
    const bits = [
      r.mark ? 'Doté de l’Insigne Surpuissant.' : '',
      r.once ? 'Capturable une seule fois.' : '',
      r.shiny === 'never' ? 'Jamais chromatique.' : '',
      r.held ? `Objet tenu : ${r.held}.` : '',
      r.feat ? `Capacité mise en avant : ${r.feat}.` : '',
      r.ver === 's' ? 'Écarlate uniquement.' : r.ver === 'v' ? 'Violet uniquement.' : '',
      r.lv ? `Niveau ${r.lv}.` : ''
    ].filter(Boolean).join(' ');
    const rk = svRankBoxHTML(r.id, r.tera, false, { title: 'Meilleurs attaquants', origin: 'sv' });
    return `<div class="t7raid ${st === 'past' ? 't7past' : 't7now'}">
      <div class="t7head"><b>${esc(r.n)}${r.title ? ' ' + esc(r.title) : ''}</b> ${badge(r.tera)}</div>
      ${dates}${meta ? `<div class="ms">${meta}</div>` : ''}${moves ? `<div class="ms">Capacités : ${moves}.</div>` : ''}${raidM}${bits ? `<div class="ms">${esc(bits)}</div>` : ''}
      ${rk}
    </div>`;
  }).join('');
  const note = 'Sources : <a href="https://www.pokepedia.fr/Raid_Téracristal" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR), pages des cristaux de raid événementiels ; <a href="https://www.serebii.net/scarletviolet/teraraidbattleevents.shtml" target="_blank" rel="noopener">Serebii</a> ; Bulbapedia. Nom officiel : « [Pokémon] redoutable », doté de l’Insigne Surpuissant. Dates civiles inclusives (horaires typiques 00:00–23:59 UTC).';
  return { html: `<div class="raidloc t7block"><h3>Raids 7★ (événements)</h3>${blocks}<p class="note">${note}</p></div>`, rows: L.length };
}
function tera7ViewHTML(g) {
  if (!TERA7 || !TERA7.raids) return '';
  const today = todayISO(), live = [], past = [];
  for (const r of TERA7.raids) (tera7RaidStatus(r, today) === 'past' ? past : live).push(r);
  const byId = (a, b) => ((BY_KEY[a.k] || {}).id || 0) - ((BY_KEY[b.k] || {}).id || 0) || a.k.localeCompare(b.k, 'en', { numeric: true });
  live.sort(byId); past.sort(byId);
  const row = r => {
    const p = BY_KEY[r.k], st = tera7RaidStatus(r, today);
    const lab = st === 'now' ? 'En cours' : st === 'soon' ? 'À venir' : 'Terminé';
    const dates = (r.windows || []).map(w => fmtT7Range(w.s, w.e)).join(' · ');
    const ver = r.ver === 's' ? 'Écarlate uniquement' : r.ver === 'v' ? 'Violet uniquement' : '';
    const tags = [lab, r.title, ver].filter(Boolean).join(' · ');
    return `<li><a class="rkrow" href="#/p/${p ? p.k : r.k}" data-raid="${esc(g)}">${p ? artImg(p, { w: 44 }) : '<span class="rkimg"></span>'}<span class="rkm"><b>${esc(p ? fullN(p) : r.n)}</b><span class="rkty">${badge(r.tera)}</span><small>${esc(tags)}${dates ? ' · ' + esc(dates) : ''}</small></span></a></li>`;
  };
  let html = `<details class="rvsec t7sec" open><summary>7★ <span class="mute">${TERA7.raids.length} Pokémon</span></summary>`;
  if (live.length) html += `<details class="rvloc t7now" open><summary>En cours et à venir <span class="mute">${live.length}</span></summary><ul class="rklist">${live.map(row).join('')}</ul></details>`;
  if (past.length) html += `<details class="rvloc t7past evt"${live.length ? '' : ' open'}><summary>Passés <span class="mute">${past.length}</span></summary><ul class="rklist">${past.map(row).join('')}</ul></details>`;
  html += '</details>';
  return html;
}

// v60.32 : meilleurs attaquants des raids Téracristal 7★ et 6★
const SV_TYPES = ['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
function svRankReady() { return !!(RSV && RSV.P && RSV.F); }
function svIsMaxId(id) { return /-(mx|adv)$/.test(id || ''); }
function svBossRow(id) { return ((RSV && RSV.B) || []).find(b => b[0] === id); }
function svTeraKeys(id, leg) {
  const slot = svRankReady() && (leg ? RSV.L : RSV.P)[id];
  if (!slot) return [];
  const keys = SV_TYPES.filter(t => slot[t] && (Array.isArray(slot[t]) || slot[t].d || slot[t].a));
  if (slot.max && (Array.isArray(slot.max) || slot.max.d || slot.max.a)) keys.push('max');
  return keys;
}
function svRankRows(cell, mode) {
  if (!cell) return [];
  if (Array.isArray(cell)) return mode === 'a' ? [] : cell;
  return (cell[mode === 'a' ? 'a' : 'd'] || []);
}
function svModeOf(box) { return (box && box.dataset.svrkMode === 'a') || (typeof RV !== 'undefined' && RV.svMode === 'a') ? 'a' : 'd'; }
function svModeTabsHTML(mode) {
  const tab = (id, lab) => `<button type="button" class="chip rchip" data-svrk-mode="${id}" aria-pressed="${mode === id}">${lab}</button>`;
  return `<div class="svrktabs" role="tablist" aria-label="Type de classement">${tab('d', 'Attaque directe')}${tab('a', 'Avec une accumulation')}</div>`;
}
function svDefaultTera(id) {
  const b = svBossRow(id);
  if (b && b[4] && b[4] !== '*') return b[4];
  const keys = svTeraKeys(id, false);
  const p = b && BY_KEY[b[1]];
  if (p && p.t && keys.includes(p.t[0])) return p.t[0];
  return keys[0] || 'normal';
}
function svRankListHTML(id, tera, leg, origin, mode) {
  if (!svRankReady()) return '<p class="note">Classement indisponible.</p>';
  mode = mode === 'a' ? 'a' : 'd';
  const slot = (leg ? RSV.L : RSV.P)[id] || {};
  const rows = svRankRows(slot[tera], mode);
  if (!rows.length) return `<p class="note">Pas encore de classement${svIsMaxId(id) ? '' : ' pour ce type Téra'}.</p>`;
  return `<ol class="rklist svrklist">${rows.map((r, i) => {
    const k = RSV.F[r[0]], mv = RSV.mvfr[r[1]], typ = r[2], pct = r[3];
    const boost = r[4] != null ? RSV.mvfr[r[4]] : '';
    const p = BY_KEY[k];
    const href = p ? `#/p/${p.k}` : `#/p/${k}`;
    const raid = origin ? ` data-raid="${esc(origin)}"` : '';
    const en = (RSV.mv && RSV.mv[r[1]]) || '';
    const kind = svIsMaxId(id)
      ? ((/G-Max/.test(mv) || /G-Max/.test(en)) ? 'Gigamax' : 'Dynamax')
      : 'Téra';
    return `<li><a class="rkrow" href="${href}"${raid}><span class="rki">${i + 1}</span>${p ? artImg(p, { w: 44 }) : '<span class="rkimg"></span>'}<span class="rkm"><b>${esc(p ? fullN(p) : k)}</b><span class="rkty">${badge(typ)}</span><small>${esc(mv)}${boost ? ' après ' + esc(boost) : ''} · ${kind} ${esc(TYPE_FR[typ] || typ)}</small></span><span class="rkv"><b>${String(pct).replace('.', ',')} %</b></span></a></li>`;
  }).join('')}</ol>`;
}
function svTeraChipsHTML(id, tera, leg) {
  const keys = svTeraKeys(id, leg);
  if (keys.length <= 1) return '';
  return `<div class="chips svrktera" role="group" aria-label="Type Téra du boss">${keys.map(t => `<button type="button" class="chip rchip" data-svrk-tera="${t}" aria-pressed="${t === tera}">${badge(t)}</button>`).join('')}</div>`;
}
function svLegHTML(leg) {
  return `<label class="svrkleg"><input type="checkbox" data-svrk-leg${leg ? ' checked' : ''}> Inclure les légendaires et fabuleux</label>`;
}
function svMethodNote(id) {
  if (svIsMaxId(id)) {
    return 'Deux classements : attaque directe, ou avec une accumulation (une capacité de boost, après la dernière annulation de stats et hors barrière). L’attaquant est au niveau 100 (IV 31, 252 EV PV et 252 EV offensifs, nature favorable, meilleur talent offensif, Restes). Il entre en Dynamax aux tours 1 à 3, puis attaque normalement. Combat limité à 10 tours (4 K.O. = échec). Les barrières du boss 5★ comptent comme du temps perdu. En Aventure Dynamax, le combat du légendaire n’a pas de barrière. Score : dégâts infligés au carré, divisés par les dégâts encaissés. Les encouragements et les PNJ ne sont pas chiffrés. Les légendaires et fabuleux sont exclus par défaut.';
  }
  return 'Deux classements : attaque directe, ou avec une accumulation (une capacité de boost, après l’annulation de stats prévue au script du boss). L’attaquant est au niveau 100 (IV 31, 252 EV PV et 252 EV offensifs, nature favorable, meilleur talent offensif, Restes). Il charge l’Orbe Téra en trois attaques, puis téracristallise dans le type de sa meilleure capacité. Le chrono, le bouclier Téra et le script du boss sont simulés. Score : dégâts infligés au carré, divisés par les dégâts encaissés, comme pour les raids de Pokémon GO. Les encouragements et les PNJ ne sont pas chiffrés. Les légendaires et fabuleux sont exclus par défaut.';
}
function svRankBoxHTML(id, tera, leg, opts = {}) {
  if (!svRankReady() || !((leg ? RSV.L : RSV.P)[id])) return '';
  const keys = svTeraKeys(id, leg);
  if (!keys.includes(tera)) tera = svDefaultTera(id);
  const mode = opts.mode === 'a' || opts.mode === 'd' ? opts.mode : ((typeof RV !== 'undefined' && RV.svMode === 'a') ? 'a' : 'd');
  const b = svBossRow(id);
  const title = Object.prototype.hasOwnProperty.call(opts, 'title') ? opts.title : 'Meilleurs attaquants';
  const pick = opts.select || '';
  const teraLine = keys.length > 1 ? `<p class="note rvlbl">Type Téra du boss</p>${svTeraChipsHTML(id, tera, leg)}` : (b && b[4] && b[4] !== '*' ? `<p class="note">Téra ${esc(TYPE_FR[b[4]] || b[4])}</p>` : '');
  return `<div class="svrkbox" data-svrk-id="${esc(id)}" data-svrk-tera="${esc(tera)}" data-svrk-leg="${leg ? '1' : ''}" data-svrk-mode="${mode}"${opts.origin ? ` data-svrk-origin="${esc(opts.origin)}"` : ''}>
    ${title ? `<h3>${esc(title)}</h3>` : ''}${pick}${teraLine}${svLegHTML(leg)}${svModeTabsHTML(mode)}
    <div class="svrkbody">${svRankListHTML(id, tera, leg, opts.origin, mode)}</div>
    <p class="note">${svMethodNote(id)}</p>
  </div>`;
}
function refreshSvRankBox(box) {
  if (!box || !svRankReady()) return;
  const id = box.dataset.svrkId, leg = box.dataset.svrkLeg === '1';
  const mode = box.dataset.svrkMode === 'a' ? 'a' : 'd';
  let tera = box.dataset.svrkTera || svDefaultTera(id);
  const keys = svTeraKeys(id, leg);
  if (keys.length && !keys.includes(tera)) tera = keys[0];
  box.dataset.svrkTera = tera;
  box.dataset.svrkMode = mode;
  box.querySelectorAll('[data-svrk-tera]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.svrkTera === tera));
  box.querySelectorAll('[data-svrk-mode]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.svrkMode === mode));
  const legIn = box.querySelector('[data-svrk-leg]');
  if (legIn) legIn.checked = leg;
  const body = box.querySelector('.svrkbody');
  if (body) body.innerHTML = svRankListHTML(id, tera, leg, box.dataset.svrkOrigin || '', mode);
}
function svBossSelectHTML(cur, game) {
  if (!svRankReady()) return '';
  const today = todayISO();
  const B = RSV.B || [];
  const isSW = !!(game && String(game).startsWith('sw'));
  const g7 = B.filter(b => b[3] === 7), g6 = B.filter(b => b[3] === 6);
  const g5 = B.filter(b => b[3] === 5 && !svIsMaxId(b[0]));
  const mx = B.filter(b => String(b[0]).endsWith('-mx'));
  const adv = B.filter(b => String(b[0]).endsWith('-adv') || b[3] === 8);
  const stOf = id => { const r = (TERA7 && TERA7.raids || []).find(x => x.id === id); return r ? tera7RaidStatus(r, today) : 'past'; };
  const ord = { now: 0, soon: 1, past: 2 };
  g7.sort((a, b) => (ord[stOf(a[0])] ?? 9) - (ord[stOf(b[0])] ?? 9) || a[2].localeCompare(b[2], 'fr'));
  g6.sort((a, b) => a[2].localeCompare(b[2], 'fr'));
  g5.sort((a, b) => a[2].localeCompare(b[2], 'fr'));
  mx.sort((a, b) => a[2].localeCompare(b[2], 'fr'));
  adv.sort((a, b) => a[2].localeCompare(b[2], 'fr'));
  const opt = (b, tag) => `<option value="${esc(b[0])}"${b[0] === cur ? ' selected' : ''}>${esc(b[2])}${b[6] ? ' ' + esc(b[6]) : ''}${b[4] && b[4] !== '*' ? ' · ' + esc(TYPE_FR[b[4]] || b[4]) : ''}${tag ? ' (' + tag + ')' : ''}</option>`;
  const group = (lab, list, tagFn) => list.length ? `<optgroup label="${lab}">${list.map(b => opt(b, tagFn ? tagFn(b) : '')).join('')}</optgroup>` : '';
  let html = `<label class="svrkpick"><span>Boss</span><select data-svrk-boss aria-label="Boss du classement">`;
  if (isSW) {
    const labelG = { sw: 'Dynamax 5★ (Terres Sauvages)', swisle: 'Dynamax 5★ (Isolarmure)', swcrown: 'Dynamax 5★ (Couronneige)' };
    for (const gid of ['sw', 'swisle', 'swcrown']) html += group(labelG[gid], mx.filter(b => b[5] === gid));
    html += group('Aventure Dynamax', adv);
  } else {
    html += group('7★', g7, b => { const st = stOf(b[0]); return st === 'now' ? 'en cours' : st === 'soon' ? 'à venir' : ''; });
    html += group('6★', g6);
    const label5 = { sv: '5★ Paldea', svmask: '5★ Masque Turquoise', svdisk: '5★ Disque Indigo' };
    for (const gid of ['sv', 'svmask', 'svdisk']) html += group(label5[gid], g5.filter(b => b[5] === gid));
  }
  html += '</select></label>';
  return html;
}
function svDefaultBoss() {
  if (!svRankReady()) return '';
  const today = todayISO();
  const g7 = (RSV.B || []).filter(b => b[3] === 7);
  const now = g7.find(b => { const r = (TERA7 && TERA7.raids || []).find(x => x.id === b[0]); return r && tera7RaidStatus(r, today) === 'now'; });
  const g6 = (RSV.B || []).find(b => b[3] === 6);
  const g5 = (RSV.B || []).find(b => b[3] === 5 && !svIsMaxId(b[0]));
  return (now || g7[0] || g6 || g5 || [])[0] || '';
}
function swDefaultBoss(g) {
  if (!svRankReady()) return '';
  const B = RSV.B || [];
  const mx = B.find(b => String(b[0]).endsWith('-mx') && (!g || b[5] === g)) || B.find(b => String(b[0]).endsWith('-mx'));
  const adv = B.find(b => String(b[0]).endsWith('-adv') || b[3] === 8);
  return ((g === 'swcrown' ? (adv || mx) : (mx || adv)) || [])[0] || '';
}
function svRaidsBlockHTML(g) {
  if (!svRankReady()) return '';
  const wantSW = !!(g && String(g).startsWith('sw'));
  let id = wantSW ? RV.swBoss : RV.svBoss;
  if (!id || !svBossRow(id) || svIsMaxId(id) !== wantSW) id = wantSW ? swDefaultBoss(g) : svDefaultBoss();
  if (wantSW) RV.swBoss = id; else RV.svBoss = id;
  const b = svBossRow(id);
  const tera = (b && b[4] && b[4] !== '*') ? b[4] : (RV.svTera && svTeraKeys(id, !!RV.svLeg).includes(RV.svTera) ? RV.svTera : svDefaultTera(id));
  RV.svTera = tera;
  return `<details class="rvsec svrksec" open><summary>Meilleurs attaquants</summary>${svRankBoxHTML(id, tera, !!RV.svLeg, { title: '', select: svBossSelectHTML(id, g), origin: g, mode: RV.svMode === 'a' ? 'a' : 'd' })}</details>`;
}

function raidGameOfList() { return RAID_GAME.has(state.game) ? state.game : ''; }
function raidCat(p) {
  if (!RAID_F) return false;
  const rec = RAID_F[p.k]; if (!rec) return false;
  const g = raidGameOfList(), mask = g ? (rec[g] || 0) : Object.values(rec).reduce((a, b) => a | b, 0);
  if (!mask) return false;
  return !state.rstars.length || state.rstars.some(s => mask & raidBit(s));
}
function raidStarsFor(g) {
  const out = ['1', '2', '3', '4', '5'];
  if (!g || g === 'sv' || g === 'svmask' || g === 'svdisk') out.push('6', '7');
  if (!g || g === 'swcrown') out.push('exp');
  return out;
}
function updateRaidChips() {
  const el = $('#raidchips'); if (!el) return;
  const on = state.cat === 'raid' && !(state.game && !RAID_GAME.has(state.game)) && RAIDS !== false;
  el.hidden = !on; if (!on) return;
  const stars = raidStarsFor(raidGameOfList());
  el.innerHTML = stars.map(s => `<button type="button" class="chip rchip" data-rs="${s}" aria-pressed="${state.rstars.includes(s)}">${s === 'exp' ? 'Expédition' : s + '★'}</button>`).join('');
}
function raidMergeExtra(a, b) {
  if (!a) return b; if (!b || a === b) return a;
  const parts = []; for (const s of (a + ' · ' + b).split(' · ')) if (s && !parts.includes(s)) parts.push(s);
  return parts.join(' · ');
}
function teraRaidHTML(k, f, sp, gm) {
  const t7 = tera7HTML(k);
  const e = BY_KEY[k] || {}, sel = new Set([...(f.av || []), ...horsGames(e, sp)]), gs = Object.keys(TERA_G), R = Object.fromEntries(gs.map(g => [g, raidRows(k, f, sp, g) || []]));
  const here = gs.filter(g => R[g].length && (g === gm.id || !sel.has(g))), other = gs.filter(g => R[g].length && g !== gm.id && sel.has(g));
  const hint = other.length ? `<p class="note raidalso">Aussi en raid : ${other.map(g => esc(TERA_G[g])).join(', ')} (choisissez ce jeu pour le détail).</p>` : '';
  const rows = here.flatMap(g => R[g].map(r => g === gm.id ? r : [`${r[0]} (${TERA_G[g]})`, r[1], r[2]]));
  if (!rows.length) return { html: (t7.html || '') + (hint ? `<div class="raidloc">${hint}</div>` : ''), rows: t7.rows };
  const gOf = z => { const m = z.match(/ \((Écarlate \/ Violet|Masque Turquoise|Disque Indigo)\)$/); return m ? gs.find(g => TERA_G[g] === m[1]) : gm.id; };
  const by = new Map(); for (const r of rows) { if (!by.has(r[0])) by.set(r[0], []); by.get(r[0]).push(r); }
  const zs = [...by].sort((a, b) => (gs.indexOf(gOf(a[0])) - gs.indexOf(gOf(b[0]))) || a[0].localeCompare(b[0], 'fr'));
  const n = zs.length, has6 = rows.some(r => /6★/.test(r[1]));
  const list = zs.map(([z, rs]) => `<div class="enc"><b>${esc(z)}</b>${rs.map(r => `<div class="ms">${esc(r[1])}</div>`).join('')}</div>`).join('');
  const six = has6 ? ' Les raids 6★ : un par jour, après le premier Grand Tournoi de l’Académie et 10 raids 4★ réussis.' : '';
  const notes = [here.includes('sv') ? 'Étoiles possibles selon l’avancement de votre histoire (Paldea) : début → 1–2★ ; 3 Badges → 1–3★ ; 6 Badges → 1–4★ ; après le générique → 3–5★ ; après le premier Grand Tournoi de l’Académie → 3–5★.' + six : six.trim(),
    'Niveau du boss : 1★ 12 · 2★ 20 · 3★ 35 · 4★ 45 · 5★ 75 · 6★ 90 (75 après capture).',
    'Sauf indication, le type Téra est aléatoire (couleur du cristal). « Téra par défaut » = un type naturel du Pokémon.',
    'Listes, type Téra et talent caché : <a href="https://www.pokepedia.fr/Raid_Téracristal" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR), pages des cristaux de raid. Les raids 7★ d’événement figurent dans le bloc « Raids 7★ (événements) ».'].filter(Boolean);
  const boxOf = (id, title) => svRankReady() && (RSV.P[id] || (RSV.L && RSV.L[id])) ? `<div class="raidloc svrk6">${svRankBoxHTML(id, svDefaultTera(id), false, { title, origin: gm.id })}</div>` : '';
  const sixRk = boxOf(k + '-6', 'Meilleurs attaquants (raid 6★)');
  const fiveRk = boxOf(k + '-5', 'Meilleurs attaquants (raid 5★)');
  return { html: t7.html + `<div class="raidloc"><h3>Raids Téracristal</h3><details${n <= 8 ? ' open' : ''}><summary>${n} lieu${n > 1 ? 'x' : ''}</summary>${list}</details>${hint}<p class="note">${notes.join(' ')}</p></div>` + sixRk + fiveRk, rows: rows.length + t7.rows };
}
function raidRows(k, f, sp, g) {
  const e = BY_KEY[k]; if (f.rd && f.rd[g]) return f.rd[g];
  if (e && (e.c === 'reg' || e.mb)) return null;
  const b = sp.f[String(sp.id)], L = b && b !== f && b.rd ? b.rd[g] : null; if (!L) return null;
  return e && e.c === 'gmax' ? L.filter(r => r[2] && r[2].includes('g')) : L; // a Gigamax sheet: its Gigamax raids only
}
function raidHTML(k, f, sp, gm) {
  if (TERA_G[gm.id]) return teraRaidHTML(k, f, sp, gm);
  if (!RAID_G[gm.id]) return { html: '', rows: 0 };
  // games of the same save the sheet cannot switch to (DLC outside its Pokédex: Tygnon, Mewtwo in Couronneige…) → shown here, zone suffixed with the game
  const e = BY_KEY[k] || {}, sel = new Set([...(f.av || []), ...horsGames(e, sp)]), gs = Object.keys(RAID_G), R = Object.fromEntries(gs.map(g => [g, raidRows(k, f, sp, g) || []]));
  const here = gs.filter(g => R[g].length && (g === gm.id || !sel.has(g))), other = gs.filter(g => R[g].length && g !== gm.id && sel.has(g));
  const hint = other.length ? `<p class="note raidalso">Aussi en raid : ${other.map(g => esc(RAID_G[g])).join(', ')} (choisissez ce jeu pour le détail).</p>` : '';
  const rows = here.flatMap(g => R[g].map(r => g === gm.id ? r : [`${r[0]} (${RAID_G[g]})`, r[1], r[2]]));
  if (!rows.length) return { html: hint ? `<div class="raidloc">${hint}</div>` : '', rows: 0 };
  const SPECIAL = /^(Expédition|Raid événementiel)/, gOf = z => { const m = z.match(/ \((Épée \/ Bouclier|Isolarmure|Couronneige)\)$/); return m ? gs.find(g => RAID_G[g] === m[1]) : gm.id; };
  const by = new Map(); for (const r of rows) { if (!by.has(r[0])) by.set(r[0], []); by.get(r[0]).push(r); }
  const zs = [...by].sort((a, b) => (gs.indexOf(gOf(a[0])) - gs.indexOf(gOf(b[0]))) || (SPECIAL.test(a[0]) - SPECIAL.test(b[0])) || a[0].localeCompare(b[0], 'fr'));
  let dens = 0; for (const [z, rs] of zs) { if (SPECIAL.test(z)) continue; const s = new Set(); for (const [, t] of rs) { const m = t.match(/^Antres? ([A-Z0-9, ]+?) \(/); if (m) m[1].split(', ').forEach(x => s.add(x)); } dens += s.size; }
  const evt = rows.some(r => r[2] && r[2].includes('e')), n = zs.length;
  const list = zs.map(([z, rs]) => `<div class="enc"><b>${esc(z)}</b>${rs.map(r => `<div class="ms${r[2] && r[2].includes('e') ? ' evt' : ''}">${esc(r[1])}</div>`).join('')}</div>`).join('');
  const notes = [here.includes('sw') && dens ? 'Étoiles possibles selon vos Badges (Terres Sauvages) : 0 → 1★ ; 1–2 → 1–2★ ; 3 → 1–3★ ; 4–5 → 2–3★ ; 6–7 → 3–4★ ; 8 → 3–5★.' : '',
    dens ? 'Taux = chance d’apparition parmi les raids de ce nombre d’étoiles dans cet antre ; faisceau rouge = raid commun, mauve = raid rare. « IV parfaits » = nombre d’IV au maximum garantis.' : '',
    evt ? 'Raid événementiel (en grisé) : depuis le 1er novembre 2022, il a 25 % de chances de remplacer n’importe quel antre (dernier Bulletin des Terres Sauvages).' : '',
    'Antres, lettres et taux : <a href="https://www.pokepedia.fr/Antre_de_Pok%C3%A9mon" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR), pages des antres et des zones.'].filter(Boolean);
  const boxOf = (id, title) => svRankReady() && (RSV.P[id] || (RSV.L && RSV.L[id])) ? `<div class="raidloc svrk6">${svRankBoxHTML(id, svDefaultTera(id), false, { title, origin: gm.id })}</div>` : '';
  const mxRk = boxOf(k + '-mx', 'Meilleurs attaquants (raid Dynamax 5★)');
  const advRk = boxOf(k + '-adv', 'Meilleurs attaquants (Aventure Dynamax)');
  return { html: `<div class="raidloc"><h3>Raids Dynamax</h3><details${n <= 8 ? ' open' : ''}><summary>${n} lieu${n > 1 ? 'x' : ''}${dens ? ` · ${dens} antre${dens > 1 ? 's' : ''}` : ''}</summary>${list}</details>${hint}<p class="note">${notes.join(' ')}</p></div>` + mxRk + advRk, rows: rows.length };
}
function encHTML(f, sp, gm, shared) {
  const k = Object.keys(sp.f).find(x => sp.f[x] === f), r = k ? raidHTML(k, f, sp, gm) : { html: '', rows: 0 };
  // v60.24: a sheet with raids but no other location → the raids alone (instead of « Pas de lieu de capture dans ce jeu »)
  const pp = ppLocs(f, sp, gm), h = r.rows && !(pp && pp.length) ? `<section class="box encbox"><h2>Où le trouver <small class="cnt">${esc(gm.s)}</small></h2></section>` : encHTML0(f, sp, gm, shared);
  const s = (k ? stoneLocHTML(k, gm) : '') + r.html;
  return s ? h.replace(/<\/section>$/, s + '</section>') : h;
}
function encHTML0(f, sp, gm, shared) {
  const pp = ppLocs(f, sp, gm);
  if (pp && pp.length) return `<section class="box encbox"><h2>Où le trouver <small class="cnt">${esc(gm.s)}</small></h2>${ppLocHTML(pp, gm)}</section>`;
  { const k = Object.keys(sp.f).find(x => sp.f[x] === f), e = k && BY_KEY[k], B = (e && e.c !== 'reg' ? (sp.f[String(sp.id)] || {}).pln : null) || {}, F = f.pln || {}, al = { svmask: 'sv', svdisk: 'sv', swisle: 'sw', swcrown: 'sw', zadlc: 'za' }[gm.id], na = F[gm.id] || F[al] || B[gm.id] || B[al]; // v60.22: per game (a form with its own text for one game still inherits the others)
    if (na) return `<section class="box encbox"><h2>Où le trouver <small class="cnt">${esc(gm.s)}</small></h2><p class="encna">${esc(na)}</p>${GEN_HOW.test(na) ? '<p class="note">Pas de lieu de capture dans ce jeu.</p>' : '<p class="note">Pas de lieu de capture dans ce jeu ; méthode d’obtention selon <a href="https://www.pokepedia.fr" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR).</p>'}</section>`; }
  const src = f.en ? f : (f.enOf && sp.f[f.enOf]) || f;
  const rows = (src.en && src.en[gm.id]) || [];
  let body;
  if (!rows.length && !gm.enc) { // v34: recent games (Poképédia only): say how to get it instead of « PokéAPI ne fournit aucune donnée »
    const k = Object.keys(sp.f).find(x => sp.f[x] === f), p = BY_KEY[k] || BY_KEY[String(sp.id)];
    const pre = evoGraph().filter(x => (x.t === k || x.t === String(sp.id)) && BY_KEY[x.f] && BY_KEY[x.f].id !== sp.id && inGame(BY_KEY[x.f], GIDX[gm.id])).map(x => BY_KEY[x.f].n);
    const de = n => n ? (/^[AEIOUYÉÈÊÂÎÔ]/i.test(n) ? 'd’' : 'de ') + n : 'de sa forme de base'; // v60.22: « Méga-Évolution d’Alakazam »
    const how = p && p.mb ? `Méga-Évolution ${de((BY_KEY[p.mb] || {}).n)}${p.id === 384 ? '' : ' (avec sa Méga-Gemme)'}` : p && p.bo ? `Changement de forme ${de((BY_KEY[p.bo] || {}).n)}` : pre.length ? `Faire évoluer ${[...new Set(pre)].join(' ou ')}` : 'Lieu non renseigné pour ce jeu (cadeau, échange, événement, raid ou rencontre unique possibles).';
    return `<section class="box encbox"><h2>Où le trouver <small class="cnt">${esc(gm.s)}</small></h2><p class="encna">${esc(how)}</p><p class="note">Aucun lieu de capture répertorié par <a href="https://www.pokepedia.fr" target="_blank" rel="noopener">Poképédia</a> pour ce Pokémon dans ce jeu.</p></section>`;
  }
  if (!rows.length) body = `<p class="note">${gm.enc ? 'Aucune rencontre sauvage répertoriée par PokéAPI pour ce Pokémon dans ce jeu (il peut s’obtenir par évolution, œuf, cadeau, échange ou autre moyen, ou la donnée est absente).' : 'PokéAPI ne fournit aucune donnée de rencontres pour ce jeu (les apparitions dans la nature ne sont pas répertoriées).'}</p>`;
  else {
    const by = new Map();
    for (const r of rows) { if (!by.has(r[0])) by.set(r[0], []); by.get(r[0]).push(r); }
    const L = shared.loc;
    const verName = id => (gm.ver.find(v => v[0] === id) || [0, ''])[1];
    const list = [...by].sort((a, b) => L.a[a[0]].localeCompare(L.a[b[0]], 'fr')).map(([a, rs]) => `<div class="enc"><b>${esc(L.a[a])}</b>` + rs.map(r => {
      const conds = r[5] ? r[5].map(c => L.c[c]) : [];
      const vs = r[6] ? [verName(r[6][0]) && r[6].map(verName).join(' / ')] : [];
      return `<div class="ms">${esc(L.m[r[1]])} · Niv. ${r[2] === r[3] ? r[2] : r[2] + '–' + r[3]} · ${r[4]} %${conds.length ? ' · ' + esc(conds.join(', ')) : ''}${vs[0] ? ' · ' + esc(vs[0]) : ''}</div>`;
    }).join('') + '</div>').join('');
    body = `<details${by.size <= 8 ? ' open' : ''}><summary>${by.size} lieu${by.size > 1 ? 'x' : ''}</summary>${list}</details>` +
      '<p class="note">Pourcentage = probabilité par rencontre selon PokéAPI (peut être incomplet).</p>';
  }
  return `<section class="box"><h2>Où le trouver <small class="cnt">${esc(gm.s)}</small></h2>${body}</section>`;
}

/* evolutions */
function evoGraph() {
  if (EVO_ADJ) return EVO_ADJ;
  EVO_ADJ = DET.shared.evo.map(([f, t, d, o]) => ({ f, t, d, o }));
  return EVO_ADJ;
}
function pickDetails(d, order) {
  const cand = d.filter(x => x.v <= order); const best = {};
  for (const x of cand) if (!(x.g in best) || x.v > best[x.g]) best[x.g] = x.v;
  return cand.filter(x => x.v === best[x.g]);
}
function goEdgeLines(o) {
  const lines = [o, ...(o.alt || [])].map(x => {
    const p = [];
    if (x.c !== undefined) p.push(`${x.c} bonbons`);
    if (x.i) p.push(x.ic ? `${x.ic} × ${x.i}` : x.i);
    if (x.km) p.push(`compagnon : marcher ${x.km} km`);
    if (x.mb) p.push('doit être le compagnon');
    if (x.l) p.push(`près d’un ${x.l}`);
    if (x.dn) p.push(x.dn === 'jour' ? 'de jour' : x.dn === 'nuit' ? 'de nuit' : 'au crépuscule');
    if (x.fm) p.push('pleine lune'); if (x.ud) p.push('console à l’envers');
    if (x.g) p.push((x.g === 'mâle' ? 'mâle' : 'femelle') + ' uniquement');
    if (x.mv) p.push(`connaît ${x.mv}`);
    if (x.q) p.push(x.q);
    if (x.nt) p.push('gratuit si échangé');
    return p.join(', ');
  });
  return lines;
}
function evoHTML(p, f, mode, gm) {
  const order = mode === 'go' ? 0 : gm ? gm.evo : 1e9, gen = gm ? gm.g : 9;
  const edges = [];
  for (const e of evoGraph()) {
    const a = BY_KEY[e.f], b = BY_KEY[e.t]; if (!a || !b) continue;
    if (mode === 'go') { if (!e.o) continue; edges.push({ ...e, lines: goEdgeLines(e.o) }); continue; }
    if (a.g > gen || b.g > gen) continue;
    const sel = pickDetails(e.d, order); if (!sel.length) continue;
    edges.push({ ...e, lines: sel.map(x => x.x.join(', ')) });
  }
  const out = {}, inn = {};
  edges.forEach(e => { (out[e.f] ||= []).push(e); (inn[e.t] ||= []).push(e); });
  let start = p.k;
  if (!out[start] && !inn[start]) start = String(p.id);
  let note = '';
  if (mode === 'go' && goTemp(p)) note = `${p.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} dans Pokémon GO : transformation temporaire de la forme de base avec de l’énergie (${p.c === 'primal' ? 'Énergie Primo' : 'Méga-énergie'}).`;
  else if (mode === 'go' && p.c === 'gmax') note = `Gigamax dans Pokémon GO : capturé en Combat Max ; ne peut pas être envoyé vers HOME${p.id === 25 || p.id === 52 ? ' et ne peut pas évoluer' : ''}.`;
  else if (p.c === 'mega') note = 'Méga-Évolution : hors Légendes Z-A (X / Y, Rubis Oméga / Saphir Alpha, Soleil / Lune, Ultra-Soleil / Ultra-Lune, Let’s Go), variante de combat qui suit la forme de base. En Légendes Z-A : marquez la Méga-Gemme ici. Capturé / shiny = forme de base capturée (ou shiny) dans la sauvegarde Z-A <b>et</b> gemme obtenue. Transfert HOME : manuel, sauf si la gemme est cochée — transférer la base transfère aussi cette Méga.';
  else if (p.c === 'primal') note = 'Forme obtenue par Régression primale (Orbe) depuis la forme de base.';
  else if (p.c === 'gmax' && !p.bo) note = 'Forme Gigamax : à capturer / marquer séparément (le facteur Gigamax ne se trouve pas à l’état sauvage autrement).';
  else if (p.c === 'gmax' && p.bo) note = 'Forme Éternamax : variante de combat – suit la forme de base.';
  if (!out[start] && !inn[start]) return note ? `<p class="note">${note}</p>` : `<p class="note">${mode === 'go' ? 'Pas d’évolution dans Pokémon GO.' : 'Ne possède pas d’évolution.'}</p>`;
  const comp = new Set([start]); const stack = [start];
  while (stack.length) { const k = stack.pop(); for (const e of [...(out[k] || []), ...(inn[k] || [])]) for (const n of [e.f, e.t]) if (!comp.has(n)) { comp.add(n); stack.push(n); } }
  const roots = [...comp].filter(k => !inn[k]);
  const seen = new Set();
  const node = (k, label) => {
    const q = BY_KEY[k]; const cur = k === start;
    const me = `<a class="evpk${cur ? ' cur' : ''}" href="#/p/${q.k}">${artImg(q, { w: 72 })}<span>${esc(q.n)}</span><small>#${pad(q.id)}</small></a>`;
    if (seen.has(k)) return `<div class="evrow">${me}</div>`;
    seen.add(k);
    const kids = (out[k] || []).map(e => `<div class="evrow"><div class="evlink">${e.lines.map(l => `<div>${esc(cap(l))}</div>`).join('') || ''}</div>${node(e.t)}</div>`).join('');
    return kids ? `<div class="evrow">${me}<div class="evbranch">${kids}</div></div>` : `<div class="evrow">${me}</div>`;
  };
  return (note ? `<p class="note">${note}</p>` : '') + `<div class="evo">${roots.map(r => node(r)).join('')}</div>`;
}

/* Pokémon GO */
const frDate = s => s.split('-').reverse().join('/');
const eggSeasonNote = go => {
  const EH = go && go.eh, cur = EH && (EH.seasons || []).find(s => s.id === EH.current) || {}, ff = EH && (EH.seasons || []).find(s => s.id === 'forever-forward') || {};
  const nom = cur.fr || (go.egg && go.egg.season) || '';
  const checked = EH && EH.checked, upd = go.egg && go.egg.upd;
  const dates = cur.from && cur.to ? ` (du ${frDate(cur.from)} au ${frDate(cur.to)}, site officiel)` : '';
  const chk = checked ? ` au ${frDate(checked)}` : '';
  const pool = go.egg ? ` Le pool actuel vient de Leek Duck (${go.egg.n} Pokémon)` + (upd ? ` ;${checked ? ' au ' + frDate(checked) + ',' : ''} Leek Duck indiquait encore une dernière mise à jour du tableau le ${frDate(upd)}` + (checked && upd && checked !== upd ? ' (inchangé depuis)' : '') : '') + '.' : ' Le pool actuel vient de Leek Duck.';
  const ffDates = ff.from && ff.to ? `, du ${frDate(ff.from)} au ${frDate(ff.to)}` : '';
  const serebii = checked ? ` La page « current eggs » de Serebii était encore titrée Forever Forward le ${frDate(checked)} et n’est pas utilisée comme pool actuel.` : '';
  return `Œufs : saison en cours${chk} : ${esc(nom)}${dates}.${pool} L’historique par saison vient de Serebii, complété par Leek Duck pour la saison en cours et, à titre partiel, pour Toujours en avant (saison précédente${ffDates} ; nom officiel, site Pokémon GO).${serebii}`;
};

// v60.26: past GO egg pools (go-eggs.json). Current pool stays on go.eg; this lists other seasons / periods.
const eggDistLbl = (km, tag) => km + ' km' + ({ as: ' (récompense Aventure Synchro)', ga: ' (cadeau d’ami)', gr: ' (cadeau de route)' }[tag] || '');
const eggHistHTML = (p, go) => {
  const EH = go && go.eh, rows = EH && EH.byKey && EH.byKey[p.k];
  if (!rows || !rows.length) return '';
  const past = rows.filter(x => x.s !== EH.current);
  if (!past.length) return '';
  const meta = Object.fromEntries((EH.seasons || []).map(s => [s.id, s]));
  const byS = {}; for (const x of past) (byS[x.s] ||= []).push(x);
  const years = s => { const a = s.from && s.from.slice(0, 4), b = s.to && s.to.slice(0, 4); return a && b && a !== b ? a + '–' + b : a || b || ''; };
  const distOf = L => L.map(x => eggDistLbl(x.km, x.tag)).filter((v, i, a) => a.indexOf(v) === i).join(', ');
  const named = [], pre = [], mix = [];
  const sortK = s => s.sortFrom || s.from || '';
  for (const id of Object.keys(byS).sort((a, b) => sortK(meta[b] || {}).localeCompare(sortK(meta[a] || {})) || a.localeCompare(b))) {
    const s = meta[id] || { id, en: id }, rec = { s, d: distOf(byS[id]) };
    if (s.kind === 'pre') pre.push(rec); else if (s.kind === 'mix') mix.push(rec); else named.push(rec);
  }
  pre.sort((a, b) => sortK(b.s).localeCompare(sortK(a.s)) || (b.s.to || '').localeCompare(a.s.to || '') || (a.s.id || '').localeCompare(b.s.id || ''));
  const li = (s, d, extra) => `<li><b>${esc(s.fr || s.en || s.label || s.id)}</b>${extra ? ` <span class="mute">${extra}</span>` : ''} : ${esc(d)}</li>`;
  let lis = named.map(({ s, d }) => li(s, d, years(s) ? '(' + years(s) + ')' : '')).join('');
  lis += mix.map(({ s, d }) => li(s, d, s.from && s.to ? '(' + frDate(s.from) + ' – ' + frDate(s.to) + ')' : '')).join('');
  if (pre.length) {
    const allD = [...new Set(pre.flatMap(({ d }) => d.split(', ')))].join(', ');
    const preLab = s => s.labelFr || s.label || s.en || '';
    const det = pre.map(({ s, d }) => `<li>${esc(preLab(s))} : ${esc(d)}</li>`).join('');
    lis += `<li><b>Avant les saisons</b> <span class="mute">(2016–2020)</span> : ${esc(allD)}<details class="eghsub"><summary>Détail des périodes (${pre.length})</summary><ul class="plain">${det}</ul></details></li>`;
  }
  const n = named.length + mix.length + (pre.length ? 1 : 0);
  const list = `<ul class="plain eghlist">${lis}</ul>`;
  return n <= 2 && pre.length <= 2 ? `<li>Déjà sorti en œuf :${list}</li>` : `<li>Déjà sorti en œuf : <details class="egh"><summary><b>${n} période${n > 1 ? 's' : ''}</b></summary>${list}</details></li>`;
};

// v60: « PC à la capture » — PC d'un boss de raid attrapé (niv. 20, ou 25 avec météo boostée), IV 10–15 chacun
let RAIDB = new Set(), RAIDSH = new Set(); // v60: data/raid-bosses.json (build/raid-bosses-export.py)
let RBP = null; const loadRB = () => RBP || (RBP = getJSON('data/raid-bosses.json').then(j => { RAIDB = new Set(j.b); RAIDSH = new Set(j.sh); }).catch(() => { RBP = null; }));
const raidBase = k => k.replace(/-(mega|primal)(-[xy])?$|-crowned$/, ''); // v60.9 : Zacian Épée Suprême / Zamazenta Bouclier Suprême s'attrapent en Héros Aguerri
const pcCap = (d, cpm) => { let mn = 1e9, mx = 0, t37 = 1e9, t41 = 1e9;
  for (let a = 10; a <= 15; a++) for (let e = 10; e <= 15; e++) for (let s = 10; s <= 15; s++) {
    const c = Math.max(10, Math.floor((d.a + a) * Math.sqrt(d.d + e) * Math.sqrt(d.s + s) * cpm * cpm / 10)), n = a + e + s;
    if (c < mn) mn = c; if (c > mx) mx = c; if (n >= 37 && c < t37) t37 = c; if (n >= 41 && c < t41) t41 = c; }
  return { mn, mx, t37, t41 }; };
function pcBoxHTML(k, d, ctx) { // ctx : undefined = fiche ; { sh: 0/1, mega: 0/1 } = vue d'un boss
  if (!d || d.a == null) return '';
  const r20 = pcCap(d, 0.5974), r25 = pcCap(d, 0.667934), col = (r, L) => `<div class="pcc"><h3>${L}</h3><p class="pcr"><b>${fmt(r.mn)}–${fmt(r.mx)}</b> PC</p><ul><li>Possible 3★ (≥ 37/45, 82 %) à partir de <b>${fmt(r.t37)}</b> PC</li><li>90 % ou plus (≥ 41/45) à partir de <b>${fmt(r.t41)}</b> PC</li><li>100 % (15/15/15) : <b>${fmt(r.mx)}</b> PC</li></ul></div>`;
  return `<section class="box pcbox"><h2>PC à la capture <small class="cnt">raid</small></h2><div class="pcg">${col(r20, 'Niveau 20 (normal)')}${col(r25, 'Niveau 25 (météo boostée)')}</div><p class="note">IV de 10 à 15 dans chaque stat pour une capture de raid. Les seuils sont les PC minimum à partir desquels le pourcentage devient <i>possible</i> : ce n’est pas une garantie (un PC plus haut peut encore cacher moins d’IV).${ctx ? (ctx.sh ? ' Boss obscur : le Pokémon attrapé est obscur, avec les mêmes PC (le bonus d’attaque obscur n’apparaît pas dans les PC).' : '') : RAIDSH.has(k) ? ' Aussi en raid obscur : le Pokémon attrapé est alors obscur, avec les mêmes PC (le bonus d’attaque obscur n’apparaît pas dans les PC).' : ''}${!ctx || ctx.mega ? ' Une Méga ou une Primo s’attrape sous sa forme de base : PC de la forme de base.' : ''}${ctx && ctx.crowned ? ' Ce boss s’attrape sous sa forme Héros Aguerri : PC de cette forme.' : ''}</p></section>`;
}
new MutationObserver(() => { if (document.querySelector('.pcslot[data-pck]')) fillPcBoxes(); }).observe(document.documentElement, { childList: true, subtree: true });
function fillPcBoxes() { document.querySelectorAll('.pcslot[data-pck]').forEach(el => { const k = el.dataset.pck, p = BY_KEY[k]; el.removeAttribute('data-pck'); if (!p) return;
  loadRB().then(() => el.dataset.pf && !RAIDB.has(k) ? null : loadSp(p.id)).then(sp => { if (!sp) return; const f = sp.f && sp.f[k]; if (f && f.go) el.innerHTML = pcBoxHTML(k, f.go, el.dataset.pf ? undefined : { sh: el.dataset.psh === '1', mega: el.dataset.pmg === '1', crowned: el.dataset.pcr === '1' }); }).catch(() => {}); }); }
// v32: GO extras — max CP at level 40 (CPM 0.7903), PvP rankings (PvPoke), evolution candy of this form
const goCp = (d, L) => { const cpm = { 40: 0.7903, 50: 0.8403, 51: 0.8453 }[L]; return Math.max(10, Math.floor((d.a + 15) * Math.sqrt(d.d + 15) * Math.sqrt(d.s + 15) * cpm * cpm / 10)); };
function pvpHTML(p, go) {
  const P = go.pvp; if (!P) return '';
  const ak = P.a && P.a[p.k], r = P.r[p.k] || (ak ? P.r[ak] : null) || (p.c === 'sex' ? P.r[String(p.id)] : null); // v60.25: a = forme d’apparence → rang de son espèce PvPoke
  const L = [['g', 'Ligue Super', '≤ 1 500 PC'], ['u', 'Ligue Hyper', '≤ 2 500 PC'], ['m', 'Ligue Master', 'sans limite']];
  const cell = (i, lab, cap, k) => { const v = r && r[i], vs = r && r[i + 3]; return `<div class="pvpc${v && v <= 100 ? ' top' : ''}"><b>${v ? '#' + v : '—'}</b><span>${lab}<small>${cap}</small></span>${vs ? `<small class="pvsh">Obscur : #${vs}</small>` : ''}</div>`; };
  return `<section class="box pvpbox"><h2>Combats GO (PvP) <small class="cnt">classement</small></h2>
    <div class="kv kv3 pvp">${L.map(([k, lab, cap], i) => cell(i, lab, cap, k)).join('')}</div>
    <p class="note">${r ? `Rang dans le classement général <a href="https://pvpoke.com/rankings/" target="_blank" rel="noopener">PvPoke</a> de chaque ligue (sur ${P.n.g} / ${P.n.u} / ${P.n.m} Pokémon classés ; en vert : top 100). « — » : pas classé dans cette ligue.${ak && BY_KEY[ak] ? ` Mêmes statistiques et mêmes attaques que ${esc(BY_KEY[ak].n)} : PvPoke ne classe pas cette forme à part, le rang est commun.` : ''}` : 'Pas classé par PvPoke (pas assez performant, pas encore sorti ou forme absente du classement).'} Mis à jour le ${frDate(P.date)}.</p></section>`;
}
// v32: Ditto (Métamorph) — Pokémon it can be disguised as in GO (build/go-ditto.json, cited sources)
function ditHTML(d) {
  const D = d && d.dit; if (!D) return '';
  const chip = id => { const q = BY_KEY[String(id)]; return q ? `<a class="fchip" href="#/p/${q.k}" title="${esc(q.n)}">${artImg(q, { w: 36 })}<span>${esc(q.n)}</span></a>` : ''; };
  const grp = (l, ids, cls) => `<p class="ditl${cls}">${esc(l)} <small class="mute">· ${ids.length}</small></p><div class="fchips ditc">${ids.map(chip).join('')}</div>`;
  return `<section class="box ditbox"><h2>Déguisements <small class="cnt">${D.cur.ids.length} actuels</small></h2>
    <p class="note">Dans Pokémon GO, Métamorph n’apparaît jamais sous sa propre forme : il se cache sous l’apparence d’une de ces espèces sauvages (révélé à la capture).</p>
    <h3 class="dith">Actuels</h3>${grp(D.cur.l, D.cur.ids, '')}
    <details class="ditpast"><summary>Anciens déguisements (${D.past.length} périodes)</summary>${D.past.map(x => grp(x.l, x.ids, ' old')).join('')}</details>
    <p class="note">Sources : ${D.src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}. Liste vérifiée le ${frDate(D.chk)} ; les événements peuvent la changer temporairement.</p></section>`;
}
function goCandyHTML(p) {
  let out = evoGraph().filter(e => e.f === p.k && e.o && BY_KEY[e.t]);
  if (!out.length && p.c === 'form') out = evoGraph().filter(e => e.f === String(p.id) && e.o && BY_KEY[e.t]); // v34: Mordudor Forme Marche (the only one in GO) evolves like the base
  if (!out.length) return '';
  const grp = new Map(); // same cost → one line (Évoli: 25 bonbons → 8 évolutions)
  for (const e of out) { const o = e.o, c = [o.c !== undefined ? o.c + ' bonbons' : '', o.i ? (o.ic ? o.ic + ' × ' + o.i : o.i) : ''].filter(Boolean).join(' + ') || '?'; /* v34: Mordudor = 999 Pièces, no candy */ if (!grp.has(c)) grp.set(c, { names: [], nt: false }); grp.get(c).names.push(BY_KEY[e.t].n); grp.get(c).nt ||= !!o.nt; }
  return `<li>Bonbons d’évolution : ${[...grp].map(([c, g]) => `<b>${esc(c)}</b> → ${esc(g.names.join(', '))}${g.nt ? ' <span class="mute">(gratuit après un échange)</span>' : ''}`).join(' · ')}</li>`;
}
function goHTML(p, f, sp, shared, go) {
  const d = f.go;
  const moveRowGo = (key, fast, elite) => {
    const m = go.moves[key]; if (!m) return '';
    const [fr, type, power, energy, dur] = m; const s = dur / 1000;
    const dps = s ? (power / s) : 0, eps = s ? energy / s : 0;
    return `<div class="mv"><span class="lv"></span><span class="mn"><b>${esc(fr)}${elite ? ' †' : ''}</b> ${badge(type)}</span><span class="ms">Puis. ${power} · ${fast ? 'Énergie +' : 'Énergie −'}${energy} · ${dec(s.toFixed(1))} s · DPS ${dec(dps.toFixed(1))}${fast ? ` · EPS ${dec(eps.toFixed(1))}` : ''}</span></div>`;
  };
  const PM = go.pvm && go.pvm.m || {};
  const moveRowPvp = (key, fast, elite) => { // v55: PvP (combats de dresseurs) — PvPoke
    const m = go.moves[key], v = PM[key]; if (!m) return '';
    const st = !v ? 'Pas de donnée PvP' : fast ? `Dégâts ${v[0]} · Énergie +${v[1]} · ${v[2]} tour${v[2] > 1 ? 's' : ''} · DPT ${dec((v[0] / v[2]).toFixed(1))} · EPT ${dec((v[1] / v[2]).toFixed(1))}`
      : `Dégâts ${v[0]} · Énergie −${v[1]} · DPE ${dec((v[0] / v[1]).toFixed(2))}`;
    return `<div class="mv"><span class="lv"></span><span class="mn"><b>${esc(m[0])}${elite ? ' †' : ''}</b> ${badge(m[1])}</span><span class="ms">${st}</span></div>`;
  };
  const rows = (fn, ks, fast, el) => (ks || []).map(k => fn(k, fast, el)).join('');
  const both = fn => [rows(fn, d.fm, true, false) + rows(fn, d.fe, true, true), rows(fn, d.cm, false, false) + rows(fn, d.ce, false, true)];
  const [fm, cm] = both(moveRowGo), [fp, cp] = both(moveRowPvp);
  const rs = go.pvm && go.pvm.ms && (go.pvm.ms[p.k] || (go.pvp && go.pvp.a && go.pvm.ms[go.pvp.a[p.k]]) || (p.c === 'sex' ? go.pvm.ms[String(p.id)] : null));
  const mvn = k => esc(go.moves[k]?.[0] || k);
  const rec = rs ? `<h3 class="mvh">Moveset recommandé</h3><ul class="plain gol pvrec">${[['g', 'Ligue Super'], ['u', 'Ligue Hyper'], ['m', 'Ligue Master']].filter(([l]) => rs[l]).map(([l, n]) => `<li><b>${n}</b> : ${mvn(rs[l][0])} + ${rs[l].slice(1).map(mvn).join(' / ')}</li>`).join('')}</ul>` : '';
  // v58: raid v2 (moveset le plus souvent n° 1, lignes par type, météo, capacités « + ») et Combats Max v1 — data/raid-moves.json v2
  const isEl = k => (d.fe || []).includes(k) || (d.ce || []).includes(k), mve = k => mvn(k) + (isEl(k) ? ' †' : '');
  const RD = go.rdm && go.rdm.v === 2 ? go.rdm : null, rr = RD && (RD.r[p.k] || (p.c === 'sex' ? RD.r[String(p.id)] : null));
  const ms2 = m => esc(m[0]) + ' + ' + esc(m[1]);
  const WXN = { sunny: '☀️ Ensoleillé', rainy: '🌧️ Pluvieux', partly: '⛅ Partiellement nuageux', cloudy: '☁️ Nuageux', windy: '💨 Venteux', snow: '❄️ Neige', fog: '🌫️ Brouillard' };
  const rLine = (lab, e) => `<li><b>${lab}</b> : ${ms2(e.m)} <span class="mute">(n° 1 contre ${e.w} des ${e.n} boss où il est utile)</span>${e.a ? `<br><span class="mute">≈ ${ms2(e.a)} : presque aussi bon</span>` : ''}</li>`;
  const rWx = e => { const it = Object.entries(e.x || {}).map(([w, [up, dn, n1, ms]]) => { const pt = [n1 ? `n° 1 contre ${n1} boss` : '', up >= dn + 5 ? `mieux classé contre ${up} boss` : '', ms ? `préférez ${esc(ms)}` : ''].filter(Boolean); return pt.length ? `<li>${WXN[w]} : ${pt.join(', ')}</li>` : ''; }).join('');
    return it ? `<details class="rdwx"><summary>Selon la météo (bonus ×1,2)</summary><ul class="plain gol">${it}</ul></details>` : ''; };
  // v60.5: « Selon le boss » = exhaustive list (data/raid-moves.json bl, rb), Normal / Obscur views, each boss links to its raid view in Classements
  const BL = RD && RD.bl && (RD.bl[p.k] || (p.c === 'sex' ? RD.bl[String(p.id)] : null)), rmk = i => RD.mvk[i];
  const bsSort = (L, B) => [...L].sort((x, y) => B[x[0]][1].localeCompare(B[y[0]][1], 'fr') || String(B[x[0]][2]).localeCompare(String(B[y[0]][2])));
  const rbLink = (j, pc, sh) => { const b = RD.rb[j]; return `<li><a href="#/classements" class="bslk" data-bsk="raid" data-bk="${esc(b[0] + '|' + b[2])}" data-bsh="${sh}">${esc(b[1])}</a> <span class="mute">${esc(b[2])} · ${pc} %</span></li>`; };
  const rView = (v, e) => { const G = BL && BL[v]; if (!G) return '<p class="note">Peu utile contre les boss de raid testés (moins de 60 % du meilleur partout).</p>'; const tot = G.reduce((a, g) => a + g[2].length, 0);
    return `<p class="note">Utile contre <b>${tot}</b> des ${RD.rb.length} boss de raid testés${G.length > 1 ? ', avec le moveset qui convient le mieux à chacun' : ''} :</p><ul class="plain gol pvrec rdty">${G.map(([f, c, L]) => `<li>${badge(go.moves[rmk(c)]?.[1] || 'normal')} <b>${mve(rmk(f))} + ${mve(rmk(c))}</b><details class="bsl"><summary><span class="bsn">${L.length} boss</span> <span class="bsmore">+ de détails</span></summary><ul class="plain bslist">${bsSort(L, RD.rb).map(([j, pc]) => rbLink(j, pc, v === 'o' ? 1 : 0)).join('')}</ul></details></li>`).join('')}</ul>${e ? (v === 'n' && e.p ? `<p class="note">Au Super Niveau Max Méga (attaque + ×1,3), préférez <b>${esc(e.p)}</b>.</p>` : '') + rWx(e) : ''}`; };
  const hasO = !!(BL && BL.o || rr && rr.o || d.shm), rvO = hasO && store.get('gorv', 'n') === 'o';
  const rrec = !RD || d.nost ? '' : `<h3 class="mvh">Selon le boss</h3>${hasO ? `<div class="seg rvseg" role="group"><button type="button" data-rvw="n" aria-pressed="${!rvO}">Normal</button><button type="button" data-rvw="o" aria-pressed="${rvO}">Obscur</button></div>` : ''}<div class="rdv" data-rdv="n"${rvO ? ' hidden' : ''}>${rView('n', rr && rr.n)}</div>${hasO ? `<div class="rdv" data-rdv="o"${rvO ? '' : ' hidden'}>${rView('o', rr && rr.o)}</div>` : ''}`;
  const MX = RD && RD.mx && RD.mx[p.k], ROLE = { A: 'Attaquant', T: 'Tank', H: 'Soigneur' };
  // v60.5: Combats Max = Max moves available + exhaustive list of the bosses where useful, by role (data/raid-moves.json bm, mb)
  // v60.17: official FR G-Max names (data/gmax-moves.json) also shown when the Gigamax is not yet in the rankings (e.g. Duralugon Gigamax)
  const MXN = MXN_ALL, GM = gmaxMoveOf(p);
  const fTy = [...(d.fm || []), ...(d.fe || [])].filter(k => go.moves[k]);
  const showMax = !!(MX || (p.c === 'gmax' && GM));
  const mxMoves = !showMax ? '' : `<h3 class="mvh">Attaques Max</h3><ul class="plain gol pvrec mxmv">${p.c === 'gmax' && GM ? `<li>${badge(GM[1])} <b>${esc(GM[0])}</b> <span class="mute">: attaque G-Max, remplace l’attaque Max quelle que soit l’attaque immédiate</span></li>` : fTy.map(k => { const t = go.moves[k][1]; return `<li>${mve(k)} → ${badge(t)} <b>${MXN[t]}</b></li>`; }).join('')}<li>${badge('normal')} <b>Gardomax</b> <span class="mute">: bouclier qui absorbe les dégâts</span></li><li>${badge('normal')} <b>Régémax</b> <span class="mute">: soigne toute l’équipe</span></li></ul>
        <p class="note">${p.c === 'gmax' && GM ? 'L’attaque immédiate ne sert qu’à remplir la jauge Max.' : `L’attaque Max prend le type de l’attaque immédiate.${GM ? ` Forme Gigamax : attaque unique <b>${esc(GM[0])}</b> (${esc(TYPE_FR[GM[1]] || GM[1])}), quelle que soit l’attaque immédiate.` : ''}`}</p>`;
  const BM = RD && RD.bm && RD.bm[p.k], mtl = b => b[2] >= 6 ? (/Gigamax/.test(b[1]) ? '6★' : 'Gigamax 6★') : (/Dynamax/.test(b[1]) ? '' : 'Dynamax ') + b[2] + '★';
  const mxL = (r, n) => { const G = BM && BM[r]; if (!G) return ''; const li = ([j, pc, k]) => { const b = RD.mb[j]; return `<li><a href="#/classements" class="bslk" data-bsk="max" data-bk="${esc(b[0])}" data-bro="${r}">${esc(b[1])}</a> <span class="mute">${mtl(b)} · ${pc} % · n° ${k}</span></li>`; };
    return `<ul class="plain gol pvrec mxty">${G.map(([f, c, L]) => { const T5 = bsSort(L.filter(x => x[2] <= 5), RD.mb), O = bsSort(L.filter(x => x[2] > 5), RD.mb);
      return `<li>${badge(go.moves[rmk(c)]?.[1] || 'normal')} <b>${mve(rmk(f))} + ${mve(rmk(c))}</b><details class="bsl"><summary><span class="bsn">utile contre ${L.length} boss</span> <span class="bsmore">+ de détails</span></summary>${T5.length ? `<ul class="plain bslist">${T5.map(li).join('')}</ul>` : ''}${O.length ? `<p class="bsh">${T5.length ? 'Aussi utile' : 'Utile'} (au moins 60 % du meilleur) :</p><ul class="plain bslist">${O.map(li).join('')}</ul>` : ''}</details></li>`; }).join('')}</ul>`; };
  const mxrec = showMax ? mxMoves + (MX ? `<h3 class="mvh">Movesets selon le boss</h3><ul class="plain gol pvrec mxrec">${'ATH'.split('').map(r => { const [f, c, n] = MX[r], lst = mxL(r, n); return `<li><b>${ROLE[r]}</b> : ${n ? `<span class="mute">(parmi les 5 meilleurs contre ${n} des ${RD.mxb} boss)</span>` : lst ? '<span class="mute">jamais dans les 5 meilleurs</span>' : '<span class="mute">peu utile dans ce rôle</span>'}${lst}</li>`; }).join('')}</ul>
        <p class="note">Chaque boss est rangé sous le moveset le plus efficace contre lui, parmi les ${RD.mxb} boss Dynamax et Gigamax testés (3★ à 6★) (niveau 40, Gardomax et Régémax niveau 3, sans esquive). Tank : jauge Max, tenue et bouclier ; soigneur : soins et survie. En combat Max, l’attaque rapide remplit la jauge ; son type donne celui de l’attaque Max (sauf Gigamax : attaque G-Max de type fixe). + de détails : les boss où il est parmi les 5 meilleurs, puis ceux où il atteint au moins 60 % du meilleur, avec le rang (n°) parmi tous les Pokémon testés ; touchez un boss pour voir ses équipes.</p>` : '') : '';
  const mvMode0 = store.get('gomvmode', 'raid'), mvMode = mvMode0 === 'pvp' ? 'pvp' : mvMode0 === 'max' && showMax ? 'max' : 'raid';
  const shadow = d.shm && go.moves[d.shm] ? `<p class="note">Obscur : ${esc(go.moves[d.shm][0])} · Purifié : ${esc(go.moves[d.pum]?.[0] || '—')}</p>` : '';
  const sh = d.nosh ? 'Non disponible (pas de shiny pour ce Gigamax pour l’instant)' : d.shf && TODAY < d.shf ? `Pas encore (à partir du ${frDate(d.shf)})` : d.sh ? (d.sh.length ? `Oui (${d.sh.map(s => ({ wild: 'sauvage', raid: 'raid', egg: 'œuf', evolution: 'évolution', research: 'recherche', photobomb: 'photobomb', alola: 'forme d’Alola', mega: 'Méga-Évolution d’un Pokémon shiny', max: 'Combats Max' }[s] || s)).join(', ')})` : 'Oui') : (p.c ? 'Non vérifié pour cette forme' : 'Non disponible');
  const types = d.t;
  const effB = `<section class="box"><h2>Faiblesses &amp; résistances <small class="cnt">GO</small></h2>${effHTML(types, 'go', DATA.charts[6])}${d.nost ? '' : '\n      <p class="note">Multiplicateurs de Pokémon GO (×1,6 par faiblesse, ×0,625 par résistance ; une immunité des jeux principaux compte comme une double résistance).</p>'}</section>`;
  // v43: GO blocks returned separately, placed by renderDetail in the chosen sheet order
  return {
    stats: d.nost ? `
    <section class="box gostats"><h2>Statistiques GO <small class="cnt">${esc(p.c ? p.n : '')}</small></h2><p class="note">Statistiques GO de cette Méga pas encore dans nos données (sortie récente) : elles apparaîtront à la prochaine mise à jour GO. Attaques ci-dessous = celles de la forme de base.</p></section>` : `
    <section class="box gostats"><h2>Statistiques GO <small class="cnt">${esc(p.c ? p.n : '')}</small></h2>
      <div class="kv kv3"><div><b>${d.a}</b><span>Attaque</span></div><div><b>${d.d}</b><span>Défense</span></div><div><b>${d.s}</b><span>Endurance</span></div></div>
      <div class="kv kv3 cpmax"><div><b>${fmt(goCp(d, 40))}</b><span>PC max niv. 40</span></div><div><b>${fmt(d.m50)}</b><span>PC max niv. 50</span></div><div><b>${fmt(d.m51)}</b><span>niv. 51 (meilleur compagnon)</span></div></div>
      <p class="note">PC max avec IV 15/15/15 = formule officielle avec le multiplicateur de PC du niveau (vérifiée : Mewtwo 4 724 au niv. 50). Niveau 40 : maximum avant les Bonbons L.</p></section><div class="pcslot" data-pck="${esc(p.k)}" data-pf="1"></div>`,
    pvp: d.nost ? '' : pvpHTML(p, go),
    eff: effB,
    candy: goCandyHTML(p),
    dispo: `
    <section class="box goinfo godispo${d.rgf ? ' nofold' : ''}"><h2>Disponibilité</h2>
      <ul class="plain gol">
        <li>Statut : <b>${goRel(d) ? 'disponible dans Pokémon GO' : d.rf ? `annoncé pour le ${frDate(d.rf)}` : 'pas encore sorti'}</b>${p.c === 'gmax' ? ' · Gigamax : capturé en Combat Max, ne peut pas être envoyé vers HOME' : goTemp(p) ? ` · ${p.c === 'primal' ? 'Primo-Résurgence' : 'Méga-Évolution'} temporaire (énergie), enregistrée au Pokédex GO à la première transformation` : ''}</li>
        ${d.rg ? `<li class="rgl">🌍 Exclusivité régionale : <b>${esc(d.rg)}</b>${d.rgm ? ' <span class="mute">(migrateur : échange parfois sa zone avec son pendant)</span>' : ''}</li>` : ''}
        ${d.fco ? `<li class="rgl">✂️ Obtention : <b>${esc(d.fco)}</b></li>` : ''}
        ${d.rgf ? d.rgf.map(([n, z]) => `<li class="rgl">🌍 ${esc(n)} : <b>${esc(z)}</b></li>`).join('') : ''}
        ${d.fch ? `<li class="rgl">✂️ ${esc(d.fch)}</li>` : ''}
        ${!d.fch || d.rg ? goTradeLi(p) : ''}${d.fch && d.rgf?.some(([, z]) => !/partout/.test(z)) ? `<li class="trl"><span class="trk">⇄</span> Échange requis (coupes régionales) : <b>échange hors de la région (hors événements)</b></li>` : ''}
        ${d.eg ? `<li>Éclosion d’œuf (pool actuel) : <b>${d.eg.map(e => eggDistLbl(e[0], e[1])).join(', ')}</b></li>` : ''}
        ${eggHistHTML(p, go)}
      </ul>
      <p class="note">Exclusivités régionales : liste vérifiée manuellement à chaque version de l’app ; des événements peuvent les rendre disponibles ailleurs temporairement. ${eggSeasonNote(go)} Un Pokémon sans mention d’œuf n’est pas dans le pool actuel ; il peut aussi manquer à l’historique (événements, sources incomplètes). Noms des saisons : <a href="https://www.pokepedia.fr/Liste_des_%C3%A9v%C3%A9nements_de_Pok%C3%A9mon_GO_(2026)" target="_blank" rel="noopener">Poképédia</a> (CC BY-NC-SA 3.0 FR).</p></section>`,
    shiny: `
    <section class="box shinybox goshiny"><h2>✨ Shiny <small class="cnt">GO</small></h2><ul class="plain gol"><li>Shiny : <b>${sh}</b></li></ul></section>`,
    moves: `
    <section class="box gomoves mv-${mvMode}"><h2>Attaques</h2>
      <div class="seg mvseg" role="tablist"><button type="button" data-mvm="raid" aria-pressed="${mvMode === 'raid'}">Raids &amp; arènes</button>${showMax ? `<button type="button" data-mvm="max" aria-pressed="${mvMode === 'max'}">Combats Max</button>` : ''}<button type="button" data-mvm="pvp" aria-pressed="${mvMode === 'pvp'}">Combats (PvP)</button></div>
      <div class="mvraid"><h3 class="mvh">Attaques rapides</h3><div class="mvs">${fm || '<p class="note">—</p>'}</div><h3 class="mvh">Attaques chargées</h3><div class="mvs">${cm || '<p class="note">—</p>'}</div>
${rrec}
        <p class="note">DPS = puissance ÷ durée.${RD && !d.nost ? ` Selon le boss : chaque boss de raid testé contre lequel ce Pokémon est utile (au moins 60 % du meilleur attaquant hors Méga ; dégâts par seconde pondérés par la survie, niveau 40, sans météo ni esquive), rangé sous le moveset qui lui convient le mieux ; % = part du meilleur. Touchez un boss pour voir ses équipes.` : ''}</p></div>
      ${showMax ? `<div class="mvmax">${mxrec}</div>` : ''}
      <div class="mvpvp"><h3 class="mvh">Attaques rapides</h3><div class="mvs">${fp || '<p class="note">—</p>'}</div><h3 class="mvh">Attaques chargées</h3><div class="mvs">${cp || '<p class="note">—</p>'}</div>${rec}
        <p class="note">1 tour = 0,5 s. DPT = dégâts par tour, EPT = énergie par tour, DPE = dégâts par point d’énergie. Moveset recommandé : classement PvPoke « overall »${go.pvm ? ` (au ${go.pvm.date.split('-').reverse().join('/')})` : ''}.</p></div>
      ${shadow}<p class="note">† : attaque exclusive (disponible via événement / MT élite).</p></section>`,
    comp: `
    <section class="box goinfo gocomp"><h2>Compagnon &amp; bonbons</h2>
      <ul class="plain gol">
        ${d.bd ? `<li>Distance compagnon : <b>${dec(d.bd)} km</b> par bonbon</li>` : ''}
        ${d.th ? `<li>Seconde attaque chargée : <b>${fmt(d.th[0])}</b> poussières d’étoiles + <b>${d.th[1]}</b> bonbons</li>` : ''}
        ${!d.bd && !d.th ? '<li>Pas de données de compagnon pour cette forme.</li>' : ''}
      </ul></section>`,
    dit: ditHTML(d)
  };
}
// v60.16: GO event costumes (interactive on the GO sheet, read-only on the overview). Empty when this form has none.
function costumesHTML(title) {
  const p = DET && DET.p, list = costumesOf(p);
  if (!list.length) return '';
  const edit = title === 'Costumes';
  const nC = list.filter(c => COSTUME_C.has(c.id)).length;
  const art = artOf(p);
  const cards = list.map(c => {
    const on = COSTUME_C.has(c.id), shOn = COSTUME_S.has(c.id);
    const src = c.img || art;
    const fb = esc(art);
    const bits = [];
    if (c.frs === 'en') bits.push('nom français non vérifié');
    else if (c.frs === 'ppe-unoff') bits.push('appellation non officielle');
    if (c.evo) bits.push('évolution uniquement');
    bits.push(c.sh ? 'Chromatique constaté' : 'Chromatique non constaté');
    const meta = bits.length ? `<small class="mute">${bits.join(' · ')}</small>` : '';
    const btns = edit
      ? `<div class="costacts"><button type="button" class="act cg costcg" data-cost="${esc(c.id)}" aria-pressed="${on}">${on ? BALL : BALL_OFF}<span class="t">Capturé</span></button>${c.sh ? `<button type="button" class="act sh costsh" data-cost="${esc(c.id)}" aria-pressed="${shOn}">✨ <span class="t">Shiny</span></button>` : ''}</div>`
      : `<p class="costst">${on ? 'Capturé' : 'Pas encore capturé'}${shOn ? ' · ✨ shiny' : ''}</p>`;
    const img = c.img
      ? `<img src="${esc(src)}" alt="" width="72" height="72" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.removeAttribute('referrerpolicy');this.src='${fb}';this.classList.add('costfallback')">`
      : `<img src="${esc(art)}" alt="" width="72" height="72" class="costfallback">`;
    return `<article class="costcard${on ? ' on' : ''}">${img}<div class="ct"><b>${esc(c.n)}</b>${meta}${btns}</div></article>`;
  }).join('');
  const note = edit
    ? 'Les costumes ne comptent pas dans la complétion Pokémon GO : ils forment un compteur à part, optionnel. Marquer un costume n’inscrit pas l’espèce comme capturée.'
    : 'Pour les marquer, choisissez le jeu « Pokémon GO ». Les costumes ne comptent pas dans la complétion.';
  return `<section class="box costbox"><h2>${title} <small class="cnt">${nC} / ${list.length}</small></h2><div class="costgrid">${cards}</div><p class="note">${note}</p></section>`;
}
// v60.19: GO Shadow / Purified (interactive on the GO sheet, read-only on the overview). Empty when this form has none.
function shadowHTML(title) {
  const p = DET && DET.p, info = shadowOf(p);
  if (!info) return '';
  const edit = title === 'Obscur & Purifié';
  const on = SHADOW_C.has(p.k), shOn = SHADOW_S.has(p.k), pu = PURIFIED.has(p.k);
  const date = info.d ? ` depuis le ${info.d.split('-').reverse().join('/')}` : '';
  const bits = [];
  bits.push(info.sh ? 'Chromatique Obscur constaté' : 'Chromatique Obscur non constaté');
  if (info.apex) bits.push('variante Apex aussi sortie (elle se purifie également, sans Frustration ni Retour)');
  const meta = `<small class="mute">${bits.join(' · ')}</small>`;
  const btns = edit
    ? `<div class="shadacts"><button type="button" class="act cg shadcg" data-shad="o" data-sk="${esc(p.k)}" aria-pressed="${on}">${on ? BALL : BALL_OFF}<span class="t">Obscur</span></button>${info.sh ? `<button type="button" class="act sh shadsh" data-shad="s" data-sk="${esc(p.k)}" aria-pressed="${shOn}">✨ <span class="t">Shiny</span></button>` : ''}<button type="button" class="act cg shadpu" data-shad="p" data-sk="${esc(p.k)}" aria-pressed="${pu}">${pu ? BALL : BALL_OFF}<span class="t">Purifié</span></button></div>`
    : `<p class="shadst">${on ? 'Obscur obtenu' : 'Pas encore obtenu en Obscur'}${shOn ? ' · ✨ shiny' : ''}${pu ? ' · Purifié obtenu' : ' · pas encore Purifié'}</p>`;
  const note = edit
    ? 'Les marques Obscur et Purifié ne comptent pas dans la complétion Pokémon GO : elles forment des compteurs à part, optionnels. Marquer un Obscur ou un Purifié n’inscrit pas l’espèce comme capturée. Tous les Pokémon Obscurs disponibles peuvent être purifiés.'
    : 'Pour les marquer, choisissez le jeu « Pokémon GO ». Les formes Obscur et Purifié ne comptent pas dans la complétion.';
  return `<section class="box shadbox"><h2>${title}</h2><p class="gol1">Disponible en Obscur${date}.</p>${meta}${btns}<p class="note">${note}</p></section>`;
}

function renderDetail() {
  const { p, sp, f, shared } = DET;
  if (GAME_BY[state.dgame] && TERA_G[state.dgame] && TERA7 == null && RAIDS !== false) {
    loadRaids().then(() => { if (DET && DET.p && DET.p.k === p.k) renderDetailKeepScroll(); }).catch(() => {});
  }

  const mode = state.dgame; // 'all' | 'home' | 'go' | game id
  const gm = GAME_BY[mode]; const isGo = mode === 'go';
  const gen = gm ? gm.g : 9;
  const key = ik(p);
  const types = isGo && f.go ? f.go.t : gm ? pickGen(f.pt, gen, f.t) : f.t;
  const c1 = TYPE_COLORS[types[0]], c2 = TYPE_COLORS[types[1] || types[0]];
  const flags = [p.lg && 'Légendaire', p.my && 'Fabuleux', isUB(p) && 'Ultra-Chimère', p.ba && 'Bébé', `Gén. ${GEN_LABELS[p.g]}`].filter(Boolean);
  const games = availGames(f);
  const goOk = goRel(f.go);
  const opts = sheetGameOpts(p, sp, games, goOk, mode);
  const ap = showFemArt && p.fe ? femP(p) : p; // v60.34 : illustration HOME par défaut (y compris shiny HOME)
  const regional = gm ? dexNumbers(sp, gm.id) : '';
  // v43: sheet order chosen per view; description, tracking and forms are placed in the template below
  // v55: one order for every view — identity (hero, taille, suivi, collection, formes) → statut / présence (P) → stats, faiblesses, talents (S)
  // → capture, reproduction, évolutions (C) → attaques (M) → cartes Pocket, descriptions et divers (D). Large blocks fold (applyFolds).
  let N = '', P = '', S = '', C = '', M = '', D = '', desc = '', size = ''; // v56: N = right after Formes (Évolutions, then Où le trouver)
  if (isGo && f.go && DET.go) {
    const g = goHTML(p, f, sp, shared, DET.go);
    desc = flavorHTML(sp, null, f);
    P = g.dispo + g.shiny; S = g.stats + g.eff;
    N = `<section class="box"><h2>Évolutions <small class="cnt">GO</small></h2>${evoHTML(p, f, 'go', null)}${g.candy ? `<ul class="plain gol">${g.candy}</ul>` : ''}<p class="note">Coûts en bonbons et conditions issus des données GO communautaires.</p></section>`; C = g.comp + g.dit;
    M = g.moves + g.pvp; D = shadowHTML('Obscur & Purifié') + costumesHTML('Costumes');
  } else {
    const sArr = gm ? pickGen(f.ps, gen, f.s) : f.s;
    const gen1 = gm && gen === 1;
    const chart = chartFor(gm ? gen : 9);
    const mode2 = 'main';
    const abE = abilityEff(f, gm, shared.ref, types, chart); // v31
    const goBox = goOk ? `<section class="box gobox"><h2>Pokémon GO</h2><p class="gol1">Disponible dans Pokémon GO${f.go.m50 ? ` · PC max niv. 50 : <b>${fmt(f.go.m50)}</b>` : ''}${f.go.bd ? ` · compagnon : <b>${dec(f.go.bd)} km</b>` : ''}</p><p><a href="#" class="golink" data-game="go">Voir les données Pokémon GO →</a></p></section>` : '';
    const E = etyHTML(sp);
    desc = flavorHTML(sp, gm, f);
    size = `<section class="box sizebox"><div class="kv"><div><b>${dec(f.h)} m</b><span>Taille</span></div><div><b>${dec(f.w)} kg</b><span>Poids</span></div></div></section>`;
    const regB = regional ? `<section class="box"><h2>Pokédex régional</h2><p class="rn-line">${regional}</p></section>` : '';
    const statsB = `<section class="box"><h2>Statistiques de base${gm ? ` <small class="cnt">${esc(gm.s)}</small>` : ''}</h2>${statsHTML(sArr, gen1)}
      <p class="note">${gm ? (gen1 ? 'Génération I : une seule stat Spécial. ' : '') + `Stats telles qu’en génération ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][gen]} (PokéAPI).` : 'Stats actuelles (dernière génération). Choisissez un jeu pour voir les stats de son époque.'}</p></section>`;
    const effB = `<section class="box nofold" id="effbox"><h2>Faiblesses &amp; résistances${gm ? ` <small class="cnt">${esc(gm.s)}</small>` : ''}</h2>
      ${effBlockHTML(types, chart, abE, gm, gm ? gen : 9)}
      <p class="note" id="effnote">${effNote(mode2, gm)}</p></section>`;
    const abB = (() => { const ab = abilitiesHTML(f, gm, shared.ref); return typeof ab === 'string' ? `<section class="box"><h2>Talents</h2>${ab}</section>` : `<section class="box"><h2>Talents <span class="cntb" title="${ab.n} talent${ab.n > 1 ? 's' : ''}">${ab.n}</span></h2>${ab.body}</section>`; })();
    const evoB = `<section class="box"><h2>Évolutions${gm ? ` <small class="cnt">${esc(gm.s)}</small>` : ''}</h2>${evoHTML(p, f, 'game', gm)}
      <p class="note">Conditions issues de PokéAPI${gm ? ' pour l’époque de ce jeu' : ' (dernière version)'} ; les Pokémon trop récents pour la génération choisie sont masqués. Les coûts en bonbons GO sont dans l’onglet Pokémon GO.</p></section>`;
    S = statsB + effB + abB;
    if (gm) { P = tradeBoxHTML(p, gm.id) + regB; N = evoB + encHTML(f, sp, gm, shared); C = heldHTML(f, gm, shared.ref) + shinyHTML(p, gm) + breedHTML(p, sp, gm); M = gmaxMoveHTML(p) + movesHTML(f, sp, gm, shared); D = E.ev; }
    else if (mode === 'home') { P = homeDexHTML(p) + homeSrcHTML(p, f, 'Compatibilité') + homeShinyHTML(p, f); N = evoB; }
    else { P = availHTML(sp, games, horsGames(p, sp).filter(g => !games.includes(g))) + homeSrcHTML(p, f) + goBox; N = evoB; C = breedHTML(p, sp, gm); M = gmaxMoveHTML(p); D = E.ety + E.ev + shadowHTML('Obscur & Purifié GO') + costumesHTML('Costumes GO'); } // « Présent dans »: overview only
  }
  $('#detail-view').innerHTML = navHTML(p, `<div class="gamebar dgbar"><label for="dgame">Jeu</label><select id="dgame" aria-label="Jeu">${opts}</select></div>`) + `
  <div class="detail">
    <div class="hero${sizeClass(p) ? ' ' + sizeClass(p) : ''}" style="--c1:${c1};--c2:${c2}">
      <div class="num">#${pad(p.id)}${p.c === 'sex' || p.l === 'Mâle' ? ' · ' + esc(p.l) : ''}</div>
      ${cryBtns(p)}
      ${artImg(ap, { id: 'heroimg', w: 256, lazy: false, shiny: showShinyArt, alt: p.n + (showFemArt && p.fe ? ' femelle' : '') })}
      ${spriteBtns(p)}
      ${p.sh ? `<button id="shbtn" class="shart" type="button" aria-pressed="${showShinyArt}" title="Afficher l’illustration shiny">✨ ${showShinyArt ? 'Normal' : 'Shiny'}</button>` : ''}
      ${p.fe ? `<button id="febtn" class="shart feart" type="button" aria-pressed="${showFemArt}" title="${showFemArt ? 'Afficher le mâle' : 'Afficher la femelle (différence d’apparence)'}">${showFemArt ? '♂ Mâle' : '♀ Femelle'}</button>` : ''}
      <h1>${esc(fullN(p))}</h1>
      ${namesHTML(p, sp)}
      <div class="badges">${types.map(t => `<a class="badge" href="#" data-type="${t}">${esc(TYPE_FR[t])}</a>`).join('')}</div>
      <div class="tags">${flags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    </div>
    ${size}
    ${baseNoteHTML(p)}
    <section class="box trackbox"><div class="trackinfo" id="trackinfo">${trackHTML(p)}</div></section>
    <div id="mycol">${myColHTML(p)}</div>
    ${formSwitcher(p, gm)}
    ${N}${P}${S}${C}${M}
    <div id="mypocket"></div>
    ${desc ? `<section class="box descbox"><h2>Pokédex${gm ? ` <small class="cnt">${esc(gm.s)}</small>` : ''}</h2>${desc}</section>` : ''}
    ${D}
    <p class="note disclaimer">Les données proviennent de PokéAPI, de Poképédia (CC BY-NC-SA 3.0 FR) et de sources communautaires : elles peuvent contenir des erreurs ou différer des jeux. Les données Pokémon GO sont communautaires et non officielles.</p>
  </div>`;
  setBarH(); initSheetGameMenu(); applyFolds(); pkSheet(p); setSprite(spriteMode, true); // v35: HOME (default) or the mode chosen on this sheet
  refreshEff();
}
// hero names: French (h1) → genus · English → Japanese · romaji
function namesHTML(p, sp) {
  const l1 = [sp && sp.gn, p.en].filter(Boolean).map((t, i, a) => (sp && sp.gn && i === 0) ? `<span class="gn">${esc(t)}</span>` : `<span lang="en" class="en">${esc(t)}</span>`).join(' · ');
  const l2 = p.ja ? `<span lang="ja" class="ja">${esc(p.ja)}</span>${p.ro ? ` · <span class="ro">${esc(p.ro)}</span>` : ''}` : '';
  return `<div class="genus">${l1}</div>${l2 ? `<div class="jname">${l2}</div>` : ''}`;
}
// v60.5 / v60.17: official French G-Max names (Pokémon Sword & Shield / Poképédia « Gigamax »). Fallback if data/gmax-moves.json is missing; boot overwrites from that file. [name, type]
const MXN_ALL = { normal: 'Normalomax', fire: 'Pyromax', water: 'Hydromax', grass: 'Phytomax', electric: 'Fulguromax', ice: 'Cryomax', fighting: 'Pugilomax', poison: 'Toxinomax', ground: 'Sismomax', flying: 'Aéromax', psychic: 'Psychomax', bug: 'Insectomax', rock: 'Lithomax', ghost: 'Spectromax', dragon: 'Dracomax', dark: 'Sinistromax', steel: 'Métallomax', fairy: 'Enchantomax' };
const GMAXMV = { '3-gmax': ['Fouet G-Max', 'grass'], '6-gmax': ['Fournaise G-Max', 'fire'], '9-gmax': ['Canonnade G-Max', 'water'], '12-gmax': ['Illusion G-Max', 'bug'], '25-gmax': ['Foudre G-Max', 'electric'], '52-gmax': ['Pactole G-Max', 'normal'], '68-gmax': ['Frappe G-Max', 'fighting'], '94-gmax': ['Hantise G-Max', 'ghost'], '99-gmax': ['Bulles G-Max', 'water'], '131-gmax': ['Résonance G-Max', 'ice'], '133-gmax': ['Câlin G-Max', 'normal'], '143-gmax': ['Récolte G-Max', 'normal'], '569-gmax': ['Pestilence G-Max', 'poison'], '809-gmax': ['Fonte G-Max', 'steel'], '812-gmax': ['Percussion G-Max', 'grass'], '815-gmax': ['Pyroball G-Max', 'fire'], '818-gmax': ['Gâchette G-Max', 'water'], '823-gmax': ['Rafale G-Max', 'flying'], '826-gmax': ['Ondes G-Max', 'psychic'], '834-gmax': ['Récif G-Max', 'water'], '839-gmax': ['Téphra G-Max', 'rock'], '841-gmax': ['Corrosion G-Max', 'grass'], '842-gmax': ['Nectar G-Max', 'grass'], '844-gmax': ['Enlisement G-Max', 'ground'], '849-amped-gmax': ['Choc G-Max', 'electric'], '849-low-key-gmax': ['Choc G-Max', 'electric'], '851-gmax': ['Combustion G-Max', 'fire'], '858-gmax': ['Sentence G-Max', 'fairy'], '861-gmax': ['Torpeur G-Max', 'dark'], '869-gmax': ['Cure G-Max', 'fairy'], '879-gmax': ['Percée G-Max', 'steel'], '884-gmax': ['Usure G-Max', 'dragon'], '892-single-strike-gmax': ['Coup Final G-Max', 'dark'], '892-rapid-strike-gmax': ['Multicoup G-Max', 'water'] };
function gmaxKeyOf(p) { // v60.17: resolves Charmilly (any cream → 869-gmax), Salarsen Grave → 849-amped-gmax, Shifours styles
  if (!p) return null;
  if (p.c === 'gmax') return p.k === '890-eternamax' ? null : p.k;
  if (GMAXMV[p.k + '-gmax'] || BY_KEY[p.k + '-gmax']) return p.k + '-gmax';
  const g = gmaxBtnsOf(p)[0]; return g && (GMAXMV[g.k] || BY_KEY[g.k]) ? g.k : null;
}
function gmaxMoveOf(p) { const k = gmaxKeyOf(p); return (k && GMAXMV[k]) || null; }
function gmaxMoveHTML(p) { // Épée / Bouclier and overview: official G-Max name on the Gigamax sheet
  const gm = gmaxMoveOf(p); if (!gm || p.c !== 'gmax') return '';
  return `<section class="box gmaxmv"><h2>Attaque G-Max</h2><ul class="plain gol pvrec mxmv"><li>${badge(gm[1])} <b>${esc(gm[0])}</b> <span class="mute">: attaque Gigamax exclusive, remplace l’attaque Max quelle que soit la capacité utilisée</span></li></ul><p class="note">Nom officiel français de Pokémon Épée et Bouclier, relevé sur <a href="https://www.pokepedia.fr/Gigamax" target="_blank" rel="noopener">Poképédia</a>.</p></section>`;
}
// v60.5: « Selon le boss » Normal / Obscur views (remembered) and boss links → Classements, raid or Combats Max view of that boss (« Équipes »)
document.addEventListener('click', e => { const b = e.target.closest('.rvseg [data-rvw]'); if (b) { const v = b.dataset.rvw; store.set('gorv', v);
    for (const s of document.querySelectorAll('.gomoves')) { s.querySelectorAll('[data-rvw]').forEach(x => x.setAttribute('aria-pressed', x.dataset.rvw === v)); s.querySelectorAll('[data-rdv]').forEach(x => { x.hidden = x.dataset.rdv !== v; }); } return; }
  const a = e.target.closest('a[data-bsk]'); if (!a) return;
  if (a.dataset.bsk === 'raid') { RK.s = 'raid'; RK.rv = 'b'; RK.boss = a.dataset.bk; RK.q = ''; if (a.dataset.bsh === '1') RK.sh = 1; } else { RK.s = 'max'; RK.mv = 'b'; RK.mb = a.dataset.bk; RK.ro = a.dataset.bro || RK.ro; }
  RK.bt = 't'; store.set('rank', { ...RK, q: '' }); });
// v55: GO moves Raid / PvP toggle, remembered (localStorage « gomvmode »)
document.addEventListener('click', e => { const b = e.target.closest('.mvseg [data-mvm]'); if (!b) return; const m = b.dataset.mvm; store.set('gomvmode', m);
  for (const s of document.querySelectorAll('.gomoves')) { const mm = m === 'max' && !s.querySelector('[data-mvm=max]') ? 'raid' : m; s.classList.toggle('mv-pvp', mm === 'pvp'); s.classList.toggle('mv-max', mm === 'max'); s.classList.toggle('mv-raid', mm === 'raid'); s.querySelectorAll('[data-mvm]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.mvm === m))); } });
// v55: large sheet blocks fold to a compact view (« Voir plus » / « Réduire »), state remembered per block title (localStorage « folds »: title → 1 = open)
const FOLD_H = 420;
const foldKey = sec => { const h = sec.querySelector('h2'); if (!h) return ''; const c = h.cloneNode(true); c.querySelectorAll('small,.cntb').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
function applyFolds() {
  const O = store.get('folds', {});
  for (const sec of document.querySelectorAll('#detail-view .detail section.box:not(.trackbox):not(.foldok):not(#formesbox):not(.nofold)')) {
    const k = foldKey(sec); if (!k) continue;
    if (sec.scrollHeight <= FOLD_H + 80) continue; // short enough: no fold
    sec.classList.add('foldok', 'fold'); sec.dataset.fold = k; sec.classList.toggle('open', !!O[k]);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'foldbtn'; b.setAttribute('aria-expanded', String(!!O[k])); b.textContent = O[k] ? 'Réduire ▲' : 'Voir plus ▼';
    b.onclick = () => { const on = !sec.classList.contains('open'), S = store.get('folds', {}); sec.classList.toggle('open', on); if (on) S[k] = 1; else delete S[k]; store.set('folds', S);
      b.textContent = on ? 'Réduire ▲' : 'Voir plus ▼'; b.setAttribute('aria-expanded', String(on)); if (!on) { const t = sec.getBoundingClientRect().top; if (t < 0) window.scrollBy(0, t - 70); } };
    sec.appendChild(b);
  }
}
function renderDetailKeepScroll() { const y = window.scrollY; renderDetail(); window.scrollTo(0, y); }
function homeSrcHTML(p, f, title = 'Transferts vers HOME') {
  if (p.bo) return ''; // battle-only variant: shown through the base form
  const av = homeAvailF(p, f), t = HOME_C.get(p.k) || [], sh = HOME_S.get(p.k) || [];
  if (!av.length) return '';
  const gav = av.filter(isGoldMark);
  return `<section class="box"><h2>${title} <small class="cnt">${gav.filter(m => t.includes(m)).length} / ${gav.length}</small></h2>` +
    `<p class="note" style="margin:0 0 6px">Une marque d’origine par jeu (et ses extensions) · ${homeIcon(true, HOME_C_T)} toutes les marques Switch + GO (les anciens jeux sont affichés mais ne comptent pas)${homeComplete(p, av) ? ' (complet)' : ''}. Pour cocher : « Pokémon HOME » ou le jeu dans le sélecteur.</p>` +
    `<ul class="plain homerows">${av.map(m => `<li class="${t.includes(m) ? 'on' : ''}">${omIcon(m)} ${esc(omName(m))} — ${t.includes(m) ? 'transféré' : 'pas transféré'}${isGoldMark(m) ? '' : ' <span class="mute">(ancien jeu, hors dorure)</span>'}${sh.includes(m) ? ' · ✨ shiny' : ''}</li>`).join('')}</ul></section>`;
}
// v47: HOME sheet, info-only blocks (no effect on marks / completion).
// « Dex national HOME » (after Formes): national nº, the species' HOME forms (no Megas / Primo / Gigamax / battle-only variants: not stored in HOME)
// with ✅ = at least one origin mark (HOME_C) / ⬜ = none, ✨ = shiny mark in HOME.
const homeForms = p => (FORMS[p.id] || [p]).filter(q => !q.bo && !['mega', 'primal', 'gmax'].includes(q.c) && (homeAvail(q).length || HOME_C.has(q.k)));
function homeDexHTML(p) {
  if (p.bo) return '';
  const L = homeForms(p); if (!L.length) return '';
  const done = L.filter(q => HOME_C.has(q.k)).length;
  const rows = L.map(q => { const on = HOME_C.has(q.k); return `<li class="${on ? 'on' : ''}${q.k === p.k ? ' cur' : ''}"><a href="#/p/${q.k}">${on ? '✅' : '⬜'} <span>${esc(L.length > 1 ? formLabel(q) : fullN(q))}</span></a>${HOME_S.has(q.k) ? ' · ✨ shiny' : ''}${q.k === p.k && L.length > 1 ? ' <span class="mute">(cette fiche)</span>' : ''}</li>`; }).join('');
  return `<section class="box" id="homedexbox"><h2>Dex national HOME <small class="cnt">#${pad(p.id)}</small></h2>` +
    `<p class="hdx1">N° national <b>#${pad(p.id)}</b> · <b>${L.length}</b> forme${L.length > 1 ? 's' : ''} dans HOME · <b>${done}</b> / ${L.length} enregistrée${done > 1 ? 's' : ''}</p>` +
    `<ul class="plain homerows hdxl">${rows}</ul><p class="note">Information seulement, sans effet sur les marques ni la complétion. ✅ = au moins une marque d’origine cochée dans « Pokémon HOME ». Méga-Évolutions, Gigamax et variantes de combat ne sont pas des formes stockées dans HOME.</p></section>`;
}
// « Shiny » (after Compatibilité): per HOME origin mark, can this form be caught shiny in one of its games (data/shiny.json, same status as the
// game sheets; GO = GO shiny data) → brought shiny to HOME. No mark possible = shiny lock everywhere (e.g. Zarude). Events are not counted.
function homeShinyHTML(p, f) {
  const S = DET.shiny; if (p.bo || !S) return '';
  const av = homeAvailF(p, f); if (!av.length) return '';
  const where = new Set(f.av || []), out = [];
  for (const m of av) {
    let st;
    if (m === 'go') { const d = f.go; st = !d || !goRel(d) ? null : d.nosh || !d.sh ? { k: 'no', t: d.sh === undefined && p.c ? 'non vérifié pour cette forme' : 'pas de shiny dans GO' } : d.shf && TODAY < d.shf ? { k: 'no', t: `pas encore (à partir du ${frDate(d.shf)})` } : { k: 'ok', t: 'shiny disponible dans GO' }; }
    else {
      const R = ORI[m].games.filter(g => where.has(g) && GAME_BY[g] && S.m[g]).map(g => ({ g, s: shinyStatus(p, GAME_BY[g], S) }));
      const ok = R.filter(r => r.s.cls === 'ok' || r.s.cls === 'part'), lock = R.filter(r => r.s.lock);
      st = !R.length ? null : ok.length ? { k: 'ok', t: `peut être shiny dans ${ok.map(r => GAME_BY[r.g].s).join(', ')}` } : lock.length ? { k: 'lock', t: `shiny lock dans ${lock.map(r => GAME_BY[r.g].s).join(', ')}` } : { k: 'no', t: 'pas de shiny dans ces jeux' };
    }
    if (st) out.push({ m, ...st });
  }
  if (!out.length) return '';
  const ok = out.filter(o => o.k === 'ok'), lockAll = !ok.length && out.some(o => o.k === 'lock'), mine = HOME_SH.has(p.k);
  const head = ok.length
    ? `<div class="shst ok"><span class="ic" aria-hidden="true">✔</span><span><b>Peut être ramené shiny dans HOME</b> depuis ${ok.map(o => `${omIcon(o.m)} ${esc(ORI[o.m].n)}`).join(' · ')}.</span></div>`
    : `<div class="shst lock"><span class="ic" aria-hidden="true">🔒</span><span>${lockAll ? '<span class="shlock">SHINY LOCK</span>' : ''}<b>${esc(fullN(p))} : impossible à obtenir shiny</b> dans les jeux compatibles HOME.</span></div>`;
  return `<section class="box shinybox" id="homeshbox"><h2>✨ Shiny <small class="cnt">HOME</small></h2>${head}` +
    `<ul class="plain homerows">${out.map(o => `<li class="${o.k === 'ok' ? 'on' : ''}">${omIcon(o.m)} ${esc(ORI[o.m].n)} — ${o.k === 'lock' ? '🔒 ' : ''}${esc(o.t)}</li>`).join('')}</ul>` +
    `<p class="note">Votre marque : ${mine ? '✨ shiny dans HOME' : 'pas marqué shiny dans HOME'}. Information seulement, sans effet sur la complétion. Selon les données shiny de chaque jeu (Poképédia, Bulbapedia) et de Pokémon GO ; les distributions événementielles ne sont pas comptées.</p></section>`;
}
function availHTML(sp, games, hors = []) {
  if (!games.length && !hors.length) return '';
  const rows = games.map(g => { const n = dexNumbers(sp, g); return `<li><a href="#" data-game="${g}">${gdot(g)}<span>${esc(GAME_BY[g].n)}</span></a>${n ? ` <span class="mute">${n}</span>` : ''}</li>`; }).join('');
  const hrows = hors.map(g => `<li><a href="#" data-game="${g}">${gdot(g)}<span>${esc(GAME_BY[g].n)}</span></a> <span class="mute">hors dex</span></li>`).join('');
  return `<section class="box"><h2>Présent dans <small class="cnt">${games.length} jeux</small></h2><ul class="plain avl">${rows}</ul>${hors.length ? `<h3 class="h3">Hors Pokédex régional <small class="cnt">${hors.length}</small></h3><ul class="plain avl">${hrows}</ul>` : ''}<p class="note">Selon les Pokédex régionaux (PokéAPI). « Hors dex » : obtenable par transfert, échange ou événement sans figurer dans le Pokédex régional (marques possibles, sans effet sur la complétion). Touchez un jeu pour voir ses données.</p></section>`;
}
function effNote(mode, gm) {
  return mode === 'go'
    ? 'Multiplicateurs de Pokémon GO (×1,6 par faiblesse, ×0,625 par résistance ; une immunité des jeux principaux compte comme une double résistance).'
    : `Multiplicateurs des jeux principaux (×2, ×½, immunités ×0)${gm ? ` — table des types de la génération ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][gm.g]}, types du jeu.` : ' — table des types actuelle (pour GO, choisissez Pokémon GO dans le sélecteur de jeu).'}`;
}
async function changeGame(g) {
  if (VDEX[g]) g = VDEX[g].game; // v30: « Hors dex » list / Méga-Dex entry of the sheet menu → its game
  state.dgame = g;
  if (g === 'go') { try { DET.go = await loadGo(); } catch { toast('Données GO indisponibles hors-ligne : ouvrez-les une fois avec une connexion.', 'err', 6500); state.dgame = 'all'; } }
  pickGame(state.dgame); sheetPref = state.dgame;
  renderDetail();
}
document.addEventListener('change', e => { if (e.target.id === 'dgame') { dgameRefocus = !!(MENUS.dgame && document.activeElement === MENUS.dgame.btn); changeGame(e.target.value); } });

document.addEventListener('click', e => {
  const t = e.target.closest('[data-type]');
  if (t) { // filter list by this type
    e.preventDefault();
    state.types = [t.dataset.type]; state.q = ''; $('#q').value = '';
    listScroll = 0; render(); location.hash = '#/';
    return;
  }
  const dg = e.target.closest('[data-game]');
  if (dg) { e.preventDefault(); changeGame(dg.dataset.game); window.scrollTo(0, 0); return; }
  const mt = e.target.closest('[data-mtab]');
  if (mt) { movesTab = mt.dataset.mtab; renderDetailKeepScroll(); return; }
  const cb = e.target.closest('.cry[data-cry]'); if (cb) { playCry(cb.dataset.cry, cb); return; }
  const sb = e.target.closest('#shbtn');
  if (sb) { showShinyArt = !showShinyArt; renderDetailKeepScroll(); return; }
  if (e.target.closest('#febtn')) { showFemArt = !showFemArt; renderDetailKeepScroll(); return; } // v44c: female image
  if (e.target.closest('#allforms')) { const p = DET && DET.p, c = sheetCtx(); if (!p || !c) return; for (const q of allFormsList(p, c)) if (!isCaught(q, c)) toggleMark(q, 'caught', c); refreshTrack(p); render(); return; }
  const slb = e.target.closest('#actbar .salg[data-sal]');
  if (slb) { const p = DET && DET.p; if (!p || !isSal(p) || slb.disabled) return; toggleSal(slb.dataset.sal, sheetCtx()); refreshTrack(p); render(); return; } // v44: Gigamax Aigüe / Grave
  const cgb = e.target.closest('#actbar .cg'), shb = e.target.closest('#actbar .sh');
  if (shb && DET && isSal(DET.p) && !shb.disabled) { const c = sheetCtx(); if (c === 'go' && DET.f && !goShinyOk(DET.f.go)) return; toggleSalShiny(c); refreshTrack(DET.p); render(); return; }
  if (cgb || shb) {
    const p = DET && DET.p; if (!p || (cgb || shb).disabled) return;
    if (cgb && sheetCtx() === 'go' && goTemp(p) && goMegaOn(p)) { CAUGHT_G.delete('go:' + p.k); SHINY_G.delete('go:' + p.k); MEGA_ENERGY.delete(energyId(p)); saveTrack(); } // v37c: untick clears both old marks
    else toggleMark(p, cgb ? 'caught' : 'shiny', sheetCtx()); refreshTrack(p); render();
    return;
  }
  const gemb = e.target.closest('#actbar .gem[data-mega]');
  if (gemb) {
    const p = DET && DET.p, m = BY_KEY[gemb.dataset.mega], c = sheetCtx(); if (!p || !m || !m.mb || gemb.disabled || !megaInGame(m, c)) return;
    toggleGem(m, c); refreshTrack(p); render(); // immediate: buttons, Mega capture/transfer state, counters
    return;
  }
  const hgb = e.target.closest('#actbar .hgmx[data-hgmax]');
  if (hgb) { const p = DET && DET.p, g = BY_KEY[hgb.dataset.hgmax]; if (!p || !g || hgb.disabled || sheetCtx() !== 'home') return; if (hgb.dataset.hsal) toggleSalHome(hgb.dataset.hsal); else toggleHomeGmax(g, mp(p, 'home')); refreshTrack(p); render(); return; } // v47: HOME base sheet ↔ HOME mark of the Gigamax sheet
  const gxb = e.target.closest('#actbar .gmx[data-gmax]');
  if (gxb) { const p = DET && DET.p, g = BY_KEY[gxb.dataset.gmax], c = sheetCtx(); if (!p || !g || gxb.disabled || !gmaxInGame(g, c)) return; if (gxb.dataset.sal) toggleSal(gxb.dataset.sal, c); else toggleMark(g, 'caught', c, p); refreshTrack(p); render(); return; } // base sheet ↔ Gigamax sheet (ticks this form)
  const dmb = e.target.closest('#actbar .dmx[data-dmax]');
  if (dmb) { const p = DET && DET.p; if (!p || p.k !== dmb.dataset.dmax || sheetCtx() !== 'go') return; // v38: Dynamax ⇒ caught in GO (unticking leaves Capturé)
    if (DYNAMAX.has(p.k)) DYNAMAX.delete(p.k); else { DYNAMAX.add(p.k); if (!CAUGHT_G.has(gkey('go', p))) toggleMark(p, 'caught', 'go'); } saveTrack(); refreshTrack(p); render(); return; }
  const ccb = e.target.closest('.costcg[data-cost], .costsh[data-cost]');
  if (ccb) { const id = ccb.dataset.cost, p = DET && DET.p; if (!id || !p || sheetCtx() !== 'go') return;
    if (ccb.classList.contains('costsh')) { if (COSTUME_S.has(id)) COSTUME_S.delete(id); else { COSTUME_S.add(id); COSTUME_C.add(id); } }
    else if (COSTUME_C.has(id)) { COSTUME_C.delete(id); COSTUME_S.delete(id); } else COSTUME_C.add(id);
    saveCostumes(); refreshTrack(p); render(); return; }
  const sdb = e.target.closest('.shadcg[data-sk], .shadsh[data-sk], .shadpu[data-sk]');
  if (sdb) { const k = sdb.dataset.sk, p = DET && DET.p, info = shadowOf(p); if (!k || !p || p.k !== k || !info || sheetCtx() !== 'go') return;
    if (sdb.classList.contains('shadsh')) { if (SHADOW_S.has(k)) SHADOW_S.delete(k); else { SHADOW_S.add(k); SHADOW_C.add(k); } }
    else if (sdb.classList.contains('shadpu')) { if (PURIFIED.has(k)) PURIFIED.delete(k); else PURIFIED.add(k); }
    else if (SHADOW_C.has(k)) { SHADOW_C.delete(k); SHADOW_S.delete(k); } else SHADOW_C.add(k);
    saveShadow(); refreshTrack(p); renderDetailKeepScroll(); render(); return; }
  const enb = e.target.closest('#actbar .energy');
  if (enb) { const p = DET && DET.p, m = BY_KEY[enb.dataset.energy]; if (!p || !m || !goTemp(m) || enb.disabled || sheetCtx() !== 'go') return; toggleEnergy(m); refreshTrack(p); render(); return; }
  const bab = e.target.closest('#actbar .baron, #actbar .barons');
  if (bab) { const p = DET && DET.p, c = sheetCtx(); if (!p || bab.disabled || !c) return; const sh = bab.classList.contains('barons'); if (c === 'home') toggleHomeBaron(p, sh); else toggleBaron(p, sh, c); refreshTrack(p); render(); return; }
  const hsl = e.target.closest('#actbar .hsalg[data-hsal], #actbar .hsalsh[data-hsal]');
  if (hsl) { const p = DET && DET.p; if (!p || !isSal(p) || hsl.disabled || sheetCtx() !== 'home') return; if (hsl.classList.contains('hsalsh')) toggleSalHomeShiny(hsl.dataset.hsal); else toggleSalHome(hsl.dataset.hsal); refreshTrack(p); render(); return; } // v47: Salarsen Gigamax HOME sheet
  const hsb = e.target.closest('#actbar .hsh');
  if (hsb) { const p = DET && DET.p; if (!p || hsb.disabled || sheetCtx() !== 'home') return; toggleHomeShiny(p); refreshTrack(p); render(); return; }
  const orb = e.target.closest('#actbar .ori[data-origin]');
  if (orb) { const p = DET && DET.p; if (!p || orb.disabled || sheetCtx() !== 'home') return; toggleHomeOrigin(p, orb.dataset.origin); refreshTrack(p); render(); return; }
  const lgb = e.target.closest('#trackinfo .lg');
  if (lgb) { const p = DET && DET.p; if (!p) return; CAUGHT.delete(ik(p)); SHINY.delete(ik(p)); store.set('caught', [...CAUGHT]); store.set('shiny', [...SHINY]); refreshTrack(p); render(); return; }
  const trb = e.target.closest('#actbar .tr');
  if (trb) { const p = DET && DET.p; if (!p || trb.disabled) return; toggleTransfer(p, false, sheetCtx()); refreshTrack(p); render(); return; }
  const f = e.target.closest('.dnav .fav');
  if (f) {
    const p = DET && DET.p; if (!p) return; const key = ik(p);
    FAVS.has(key) ? FAVS.delete(key) : FAVS.add(key);
    store.set('favs', [...FAVS]);
    f.setAttribute('aria-pressed', FAVS.has(key)); f.textContent = FAVS.has(key) ? '★' : '☆';
    render();
  }
});

/* ---------------- offline / PWA ---------------- */
function registerSW() {
  if (!('serviceWorker' in navigator)) { $('#offline').textContent = ''; return; }
  navigator.serviceWorker.register('sw.js').then(reg => { swWatch(reg); return navigator.serviceWorker.ready; }).then(() => {
    const metered = navigator.connection && (navigator.connection.saveData || navigator.connection.type === 'cellular');
    notesAfterUpdate();
    swDataVersion().then(() => showOffline()); // v34: the offline pack flag is only valid for the data cache it filled
    if (!store.get('imgsDoneF', false) && !metered) cacheImages(); // v60.35 : le pack shiny HOME n’est jamais lancé automatiquement
    else showOffline();
  }).catch(() => {});
}
// v30: in-app update prompt. A new sw.js installs in the background and WAITS; the banner asks, the tap activates it,
// and the page reloads once on controllerchange (only after that tap: first install / claim never reloads or shows the banner).
// Checks: app start (register), return to the app (visibilitychange — iPhone home-screen PWA), every 30 min.
let SW_REG = null, SW_ASKED = false, SW_RELOADING = false, SW_SHOWN = null;
function swAsk(w, type = 'VERSION') { // version + notes of the waiting worker (MessageChannel), null if it does not answer. v46: type 'NOTES' = its notes.json
  return new Promise(res => { const t = setTimeout(() => res(null), 2000); try { const ch = new MessageChannel(); ch.port1.onmessage = e => { clearTimeout(t); res(e.data); }; w.postMessage({ type }, [ch.port2]); } catch { clearTimeout(t); res(null); } });
}
function updPos() { const u = $('#upd'); if (!u) return; const b = $('#actbar'), fixed = b && b.getClientRects().length && getComputedStyle(b).position === 'fixed' && !$('#detail-view').hidden; u.style.bottom = fixed ? `calc(${b.offsetHeight + 12}px + env(safe-area-inset-bottom))` : ''; }
async function swOffer(w) {
  if (!navigator.serviceWorker.controller || !w || SW_SHOWN === w) return; // first install: nothing to replace
  SW_SHOWN = w;
  const info = await swAsk(w) || {};
  if (info.v && sessionStorage.getItem('updLater') === info.v) return; // « Plus tard » for this version: ask again next session
  let u = $('#upd');
  if (!u) { u = document.createElement('div'); u.id = 'upd'; u.setAttribute('role', 'status'); u.setAttribute('aria-live', 'polite'); document.body.appendChild(u); }
  u.className = 'toast ok upd';
  u.innerHTML = `<span class="ti" aria-hidden="true">↻</span><span class="tm"><b>Nouvelle version disponible</b>${info.v || info.notes ? `<small>${info.v ? esc(info.v) + (info.notes ? ' · ' : '') : ''}${info.notes ? 'Nouveautés : ' + esc(info.notes) : ''}</small>` : ''}<button type="button" class="link updnotes">Voir les notes de version</button></span><button type="button" class="updgo">Mettre à jour</button><button type="button" class="updx" aria-label="Plus tard">×</button>`;
  u.querySelector('.updgo').onclick = e => { SW_ASKED = true; e.currentTarget.disabled = true; e.currentTarget.textContent = 'Mise à jour…'; w.postMessage({ type: 'SKIP_WAITING' }); setTimeout(() => { if (!SW_RELOADING) { SW_RELOADING = true; location.reload(); } }, 6000); };
  u.querySelector('.updnotes').onclick = async () => { const n = await swAsk(w, 'NOTES'); notesShow(Array.isArray(n) ? n : null, info.v); }; // v46: notes of the NEW version (its own cache), else the current list
  u.querySelector('.updx').onclick = () => { u.classList.remove('on'); if (info.v) sessionStorage.setItem('updLater', info.v); };
  updPos(); requestAnimationFrame(() => u.classList.add('on'));
}
function swWatch(reg) {
  SW_REG = reg;
  if (reg.waiting) swOffer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') swOffer(reg.waiting || w); }); });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!SW_ASKED || SW_RELOADING) return; SW_RELOADING = true; location.reload(); });
  setInterval(swCheck, 30 * 60 * 1000);
}
function swCheck() { if (SW_REG && navigator.onLine !== false) SW_REG.update().then(() => { if (SW_REG.waiting) swOffer(SW_REG.waiting); }).catch(() => {}); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') swCheck(); });
addEventListener('hashchange', () => setTimeout(updPos, 120));
// v45: list jump buttons ⬆︎ / ⬇︎ (bottom-right, above the iPhone home indicator / rounded corners). Shown once the list is scrolled a bit;
// ⬆︎ hidden at the top, ⬇︎ hidden once the last entry is in view. Cards use content-visibility:auto (estimated heights) → the ⬇︎ jump re-aims
// at the last card for a few frames until it really sits at the bottom of the screen.
const JUMP_IC = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d ? 'M12 5v13M6 12l6 6 6-6' : 'M12 19V6M6 12l6-6 6 6'}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function jumpEls() {
  let w = $('#jump'); if (w) return w;
  w = document.createElement('div'); w.id = 'jump'; w.className = 'jump';
  w.innerHTML = `<button id="jumpup" type="button" aria-label="Remonter en haut de la liste" title="Haut de la liste">${JUMP_IC(0)}</button><button id="jumpdn" type="button" aria-label="Descendre en bas de la liste" title="Bas de la liste">${JUMP_IC(1)}</button>`;
  document.body.appendChild(w);
  $('#jumpup').addEventListener('click', () => { window.scrollTo({ top: 0, behavior: 'instant' }); updJump(); });
  $('#jumpdn').addEventListener('click', jumpBottom);
  return w;
}
const lastCard = () => { const c = $('#results').lastElementChild; return c && c.classList.contains('card') ? c : null; };
function lastTarget() { const c = lastCard(); if (!c) return null; const r = c.getBoundingClientRect(); return Math.max(0, Math.round(scrollY + r.bottom - innerHeight + 12)); }
function jumpBottom() {
  let n = 0;
  const go = () => { const t = lastTarget(); if (t === null) return; if (Math.abs(scrollY - t) > 1) window.scrollTo({ top: t, behavior: 'instant' }); if (++n < 8) requestAnimationFrame(go); else updJump(); };
  go();
}
function updJump() {
  const w = jumpEls(), lv = $('#list-view'), c = lastCard();
  const on = !lv.hidden && !!c && document.documentElement.scrollHeight > innerHeight * 2;
  const top = scrollY < 240, atEnd = !c || c.getBoundingClientRect().bottom <= innerHeight + 4;
  $('#jumpup').classList.toggle('show', on && !top);
  $('#jumpdn').classList.toggle('show', on && !top && !atEnd);
}
{ let raf = 0; const q = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; updJump(); }); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); addEventListener('hashchange', () => setTimeout(updJump, 60)); }
let caching = false;
// v34: « packDone2 » stores the DATA_VERSION whose cache was filled (old value true = unknown). A new DATA_VERSION empties the data cache
// (sw.js activate) → the ✓ disappears and the download button comes back. DATA_DV = version reported by the active service worker.
let DATA_DV = null;
async function swDataVersion() { const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) return null; const r = await swAsk(c); DATA_DV = (r && r.dv) || null; return DATA_DV; }
const packOk = () => { const v = store.get('packDone2', false); return !!v && DATA_DV !== null && v === DATA_DV; };
function showOffline(msg) {
  const imgs = store.get('imgsDoneF', false), pack = packOk();
  const hsDone = store.get('hsDone', false) || (HS_STATE && HS_STATE.total > 0 && HS_STATE.have === HS_STATE.total);
  const hsHave = HS_STATE ? HS_STATE.have : 0, hsTotal = HS_STATE ? HS_STATE.total : 0, hsRest = HS_STATE ? HS_STATE.missing.length : 0;
  const hsLine = (() => {
    if (hsDone) return '<p style="margin:0">✓ Illustrations shiny HOME déjà téléchargées (~16,4 Mo).</p><p style="margin:8px 0 0"><button type="button" id="dlhsx">Supprimer les illustrations shiny HOME du cache</button></p>';
    if (hsHave > 0 && hsTotal) {
      const restMo = (16.4 * hsRest / hsTotal).toFixed(1).replace('.', ',');
      return `<p style="margin:0"><button type="button" id="dlhs">Télécharger les illustrations shiny HOME restantes (~${restMo} Mo, ${hsHave}/${hsTotal} déjà en cache)</button></p><p style="margin:8px 0 0"><button type="button" id="dlhsx">Supprimer les illustrations shiny HOME du cache</button></p>`;
    }
    return '<p style="margin:0"><button type="button" id="dlhs">Télécharger les illustrations shiny HOME (~16,4 Mo)</button></p>';
  })();
  $('#offline').innerHTML = msg || [
    imgs ? '<p style="margin:0">✓ Images des Pokémon et de leurs formes enregistrées pour le hors-ligne (rendus HOME, ou sprite officiel s’il n’existe pas de rendu HOME).</p>' : '<p style="margin:0"><button id="dl">Télécharger les images des Pokémon et de leurs formes (~17 Mo, rendus HOME)</button></p>',
    pack ? '<p>✓ Formes, fiches détaillées, jeux et Pokémon GO disponibles hors-ligne.</p>' : '<p><button id="dl2">Télécharger les formes et toutes les fiches (~35 Mo)</button></p>',
    hsLine,
    hsDone
      ? '<p class="note">Vous pouvez supprimer ce pack à tout moment. Les illustrations s’enregistreront à nouveau si vous les ouvrez, ou si vous retéléchargez le pack. Sur iPhone, iOS peut limiter ou effacer ce cache si le stockage est insuffisant.</p>'
      : '<p class="note">Optionnel : ce pack n’est jamais téléchargé automatiquement. Les shiny que vous avez déjà ouverts sont réutilisés, sans doublon. À défaut, les illustrations shiny ne sont enregistrées que lorsque vous les ouvrez. Sur iPhone, iOS peut limiter ou effacer ce cache si le stockage est insuffisant.</p>'
  ].join('');
  const b = $('#dl'); if (b) b.onclick = cacheImages;
  const b2 = $('#dl2'); if (b2) b2.onclick = cachePack;
  const bh = $('#dlhs'); if (bh) bh.onclick = cacheShinyHome;
  const bx = $('#dlhsx'); if (bx) bx.onclick = uncacheShinyHome;
  if (!msg) queueHsVerify();
}
async function runPool(urls, n, label) {
  let done = 0, fail = 0; const q = urls.slice();
  const next = async () => {
    while (q.length) {
      const u = q.shift();
      try { const r = await fetch(u); if (!r.ok) throw 0; await r.arrayBuffer(); } catch { fail++; }
      if (++done % 25 === 0) showOffline(`<p style="margin:0">${label} : ${done}/${urls.length}…</p>`);
    }
  };
  await Promise.all(Array.from({ length: n }, next));
  return fail;
}
async function cacheImages() {
  if (caching) return; caching = true;
  const fail = await runPool([...new Set([...E.map(p => artOf(p)), ...E.filter(p => p.fe).map(p => artOf(femP(p)))])], 4, 'Téléchargement des images');
  caching = false;
  if (!fail) store.set('imgsDoneF', true);
  showOffline();
}
async function cachePack() {
  if (caching) return; caching = true;
  const urls = [...E.filter(p => p.c).map(p => artOf(p)), ...E.filter(p => p.hh).map(p => `img/${p.k}.webp`), ...E.filter(p => p.fe).flatMap(p => [artOf(femP(p)), `img/${p.fe.k}.webp`]), ...Array.from({ length: 1025 }, (_, i) => `data/sp/${i + 1}.json`),
    'data/evo.json', 'data/moves.json', 'data/ref.json', 'data/shiny.json', 'data/desc.json', 'data/go.json', 'data/pvp.json', 'data/pvp-moves.json', 'data/rank-pvp.json', 'data/rank-raid.json', 'data/rank-max.json', 'data/rank-rocket.json', 'data/raid-bosses.json', 'data/boss-schedule.json', 'data/raid-moves.json', 'data/tm.json', 'data/loc.json', 'data/mega-energy.json', 'data/pocket.json', 'data/costumes.json', 'data/gmax-moves.json', 'data/shadow.json', 'data/go-eggs.json', 'data/raids.json', 'data/tera7.json', 'data/rank-sv-raid.json', 'data/learn-index.json', 'data/loc-index.json', ...GAMES.map(g => `data/dex/${g.id}.json`), ...Object.values(VDEX).filter(v => v.file).map(v => `data/dex/${v.file}.json`)];
  const fail = await runPool(urls, 5, 'Téléchargement des formes et fiches');
  caching = false;
  if (!fail) { await swDataVersion().catch(() => null); store.set('packDone2', DATA_DV || false); }
  showOffline();
}
// v60.35 : pack optionnel des rendus shiny HOME (jamais automatique). Réutilise le cache pokedex-img déjà rempli à la demande.
let HS_STATE = null, HS_VERIF = false;
const HS_SKIP = /\/25-(alola|hoenn|kalos|original|sinnoh|unova|world)-cap\.webp$/;
function shinyHomeUrls() {
  const out = [];
  const add = p => { if (p && p.hs && p.sh) out.push(`img/hs/${p.k}.webp`); };
  for (const p of E) { add(p); if (p.fe) add(femP(p)); }
  return [...new Set(out)].filter(u => !HS_SKIP.test(u));
}
async function hsMatch(c, u) {
  return (await c.match(u)) || (await c.match(new URL(u, location.href).href));
}
async function hsCacheState() {
  const urls = shinyHomeUrls();
  if (!('caches' in window)) return { total: urls.length, have: 0, missing: urls.slice() };
  const c = await caches.open('pokedex-img');
  const missing = [];
  let have = 0;
  for (const u of urls) {
    const hit = await hsMatch(c, u);
    if (hit && hit.ok) have++; else missing.push(u);
  }
  return { total: urls.length, have, missing };
}
function queueHsVerify() {
  if (HS_VERIF || caching) return;
  HS_VERIF = true;
  hsCacheState().then(st => {
    HS_VERIF = false;
    const prev = HS_STATE;
    HS_STATE = st;
    if (st.total && st.have === st.total) store.set('hsDone', true);
    else if (store.get('hsDone', false) && st.have < st.total) store.set('hsDone', false);
    const same = prev && prev.have === st.have && prev.total === st.total && prev.missing.length === st.missing.length;
    if (!same && !caching) showOffline();
  }).catch(() => { HS_VERIF = false; });
}
async function cacheShinyHome() {
  if (caching) return;
  caching = true;
  const urls = shinyHomeUrls();
  let st = await hsCacheState();
  HS_STATE = st;
  const progress = d => showOffline(`<p style="margin:0">Téléchargement des illustrations shiny HOME : ${d}/${st.total}…</p>`);
  progress(st.have);
  let quota = false, done = st.have;
  const q = st.missing.slice();
  const next = async () => {
    while (q.length && !quota) {
      const u = q.shift();
      try {
        if ('caches' in window) {
          const c = await caches.open('pokedex-img');
          const hit = await hsMatch(c, u);
          if (hit && hit.ok) { done++; if (done % 25 === 0 || !q.length) progress(done); continue; }
        }
        const r = await fetch(u);
        if (!r.ok) throw 0;
        await r.arrayBuffer();
      } catch (e) {
        if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) { quota = true; q.length = 0; break; }
      }
      done++;
      if (done % 25 === 0 || !q.length) progress(done);
    }
  };
  try { await Promise.all(Array.from({ length: 4 }, next)); }
  catch (e) { if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) quota = true; }
  st = await hsCacheState();
  HS_STATE = st;
  caching = false;
  if (st.have === st.total && st.total) { store.set('hsDone', true); showOffline(); }
  else if (quota) {
    store.set('hsDone', false);
    showOffline(`<p style="margin:0">Stockage insuffisant : ${st.have}/${st.total} illustrations shiny HOME enregistrées. Libérez de l’espace sur votre appareil, puis réessayez. Les fichiers déjà présents sont conservés.</p><p style="margin:8px 0 0"><button type="button" id="dlhs">Reprendre le téléchargement</button></p>`);
    const bh = $('#dlhs'); if (bh) bh.onclick = cacheShinyHome;
  } else { store.set('hsDone', false); showOffline(); }
}
async function uncacheShinyHome() {
  if (caching) return;
  caching = true;
  showOffline('<p style="margin:0">Suppression des illustrations shiny HOME…</p>');
  try {
    if ('caches' in window) {
      const c = await caches.open('pokedex-img');
      const keys = await c.keys();
      await Promise.all(keys.filter(req => /\/img\/hs\//.test(req.url)).map(req => c.delete(req)));
    }
  } catch {}
  store.set('hsDone', false);
  HS_STATE = await hsCacheState().catch(() => null);
  caching = false;
  showOffline();
}
// v46: « Notes de version » (notes.json, newest first) = sub-panel of the ☰ menu; also opened from the update banner and once after an update.
const NOTE_MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const noteDate = d => { const [y, m, j] = String(d).split('-').map(Number); return y && m && j ? `${j} ${NOTE_MOIS[m - 1]} ${y}` : ''; };
let NOTES_DATA = null;
async function loadNotes() { if (!NOTES_DATA) try { const r = await fetch('notes.json'); if (r.ok) NOTES_DATA = await r.json(); } catch {} return NOTES_DATA; }
function renderNotes(list, hi) {
  const el = $('#mnotes');
  if (!Array.isArray(list) || !list.length) { el.innerHTML = '<p class="note">Notes indisponibles pour le moment (connexion nécessaire la première fois).</p>'; return; }
  el.innerHTML = list.map(n => `<section class="msec nv${n.v === hi ? ' cur' : ''}"><h3><span class="nvv">${esc(n.v)}</span>${n.v === hi ? '<span class="nvnew">Nouveau</span>' : ''}<span class="nvd">${esc(noteDate(n.d))}</span></h3><ul>${(n.l || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('');
}
async function menuNotes(on, list, hi) {
  if (!$('#mnotes')) return;
  $('#mmain').hidden = on; $('#mnotes').hidden = !on; $('#menuprev').hidden = !on; $('#menutitle').textContent = on ? 'Notes de version' : 'Menu';
  if (on) { renderNotes(list || await loadNotes(), hi); $('#menu').scrollTop = 0; $('#menuprev').focus({ preventScroll: true }); }
}
function notesShow(list, hi) { menuOpen(true); menuNotes(true, list, hi); }
async function notesAfterUpdate() { // once per new version: « vXX installée · Voir les notes »
  const c = navigator.serviceWorker && navigator.serviceWorker.controller, w = c || (SW_REG && SW_REG.active); if (!w) return;
  const r = await swAsk(w); if (!r || !r.v) return;
  const seen = store.get('seenV', null); store.set('seenV', r.v);
  if (!c || seen === r.v) return; // first install: nothing new to announce
  toast(`Version ${r.v} installée.`, 'ok', 9000);
  const t = $('#toast .tm'); if (!t) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'link tnotes'; b.textContent = 'Voir les notes de version';
  b.onclick = () => { $('#toast').classList.remove('on'); notesShow(null, r.v); }; t.appendChild(b);
}
// v45: ☰ menu (top bar, list view): offline pack, export / import, legend, version. Closes on ✕, outside tap, Escape, navigation.
function menuOpen(on) {
  const m = $('#menu'), bk = $('#menuback'), b = $('#menubtn'); if (!m || m.hidden === !on) return;
  m.hidden = bk.hidden = !on; b.setAttribute('aria-expanded', on);
  if (on) { menuNotes(false); menuVersion(); updateGoCostMenu(); $('#menux').focus({ preventScroll: true }); } else if (document.activeElement && m.contains(document.activeElement)) b.focus({ preventScroll: true });
}
// v46: « 🐞 Signaler un bug / proposer une idée » = mailto: with version, current view / sheet and device, rebuilt on menu open and on tap (synchronous, so iOS Safari opens Mail)
const BUG_TO = 'pokedexsigjouea@gmail.com';
let APP_VER = null;
function bugMail() {
  const v = APP_VER && APP_VER.v, dv = APP_VER && APP_VER.dv;
  const sheet = !$('#detail-view').hidden && DET && DET.p ? `${fullN(DET.p)} #${pad(DET.p.id)} (${DET.p.k})` : 'aucune';
  const vd = state.vdex && VDEX[state.vdex];
  const view = [vd ? vd.s : trackName() || 'Tous les jeux', state.view === 'grid' ? 'grille' : 'liste', state.forms ? 'formes affichées' : 'formes masquées', state.q ? `recherche « ${state.q} »` : ''].filter(Boolean).join(' · ');
  const sc = window.screen || {}, inst = (matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const body = [
    'Décris le problème ou ton idée :', '', '', '',
    'Si c’est un bug, comment le reproduire :', '', '', '',
    '———— Infos ajoutées automatiquement ————',
    `Version : ${v || 'inconnue'} · données ${dv || '—'}`,
    `Vue : ${view}`,
    `Fiche : ${sheet}`,
    `Écran : ${sc.width || '?'}×${sc.height || '?'} (×${window.devicePixelRatio || 1}) · fenêtre ${innerWidth}×${innerHeight} · appli installée : ${inst ? 'oui' : 'non'}`,
    `Appareil : ${navigator.userAgent}`,
  ].join('\r\n');
  const subject = `Pokédex${v ? ' ' + v : ''} – bug ou idée`;
  return `mailto:${BUG_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
function bugHref() { const a = $('#bugbtn'); if (a) try { a.href = bugMail(); } catch { a.href = 'mailto:' + BUG_TO; } }
async function menuVersion() {
  const el = $('#appver'); if (!el) return;
  bugHref();
  const w = navigator.serviceWorker && (navigator.serviceWorker.controller || (SW_REG && SW_REG.active));
  const r = w ? await swAsk(w) : null;
  if (r && r.v) { APP_VER = r; bugHref(); }
  el.textContent = r && r.v ? `Application ${r.v} · données ${r.dv || '—'}` : 'Version inconnue (application pas encore installée)';
}
(() => {
  const b = $('#menubtn'); if (!b) return;
  b.addEventListener('click', () => menuOpen($('#menu').hidden));
  $('#menux').addEventListener('click', () => menuOpen(false));
  $('#notesbtn').addEventListener('click', () => menuNotes(true));
  $('#menuprev').addEventListener('click', () => { menuNotes(false); $('#notesbtn').focus({ preventScroll: true }); });
  $('#menuback').addEventListener('click', () => menuOpen(false));
  $('#bugbtn').addEventListener('click', bugHref); // default navigation follows with the fresh href
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#menu').hidden) { e.preventDefault(); if (!$('#mnotes').hidden) { menuNotes(false); $('#notesbtn').focus({ preventScroll: true }); } else menuOpen(false); } }); // v46: Escape in the notes = back to the menu
  addEventListener('hashchange', () => menuOpen(false));
})();
boot();

// Mouse wheel scrolls the type chips horizontally when they overflow
(() => {
  const c = document.getElementById('typechips');
  if (!c) return;
  c.addEventListener('wheel', e => {
    if (c.scrollWidth > c.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      c.scrollLeft += e.deltaY; e.preventDefault();
    }
  }, { passive: false });
})();

/* ---------------- backup / restore (captures, shiny, favoris) ---------------- */
(() => {
  const ex = document.getElementById('export'), im = document.getElementById('import');
  if (!ex || !im) return;
  ex.addEventListener('click', () => {
    const data = { sal_h47: 1, favs: [...FAVS], caught: [...CAUGHT], shiny: [...SHINY], caught_g: [...CAUGHT_G], shiny_g: [...SHINY_G], home_g: [...TRANS_G], homeshiny_g: [...STRANS_G], home_o: [...HOME_O], home_og: [...HOME_OG], home_sh: [...HOME_SH], baron_g: [...BARON_G], barons_g: [...BARONS_G], home_b: [...HOME_B], home_bs: [...HOME_BS], mega_gems: [...MEGA_GEMS], mega_energy: [...MEGA_ENERGY], go_dynamax: [...DYNAMAX], go_costumes: [...COSTUME_C], go_costumes_s: [...COSTUME_S], go_shadow: [...SHADOW_C], go_shadow_s: [...SHADOW_S], go_purified: [...PURIFIED], collection: COLL, pocket: PKQ };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    const l = document.createElement('a'); l.href = url; l.download = 'pokedex-sauvegarde.json'; l.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  im.addEventListener('change', async () => {
    try {
      const d = JSON.parse(await im.files[0].text());
      const ids = x => Array.isArray(x) ? x.filter(validId) : [];
      ids(d.favs).forEach(n => FAVS.add(n)); ids(d.caught).forEach(n => CAUGHT.add(n)); ids(d.shiny).forEach(n => SHINY.add(n));
      const mk = x => Array.isArray(x) ? x.filter(markValid) : [];
      mk(d.caught_g).forEach(n => CAUGHT_G.add(n)); mk(d.shiny_g).forEach(n => { SHINY_G.add(n); CAUGHT_G.add(n); });
      const mt = x => Array.isArray(x) ? x.filter(transValid) : [];
      mt(d.home_g).forEach(n => { TRANS_G.add(n); CAUGHT_G.add(n); }); mt(d.homeshiny_g).forEach(n => { STRANS_G.add(n); TRANS_G.add(n); CAUGHT_G.add(n); SHINY_G.add(n); });
      // v22 origin marks; an older backup (home_g only) is converted game → origin mark (set from a game)
      const kOk = k => !!(BY_KEY[k] || FEM_OF[k] || k === SAL_G); // v44c: old female keys are migrated after the import
      const om = x => Array.isArray(x) ? x.filter(v => typeof v === 'string' && ORI[v.slice(0, v.indexOf(':'))] && kOk(v.slice(v.indexOf(':') + 1))) : [];
      if (Array.isArray(d.home_sh)) d.home_sh.filter(k => typeof k === 'string' && kOk(k)).forEach(k => HOME_SH.add(k)); else mt(d.homeshiny_g).forEach(n => HOME_SH.add(n.slice(n.indexOf(':') + 1)));
      mk(d.baron_g).forEach(n => { BARON_G.add(n); CAUGHT_G.add(n); }); mk(d.barons_g).forEach(n => { BARONS_G.add(n); BARON_G.add(n); SHINY_G.add(n); CAUGHT_G.add(n); }); // v25
      const fk = x => Array.isArray(x) ? x.filter(k => typeof k === 'string' && kOk(k)) : [];
      fk(d.home_b).forEach(k => HOME_B.add(k)); fk(d.home_bs).forEach(k => HOME_BS.add(k));
      if (Array.isArray(d.home_o)) { om(d.home_o).forEach(n => HOME_O.add(n)); om(d.home_og).forEach(n => { if (HOME_O.has(n)) HOME_OG.add(n); }); }
      else [...mt(d.home_g), ...mt(d.homeshiny_g)].forEach(n => { const i = n.indexOf(':'), m = originOf(n.slice(0, i)); if (m) { HOME_O.add(m + n.slice(i)); HOME_OG.add(m + n.slice(i)); } });
      if (Array.isArray(d.mega_gems)) d.mega_gems.filter(x => typeof x === 'string').map(x => x.includes(':') ? x : 'za:' + x).filter(x => { const i = x.indexOf(':'), k = x.slice(i + 1); return GAME_BY[x.slice(0, i)] && BY_KEY[k] && BY_KEY[k].mb; }).forEach(x => MEGA_GEMS.add(x));
      if (Array.isArray(d.mega_energy)) d.mega_energy.map(String).filter(k => /^\d+(-[xyz])?$/.test(k)).forEach(k => MEGA_ENERGY.add(k));
      if (Array.isArray(d.go_dynamax)) d.go_dynamax.map(String).filter(kOk).forEach(k => DYNAMAX.add(k)); store.set('go_dynamax', [...DYNAMAX]);
      if (Array.isArray(d.go_costumes)) d.go_costumes.map(String).filter(x => /^\d+-[a-z0-9]+$/i.test(x)).forEach(k => COSTUME_C.add(k));
      if (Array.isArray(d.go_costumes_s)) d.go_costumes_s.map(String).filter(x => /^\d+-[a-z0-9]+$/i.test(x)).forEach(k => { COSTUME_S.add(k); COSTUME_C.add(k); });
      store.set('go_costumes', [...COSTUME_C]); store.set('go_costumes_s', [...COSTUME_S]);
      const sk = x => typeof x === 'string' && KEYRE.test(x) && !!(BY_KEY[x]);
      if (Array.isArray(d.go_shadow)) d.go_shadow.map(String).filter(sk).forEach(k => SHADOW_C.add(k));
      if (Array.isArray(d.go_shadow_s)) d.go_shadow_s.map(String).filter(sk).forEach(k => { SHADOW_S.add(k); SHADOW_C.add(k); });
      if (Array.isArray(d.go_purified)) d.go_purified.map(String).filter(sk).forEach(k => PURIFIED.add(k));
      store.set('go_shadow', [...SHADOW_C]); store.set('go_shadow_s', [...SHADOW_S]); store.set('go_purified', [...PURIFIED]);
      if (d.pocket && typeof d.pocket === 'object') pkMerge(d.pocket); // v50: Pocket copies, max per language (old format = array of ids)
      if (Array.isArray(d.collection)) colImport(d.collection); // v49: older backups have no collection → nothing changes
      migrateEnergy(); migrateMarks(); rebuildHome(); if (!d.sal_h47) migrateSalHome(true); store.set('mega_energy', [...MEGA_ENERGY]);
      store.set('favs', [...FAVS]); store.set('caught', [...CAUGHT]); store.set('shiny', [...SHINY]); store.set('caught_g', [...CAUGHT_G]); store.set('shiny_g', [...SHINY_G]); store.set('home_g', [...TRANS_G]); store.set('homeshiny_g', [...STRANS_G]); store.set('home_o', [...HOME_O]); store.set('home_og', [...HOME_OG]); store.set('mega_gems', [...MEGA_GEMS]);
      render(); toast('Sauvegarde importée.');
    } catch { toast('Fichier invalide : ce n’est pas une sauvegarde du Pokédex.', 'err', 6500); }
    im.value = '';
  });
})();

/* ---------------- v24: Jeux menu (custom accessible listbox; the native #game <select> stays as the hidden source of truth) ---------------- */
// Console families (double separator when it changes) and representative colours (one or two versions; a game and its expansions share them)
const CONSOLE_OF = { frlgsw: 'Switch', zadlc: 'Switch', za: 'Switch', svdisk: 'Switch', svmask: 'Switch', sv: 'Switch', la: 'Switch', bdsp: 'Switch', swcrown: 'Switch', swisle: 'Switch', sw: 'Switch', lgpe: 'Switch',
  usum: '3DS', sm: '3DS', oras: '3DS', xy: '3DS', b2w2: 'DS', bw: 'DS', hgss: 'DS', pt: 'DS', dp: 'DS', e: 'Game Boy Advance', frlg: 'Game Boy Advance', rs: 'Game Boy Advance', c: 'Game Boy / Color', gs: 'Game Boy / Color', y: 'Game Boy / Color', rb: 'Game Boy / Color' };
const GAME_COLORS = { home: ['#25b5a0'], go: ['#3a8ee6'], frlgsw: ['#e5492c', '#64bb3c'], za: ['#2fae6f'], zadlc: ['#2fae6f'], sv: ['#e0383e', '#8b45c5'], svmask: ['#e0383e', '#8b45c5'], svdisk: ['#e0383e', '#8b45c5'], la: ['#c99a3a'],
  bdsp: ['#3b7de0', '#e57fb2'], sw: ['#22a6e8', '#d8336f'], swisle: ['#22a6e8', '#d8336f'], swcrown: ['#22a6e8', '#d8336f'], lgpe: ['#f6c915', '#b5803f'], usum: ['#f26a21', '#5b3fc4'], sm: ['#f5a524', '#3f6bd1'],
  oras: ['#c8102e', '#1d4fb8'], xy: ['#1e6fd9', '#d6203f'], b2w2: ['#2e3d56', '#e9dcd2'], bw: ['#1b1b1b', '#f2f2f2'], hgss: ['#d9a400', '#b0b7c3'], pt: ['#8d929b'], dp: ['#5fa2e0', '#e9a3c4'],
  e: ['#16a05a'], frlg: ['#e5492c', '#64bb3c'], rs: ['#c8102e', '#1d4fb8'], c: ['#5cc8e0'], gs: ['#d9a400', '#b0b7c3'], y: ['#f5d000'], rb: ['#e3262e', '#2e62c9'] };
const gameOfValue = v => VDEX[v] ? VDEX[v].game : v;
const gdot = v => { const c = GAME_COLORS[gameOfValue(v)]; return c ? `<span class="gdot" aria-hidden="true" style="--c1:${c[0]};--c2:${c[1] || c[0]}"></span>` : '<span class="gdot none" aria-hidden="true"></span>'; };
const gmNorm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Generic custom dropdown over a hidden native <select> (source of truth: value, labels, disabled state; tests and code keep using the select).
// cfg: { btnId, listId, label, empty (button text when value ''), allLabel (list text for value ''), dot(v) → html, sep(v, prevV) → '' | 'sep' | ['sep2', caption] }
const MENUS = {};
function initMenu(selId, cfg) {
  const sel = $('#' + selId); if (!sel || (MENUS[selId] && MENUS[selId].sel === sel)) return; // v26: sheet menu (#dgame) is re-created on each render → re-init
  sel.classList.add('vh'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  const wrap = document.createElement('div'); wrap.className = 'gsel'; sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
  wrap.insertAdjacentHTML('beforeend', `<button id="${cfg.btnId}" class="gbtn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${cfg.listId}" aria-label="${esc(cfg.label)}"></button><div class="gback" hidden></div><ul id="${cfg.listId}" class="gpop" role="listbox" tabindex="-1" aria-label="${esc(cfg.label)}" hidden></ul>`);
  const M = MENUS[selId] = { sel, cfg, wrap, btn: wrap.querySelector('.gbtn'), list: wrap.querySelector('.gpop'), back: wrap.querySelector('.gback'), open: false, active: 0, typed: '', typedAt: 0, items: [] };
  M.btn.addEventListener('click', () => M.open ? closeMenu(M, true) : openMenu(M));
  M.btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu(M); } });
  M.list.addEventListener('click', e => { const li = e.target.closest('.gopt'); if (li && li.getAttribute('aria-disabled') !== 'true') pickMenu(M, +li.dataset.i); });
  M.list.addEventListener('keydown', e => menuKey(M, e));
  M.list.addEventListener('focusout', e => { if (M.open && !wrap.contains(e.relatedTarget)) closeMenu(M, false); });
  M.back.addEventListener('click', () => closeMenu(M, true));
  buildMenu(M); syncMenu(M);
}
document.addEventListener('pointerdown', e => { for (const M of Object.values(MENUS)) if (M.open && !M.wrap.contains(e.target)) closeMenu(M, false); }); // one listener for every menu
function buildMenu(M) {
  const { cfg } = M;
  M.items = [...M.sel.options].map(o => ({ v: o.value, label: o.value ? o.textContent : cfg.allLabel, dis: o.disabled, n: o.dataset.n || '' }));
  let html = '', prev = null;
  M.items.forEach((it, i) => {
    const sp = cfg.sep ? cfg.sep(it.v, prev) : '';
    if (Array.isArray(sp)) html += `<li class="gsep2" role="presentation" aria-hidden="true">${sp[1] ? `<span>${esc(sp[1])}</span>` : ''}</li>`;
    else if (sp) html += '<li class="gsep" role="presentation" aria-hidden="true"></li>';
    prev = it.v;
    html += `<li id="${cfg.listId}-${i}" class="gopt" role="option" data-i="${i}" data-v="${esc(it.v)}" aria-selected="false"${it.dis ? ' aria-disabled="true"' : ''}>${cfg.dot ? cfg.dot(it.v) : ''}<span class="gl">${esc(it.label)}</span>${it.n ? `<span class="gnum${it.n === 'Hors dex' ? ' hx' : ''}">${esc(it.n)}</span>` : ''}</li>`;
  });
  M.list.innerHTML = html; M.sig = M.items.map(x => x.v + '|' + x.label + '|' + x.dis + '|' + x.n).join('\n');
}
function syncMenu(M) {
  const sig = [...M.sel.options].map(o => o.value + '|' + (o.value ? o.textContent : M.cfg.allLabel) + '|' + o.disabled + '|' + (o.dataset.n || '')).join('\n');
  if (sig !== M.sig && !M.open) buildMenu(M); // labels / disabled state change with the list context (Catégorie)
  const v = M.sel.value, it = M.items.find(x => x.v === v) || M.items[0];
  M.btn.innerHTML = `${v && M.cfg.dot ? M.cfg.dot(v) : ''}<span class="gl">${esc(v ? it.label : M.cfg.empty)}</span>${v && it.n ? `<span class="gnum${it.n === 'Hors dex' ? ' hx' : ''}">${esc(it.n)}</span>` : ''}<span class="gcaret" aria-hidden="true">▾</span>`;
  M.btn.setAttribute('aria-label', M.cfg.label + ' : ' + (v ? it.label : 'tous'));
  for (const li of M.list.querySelectorAll('.gopt')) li.setAttribute('aria-selected', String(li.dataset.v === v));
}
function syncMenus() { for (const M of Object.values(MENUS)) if (M.sel.isConnected) syncMenu(M); }
function setMenuActive(M, i, dir = 1) {
  const n = M.items.length; i = Math.max(0, Math.min(n - 1, i));
  while (M.items[i] && M.items[i].dis && i + dir >= 0 && i + dir < n) i += dir; // skip disabled options
  M.active = i;
  for (const x of M.list.querySelectorAll('.gopt.gact')) x.classList.remove('gact');
  const li = $('#' + M.cfg.listId + '-' + i);
  if (li) { li.classList.add('gact'); M.list.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
}
function openMenu(M) {
  for (const o of Object.values(MENUS)) if (o !== M) closeMenu(o, false);
  syncMenu(M);
  M.open = true; M.list.hidden = false; M.back.hidden = false; M.btn.setAttribute('aria-expanded', 'true');
  const i = M.items.findIndex(x => x.v === M.sel.value);
  M.list.focus({ preventScroll: true }); M.list.scrollTop = 0; setMenuActive(M, i < 0 ? 0 : i);
  const li = $('#' + M.cfg.listId + '-' + M.active); if (li && li.offsetTop > M.list.clientHeight * .6) M.list.scrollTop = li.offsetTop - M.list.clientHeight / 3;
}
function closeMenu(M, refocus) {
  if (!M || !M.open) return;
  M.open = false; M.list.hidden = true; M.back.hidden = true; M.btn.setAttribute('aria-expanded', 'false');
  if (refocus) M.btn.focus({ preventScroll: true });
}
function pickMenu(M, i) {
  const it = M.items[i]; if (!it || it.dis) return;
  closeMenu(M, true);
  if (M.sel.value !== it.v) { M.sel.value = it.v; M.sel.dispatchEvent(new Event('change', { bubbles: true })); }
  syncMenu(M);
}
function menuKey(M, e) {
  const k = e.key, n = M.items.length;
  if (k === 'ArrowDown') setMenuActive(M, M.active + 1, 1);
  else if (k === 'ArrowUp') setMenuActive(M, M.active - 1, -1);
  else if (k === 'Home') setMenuActive(M, 0, 1);
  else if (k === 'End') setMenuActive(M, n - 1, -1);
  else if (k === 'PageDown') setMenuActive(M, M.active + 8, 1);
  else if (k === 'PageUp') setMenuActive(M, M.active - 8, -1);
  else if (k === 'Enter' || k === ' ') pickMenu(M, M.active);
  else if (k === 'Escape') closeMenu(M, true);
  else if (k === 'Tab') { closeMenu(M, false); return; }
  else if (k.length === 1 && /\S/.test(k)) { // type-ahead (accents ignored, any word of the label)
    const now = Date.now(); M.typed = (now - M.typedAt < 700 ? M.typed : '') + gmNorm(k); M.typedAt = now;
    const order = [...M.items.keys()].map(j => (M.active + (M.typed.length > 1 ? 0 : 1) + j) % n);
    const hit = order.find(j => !M.items[j].dis && gmNorm(M.items[j].label).replace(/^[^a-z0-9]+/, '').split(/[\s:/–()-]+/).some(w => w.startsWith(M.typed)));
    if (hit !== undefined) setMenuActive(M, hit);
  } else return;
  e.preventDefault();
}
// Jeux: double separator (+ console caption) when the console changes, simple one between generations; coloured dot per game
const gameSep = (v, pv) => { const g = GAME_BY[gameOfValue(v)]; if (!g) return ''; const pg = pv != null && GAME_BY[gameOfValue(pv)]; const con = CONSOLE_OF[g.id] || '';
  return !pg || CONSOLE_OF[pg.id] !== con ? ['sep2', con] : pg.g !== g.g ? 'sep' : ''; };
function initGameMenu() {
  initMenu('game', { btnId: 'gamebtn', listId: 'gamelist', label: 'Jeu', empty: 'Jeux', allLabel: 'Tous les jeux (aucun filtre)', dot: gdot, sep: gameSep });
}
// v26: Génération + Tri use the same custom dropdown (content unchanged); the sheet's game selector too (dots + generation / console separators)
function initGenMenu() { initMenu('gen', { btnId: 'genbtn', listId: 'genlist', label: 'Génération', empty: 'Toutes gén.', allLabel: 'Toutes gén.' }); }
function initSortMenu() { initMenu('sort', { btnId: 'sortbtn', listId: 'sortlist', label: 'Tri', empty: 'Tri : N°', allLabel: 'Tri : N°' }); }
let dgameRefocus = false;
function initSheetGameMenu() {
  const sel = $('#dgame'); if (!sel) return;
  initMenu('dgame', { btnId: 'dgamebtn', listId: 'dgamelist', label: 'Jeu de la fiche', empty: 'Vue d’ensemble', allLabel: 'Vue d’ensemble', dot: v => v === 'all' ? '<span class="gdot none" aria-hidden="true"></span>' : gdot(v), sep: gameSep });
  const lb = document.querySelector('.gamebar label[for="dgame"]'); if (lb) lb.htmlFor = 'dgamebtn';
  if (dgameRefocus) { dgameRefocus = false; $('#dgamebtn').focus({ preventScroll: true }); }
}
// Catégorie: simple separators between families (sélection · captures · complétion jeux · HOME)
const CAT_SEP_BEFORE = new Set(['caught', 'swdone', 'trans', 'baron']);
const CAT_HEAD = { leg: 'Statut', caught: 'Marques', trans: 'HOME', baron: 'Barons' }; // v27: block headings, same style as the Jeux menu (SWITCH, 3DS…)
const catSep = v => CAT_HEAD[v] ? ['h', CAT_HEAD[v]] : CAT_SEP_BEFORE.has(v) ? 'sep' : '';
function initCatMenu() { initMenu('cat', { btnId: 'catbtn', listId: 'catlist', label: 'Catégorie', empty: 'Catégorie', allLabel: 'Toutes catégories (aucun filtre)', sep: catSep, dot: v => v === 'baron' || v === 'nobaron' ? BARON_IC : v === 'barons' || v === 'nobarons' ? BARONS_IC : '' }); }

/* ---------------- v49: mode Collection — a log of individual Pokémon owned (separate from dex tracking) ---------------- */
// Storage « collection »: [{ id, k (entry key), g (origin game id or 'go', fixed), n (surnom), sh (bool), sx ('m'|'f'|'x'|''), w (where now: game id | 'go' | 'home' | 'other:<text>' | ''), at (ISO created), up (ISO edited) }]
let COLL = (store.get('collection', []) || []).filter(e => e && typeof e === 'object');
let colMode = store.get('colmode', false) === true;
const colSave = () => { store.set('collection', COLL); const t = document.getElementById('coltools'); if (t) { const op = !t.querySelector('#colfp').hidden; t.parentNode.innerHTML = ''; colRender(); const pn = document.getElementById('colfp'); if (pn && op) pn.hidden = false; } };
const colGames = () => [['go', 'Pokémon GO'], ...GAMES.map(g => [g.id, g.s])]; // v54: GO first (then right under HOME in « Jeu actuel »)
const colGName = g => g === 'go' ? 'Pokémon GO' : g === 'home' ? 'Pokémon HOME' : GAME_BY[g] ? GAME_BY[g].s : '';
const colWhere = w => !w ? '' : w.startsWith('other:') ? w.slice(6) : colGName(w);
const colOrigOk = g => g === 'go' || !!GAME_BY[g];
const colId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const colPoke = e => (e.mg && BY_KEY[e.mg]) || BY_KEY[e.k]; // v53: un exemplaire Méga montre l’art de la Méga
const colImg = e => { const p = colPoke(e); return p ? artOf(p, e.sh) : ''; };
const colArt = (e, opts = {}) => { const p = colPoke(e); return p ? artImg(p, { shiny: !!e.sh, ...opts }) : ''; };
const colValid = e => e && typeof e === 'object' && typeof e.k === 'string' && BY_KEY[e.k] && colOrigOk(e.g);
function colImport(arr) {
  const have = new Set(COLL.map(e => e.id));
  for (const e of arr) if (colValid(e)) {
    const x = { id: typeof e.id === 'string' && e.id ? e.id : colId(), k: e.k, g: e.g, n: typeof e.n === 'string' ? e.n.slice(0, 40) : '', sh: !!e.sh, sx: ['m', 'f', 'x'].includes(e.sx) ? e.sx : '', w: typeof e.w === 'string' ? e.w.slice(0, 60) : '', at: typeof e.at === 'string' ? e.at : new Date().toISOString() };
    if (typeof e.bn === 'boolean') x.bn = e.bn; if (typeof e.gx === 'boolean') x.gx = e.gx;
    if (BALL_N[e.b]) x.b = e.b; if (typeof e.l === 'string' && e.l) x.l = e.l.slice(0, 80); if (colLvOk(e.lv, (e.w || e.g) === 'go')) x.lv = e.lv; if ((e.w || e.g) === 'go') { if (Number.isInteger(e.cp) && e.cp >= 10 && e.cp <= 99999) x.cp = e.cp; if (colIvOk(e.iv)) x.iv = e.iv.slice(); colGoFields(e, x); } if (typeof e.cd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.cd)) x.cd = e.cd;
    if (typeof e.mg === 'string' && BY_KEY[e.mg] && BY_KEY[e.mg].mb) x.mg = e.mg;
    if (typeof e.up === 'string') x.up = e.up;
    const gn = colGoneOk(e.gone); if (gn) x.gone = gn;
    if (Array.isArray(e.h)) { const h = e.h.filter(r => r && r.t === 'evo' && typeof r.from === 'string').map(r => ({ t: 'evo', from: r.from, d: typeof r.d === 'string' ? r.d : '' })); if (h.length) x.h = h; }
    if (!have.has(x.id)) { COLL.push(x); have.add(x.id); }
  }
  colSave(); colRender();
}
// Adding ticks Capturé (and Shiny) in the dex for the origin game, through the normal linked rules. Never unticks anything.
function colTickDex(p, g, sh, bn, gx, mgk, mgw) {
  if (!p || !colOrigOk(g)) return;
  try {
    if (!isCaught(p, g)) toggleMark(p, 'caught', g);
    if (sh && !isShiny(p, g)) toggleMark(p, 'shiny', g);
    if (bn && colBaronOk(p, g) && !isBaron(p, g)) toggleBaron(p, false, g);
    const m = gx && colGmax(p, g);
    if (m) { if (m.v) { if (!salOn(m.v, g)) toggleSal(m.v, g); } else if (!isCaught(m.g, g)) toggleMark(m.g, 'caught', g, p !== m.g ? p : null); }
    const mg = mgk && BY_KEY[mgk]; if (mg && mgw === 'go' && !isCaught(mg, 'go')) toggleMark(mg, 'caught', 'go'); // v53b: Méga = usable in the current game; dex only ticked for a GO specimen still in GO (Mega registered there)
  } catch {}
}
// v49b: Baron = Legends games with Barons (as in the dex) and an Alpha-capable form. Gigamax = Épée / Bouclier (+ extensions) or GO, species with a Gigamax form.
const colBaronOk = (p, g) => ALPHA_GAMES.has(g) && !p.bo && !p.mb && alphaOk(p, g);
function colGmax(p, g) {
  if (!(g === 'go' || ['sw', 'swisle', 'swcrown'].includes(g))) return null;
  if (isGmx(p)) return gmaxInGame(p, g) ? { g: p, v: isSal(p) ? 'A' : '' } : null;
  const x = gmaxBtnsOf(p)[0]; if (!x || !gmaxInGame(x, g)) return null;
  return { g: x, v: isSal(x) ? (p.k === SAL_BASE.G ? 'G' : 'A') : '' };
}
// v49d: « Plus en ma possession » (gone: { s: 'trade'|'free'|'gift', d: 'YYYY-MM-DD'|'', n: note }) + history h: [{ t: 'evo', from: key, d: ISO }]
const GONE_L = { trade: 'Échangé', free: 'Relâché', gift: 'Donné' };
const colGoneOk = g => g && typeof g === 'object' && GONE_L[g.s] ? { s: g.s, d: typeof g.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.d) ? g.d : '', n: typeof g.n === 'string' ? g.n.slice(0, 120) : '' } : null;
const colGoneTxt = g => GONE_L[g.s] + (g.d ? ' le ' + new Date(g.d + 'T12:00:00').toLocaleDateString('fr-FR') : '');
const colAct = e => !e.gone;
// Evolutions of an entry (evo.json edges are form-aware: Goupix d’Alola → Feunard d’Alola, Miaouss de Galar → Berserkatt).
// A non-regional form without its own edges (Gigamax, cosmetic forms) uses the base species' edges.
// v49e: gender-conditioned evolutions (Kirlia → Gallame ♂, Cheniti → Cheniselle ♀ / Papilord ♂, Stalgamin → Momartik ♀, Apitrini → Apireine ♀,
// Tritox → Malamandre ♀, Psystigri / Gourmelet / Bargantua → male / female entries): game gender code (1 ♀, 2 ♂), else the GO flag unless the
// target only differs visually (core « fe », e.g. Némélios). A specimen of the other sex is not offered the evolution.
const colEvoSex = (d, o, b) => { const c = (d || []).map(x => (x.g || '').split('|')[2]).find(Boolean); return c === '1' ? 'f' : c === '2' ? 'm' : o && o.g && !b.fe ? (o.g === 'mâle' ? 'm' : 'f') : ''; };
async function colEvos(p, sx) {
  if (!p) return [];
  const sh = await loadShared(); const out = [], seen = new Set();
  const from = k => sh.evo.filter(([f]) => f === k).forEach(([, t, d, o]) => { const b = BY_KEY[t]; if (!b || b.bo || seen.has(t)) return; const req = colEvoSex(d, o, b);
    if (req && (sx === 'm' || sx === 'f') && sx !== req) return; seen.add(t); out.push({ p: b, sx: req, how: ((d || []).slice(-1)[0] || {}).x || [] }); });
  from(p.k); if (!out.length && p.c !== 'reg' && p.k !== String(p.id)) from(String(p.id));
  return out;
}
async function colEvolve(e, np, req) {
  const op = BY_KEY[e.k]; let gr = null; try { gr = (await loadSp(np.id)).gr; } catch {}
  if (req) e.sx = req; else if (gr === -1) e.sx = 'x'; else if (gr === 0) e.sx = e.sx === 'f' ? '' : (e.sx === 'x' ? '' : e.sx); else if (gr === 8) e.sx = e.sx === 'm' ? '' : (e.sx === 'x' ? '' : e.sx); else if (e.sx === 'x') e.sx = '';
  if (gr === 0 && !e.sx) e.sx = 'm'; if (gr === 8 && !e.sx) e.sx = 'f';
  if (e.bn && !colBaronOk(np, e.g)) delete e.bn; if (e.gx && !colGmax(np, e.g)) delete e.gx; if (e.mg && !colMegasCur(np, colCur(e)).some(m => m.k === e.mg)) delete e.mg;
  const now = new Date().toISOString();
  e.h = [...(Array.isArray(e.h) ? e.h : []), { t: 'evo', from: e.k, d: now }]; e.k = np.k; e.up = now;
  colTickDex(np, e.g, e.sh, e.bn, e.gx); colSave();
  return op;
}
const SEX_L = { m: '♂ Mâle', f: '♀ Femelle', x: 'Asexué' };
// v53: optional fields — Ball (b: id), lieu (l: text), date de capture (cd: YYYY-MM-DD); Méga (mg: key of the Mega entry, the specimen keeps its base k)
const BALLS = [['poke-ball', 'Poké Ball'], ['great-ball', 'Super Ball'], ['ultra-ball', 'Hyper Ball'], ['master-ball', 'Master Ball'], ['premier-ball', 'Honor Ball'], ['safari-ball', 'Safari Ball'], ['net-ball', 'Filet Ball'], ['dive-ball', 'Scuba Ball'], ['nest-ball', 'Faiblo Ball'], ['repeat-ball', 'Bis Ball'], ['timer-ball', 'Chrono Ball'], ['luxury-ball', 'Luxe Ball'], ['dusk-ball', 'Sombre Ball'], ['heal-ball', 'Soin Ball'], ['quick-ball', 'Rapide Ball'], ['cherish-ball', 'Mémoire Ball'], ['sport-ball', 'Compét’Ball'], ['fast-ball', 'Speed Ball'], ['level-ball', 'Niveau Ball'], ['lure-ball', 'Appât Ball'], ['heavy-ball', 'Masse Ball'], ['love-ball', 'Love Ball'], ['friend-ball', 'Copain Ball'], ['moon-ball', 'Lune Ball'], ['park-ball', 'Parc Ball'], ['dream-ball', 'Rêve Ball'], ['beast-ball', 'Ultra Ball'], ['strange-ball', 'Étrange Ball'], ['lapoke-ball', 'Poké Ball (Hisui)'], ['lagreat-ball', 'Super Ball (Hisui)'], ['laultra-ball', 'Hyper Ball (Hisui)'], ['laheavy-ball', 'Masse Ball (Hisui)'], ['laleaden-ball', 'Mégamasse Ball'], ['lagigaton-ball', 'Gigamasse Ball'], ['lafeather-ball', 'Plume Ball'], ['lawing-ball', 'Aile Ball'], ['lajet-ball', 'Jet Ball'], ['laorigin-ball', 'Origine Ball']];
const BALL_N = Object.fromEntries(BALLS);
const ballImg = b => BALL_N[b] ? `<img class="ballic" src="img/balls/${b}.png" alt="" width="20" height="20" loading="lazy">` : '';
// v53c: Balls catchable in each origin game (Bulbapedia « Poké Ball » availability; Cherish = event gifts). No data (Z-A, Méga-Dimension) → full list.
const B_G3 = ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', 'safari-ball', 'net-ball', 'dive-ball', 'nest-ball', 'repeat-ball', 'timer-ball', 'luxury-ball', 'premier-ball'];
const B_G4 = [...B_G3, 'dusk-ball', 'heal-ball', 'quick-ball', 'cherish-ball'], B_APRI = ['fast-ball', 'level-ball', 'lure-ball', 'heavy-ball', 'love-ball', 'friend-ball', 'moon-ball'];
const B_G5 = [...B_G4.filter(b => b !== 'safari-ball'), 'dream-ball'], B_G6 = B_G4.filter(b => b !== 'safari-ball');
const B_MOD = [...B_G4, ...B_APRI, 'sport-ball', 'dream-ball', 'beast-ball'];
const BALL_G = { rb: ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', 'safari-ball'], y: ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', 'safari-ball'],
  gs: ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', ...B_APRI, 'sport-ball'], c: ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', ...B_APRI, 'sport-ball'],
  rs: B_G3, e: B_G3, frlg: B_G3, frlgsw: B_G3, dp: [...B_G4, 'park-ball'], pt: [...B_G4, 'park-ball'], hgss: [...B_G4, ...B_APRI, 'sport-ball', 'park-ball'],
  bw: B_G5, b2w2: B_G5, xy: B_G6, oras: B_G6, sm: [...B_G6, ...B_APRI, 'beast-ball'], usum: [...B_G6, ...B_APRI, 'beast-ball'],
  lgpe: ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', 'premier-ball'], sw: B_MOD, swisle: B_MOD, swcrown: B_MOD, bdsp: B_G4,
  la: ['lapoke-ball', 'lagreat-ball', 'laultra-ball', 'laheavy-ball', 'laleaden-ball', 'lagigaton-ball', 'lafeather-ball', 'lawing-ball', 'lajet-ball', 'laorigin-ball', 'master-ball', 'cherish-ball'],
  sv: B_MOD, svmask: B_MOD, svdisk: B_MOD, go: ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball', 'premier-ball'] };
const colBalls = g => BALL_G[g] ? BALLS.filter(([v]) => BALL_G[g].includes(v)) : BALLS;
// v53c: level — 1–100 (integer), GO: 1–50 by half levels; 40 / 50 highlighted for GO
const colLvOk = (v, go) => typeof v === 'number' && (go ? v >= 1 && v <= 50 && Number.isInteger(v * 2) : Number.isInteger(v) && v >= 1 && v <= 100);
const colLvHTML = e => !e.lv ? '' : (colCur(e) === 'go' && (e.lv === 40 || e.lv === 50)) ? ` <span class="collv hl">N. ${e.lv}</span>` : ` <span class="collv">N. ${String(e.lv).replace('.', ',')}</span>`;
// v53c: GO only — PC (CP) and IV Attaque / Défense / PV (0–15)
const colIvOk = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isInteger(n) && n >= 0 && n <= 15);
// v60.4: GO battle fields of a specimen (all optional; empty = previous behaviour: best moveset, level 40): fm = fast move, c1 / c2 = charged moves (c2 '' = none),
// st = 's' Obscur | 'p' Purifié (absent = normal), dm = Dynamax, gx = Gigamax (existing field), ml = [Attaque Max, Gardomax, Régémax] levels 0 (not given) – 3
const colMvOk = v => typeof v === 'string' && /^[A-Z0-9_]{2,40}$/.test(v);
function colGoFields(e, x) { for (const f of ['fm', 'c1', 'c2']) if (colMvOk(e[f])) x[f] = e[f]; if (e.st === 's' || e.st === 'p') x.st = e.st; if (e.dm === true) x.dm = true; if (Number.isInteger(e.mgl) && e.mgl >= 0 && e.mgl <= 4) x.mgl = e.mgl; if (typeof e.mg2 === 'string' && BY_KEY[e.mg2] && BY_KEY[e.mg2].mb && e.mg2 !== e.mg) { x.mg2 = e.mg2; if (Number.isInteger(e.mgl2) && e.mgl2 >= 1 && e.mgl2 <= 4) x.mgl2 = e.mgl2; }
  if (Array.isArray(e.ml) && e.ml.length === 3 && e.ml.every(n => Number.isInteger(n) && n >= 0 && n <= 3) && e.ml.some(Boolean)) x.ml = e.ml.slice(); }
const colIvPct = v => Math.round((v[0] + v[1] + v[2]) / 45 * 100);
const colIvBadge = e => colCur(e) === 'go' && colIvOk(e.iv) ? `<span class="cb iv${colIvPct(e.iv) === 100 ? ' hl' : ''}" title="IV Attaque / Défense / PV">${e.iv.join('/')} · ${colIvPct(e.iv)} %</span>` : '';
const colGoHTML = e => colCur(e) !== 'go' || !(e.cp || colIvOk(e.iv)) ? '' : `<small class="colgo">${e.cp ? 'PC ' + e.cp.toLocaleString('fr-FR') : ''}${e.cp && colIvOk(e.iv) ? ' · ' : ''}${colIvOk(e.iv) ? `IV ${e.iv.join('/')} (${colIvPct(e.iv)} %)` : ''}</small>`;
const colDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR') : '';
const MEGA_GAMES = ['xy', 'oras', 'sm', 'usum', 'lgpe', 'za', 'zadlc', 'go'];
const colMegaBase = p => p ? (p.mb ? BY_KEY[p.mb] : p) : null;
const colMegas = p => { const b = colMegaBase(p); return b && !b.bo && b.c !== 'gmax' ? E.filter(q => q.mb === b.k || q.mb2 === b.k) : []; };
const colMegaIn = (m, g) => MEGA_GAMES.includes(g) && colAvail(m, g);
const colMegasIn = (p, g) => colMegas(p).filter(m => g ? colMegaIn(m, g) : MEGA_GAMES.some(x => colMegaIn(m, x)));
const colCur = e => e.w || e.g; // v53b: empty Jeu actuel = origin game
const colMegasCur = (p, w) => MEGA_GAMES.includes(w) ? colMegasIn(p, w) : []; // Méga = can Mega Evolve in its CURRENT game
const colMegaL = k => { const m = BY_KEY[k]; return m ? (m.l || 'Méga') : 'Méga'; };
function myColHTML(p) {
  const all = COLL.filter(e => BY_KEY[e.k] && BY_KEY[e.k].id === p.id), mine = all.filter(colAct), gone = all.length - mine.length;
  return `<section class="box colbox"><h2>Ma collection <button type="button" class="coladd" data-add="${p.k}" aria-label="Ajouter un exemplaire">＋</button></h2>` +
    (mine.length ? `<p class="colcnt">Vous en avez <b>${mine.length}</b>${gone ? ` <small class="colgone">+ ${gone} plus en votre possession</small>` : ''}</p>` : `<p class="note colcnt">${gone ? `Vous n’en avez plus (${gone} plus en votre possession).` : 'Vous n’en avez pas encore.'} Touchez ＋ pour en ajouter un.</p>`) + (all.length ? `<ul class="plain colmini">${[...mine, ...all.filter(e => !colAct(e))].map(colRowHTML).join('')}</ul>` : '') + '</section>';
}
function colRowHTML(e) {
  const p = BY_KEY[e.k];
  return `<li${e.gone ? ' class="gone"' : ''}><button type="button" class="colrow" data-cid="${esc(e.id)}">${colArt(e, { w: 48 })}<span class="ct"><b>${esc(fullN(p))}${e.sh ? ' ✨' : ''}</b>${e.n ? `<i>« ${esc(e.n)} »</i>` : ''}<small>${gdot(e.g)}${esc(colGName(e.g))}${e.bn ? ' · Baron' : ''}${e.gx ? ' · Gigamax' : ''}${e.mg ? ' · ' + esc(colMegaL(e.mg)) : ''}${e.gone ? ' · ' + esc(colGoneTxt(e.gone)) : e.w ? ' · ' + esc(colWhere(e.w)) : ''}</small></span></button></li>`;
}
function colCardHTML(e) {
  const p = BY_KEY[e.k]; if (!p) return '';
  return `<button type="button" class="card colcard${e.gone ? ' gone' : ''}" data-cid="${esc(e.id)}">${colArt(e, { w: 256 })}` +
    `<div class="info"><div class="nm">${esc(fullN(p))}${colLvHTML(e)}${e.sh ? ' <span class="mk sh" aria-label="Shiny">✨</span>' : ''}</div>${e.n ? `<div class="sn">« ${esc(e.n)} »</div>` : ''}${e.bn || e.gx || e.mg || colIvBadge(e) ? `<div class="cbad">${colIvBadge(e)}${e.bn ? '<span class="cb bn">Baron</span>' : ''}${e.gx ? '<span class="cb gx">Gigamax</span>' : ''}${e.mg ? `<span class="cb mg">${esc(colMegaL(e.mg))}</span>` : ''}</div>` : ''}<div class="og" title="${esc(colGName(e.g))}">${gdot(e.g)}<span>${esc(colGName(e.g))}</span>${e.b ? ballImg(e.b) : ''}</div>${e.gone ? `<div class="gn">${esc(colGoneTxt(e.gone))}</div>` : ''}</div></button>`;
}
function colRender() {
  document.body.classList.toggle('colmode', colMode);
  if (typeof pkSeg === 'function') pkSeg();
  const box = $('#collection'); if (!box) return;
  box.hidden = !colMode;
  if (colMode) {
    const all = COLL.filter(e => BY_KEY[e.k]), nAct = all.filter(colAct).length, nG = all.length - nAct;
    if (all.length) {
      if (!$('#coltools')) box.innerHTML = colToolsHTML() + '<div id="colres"></div>';
      const list = colApply(all), nf = colNF();
      $('#colfn').textContent = nf ? ` (${nf})` : ''; $('#colfbtn').classList.toggle('on', nf > 0);
      $('#colres').innerHTML = `<div class="colhead"><span>${nAct} Pokémon dans votre collection${nG ? `<small class="colgone">+ ${nG} plus en votre possession</small>` : ''}${list.length !== all.length ? `<small class="colshown">${list.length} affiché${list.length > 1 ? 's' : ''}</small>` : ''}</span><button type="button" class="coladd colnew" aria-label="Ajouter un Pokémon">＋ Ajouter</button></div>` +
        (list.length ? `<div class="grid colgrid">${list.map(colCardHTML).join('')}</div>` : `<p class="note colnone">Aucun Pokémon ne correspond. <button type="button" class="linkb" id="colreset">Effacer les filtres</button></p>`);
    } else box.innerHTML = `<div class="colempty"><div class="ce-ic" aria-hidden="true">${BALL}</div><p><b>Votre collection est vide.</b></p><p>Touchez ＋ sur une carte du Dex ou sur la fiche d’un Pokémon pour enregistrer un Pokémon que vous possédez.</p><p><button type="button" class="cfok colnew colnew0">＋ Ajouter un Pokémon</button></p></div>`;
  }
  const mc = $('#mycol'); if (mc && DET && DET.p) mc.innerHTML = myColHTML(DET.p);
}
// v53: overview search / filters / sort (stored in « colview »)
const CV0 = { q: '', g: '', w: '', sh: '', sx: '', b: '', sp: '', hg: false, so: 'add' };
let CV = Object.assign({}, CV0, store.get('colview', {}) || {}); CV.q = '';
const CV_SORT = [['add', 'Date d’ajout'], ['dex', 'N° de Pokédex'], ['name', 'Nom'], ['cd', 'Date de capture'], ['g', 'Jeu d’origine'], ['lv', 'Niveau']];
const colNF = () => ['g', 'w', 'sh', 'sx', 'b', 'sp'].filter(k => CV[k]).length + (CV.hg ? 1 : 0);
const colOpt = (v, n, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(n)}</option>`;
function colToolsHTML() {
  const used = k => [...new Set(COLL.map(e => e[k]).filter(Boolean))];
  const gs = colGames().filter(([v]) => used('g').includes(v) || v === CV.g);
  const ws = [['home', 'Pokémon HOME'], ...colGames()].filter(([v]) => COLL.some(e => colCur(e) === v) || v === CV.w);
  const sel = (id, lab, opts) => `<label class="cvf"><span>${lab}</span><select id="${id}">${opts}</select></label>`;
  return `<div id="coltools" class="coltools"><div class="cvbar"><input id="colq" type="search" placeholder="Nom ou surnom…" autocomplete="off" aria-label="Rechercher dans la collection">` +
    `<button type="button" id="colfbtn" class="cvbtn" aria-expanded="false">Filtres<span id="colfn"></span></button>` +
    `<select id="colso" class="cvso" aria-label="Trier par">${CV_SORT.map(([v, n]) => colOpt(v, '↕ ' + n, CV.so)).join('')}</select></div>` +
    `<div id="colfp" class="cvpanel" hidden>` +
    sel('cvg', 'Jeu d’origine', colOpt('', 'Tous', CV.g) + gs.map(([v, n]) => colOpt(v, n, CV.g)).join('')) +
    sel('cvw', 'Jeu actuel', colOpt('', 'Tous', CV.w) + ws.map(([v, n]) => colOpt(v, n, CV.w)).join('') + colOpt('other', 'Autre…', CV.w)) +
    sel('cvsh', 'Shiny', colOpt('', 'Tous', CV.sh) + colOpt('y', '✨ Shiny', CV.sh) + colOpt('n', 'Non shiny', CV.sh)) +
    sel('cvsx', 'Sexe', colOpt('', 'Tous', CV.sx) + Object.entries(SEX_L).map(([v, n]) => colOpt(v, n, CV.sx)).join('') + colOpt('none', 'Non renseigné', CV.sx)) +
    sel('cvb', 'Ball', colOpt('', 'Toutes', CV.b) + BALLS.filter(([v]) => used('b').includes(v) || v === CV.b).map(([v, n]) => colOpt(v, n, CV.b)).join('') + colOpt('none', 'Non renseignée', CV.b)) +
    sel('cvsp', 'Particularité', colOpt('', 'Toutes', CV.sp) + colOpt('bn', 'Baron', CV.sp) + colOpt('gx', 'Gigamax', CV.sp) + colOpt('mg', 'Méga', CV.sp)) +
    `<label class="cfc cvhg"><input type="checkbox" id="cvhg"${CV.hg ? ' checked' : ''}> Masquer « Plus en ma possession »</label>` +
    `<button type="button" class="linkb" id="colreset2">Effacer les filtres</button></div></div>`;
}
function colApply(all) {
  const t = norm(CV.q.trim());
  const r = all.filter(e => {
    if (CV.hg && e.gone) return false;
    if (t) { const p = BY_KEY[e.k]; if (!norm(fullN(p)).includes(t) && !norm(p.n || '').includes(t) && !norm(e.n || '').includes(t) && !(e.mg && norm(fullN(BY_KEY[e.mg]) || '').includes(t))) return false; }
    if (CV.g && e.g !== CV.g) return false;
    if (CV.w && !(CV.w === 'other' ? (e.w || '').startsWith('other:') : colCur(e) === CV.w)) return false;
    if (CV.sh && !!e.sh !== (CV.sh === 'y')) return false;
    if (CV.sx && (CV.sx === 'none' ? !!e.sx : e.sx !== CV.sx)) return false;
    if (CV.b && (CV.b === 'none' ? !!e.b : e.b !== CV.b)) return false;
    if (CV.sp && !e[CV.sp]) return false;
    return true; });
  const ix = new Map(E.map((p, i) => [p.k, i])), nm = e => fullN(BY_KEY[e.k]);
  const cmp = { add: (a, b) => (b.at || '').localeCompare(a.at || ''), dex: (a, b) => ix.get(a.k) - ix.get(b.k), name: (a, b) => nm(a).localeCompare(nm(b), 'fr'),
    cd: (a, b) => (!a.cd - !b.cd) || (b.cd || '').localeCompare(a.cd || ''), g: (a, b) => (GIDX[a.g] ?? 999) - (GIDX[b.g] ?? 999), lv: (a, b) => (b.lv || 0) - (a.lv || 0) }[CV.so] || (() => 0);
  return r.sort((a, b) => (!!a.gone - !!b.gone) || cmp(a, b) || (b.at || '').localeCompare(a.at || ''));
}
function colToolsInit() {
  const box = $('#collection'); if (!box) return;
  const save = () => { store.set('colview', Object.assign({}, CV, { q: '' })); colRender(); };
  box.addEventListener('input', ev => { if (ev.target.id === 'colq') { CV.q = ev.target.value; colRender(); } });
  box.addEventListener('change', ev => { const id = ev.target.id;
    const map = { colso: 'so', cvg: 'g', cvw: 'w', cvsh: 'sh', cvsx: 'sx', cvb: 'b', cvsp: 'sp' };
    if (map[id]) { CV[map[id]] = ev.target.value; save(); } else if (id === 'cvhg') { CV.hg = ev.target.checked; save(); } });
  box.addEventListener('click', ev => { const id = ev.target.id;
    if (id === 'colfbtn') { const pn = $('#colfp'); pn.hidden = !pn.hidden; ev.target.setAttribute('aria-expanded', String(!pn.hidden)); }
    else if (id === 'colreset' || id === 'colreset2') { const so = CV.so; CV = Object.assign({}, CV0, { so }); const op = !$('#colfp').hidden; box.innerHTML = ''; save(); if (op) { $('#colfp').hidden = false; } } });
}
function colSetMode(on) { colMode = on; store.set('colmode', on); colRender(); if (!on && !pkMode) render(); window.scrollTo(0, 0); }
// Modal: add (prefilled) or edit an entry. Origin game is fixed once added.
function colPokeOpts() { return E.filter(p => !p.bo).map(p => `<option value="${esc(fullN(p))} #${pad(p.id)}"></option>`).join(''); }
let COL_DL = false;
function colOpen(o) {
  const ed = o.id ? COLL.find(e => e.id === o.id) : null;
  const e = ed || { k: o.k || '', g: o.g || '', n: '', sh: false, sx: '', w: '' }; if (!ed && e.k && BY_KEY[e.k] && BY_KEY[e.k].mb) { e.mg = e.k; e.k = BY_KEY[e.k].mb; } // v53: ＋ on a Mega sheet = its base with Méga ticked
  const p = BY_KEY[e.k];
  if (!COL_DL) { COL_DL = true; const dl = document.createElement('datalist'); dl.id = 'colpk'; dl.innerHTML = colPokeOpts(); document.body.appendChild(dl); }
  const gopts = (sel, extra) => `<option value="">${extra ? '—' : 'Choisir le jeu…'}</option>` + colGames().map(([v, n]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const wv = e.w || (!ed && e.mg && !MEGA_GAMES.includes(e.g) ? '' : e.g) || '', wo = wv.startsWith('other:');
  const wopts = `<option value="">—</option><option value="home"${wv === 'home' ? ' selected' : ''}>Pokémon HOME</option>` + colGames().map(([v, n]) => `<option value="${v}"${v === wv ? ' selected' : ''}>${esc(n)}</option>`).join('') + `<option value="other"${wo ? ' selected' : ''}>Autre…</option>`;
  closeCol(); { const t = $('#toast'); if (t) t.classList.remove('on'); }
  const m = document.createElement('div'); m.id = 'colmodal'; m.className = 'colback';
  m.innerHTML = `<div class="colsheet" role="dialog" aria-modal="true" aria-labelledby="coltitle">
    <div class="menuhead"><h2 id="coltitle">${ed ? 'Mon Pokémon' : 'Ajouter à ma collection'}</h2><button type="button" class="menux" id="colx" aria-label="Fermer">✕</button></div>
    ${ed ? `<div class="colhero">${colArt(e, { w: 96, lazy: false })}<div><b>${esc(fullN(p))}${colLvHTML(e)}</b>${colGoHTML(e)}${e.mg ? `<span class="cbad"><span class="cb mg">${esc(colMegaL(e.mg))}</span></span>` : ''}${e.b || e.cd || e.l ? `<small class="colcap">${e.b ? ballImg(e.b) + esc(BALL_N[e.b]) : ''}${e.b && (e.cd || e.l) ? ' · ' : ''}${e.cd || e.l ? 'Capturé' + (e.l ? ' : ' + esc(e.l) : '') + (e.cd ? ' le ' + colDate(e.cd) : '') : ''}</small>` : ''}${e.at ? `<small>Ajouté le ${new Date(e.at).toLocaleDateString('fr-FR')}</small>` : ''}${(e.h || []).filter(r => r.t === 'evo' && BY_KEY[r.from]).map(r => `<small class="colevo">A évolué de ${esc(fullN(BY_KEY[r.from]))}${r.d ? ' le ' + new Date(r.d).toLocaleDateString('fr-FR') : ''}</small>`).join('')}</div></div>
    ${e.gone ? `<div class="colgonebar"><span><b>Plus en votre possession</b> · ${esc(colGoneTxt(e.gone))}${e.gone.n ? `<br><i>${esc(e.gone.n)}</i>` : ''}</span><button type="button" id="cfrest" class="cfrest">Restaurer</button></div>` : ''}
    <div id="cfevow"></div><div id="cfevol" class="cfevol" hidden></div>` : ''}
    <form id="colform" novalidate>
      <label class="cf"><span>Pokémon <span class="req">*</span></span><input id="cfpk" list="${ed ? 'colpk' : 'colpkf'}" autocomplete="off" placeholder="Nom ou forme…" value="${p ? esc(fullN(p)) + ' #' + pad(p.id) : ''}"${ed ? ' disabled' : ''}></label>
      <label class="cf"><span>Jeu d’origine <span class="req">*</span></span><select id="cfg"${ed ? ' disabled' : ''}>${gopts(e.g)}</select>${ed ? '<small class="note">Le jeu d’origine ne change plus une fois ajouté.</small>' : ''}</label>
      <div class="cfrow"><label class="cf cfs">Surnom<input id="cfn" maxlength="40" autocomplete="off" value="${esc(e.n || '')}"></label>
        <label class="cf cflv" id="cflvw">Niveau<input id="cflv" type="number" inputmode="decimal" min="1" max="100" step="1" placeholder="1–100" value="${e.lv || ''}"></label></div>
      <div class="cfrow cfgo" id="cfgow" hidden><label class="cf">PC<input id="cfcp" type="number" inputmode="numeric" min="10" max="99999" step="1" value="${e.cp || ''}"></label>${['Attaque', 'Défense', 'PV'].map((t, i) => `<label class="cf cfiv">IV ${t}<input id="cfiv${i}" type="number" inputmode="numeric" min="0" max="15" step="1" placeholder="0–15" value="${e.iv ? e.iv[i] : ''}"></label>`).join('')}</div>
      <fieldset class="cfgone cfbat" id="cfbat" hidden><legend>Combat dans Pokémon GO</legend>
        <div class="cf"><span>État</span><div class="seg cfseg" id="cfst" role="group" aria-label="État">${[['', 'Normal'], ['s', 'Obscur'], ['p', 'Purifié']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${(e.st || '') === v}">${l}</button>`).join('')}</div></div>
        <label class="cf">Attaque immédiate<select id="cffm"></select></label>
        <label class="cf">Attaque chargée<select id="cfc1"></select></label>
        <label class="cf">Deuxième attaque chargée<select id="cfc2"></select></label>
        <div class="cf" id="cfdxw"><span>Combats Max</span><div class="seg cfseg" id="cfdx" role="group" aria-label="Combats Max">${[['', 'Non'], ['d', 'Dynamax'], ['g', 'Gigamax']].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${(e.gx && (e.w || e.g) === 'go' ? 'g' : e.dm ? 'd' : '') === v}">${l}</button>`).join('')}</div><small class="note" id="cfdxn" hidden>Un Pokémon Obscur ne peut pas être Dynamax ni Gigamax dans Pokémon GO : purifiez-le d’abord.</small></div>
        <div class="cfrow cfml" id="cfmlw" hidden>${['Attaque Max', 'Gardomax', 'Régémax'].map((t, i) => `<label class="cf cfs">${t}<select id="cfml${i}"><option value="0">—</option>${[1, 2, 3].map(n => `<option value="${n}"${e.ml && e.ml[i] === n ? ' selected' : ''}>Niv. ${n}</option>`).join('')}</select></label>`).join('')}</div>
        <div class="cf" id="cfmew" hidden><span>Méga-évolution</span><div class="cfme" id="cfme" data-v0="${esc(JSON.stringify(colMeInit(e)))}"></div><small class="note" id="cfmen" hidden>Un Pokémon Obscur ne peut pas méga-évoluer : purifiez-le d’abord.</small></div>
        <small class="note">Facultatif : servent aux équipes « avec ma collection » des Classements. Sans attaques, on suppose le meilleur moveset ; sans niveau, le niveau 40 ; niveaux Max non renseignés = niveau 3. † : attaque exclusive (événement / MT élite).</small>
      </fieldset>
      <div class="cfrow"><label class="cfc"><input type="checkbox" id="cfsh"${e.sh ? ' checked' : ''}> ✨ Shiny</label>
        <label class="cf cfs">Sexe<select id="cfsx"><option value="">—</option></select></label></div>
      <div class="cfrow cfx"><label class="cfc" id="cfbnw" hidden><input type="checkbox" id="cfbn"${e.bn ? ' checked' : ''}> Baron</label><label class="cfc" id="cfgxw" hidden><input type="checkbox" id="cfgx"${e.gx ? ' checked' : ''}> Gigamax</label><label class="cfc cfmgl" id="cfmgw" title="Vous avez de quoi le faire méga-évoluer dans son jeu actuel" hidden><input type="checkbox" id="cfmg"${e.mg ? ' checked' : ''}> Peut méga-évoluer</label><select id="cfmgv" class="cfmgv" aria-label="Méga-évolution" hidden></select></div>
      <div class="cf"><span>Ball</span><div class="cfball"><span id="cfbi" class="cfbi">${ballImg(e.b) || ''}</span><select id="cfb"><option value="">—</option>${BALLS.map(([v, n]) => `<option value="${v}"${v === e.b ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div></div>
      <div class="cfrow"><label class="cf cfs">Lieu de capture<input id="cfl" maxlength="80" autocomplete="off" placeholder="Ex. : Route 3" value="${esc(e.l || '')}"></label>
        <label class="cf cfd">Date de capture<input type="date" id="cfcd" value="${esc(e.cd || '')}"></label></div>
      <label class="cf">Jeu actuel<select id="cfw">${wopts}</select></label>
      <input id="cfwo" class="cfo" maxlength="60" placeholder="Précisez (ex. : Pokémon Bank)" value="${wo ? esc(wv.slice(6)) : ''}"${wo ? '' : ' hidden'}>
      ${ed ? `<fieldset class="cfgone"><legend>Plus en ma possession</legend>
        <label class="cf">Statut<select id="cfgs"><option value="">— Toujours à moi</option>${Object.entries(GONE_L).map(([v, n]) => `<option value="${v}"${e.gone && e.gone.s === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <div id="cfgx2"${e.gone ? '' : ' hidden'}><label class="cf">Date (facultatif)<input type="date" id="cfgd" value="${e.gone ? esc(e.gone.d) : ''}"></label>
        <label class="cf">Note (facultatif)<input id="cfgn" maxlength="120" autocomplete="off" placeholder="Ex. : échangé avec un ami contre un Évoli" value="${e.gone ? esc(e.gone.n) : ''}"></label>
        <small class="note">Le dex n’est pas modifié : Capturé reste coché.</small></div></fieldset>` : ''}
      <p id="cfnote" class="note cfnote" role="status" hidden></p>
      <p id="cferr" class="cferr" role="alert" hidden></p>
      <div class="cfbtns">${ed ? '<button type="button" id="cfdel" class="cfdel">Supprimer</button>' : ''}<button type="submit" id="cfok" class="cfok">${ed ? 'Enregistrer' : 'Ajouter'}</button></div>
    </form></div>`;
  if (!ed) m.insertAdjacentHTML('beforeend', '<datalist id="colpkf"></datalist>');
  document.body.appendChild(m); document.body.classList.add('colopen');
  const q = s => m.querySelector(s);
  m.addEventListener('click', ev => { if (ev.target === m) closeCol(); });
  q('#colx').onclick = closeCol;
  // v49b: gender from the species ratio (sp.gr), Baron / Gigamax only where the dex allows them
  let updTok = 0;
  const upd = async () => {
    const tk = ++updTok, pk = ed ? p : findPk(q('#cfpk').value), sx = q('#cfsx'); let g = ed ? e.g : q('#cfg').value;
    const cur = sx.value || e.sx || ''; let gr = null;
    if (pk) try { gr = (await loadSp(pk.id)).gr; } catch {} if (tk !== updTok) return;
    const opts = gr === -1 ? ['x'] : gr === 0 ? ['m'] : gr === 8 ? ['f'] : gr == null ? ['m', 'f', 'x'] : ['m', 'f'];
    sx.innerHTML = (gr === -1 ? '' : '<option value="">—</option>') + opts.map(v => `<option value="${v}">${SEX_L[v]}</option>`).join('');
    sx.value = gr === -1 ? 'x' : opts.includes(cur) ? cur : ''; sx.disabled = gr === -1;
    const msg = []; if (!ed) { colFilter(q, pk, msg); g = q('#cfg').value; }
    { const bs = q('#cfb'), bc = bs.value, ok = colBalls(g); if (bs.dataset.g !== (g || '')) { bs.dataset.g = g || ''; // v53c: only the Balls of the origin game
      bs.innerHTML = '<option value="">—</option>' + ok.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('');
      if (ok.some(([v]) => v === bc)) bs.value = bc; else if (bc) { msg.push(`Ball effacée : la ${BALL_N[bc]} n’existe pas dans ${colGName(g)}.`); } q('#cfbi').innerHTML = ballImg(bs.value); } }
    const wsl = q('#cfw'), mgOn = q('#cfmg').checked;
    if (!ed && g && g !== wsl.dataset.auto && (!wsl.value || wsl.value === wsl.dataset.auto) && !(mgOn && !MEGA_GAMES.includes(g))) { wsl.value = g; wsl.dataset.auto = g; q('#cfwo').hidden = true; } // v53b: Jeu actuel defaults to the origin game
    [...wsl.options].forEach(o => { o.disabled = mgOn && !!o.value && !(MEGA_GAMES.includes(o.value) && (!pk || colMegasIn(pk, o.value).length)); }); // Méga ticked first: only Mega-capable current games
    { const lw = q('#cfw').value === 'go', li = q('#cflv'); li.max = lw ? 50 : 100; li.step = lw ? 0.5 : 1; li.placeholder = lw ? '1–50' : '1–100'; } // v53c: GO level 1–50 (half levels)
    q('#cfgow').hidden = wsl.value !== 'go'; // v53c: PC / IV only in GO
    q('#cfbat').hidden = wsl.value !== 'go'; if (wsl.value === 'go') colBatUpd(q, pk, e);
    const w = wsl.value, bOk = colBVis(pk, g), gOk = colGVis(pk, g), mgs = pk ? (w ? colMegasCur(pk, w) : colMegasIn(pk, '')) : [], mOk = pk ? mgs.length > 0 : (!w || MEGA_GAMES.includes(w));
    if (!mOk && mgOn && pk) msg.push('« Peut méga-évoluer » décoché : impossible pour ce Pokémon dans son jeu actuel.');
    q('#cfmgw').hidden = !mOk; if (!mOk) q('#cfmg').checked = false;
    const mv = q('#cfmgv'), mcur = mv.value || (pk && pk.mb ? pk.k : e.mg) || ''; mv.innerHTML = mgs.map(m => `<option value="${m.k}">${esc(m.l || 'Méga')}</option>`).join('');
    if (mgs.some(m => m.k === mcur)) mv.value = mcur; mv.hidden = !(q('#cfmg').checked && mgs.length > 1);
    { const me = q('#cfme'), go = w === 'go', gm = go && pk ? mgs : [], sig = gm.map(m => m.k).join(); // v60.5: Méga forms inside « Combat dans Pokémon GO », one box + Méga level each (X and Y can both be unlocked)
      if (me.dataset.sig !== sig) { const cv = me.dataset.sig == null ? JSON.parse(me.dataset.v0 || '{}') : Object.fromEntries(colMeRead(q)); me.dataset.sig = sig;
        me.innerHTML = gm.map(m => `<div class="cfmer"><label class="cfc"><input type="checkbox" data-k="${m.k}"${cv[m.k] ? ' checked' : ''}> ${esc(megaBtnL(m))}</label><label class="cfs">Niveau Méga<select data-k="${m.k}">${MEGA_LV.map((t, n) => `<option value="${n + 1}"${(cv[m.k] || 1) === n + 1 ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>`).join(''); }
      q('#cfmew').hidden = !gm.length; if (go) q('#cfmgw').hidden = true, mv.hidden = true; colBatMe(q); }
    if (!bOk && q('#cfbn').checked) msg.push('Baron décoché : impossible pour ce Pokémon dans ce jeu.');
    if (!gOk && q('#cfgx').checked && !q('#cfgx').disabled) msg.push('Gigamax décoché : impossible pour ce Pokémon dans ce jeu.');
    q('#cfbnw').hidden = !bOk; q('#cfgxw').hidden = !gOk; if (!bOk) q('#cfbn').checked = false; if (!gOk) q('#cfgx').checked = false;
    const nt = q('#cfnote'); if (msg.length) { nt.hidden = false; nt.textContent = msg.join(' '); } else if (!nt.dataset.keep) nt.hidden = true;
    if (gOk && isGmx(pk)) { q('#cfgx').checked = true; q('#cfgx').disabled = true; } else q('#cfgx').disabled = false;
  };
  q('#cfpk').addEventListener('change', upd); q('#cfpk').addEventListener('input', () => { if (findPk(q('#cfpk').value)) upd(); }); q('#cfg').addEventListener('change', upd); q('#cfbn').addEventListener('change', upd); q('#cfgx').addEventListener('change', upd); q('#cfmg').addEventListener('change', upd);
  q('#cfb').onchange = () => { q('#cfbi').innerHTML = ballImg(q('#cfb').value); };
  q('#cfme').addEventListener('change', () => colBatMe(q)); for (const id of ['#cfst', '#cfdx']) q(id).addEventListener('click', ev => { const b = ev.target.closest('button[data-v]'); if (!b || b.disabled) return; q(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (id === '#cfdx') colBatMax(q); else colBatSh(q); });
  q('#cfw').onchange = () => { q('#cfwo').hidden = q('#cfw').value !== 'other'; upd(); };
  const findPk = v => { const mm = /#(\d{4})\s*$/.exec(v); const t = norm(v.replace(/#\d+\s*$/, '').trim()); if (!t) return null;
    return E.find(p => !p.bo && norm(fullN(p)) === t && (!mm || p.id === +mm[1])) || E.find(p => !p.bo && p.nn === t) || null; };
  upd();
  if (ed) {
    q('#cfgs').onchange = () => { q('#cfgx2').hidden = !q('#cfgs').value; };
    const rs = q('#cfrest'); if (rs) rs.onclick = () => { delete ed.gone; ed.up = new Date().toISOString(); colSave(); colRender(); colOpen({ id: ed.id }); toast('Pokémon remis dans votre collection.'); };
    colEvos(p, e.sx).then(ev => { const w = q('#cfevow'); if (!ev.length || !w || !w.isConnected) return;
      w.innerHTML = '<button type="button" id="cfevo" class="cfevo">Faire évoluer</button>';
      q('#cfevo').onclick = () => { const l = q('#cfevol'); l.hidden = !l.hidden; if (l.hidden) return;
        l.innerHTML = '<p class="cfevoh">En quel Pokémon a-t-il évolué ?</p>' + ev.map(x => `<button type="button" class="colrow cfevopick" data-evo="${esc(x.p.k)}" data-sx="${x.sx}">${artImg(x.p, { w: 48, shiny: e.sh })}<span class="ct"><b>${esc(fullN(x.p))}</b>${x.how.length ? `<small>${esc(x.how.join(', '))}</small>` : ''}</span></button>`).join('') + '<small class="note">Le jeu d’origine, le surnom, le Shiny et le sexe sont conservés. Capturé est coché pour la nouvelle espèce.</small>';
        l.querySelectorAll('[data-evo]').forEach(bt => bt.onclick = async () => { const np = BY_KEY[bt.dataset.evo]; const op = await colEvolve(ed, np, bt.dataset.sx || '');
          colRender(); if (DET && DET.p && !$('#detail-view').hidden) { try { refreshTrack(DET.p); } catch {} } if (!colMode) render();
          colOpen({ id: ed.id }); toast(`${fullN(op)} a évolué en ${fullN(np)} · Capturé coché dans ${colGName(ed.g)}.`); }); };
    }).catch(() => {});
    const del = q('#cfdel'); del.onclick = () => {
    if (del.dataset.c !== '1') { del.dataset.c = '1'; del.textContent = 'Confirmer la suppression ?'; del.classList.add('on'); return; }
    COLL = COLL.filter(x => x.id !== ed.id); colSave(); closeCol(); colRender(); toast('Pokémon retiré de votre collection (le dex n’est pas modifié).'); }; }
  q('#colform').onsubmit = ev => {
    ev.preventDefault();
    const pk = ed ? p : findPk(q('#cfpk').value), g = ed ? e.g : q('#cfg').value, err = [];
    if (!pk) err.push('choisissez un Pokémon de la liste'); if (!colOrigOk(g)) err.push('choisissez le jeu d’origine');
    const er = q('#cferr'); q('#cfpk').classList.toggle('bad', !pk); q('#cfg').classList.toggle('bad', !colOrigOk(g));
    const lgo = q('#cfw').value === 'go', lvr = q('#cflv').value.trim().replace(',', '.'), lv = !lvr ? 0 : +lvr; if (lvr && !colLvOk(lv, lgo)) err.push(lgo ? 'le niveau GO va de 1 à 50 (demi-niveaux possibles, ex. 40,5)' : 'le niveau doit être un nombre entier de 1 à 100');
    const cpr = lgo ? q('#cfcp').value.trim() : '', cp = cpr ? +cpr : 0; if (cpr && !(Number.isInteger(cp) && cp >= 10 && cp <= 99999)) err.push('les PC doivent être un nombre entier de 10 à 99 999');
    const ivr = lgo ? [0, 1, 2].map(i => q('#cfiv' + i).value.trim()) : ['', '', ''], ivn = ivr.filter(Boolean).length, iv = ivr.map(Number);
    if (ivn && (ivn < 3 || !colIvOk(iv))) err.push('les IV demandent les trois valeurs Attaque, Défense et PV, chacune de 0 à 15');
    { const ws = q('#cfw').value; if (!q('#cfmgw').hidden && q('#cfmg').checked && pk && !colMegasCur(pk, ws).length) err.push('choisissez un jeu actuel où il peut méga-évoluer'); }
    if (err.length) { er.hidden = false; er.textContent = cap(err.join(' et ')) + '.'; return; }
    const wsel = q('#cfw').value, w = wsel === 'other' ? (q('#cfwo').value.trim() ? 'other:' + q('#cfwo').value.trim() : '') : wsel;
    const x = { n: q('#cfn').value.trim(), sh: q('#cfsh').checked, sx: q('#cfsx').value, w, bn: !q('#cfbnw').hidden && q('#cfbn').checked, gx: !q('#cfgxw').hidden && q('#cfgx').checked };
    { const mgs = colMegasCur(pk, w), on = !q('#cfmgw').hidden && q('#cfmg').checked && mgs.length; x.mg = on ? (mgs.find(m => m.k === q('#cfmgv').value) || mgs[0]).k : ''; let mgl, mg2, mgl2; if (w === 'go' && !q('#cfmew').hidden) { const v = colMeRead(q).filter(([k]) => mgs.some(m => m.k === k)); x.mg = v[0] ? v[0][0] : ''; mgl = v[0] ? v[0][1] : 0; if (v[1]) [mg2, mgl2] = v[1]; }
      x.b = q('#cfb').value; x.l = q('#cfl').value.trim().slice(0, 80); x.cd = q('#cfcd').value || ''; x.lv = lv || ''; x.cp = cp || ''; x.iv = ivn === 3 ? iv : ''; const bat = w === 'go' ? colBatRead(q) : {}; Object.assign(x, { fm: bat.fm, c1: bat.c1, c2: bat.c2, st: bat.st, dm: bat.dm, ml: bat.ml }); if (bat.gx != null) x.gx = bat.gx;
      for (const kk of ['mg', 'b', 'l', 'cd', 'lv', 'cp', 'iv', 'fm', 'c1', 'c2', 'st', 'dm', 'ml', 'mgl', 'mg2', 'mgl2']) if (!x[kk]) { x[kk] = undefined; if (ed) delete ed[kk]; } if (mgl != null) x.mgl = mgl; if (mg2) Object.assign(x, { mg2, mgl2 }); }
    const bk = colMegaBase(pk) || pk;
    if (ed) { const gs = q('#cfgs').value; if (gs) ed.gone = { s: gs, d: q('#cfgd').value || '', n: q('#cfgn').value.trim().slice(0, 120) }; else delete ed.gone;
      for (const kk in x) if (x[kk] === undefined) delete x[kk]; Object.assign(ed, x, { up: new Date().toISOString() }); if (x.sh || x.bn || x.gx || x.mg) colTickDex(pk, g, x.sh, x.bn, x.gx, x.mg, w); }
    else { for (const kk in x) if (x[kk] === undefined) delete x[kk]; COLL.push({ id: colId(), k: bk.k, g, ...x, at: new Date().toISOString() }); colTickDex(bk, g, x.sh, x.bn, x.gx, x.mg, w); }
    colSave(); closeCol(); colRender();
    if (DET && DET.p && !$('#detail-view').hidden) { try { refreshTrack(DET.p); } catch {} }
    if (!colMode) render();
    toast(ed ? 'Modifications enregistrées.' : `${fullN(bk)} ajouté à votre collection · Capturé coché dans ${colGName(g)}.`);
  };
  setTimeout(() => (ed ? q('#cfn') : (p ? q('#cfg') : q('#cfpk'))).focus({ preventScroll: true }), 30);
}
// v60.4: « Combat dans Pokémon GO » block — moves of this form only (sp data), † = exclusive; Dynamax / Gigamax only if the form allows it in GO
let colBatTok = 0;
const GO_MP = {"384":{"ce":["DRAGON_ASCENT"]},"942":{"cm":["PAYBACK"]},"943":{"cm":["PAYBACK"]},"121-mega":{"cm":["LIQUIDATION_PLUS"]},"609-mega":{"cm":["OMINOUS_WIND_PLUS"]},"149-mega":{"cm":["OUTRAGE_PLUS"]},"150-mega-x":{"cm":["DYNAMIC_PUNCH_PLUS"]},"150-mega-y":{"cm":["FUTURE_SIGHT_PLUS"]},"227-mega":{"cm":["DRILL_PECK_PLUS"]},"26-mega-x":{"cm":["VOLT_TACKLE_PLUS"]},"26-mega-y":{"cm":["ZAP_CANNON_PLUS"]},"384-mega":{"cm":["DRAGON_ASCENT"]},"483-origin":{"ce":["ROAR_OF_TIME"]},"484-origin":{"ce":["SPACIAL_REND"]},"646-white":{"cm":["ICE_BURN"]},"646-black":{"cm":["FREEZE_SHOCK"]},"652-mega":{"cm":["SEED_BOMB_PLUS"]},"655-mega":{"cm":["MYST_FIRE_PLUS"]},"658-mega":{"cm":["SURF_PLUS"]},"687-mega":{"cm":["PSYBEAM_PLUS"]},"71-mega":{"cm":["ACID_SPRAY_PLUS"]},"800-dusk":{"cm":["SUNSTEEL_STRIKE"]},"800-dawn":{"cm":["MOONGEIST_BEAM"]},"870-mega":{"cm":["BRICK_BREAK_PLUS"]},"888-crowned":{"cm":["BEHEMOTH_BLADE"]},"889-crowned":{"cm":["BEHEMOTH_BASH"]},"235":{"fm":["TACKLE_FAST","FURY_CUTTER_FAST","BUG_BITE_FAST","BITE_FAST","SUCKER_PUNCH_FAST","DRAGON_BREATH_FAST","THUNDER_SHOCK_FAST","SPARK_FAST","LOW_KICK_FAST","KARATE_CHOP_FAST","EMBER_FAST","WING_ATTACK_FAST","PECK_FAST","LICK_FAST","SHADOW_CLAW_FAST","VINE_WHIP_FAST","RAZOR_LEAF_FAST","MUD_SHOT_FAST","ICE_SHARD_FAST","FROST_BREATH_FAST","QUICK_ATTACK_FAST","SCRATCH_FAST","POUND_FAST","CUT_FAST","POISON_JAB_FAST","ACID_FAST","PSYCHO_CUT_FAST","ROCK_THROW_FAST","METAL_CLAW_FAST","BULLET_PUNCH_FAST","WATER_GUN_FAST","SPLASH_FAST","MUD_SLAP_FAST","ZEN_HEADBUTT_FAST","CONFUSION_FAST","POISON_STING_FAST","BUBBLE_FAST","FEINT_ATTACK_FAST","STEEL_WING_FAST","FIRE_FANG_FAST","ROCK_SMASH_FAST","COUNTER_FAST","POWDER_SNOW_FAST","CHARGE_BEAM_FAST","VOLT_SWITCH_FAST","DRAGON_TAIL_FAST","AIR_SLASH_FAST","INFESTATION_FAST","STRUGGLE_BUG_FAST","ASTONISH_FAST","HEX_FAST","IRON_TAIL_FAST","FIRE_SPIN_FAST","BULLET_SEED_FAST","EXTRASENSORY_FAST","SNARL_FAST","TAKE_DOWN_FAST","WATERFALL_FAST","YAWN_FAST","PRESENT_FAST","CHARM_FAST","LOCK_ON_FAST","THUNDER_FANG_FAST","ICE_FANG_FAST","GUST_FAST","INCINERATE_FAST"],"cm":["STRUGGLE","WRAP","HYPER_BEAM","DARK_PULSE","SLUDGE","VICE_GRIP","FLAME_WHEEL","MEGAHORN","FLAMETHROWER","DIG","CROSS_CHOP","PSYBEAM","EARTHQUAKE","STONE_EDGE","ICE_PUNCH","DISCHARGE","FLASH_CANNON","DRILL_PECK","ICE_BEAM","BLIZZARD","HEAT_WAVE","AERIAL_ACE","DRILL_RUN","PETAL_BLIZZARD","BUG_BUZZ","POISON_FANG","NIGHT_SLASH","BUBBLE_BEAM","SUBMISSION","LOW_SWEEP","AQUA_JET","AQUA_TAIL","SEED_BOMB","PSYSHOCK","ANCIENT_POWER","ROCK_TOMB","ROCK_SLIDE","POWER_GEM","SHADOW_SNEAK","SHADOW_PUNCH","OMINOUS_WIND","SHADOW_BALL","MAGNET_BOMB","IRON_HEAD","THUNDER_PUNCH","THUNDER","THUNDERBOLT","TWISTER","DRAGON_PULSE","DRAGON_CLAW","DISARMING_VOICE","DRAINING_KISS","DAZZLING_GLEAM","MOONBLAST","PLAY_ROUGH","CROSS_POISON","SLUDGE_BOMB","SLUDGE_WAVE","GUNK_SHOT","BONE_CLUB","BULLDOZE","MUD_BOMB","SIGNAL_BEAM","X_SCISSOR","FLAME_CHARGE","FLAME_BURST","FIRE_BLAST","WATER_PULSE","HYDRO_PUMP","PSYCHIC","ICY_WIND","FIRE_PUNCH","SOLAR_BEAM","LEAF_BLADE","POWER_WHIP","AIR_CUTTER","HURRICANE","BRICK_BREAK","SWIFT","HORN_ATTACK","STOMP","HYPER_FANG","BODY_SLAM","CLOSE_COMBAT","DYNAMIC_PUNCH","FOCUS_BLAST","AURORA_BEAM","WILD_CHARGE","ZAP_CANNON","AVALANCHE","BRAVE_BIRD","SKY_ATTACK","SAND_TOMB","ROCK_BLAST","SILVER_WIND","NIGHT_SHADE","GYRO_BALL","HEAVY_SLAM","OVERHEAT","GRASS_KNOT","ENERGY_BALL","MIRROR_COAT","OUTRAGE","CRUNCH","FOUL_PLAY","SURF","DRACO_METEOR","PSYCHO_BOOST","FRENZY_PLANT","BLAST_BURN","HYDRO_CANNON","LAST_RESORT","METEOR_MASH","BRINE","SCALD","PSYSTRIKE","DOOM_DESIRE","WEATHER_BALL_FIRE","WEATHER_BALL_ICE","WEATHER_BALL_ROCK","WEATHER_BALL_WATER","SKULL_BASH","ACID_SPRAY","EARTH_POWER","CRABHAMMER","LUNGE","OCTAZOOKA","MIRROR_SHOT","SUPER_POWER","FELL_STINGER","LEAF_TORNADO","SHADOW_BONE","MUDDY_WATER","BLAZE_KICK","POWER_UP_PUNCH","GIGA_IMPACT","SYNCHRONOISE","SACRED_SWORD","FLYING_PRESS","AURA_SPHERE","PAYBACK","ROCK_WRECKER","AEROBLAST","TECHNO_BLAST_NORMAL","TECHNO_BLAST_BURN","TECHNO_BLAST_CHILL","TECHNO_BLAST_SHOCK","FLY","V_CREATE","TRI_ATTACK"]}}; // v60.4: movepools patched for the ranking simulation (build/go-moves-patch.json), also offered in the collection sheet
const goPatch = (k, g) => { const p = GO_MP[k]; if (!g || !p) return g; const r = { ...g }; for (const f in p) r[f] = [...(r[f] || []), ...p[f].filter(m => !(r[f] || []).includes(m))]; return r; };
async function colBatUpd(q, pk, e) {
  const tk = ++colBatTok, fs = q('#cffm'), c1 = q('#cfc1'), c2 = q('#cfc2'), cur = s => s.dataset.init ? s.value : (s.dataset.init = '1', e[s.id.slice(2)] || '');
  const same = !fs.dataset.pk || fs.dataset.pk === (pk ? pk.k : ''), v0 = [fs, c1, c2].map(x => same ? cur(x) : ''); fs.dataset.pk = pk ? pk.k : '';
  let g = null, M = {}; if (pk) try { const [sp, go] = await Promise.all([loadSp(pk.id), loadGo()]); g = goPatch(pk.k, sp.f[pk.k] && sp.f[pk.k].go); M = go.moves; } catch {} if (tk !== colBatTok || !fs.isConnected) return;
  const ex = new Set([...((g && g.fe) || []), ...((g && g.ce) || [])]), nm = k => (M[k] ? M[k][0] : k) + (ex.has(k) ? ' †' : '');
  const opts = (L, v, first) => { const all = [...new Set(L)].filter(k => M[k]); if (v && !all.includes(v)) all.push(v); return first + all.sort((a, b) => nm(a).localeCompare(nm(b), 'fr')).map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(nm(k))}${M[k] ? ' · ' + esc(TYPE_FR[M[k][1]] || M[k][1]) : ''}</option>`).join(''); };
  const F = g ? [...(g.fm || []), ...(g.fe || [])] : [], Cm = g ? [...(g.cm || []), ...(g.ce || [])] : [];
  fs.innerHTML = opts(F, v0[0], '<option value="">— Non renseignée</option>'); c1.innerHTML = opts(Cm, v0[1], '<option value="">— Non renseignée</option>'); c2.innerHTML = opts(Cm, v0[2], '<option value="">Aucune</option>');
  fs.disabled = c1.disabled = c2.disabled = !g;
  const dOk = !!(pk && pk.dmx && TODAY >= pk.dmx && !isGmx(pk)), gOk = !!(pk && colGmax(pk, 'go')), dx = q('#cfdx'), bs = dx.querySelectorAll('button');
  dx.dataset.d = dOk ? 1 : ''; dx.dataset.g = gOk ? 1 : ''; q('#cfdxw').hidden = !dOk && !gOk; colBatSh(q);
  if (pk && isGmx(pk)) bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === 'g'));
  const on = dx.querySelector('[aria-pressed="true"]'); if (!on || on.disabled) bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === ''));
  colBatMax(q);
}
// v60.6: Méga levels in GO, FR names confirmed in game (Niveau de Base, Niveau Élevé, Niveau Max, Super Niveau Max; saved values 1–4 unchanged): the level multiplies the base power of the extra « + » charged move (×1 / 1,1 / 1,2 / 1,3); Super Max also raises the level by 2 while Mega-Evolved
const MEGA_LV = ['Base', 'Élevé', 'Max', 'Super Niveau Max'], MEGA_PP = [1, 1.1, 1.2, 1.3];
const megaBtnL = m => m.l || 'Méga';
// e.mg / e.mgl = first Méga form and its level; e.mg2 / e.mgl2 = the other one (Méga X and Y both unlocked). The Méga level is kept per form in GO.
const colMeInit = e => { const o = {}; if (e.mg) o[e.mg] = e.mgl || 1; if (e.mg2) o[e.mg2] = e.mgl2 || 1; return o; };
const colMeRead = q => [...q('#cfme').querySelectorAll('input:checked:not(:disabled)')].map(c => [c.dataset.k, +q('#cfme').querySelector(`select[data-k="${c.dataset.k}"]`).value || 1]);
function colBatMe(q, sh = ((q('#cfst [aria-pressed="true"]') || {}).dataset?.v || '') === 's') { const me = q('#cfme'); if (!me) return; me.classList.toggle('off', sh); q('#cfmen').hidden = !sh || q('#cfmew').hidden;
  me.querySelectorAll('input').forEach(c => { c.disabled = sh; const sl = me.querySelector(`select[data-k="${c.dataset.k}"]`); sl.disabled = sh || !c.checked; sl.parentElement.hidden = !c.checked || sh; }); }
// v60.4: an Obscur cannot be Dynamax / Gigamax in Pokémon GO — v60.5: nor Mega Evolve
function colBatSh(q) { const dx = q('#cfdx'); if (!dx) return; const sh = ((q('#cfst [aria-pressed="true"]') || {}).dataset?.v || '') === 's', bs = dx.querySelectorAll('button');
  bs[1].disabled = sh || !dx.dataset.d; bs[2].disabled = sh || !dx.dataset.g; q('#cfdxn').hidden = !sh;
  colBatMe(q, sh);
  const on = dx.querySelector('[aria-pressed="true"]'); if (!on || on.disabled) bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === '')); colBatMax(q); }
function colBatMax(q) { const v = (q('#cfdx [aria-pressed="true"]') || {}).dataset?.v || ''; q('#cfmlw').hidden = !v || q('#cfdxw').hidden; const gx = q('#cfgx'); if (v && !q('#cfgxw').hidden && !gx.disabled) gx.checked = v === 'g'; }
function colBatRead(q) { const pv = id => (q(id + ' [aria-pressed="true"]') || {}).dataset?.v || '', dx = q('#cfdxw').hidden ? '' : pv('#cfdx');
  const ml = [0, 1, 2].map(i => +q('#cfml' + i).value), c1 = q('#cfc1').value, c2 = q('#cfc2').value;
  return { fm: q('#cffm').value || undefined, c1: c1 || c2 || undefined, c2: c1 && c2 && c2 !== c1 ? c2 : undefined, st: pv('#cfst') || undefined, dm: dx === 'd' || undefined, gx: q('#cfdxw').hidden || q('#cfdx button[data-v="g"]').disabled ? null : dx === 'g', ml: dx && ml.some(Boolean) ? ml : undefined }; }
// v49c: cross-filtering of the add window (availability from core data: game bitmask, GO flag) + Baron / Gigamax constraints
const GMAX_GAMES = ['sw', 'swisle', 'swcrown', 'go'];
const colAvail = (p, g) => g === 'go' ? !!(p.go || (isGmx(p) && gmaxInGame(p, 'go'))) : GIDX[g] != null && inGame(p, GIDX[g]);
const colBVis = (pk, g) => pk && g ? colBaronOk(pk, g) : pk ? [...ALPHA_GAMES].some(a => colBaronOk(pk, a)) : g ? ALPHA_GAMES.has(g) : true;
const colGVis = (pk, g) => pk && g ? !!colGmax(pk, g) : pk ? GMAX_GAMES.some(x => colGmax(pk, x)) : g ? GMAX_GAMES.includes(g) : true;
const colPkOk = (p, g, bn, gx, mg, w) => !p.bo && (!mg || (MEGA_GAMES.includes(w) ? colMegasIn(p, w) : colMegasIn(p, '')).length > 0) && (!g || colAvail(p, g)) && (!bn || (g ? colBaronOk(p, g) : [...ALPHA_GAMES].some(a => colBaronOk(p, a)))) && (!gx || (g ? !!colGmax(p, g) : GMAX_GAMES.some(x => colGmax(p, x))));
const colGOk = (g, pk, bn, gx, mg) => (!pk || colAvail(pk, g) || (!!pk.mb && colAvail(colMegaBase(pk), g))) && (!bn || (ALPHA_GAMES.has(g) && (!pk || colBaronOk(pk, g)))) && (!gx || (GMAX_GAMES.includes(g) && (!pk || !!colGmax(pk, g))));
function colFilter(q, pk, msg) {
  const sel = q('#cfg'), bn = q('#cfbn').checked, gx = q('#cfgx').checked && !q('#cfgx').disabled, mg = q('#cfmg').checked, cur = sel.value;
  const gs = colGames().filter(([v]) => colGOk(v, pk, bn, gx));
  sel.innerHTML = '<option value="">Choisir le jeu…</option>' + gs.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('');
  if (cur && gs.some(([v]) => v === cur)) sel.value = cur;
  else if (cur) { sel.value = ''; msg.push(`Jeu d’origine effacé : ${pk ? fullN(pk) : 'ce Pokémon'} n’est pas disponible dans ${colGName(cur)}.`); }
  const g = sel.value, w = q('#cfw').value, key = [g, bn, gx, mg, w].join('|'), dl = q('#colpkf');
  if (dl.dataset.k !== key) { dl.dataset.k = key; dl.innerHTML = E.filter(p => colPkOk(p, g, bn, gx, mg, w) && !(mg && p.mb)).map(p => `<option value="${esc(fullN(p))} #${pad(p.id)}"></option>`).join(''); }
  q('#cfpk').placeholder = g || bn || gx || mg ? `Nom ou forme (${dl.options.length} possibles)…` : 'Nom ou forme…';
}
function closeCol() { const m = $('#colmodal'); if (m) m.remove(); document.body.classList.remove('colopen'); }
function colInit() {
  const seg = $('#modeseg'); if (seg) seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pkSetMode(b.dataset.m); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-add]');
    if (a) { e.preventDefault(); e.stopPropagation();
      const onSheet = !$('#detail-view').hidden, c = onSheet ? sheetCtx() : trackCtx();
      colOpen({ k: a.dataset.add, g: c && colOrigOk(c) ? c : '' }); return; }
    if (e.target.closest('.colnew')) { e.preventDefault(); colOpen({}); return; }
    const r = e.target.closest('[data-cid]'); if (r && !e.target.closest('#colmodal')) { e.preventDefault(); colOpen({ id: r.dataset.cid }); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#colmodal')) closeCol(); else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.cadd')) { e.preventDefault(); e.target.click(); } });
  addEventListener('hashchange', closeCol);
  colToolsInit();
  colRender();
}

/* ---------------- v50: Cartodex Pokémon TCG Pocket (data/pocket.json from TCGdex; card images loaded on demand from assets.tcgdex.net) ---------------- */
// Storage « pocket »: array of owned card ids "A1-001". Mode « Pocket » = third segment next to Dex | Collection.
let PK = null, PKP = null, pkMode = store.get('pkmode', false) === true, pkSet = '', pkOwn = 'all', pkRar = new Set(), pkBoo = -1, PK_REV = new Map();
// v50b: « pocket » = { cardId: { lang: count } }. Old format (array of ids, v50 preview) → 1 copy in French.
const PK_LANGS = [['fr', 'FR', 'Français'], ['en', 'EN', 'Anglais'], ['ja', 'JA', 'Japonais'], ['de', 'DE', 'Allemand'], ['it', 'IT', 'Italien'], ['es', 'ES', 'Espagnol'], ['pt', 'PT', 'Portugais (Brésil)'], ['ko', 'KO', 'Coréen'], ['zh', 'ZH', 'Chinois traditionnel']];
const PK_LS = new Set(PK_LANGS.map(l => l[0])), PK_ID = /^[A-Za-z0-9-]+-[A-Za-z0-9]+$/;
function pkNorm(raw) { // → clean map; arrays (old format) give 1 French copy per id
  const out = {};
  if (Array.isArray(raw)) { for (const x of raw) if (typeof x === 'string' && PK_ID.test(x)) out[x] = { fr: 1 }; return out; }
  if (raw && typeof raw === 'object') for (const [id, m] of Object.entries(raw)) if (PK_ID.test(id) && m && typeof m === 'object') {
    const q = {}; for (const [l, n] of Object.entries(m)) if (PK_LS.has(l) && Number.isInteger(n) && n > 0) q[l] = Math.min(n, 999); if (Object.keys(q).length) out[id] = q; }
  return out;
}
const PKQ = pkNorm(store.get('pocket', {}));
if (Array.isArray(store.get('pocket', null))) store.set('pocket', PKQ); // one-time migration
let pkLang = PK_LS.has(store.get('pklang', 'fr')) ? store.get('pklang', 'fr') : 'fr';
const pkSave = () => store.set('pocket', PKQ);
const pkN = id => { const m = PKQ[id]; return m ? Object.values(m).reduce((a, n) => a + n, 0) : 0; };
const PKO = { has: id => pkN(id) > 0 };
function pkAdd(id, l, d) { const m = PKQ[id] || (PKQ[id] = {}); const n = Math.max(0, Math.min(999, (m[l] || 0) + d)); if (n) m[l] = n; else delete m[l]; if (!Object.keys(m).length) delete PKQ[id]; pkSave(); }
function pkMerge(raw) { const inc = pkNorm(raw); for (const [id, m] of Object.entries(inc)) { const t = PKQ[id] || (PKQ[id] = {}); for (const [l, n] of Object.entries(m)) t[l] = Math.max(t[l] || 0, n); } if (PK) pkAlias(); pkSave(); pkRender(); const mp = $('#mypocket'); if (mp && DET && DET.p) pkSheet(DET.p); }
// v52: card field 6 = booster indices into set.b; field 7 = original card id for Deluxe reprints (A4b, B4b) that the game treats as the
// same card (shared copies, registered in every card dex since 2026-07). c.k = ownership key. Parallel foils / new art keep their own id.
const pkLoad = () => PKP || (PKP = getJSON('data/pocket.json').then(d => { PK = d; PK_REV = new Map();
  for (const s of d.s) for (const c of s.cards) { c.id = s.id + '-' + c[0]; c.k = c[7] || c.id; if (c[7]) { if (!PK_REV.has(c[7])) PK_REV.set(c[7], []); PK_REV.get(c[7]).push([s, c]); } }
  if (pkAlias()) pkSave(); return d; }).catch(e => { PKP = null; throw e; }));
// copies stored on a Deluxe reprint id (before v52, or from an old backup) move to the original id: max per language
// (the same copy may have been ticked in both places; a sum would count it twice).
function pkAlias() { let ch = false; for (const s of PK.s) for (const c of s.cards) if (c[7] && PKQ[c.id]) { const t = PKQ[c[7]] || (PKQ[c[7]] = {}); for (const [l, n] of Object.entries(PKQ[c.id])) t[l] = Math.max(t[l] || 0, n); delete PKQ[c.id]; ch = true; } return ch; }
const pkUniq = s => s.cards.filter(c => !c[7]); // global / block totals: a reprint is not a second card
// rarity index → short symbol (◆ diamonds, ☆ stars, ✨ chromatiques, 👑 couronne, Promo = sans rareté)
const PK_SYM = ['◆', '◆◆', '◆◆◆', '◆◆◆◆', '☆', '☆☆', '☆☆☆', '✨', '✨✨', '👑', 'Promo', '✦'];
// v50c: image source 0 TCGdex EN, 1 TCGdex FR, 2 none, 3 Limitless TCG (English, sets missing from TCGdex)
const PK_LL = 'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket/';
const pkImg = (s, c, q = 'low') => c[5] === 2 ? '' : c[5] === 4 ? `${q === 'low' ? s.ims.replace('/tcgpocket/', '/tcgpocket/th/') : s.ims}${+c[0]}.jpg` : c[5] === 3 ? `${PK_LL}${s.id}/${s.id}_${c[0]}_EN${q === 'low' ? '_SM' : ''}.webp` : `${PK.img}${c[5] ? 'fr' : 'en'}/tcgp/${s.id}/${c[0]}/${q}.webp`;
const pkPct = (a, b) => b ? Math.floor(a / b * 1000) / 10 : 0;
const pkCnt = (s, cs = s.cards) => cs.reduce((a, c) => a + PKO.has(c.k), 0);
const pkBar = (a, b) => `<div class="pkbar" role="progressbar" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}"><i style="width:${pkPct(a, b)}%"></i></div>`;
function pkCardHTML(s, c, withSet) {
  const n = pkN(c.k), o = n > 0, im = pkImg(s, c);
  return `<div class="pkcard${o ? ' own' : ''}${c[7] ? ' pkrep' : ''}" data-pk="${c.k}"><button type="button" class="pkim" data-pkv="${c.id}" aria-label="Voir ${esc(c[1])}">${im ? `<img src="${im}" alt="" loading="lazy" decoding="async" width="245" height="337">` : `<span class="pkno">${esc(c[1])}</span>`}${n ? `<b class="pkq">×${n}</b>` : ''}</button>` +
    `<div class="pkln"><span class="pkid">${withSet ? esc(s.id) + ' ' : ''}${esc(c[0])}</span><span class="pkr r${c[2]}">${PK_SYM[c[2]]}</span><button type="button" class="pktk" data-pkt="${c.k}" aria-label="Ajouter 1 exemplaire (${pkLangName()}) : ${esc(c[1])}">＋</button></div></div>`;
}
// v51: sets grouped by block (« Série A », « Série B »… as on Poképédia), newest block first, sets newest first, promo set last
const pkBlk = x => x.blk || (/^P-/.test(x.id) ? x.id.slice(2, 3) : x.id[0]); // v60.3: special packs (SP1) carry blk 'SP' (own group)
let PK_FOLD = new Set(store.get('pkfold', []) || []);
function pkSetRow(x) { const n = pkCnt(x); return `<li><button type="button" class="pkset${n === x.cards.length ? ' done' : ''}" data-pks="${x.id}"><span class="pksn"><b>${esc(x.n)}</b><small>${esc(x.id)}${x.d ? ' · ' + new Date(x.d + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }) : ''}</small></span><span class="pksc">${n} / ${x.cards.length}</span>${pkBar(n, x.cards.length)}</button></li>`; }
function pkBlocks() {
  const bk = b => b === 'SP' ? 'B~' : b; // v60.3: « Boosters spéciaux » right after the newest series, as in the game
  const bl = [...new Set(PK.s.map(pkBlk))].sort((x, y) => bk(y).localeCompare(bk(x)));
  return bl.map(b => { const ss = PK.s.filter(x => pkBlk(x) === b).sort((x, y) => (/^P-/.test(x.id) - /^P-/.test(y.id)) || (y.d || '').localeCompare(x.d || '') || y.id.localeCompare(x.id));
    const t = ss.reduce((a, x) => a + pkUniq(x).length, 0), n = ss.reduce((a, x) => a + pkCnt(x, pkUniq(x)), 0);
    return `<details class="pkblk" data-blk="${b}"${PK_FOLD.has(b) ? '' : ' open'}><summary><span class="pkbn"><b>${b === 'SP' ? 'Boosters spéciaux' : 'Série ' + b}</b><small>${ss.length} extension${ss.length > 1 ? 's' : ''}</small></span><span class="pksc">${n} / ${t}</span>${pkBar(n, t)}</summary><ul class="plain pksets">${ss.map(pkSetRow).join('')}</ul></details>`; }).join('');
}
function pkRender() {
  const box = $('#pocket'); if (!box) return;
  box.hidden = !pkMode; if (!pkMode) return;
  if (!PK) { box.innerHTML = '<p class="note">Chargement des cartes…</p>'; pkLoad().then(pkRender).catch(() => { box.innerHTML = '<p class="note">Impossible de charger les cartes Pocket (hors ligne ?).</p>'; }); return; }
  const all = PK.s.reduce((a, s) => a + pkUniq(s).length, 0), own = PK.s.reduce((a, s) => a + pkCnt(s, pkUniq(s)), 0);
  const credit = `<p class="note pkcred">Données et images : <a href="https://tcgdex.dev" target="_blank" rel="noopener">TCGdex</a>, <a href="https://pocket.limitlesstcg.com" target="_blank" rel="noopener">Limitless TCG</a> et <a href="https://www.pokekalos.fr" target="_blank" rel="noopener">Pokékalos</a> (extensions récentes), <a href="https://www.serebii.net/tcgpocket/" target="_blank" rel="noopener">Serebii</a> (boosters spéciaux). Pokémon TCG Pocket © The Pokémon Company / Nintendo / Creatures / GAME FREAK / DeNA.</p>`;
  const s = pkSet && PK.s.find(x => x.id === pkSet);
  if (!s) {
    box.innerHTML = `<div class="pkhead"><h2>Cartodex Pocket</h2><p><b>${own}</b> / ${all} cartes · ${dec(pkPct(own, all))} %</p>${pkBar(own, all)}</div>` +
      pkBlocks() + credit;
    return;
  }
  const rs = [...new Set(s.cards.map(c => c[2]))].sort((a, b) => a - b);
  const nb = (s.b || []).length; if (pkBoo >= nb) pkBoo = -1;
  const list = s.cards.filter(c => (!pkRar.size || pkRar.has(c[2])) && (pkBoo < 0 || (c[6] || []).includes(pkBoo)) && (pkOwn === 'all' || (pkOwn === 'dup' ? pkN(c.k) >= 2 : (pkOwn === 'own') === PKO.has(c.k))));
  const rep = s.cards.filter(c => c[7]).length;
  const n = pkCnt(s);
  box.innerHTML = `<div class="pkhead"><button type="button" class="pkback" data-pks="">← Extensions</button><h2>${esc(s.n)}</h2><p><b>${n}</b> / ${s.cards.length} cartes · ${dec(pkPct(n, s.cards.length))} %${s.o && s.o < s.cards.length ? ` <small>(${s.o} de base + ${s.cards.length - s.o} secrètes)</small>` : ''}</p>${pkBar(n, s.cards.length)}${rep ? `<p class="note pkrepn">${rep} cartes sont des rééditions identiques d’une carte d’une autre extension : le jeu les considère comme la même carte, vos exemplaires sont donc partagés (et comptés une seule fois dans les totaux).</p>` : ''}</div>` +
    `<div class="pkfil"><div class="seg" id="pkown">${[['all', 'Toutes'], ['own', 'Possédées'], ['miss', 'Manquantes'], ['dup', 'Doublons']].map(([v, t]) => `<button type="button" data-pko="${v}" aria-pressed="${pkOwn === v}">${t}</button>`).join('')}</div>` +
    `<div class="pkrar" id="pkrar">${rs.map(r => `<button type="button" class="chip pkr r${r}" data-pkr="${r}" aria-pressed="${pkRar.has(r)}" title="${esc(PK.r[r])}">${PK_SYM[r]}</button>`).join('')}</div>` +
    (nb > 1 ? `<div class="pkboo" id="pkboo" role="group" aria-label="Filtrer par booster"><button type="button" class="chip" data-pkb="-1" aria-pressed="${pkBoo < 0}">Tous les boosters</button>${s.b.map((b, i) => `<button type="button" class="chip" data-pkb="${i}" aria-pressed="${pkBoo === i}">${esc(b)} <small>${s.cards.filter(c => (c[6] || []).includes(i)).length}</small></button>`).join('')}</div>` : '') + `</div>` +
    `<p class="note pkcnt">${list.length} carte${list.length > 1 ? 's' : ''} affichée${list.length > 1 ? 's' : ''}</p><div class="pkgrid">${list.map(c => pkCardHTML(s, c)).join('')}</div>` + credit;
}
function pkSetMode(m) { // m: 'dex' | 'col' | 'pk'
  pkMode = m === 'pk'; store.set('pkmode', pkMode);
  document.body.classList.toggle('pkmode', pkMode);
  colSetMode(m === 'col'); pkSeg(); pkRender();
}
function pkSeg() { document.querySelectorAll('#modeseg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === (pkMode ? 'pk' : colMode ? 'col' : 'dex')))); }
const pkLangName = () => PK_LANGS.find(l => l[0] === pkLang)[2];
function pkToggle(id) { pkAdd(id, pkLang, 1); pkRefresh(id); toast(`+1 exemplaire en ${pkLangName()} (×${pkN(id)}). Touchez la carte pour gérer les langues.`); }
function pkRefresh(id) {
  if (pkMode) { const y = scrollY; pkRender(); scrollTo(0, y); }
  const mp = $('#mypocket'); if (mp && DET && DET.p) pkSheet(DET.p);
  const st = $('#pksteps'); if (st && st.dataset.id === id) st.outerHTML = pkStepsHTML(id);
}
function pkStepsHTML(id) {
  const m = PKQ[id] || {};
  return `<div id="pksteps" data-id="${id}"><p class="pktot">Total : <b>${pkN(id)}</b> exemplaire${pkN(id) > 1 ? 's' : ''}</p><ul class="plain pklangs">${PK_LANGS.map(([l, c, n]) => `<li class="${m[l] ? 'on' : ''}"><span class="pklc">${c}</span><span class="pkln2">${n}</span><button type="button" class="pkst" data-pkl="${l}" data-d="-1" aria-label="Retirer un exemplaire en ${n}"${m[l] ? '' : ' disabled'}>−</button><b class="pkn">${m[l] || 0}</b><button type="button" class="pkst" data-pkl="${l}" data-d="1" aria-label="Ajouter un exemplaire en ${n}">+</button></li>`).join('')}</ul><p class="note">Le bouton ＋ des grilles ajoute en ${pkLangName()} (dernière langue utilisée).</p></div>`;
}
// v52: « Boosters : Mewtwo, Dracaufeu » (+ Deluxe reprints of the same card); promo sets: « Source : … »
function pkBooHTML(s, c) {
  const promo = /^P-/.test(s.id), own = (c[6] || []).map(i => s.b[i]), out = [];
  if (c[7]) { const [os, oc] = pkFind(c[7]) || []; if (oc) { const ob = (oc[6] || []).map(i => os.b[i]);
    out.push(`<p class="pkboos">Même carte que <b>${esc(os.n)}</b> n° ${esc(oc[0])} : le jeu la considère comme une seule carte, les exemplaires sont partagés.</p>`);
    if (ob.length) own.unshift(...ob.map(b => `${b} (${os.id})`)); } }
  for (const [ds, dc] of PK_REV.get(c.id) || []) own.push(`${(ds.b && ds.b[0]) || ds.n} (${ds.id} n° ${dc[0]})`);
  const xs = s.x && s.x[c[0]]; // v60.12: free-text source of a card that is in no booster (A1 283 Mew)
  out.unshift(own.length ? `<p class="pkboos"><b>${promo ? 'Source' : own.length > 1 ? 'Boosters' : 'Booster'} :</b> ${own.map(esc).join(', ')}</p>` : xs ? `<p class="pkboos"><b>Source :</b> ${esc(xs)}</p>` : promo ? '<p class="pkboos note">Source : non renseignée (événement, mission ou boutique).</p>' : '');
  return out.join('');
}
const pkFind = id => { const i = id.lastIndexOf('-'), s = PK.s.find(x => x.id === id.slice(0, i)), c = s && s.cards.find(x => x.id === id); return c ? [s, c] : null; };
function pkView(id) {
  const [sid] = id.split('-'), s = PK.s.find(x => x.id === id.slice(0, id.lastIndexOf('-'))) || PK.s.find(x => x.id === sid), c = s && s.cards.find(x => x.id === id); if (!c) return;
  const sp = c[3].map(d => E.find(p => p.id === d && !p.c)).filter(Boolean);
  closeCol(); const m = document.createElement('div'); m.id = 'colmodal'; m.className = 'colback';
  m.innerHTML = `<div class="colsheet pkbig" role="dialog" aria-modal="true" aria-labelledby="pktitle"><div class="menuhead"><h2 id="pktitle">${esc(c[1])}</h2><button type="button" class="menux" id="colx" aria-label="Fermer">✕</button></div>
    ${pkImg(s, c) ? `<img class="pkhi" src="${pkImg(s, c, 'high')}" alt="${esc(c[1])}">` : ''}<p><b>${esc(s.n)}</b> · n° ${esc(c[0])} · ${esc(PK.r[c[2]])} <span class="pkr r${c[2]}">${PK_SYM[c[2]]}</span></p>
    ${sp.length ? `<p>${sp.map(p => `<a href="#/p/${p.k}">Voir la fiche ${esc(fullN(p))}</a>`).join(' · ')}</p>` : ''}
    ${pkBooHTML(s, c)}
    ${pkStepsHTML(c.k)}</div>`;
  document.body.appendChild(m); document.body.classList.add('colopen');
  m.addEventListener('click', ev => { if (ev.target === m) closeCol(); }); m.querySelector('#colx').onclick = closeCol;
}
function pkSheet(p) {
  const box = $('#mypocket'); if (!box) return;
  pkLoad().then(() => { if (!box.isConnected) return;
    const cs = []; for (const s of PK.s) for (const c of s.cards) if (c[3].includes(p.id) && !c[7]) cs.push([s, c]);
    if (!cs.length) { box.innerHTML = ''; return; }
    const n = cs.filter(([, c]) => PKO.has(c.k)).length, tot = cs.reduce((a, [, c]) => a + pkN(c.k), 0);
    setTimeout(applyFolds, 0); box.innerHTML = `<section class="box pkbox"><h2>Cartes Pocket <small class="cnt">${n} / ${cs.length}${tot > n ? ` · ${tot} exemplaires` : ''}</small></h2><div class="pkgrid pkmini">${cs.slice().reverse().map(([s, c]) => pkCardHTML(s, c, true)).join('')}</div><p class="note">Touchez ＋ pour cocher une carte possédée. Données : TCGdex.</p></section>`;
  }).catch(() => { box.innerHTML = ''; });
}
function pkInit() {
  document.body.classList.toggle('pkmode', pkMode); if (pkMode && colMode) colSetMode(false);
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-pkt]'); if (t) { e.preventDefault(); e.stopPropagation(); pkToggle(t.dataset.pkt); return; }
    const st = e.target.closest('[data-pkl]'); if (st) { e.preventDefault(); e.stopPropagation(); const id = st.closest('#pksteps').dataset.id, d = +st.dataset.d;
      if (d > 0) { pkLang = st.dataset.pkl; store.set('pklang', pkLang); } pkAdd(id, st.dataset.pkl, d); pkRefresh(id); return; }
    const v = e.target.closest('[data-pkv]'); if (v) { e.preventDefault(); pkView(v.dataset.pkv); return; }
    const s = e.target.closest('[data-pks]'); if (s) { e.preventDefault(); pkSet = s.dataset.pks; pkRar.clear(); pkOwn = 'all'; pkBoo = -1; pkRender(); window.scrollTo(0, 0); return; }
    const o = e.target.closest('[data-pko]'); if (o) { pkOwn = o.dataset.pko; pkRender(); return; }
    const b = e.target.closest('[data-pkb]'); if (b) { pkBoo = +b.dataset.pkb; pkRender(); return; }
    const r = e.target.closest('[data-pkr]'); if (r) { const k = +r.dataset.pkr; pkRar.has(k) ? pkRar.delete(k) : pkRar.add(k); pkRender(); }
  }, true);
  document.addEventListener('toggle', e => { const d = e.target; if (!d.classList || !d.classList.contains('pkblk')) return; d.open ? PK_FOLD.delete(d.dataset.blk) : PK_FOLD.add(d.dataset.blk); store.set('pkfold', [...PK_FOLD]); }, true);
  pkSeg(); pkRender();
}

/* ---------------- v59: « Classements » (PvP PvPoke, raids, Combats Max) ---------------- */
let RANKD = null;
const RK = Object.assign({ s: 'pvp', lg: 'g', sh: 1, rv: 'g', boss: '', ty: 'dragon', ro: 'A', mv: 'g', mt: 'a', mb: '', q: '', rl: 'giovanni', rr: 'g', rop: '', bt: 't' }, store.get('rank', {}));
// v61: boss du moment / de la semaine en tête des listes de boss (data/boss-schedule.json, build/fetch-boss-schedule.mjs)
const JF = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], MF = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const pdt = t => new Date(t); // heure locale (pas de Z) ou UTC (Z)
const jd = d => `${JF[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MF[d.getMonth()]}`;
const hh = d => `${d.getHours()} h${d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : ''}`;
function bossStatus(sc, kind, match) { // → null | { now: 1|0, txt }
  if (!sc || !sc.S) return null; const now = Date.now(), wk = now + 7 * 864e5; let best = null;
  for (const x of sc.S) { if (x.kind !== kind || !match(x)) continue; const a = pdt(x.s), b = pdt(x.e);
    const short = b - a <= 12 * 36e5, when = short ? `${jd(a)} ${hh(a)}–${hh(b)}` : '';
    if (a <= now && now < b) { const r = { now: 1, t: a, txt: short ? `${x.l} jusqu’à ${hh(b)}` : `${x.l} jusqu’au ${jd(b)}` }; if (!best || !best.now || (best.short && !short)) best = { ...r, short }; }
    else if (a > now && a <= wk && (!best || (!best.now && a < best.t))) best = { now: 0, t: a, short, txt: short ? `${x.l} ${when}` : `${x.l} dès ${jd(a)}` }; }
  return best;
}
function bossOpts(list, kind, sc, match, val, lab, selV) { // list = [[j, b]] déjà trié ; optgroups « En ce moment » / « Cette semaine »
  const st = list.map(([i, x]) => [i, x, bossStatus(sc, kind, y => match(y, x))]);
  const o = ([i, x, z]) => `<option value="${esc(val(x))}"${val(x) === selV ? ' selected' : ''}>${esc(lab(x))}${z ? ' · ' + esc(z.txt) : ''}</option>`;
  const A = st.filter(r => r[2] && r[2].now), U = st.filter(r => r[2] && !r[2].now).sort((p, q) => p[2].t - q[2].t), rest = st.filter(r => !r[2]);
  if (!A.length && !U.length) return st.map(o).join('');
  return (A.length ? `<optgroup label="🔴 En ce moment">${A.map(o).join('')}</optgroup>` : '') + (U.length ? `<optgroup label="📅 Cette semaine / à venir">${U.map(o).join('')}</optgroup>` : '') + `<optgroup label="Tous les boss">${rest.map(o).join('')}</optgroup>`;
}
function schedNote(sc, kind) { // v61: boss du moment / de la semaine absents de nos classements (signalés, pas masqués)
  if (!sc || !sc.nm) return ''; const now = Date.now(), wk = now + 7 * 864e5;
  const L = sc.nm.filter(x => x.kind === kind && x.s && pdt(x.e) > now && pdt(x.s) <= wk).map(x => { const p = x.k && BY_KEY[x.k], a = pdt(x.s), b = pdt(x.e), short = b - a <= 12 * 36e5;
    const n = p ? (p.fn || p.n) + (x.sh ? ' obscur' : '') : x.n; return `${esc(n)} (${esc(x.l)}, ${a <= now ? (short ? 'jusqu’à ' + hh(b) : 'jusqu’au ' + jd(b)) : short ? jd(a) + ' ' + hh(a) + '–' + hh(b) : 'dès ' + jd(a)})`; });
  return L.length ? `<p class="note rksch">Aussi en ce moment ou cette semaine, mais hors de nos classements : ${L.join(' · ')}.</p>` : '';
}
const raidMatch = (y, x) => y.k === x[0] && !!y.sh === /obscur/.test(x[2]), maxMatch = (y, x) => y.k === x[0];
async function loadRank() { if (!RANKD) RANKD = Promise.all([loadGo(), getJSON('data/rank-pvp.json'), getJSON('data/rank-raid.json'), getJSON('data/rank-max.json').catch(() => null), getJSON('data/rank-rocket.json').catch(() => null), getJSON('data/boss-schedule.json').catch(() => null)]).then(([go, pv, rd, mx, rk, sc]) => ({ go, pv, rd, mx, rk, sc })).catch(e => { RANKD = null; throw e; }); return RANKD; }
const rkSeg = (k, opts) => `<div class="seg rkseg" role="group">${opts.map(([v, l]) => `<button type="button" data-rk="${k}" data-v="${v}" aria-pressed="${RK[k] === v}">${l}</button>`).join('')}</div>`;
function rkRow(i, k, sh, sub, right, tag) {
  const p = BY_KEY[k]; const nm = p ? fullN(p) : k;
  return `<li><a class="rkrow" href="#/p/${p ? p.k : k}" data-go="1"><span class="rkn">${i}</span>${p ? artImg(p, { w: 44 }) : '<span class="rkimg"></span>'}<span class="rkm"><b>${esc(nm)}${sh ? ' <span class="rksh">Obscur</span>' : ''}${tag || ''}</b><span class="rkty">${p ? p.t.map(badge).join('') : ''}</span><small>${sub}</small></span><span class="rkv">${right}</span></a></li>`;
}
// v60.4: recommended teams per boss (raids: 6, Combats Max: 3), built on the device from the per-boss lists (top 20 + « x » = next ranks).
const NOLEG_X = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806, ...Array.from({ length: 12 }, (_, i) => 984 + i), 1005, 1006, 1007, 1008, 1009, 1010, 1020, 1021, 1022, 1023]); // Ultra-Chimères + Paradoxes (same list as the Rocket teams)
const tmLeg = k => { const p = BY_KEY[k]; if (!p) return false; const b = BY_KEY[String(p.id)] || p; return !!(p.lg || p.my || b.lg || b.my || NOLEG_X.has(p.id)); };
const tmMega = k => { const p = BY_KEY[k]; return !!(p && p.mb) || /-(mega|primal)/.test(k); };
const tmSp = k => { const p = BY_KEY[k]; return p ? p.id : parseInt(k); };
// GO collection = what the app already stores: « Capturé » in the GO dex or a collection specimen now in GO; Méga = Méga registered or Méga-énergie; Dynamax = « Dynamax » mark; Gigamax = Gigamax form caught in GO. No Obscur info → never owned.
const tmHasGo = k => { const p = BY_KEY[k]; if (!p) return false; if (p.mb) return goMegaOn(p); return isCaught(p, 'go') || COLL.some(e => e.k === k && !e.gone && colCur(e) === 'go'); };
const tmHasMax = k => { const p = BY_KEY[k]; if (!p) return false; return p.c === 'gmax' ? isCaught(p, 'go') : DYNAMAX.has(k); };
const tmAnyGo = () => CAUGHT_G.size > 0 || COLL.some(e => colCur(e) === 'go');
function raidTeam(L, F, ok) { const T = [], used = new Set(); let mega = 0; // 6 different Pokémon (Méga ≠ base, Obscur ≠ normal), at most 1 Méga
  for (const r of L) { const [k, sh] = F[r[0]], id = k + '|' + sh; if (used.has(id) || !ok(k, sh)) continue; const m = tmMega(k); if (m && mega) continue; used.add(id); mega += m; T.push(r); if (T.length === 6) break; }
  return T; }
// v60.6: Super Méga-Raid (shields broken only by Mega-Evolved Pokémon, not Primals): no Primal, and the team must hold one Méga (best available replaces the 6th)
const tmPrimal = k => /-primal/.test(k);
// v60.10: Super Méga-Raid note (shield count per boss from rank-raid.json B[4]; Méga-Mélodelfe 8, Méga-Lugulabre 7); teams = true on the « Équipes » tab, false on the « Classement » tab
const smNote = (b, teams) => `<p class="note"><b>Super Méga-Raid</b> : ${b[4] ? 'le boss a ' + b[4] + ' boucliers (nombre relevé dans les guides, affiché dans le jeu)' : 'le boss a des boucliers'} que seuls les Pokémon méga-évolués brisent, pas les Primo : chaque Dresseur n’en brise qu’un, avec l’attaque chargée de sa Méga, il faut donc au moins autant de Dresseurs que de boucliers, tous avec une Méga. ${teams ? 'Chaque équipe ci-dessous contient donc une Méga et aucun Primo.' : 'Ce classement compte les dégâts sans les boucliers (Primo inclus) : prenez une Méga pour les briser, puis votre meilleur attaquant.'} Le boss a 25 000 PV (valeur confirmée pour les Super Méga-Raids).</p>`;
const smTeam = (T, L, key, ok) => { if (T.some(r => tmMega(key(r)))) return T; const m = L.find(r => tmMega(key(r)) && !tmPrimal(key(r)) && ok(r)); if (!m) return T; return [...T.slice(0, 5), m].sort((x, y) => L.indexOf(x) - L.indexOf(y)); };
function raidMono(L, F) { const a = L[0]; if (!a) return null; if (!tmMega(F[a[0]][0])) return [a, a]; const b = L.find(r => !tmMega(F[r[0]][0])); return [a, b]; } // [1st, the 5 others]
// Max: 1 per role; X3 = [rows A, rows T, rows H], each row = [.., .., .., pct, id?]. The same Pokémon may hold 2 roles; in the collection a row carries the
// specimen id and one specimen cannot be used twice. Choice = the trio whose WEAKEST member is the best (then the 2nd weakest, then the 3rd) — no average
function maxTeam(X3) { const Ls = X3.map(L => L.slice(0, 30)); let best = null, bk = null;
  for (const a of Ls[0]) for (const t of Ls[1]) for (const h of Ls[2]) { if (a[4] != null && (a[4] === t[4] || a[4] === h[4] || t[4] === h[4])) continue;
    const key = [a[3], t[3], h[3]].sort((x, y) => x - y); if (!bk || key[0] > bk[0] || key[0] === bk[0] && (key[1] > bk[1] || key[1] === bk[1] && key[2] > bk[2])) { bk = key; best = [a, t, h]; } }
  return best; }
const maxRows = (X, j, F, ro, ok) => [...X[ro].b[j], ...((X[ro].x || [])[j] || [])].filter(r => ok(F[r[0]]));
const tmLegMax = k => tmLeg(k) || /-gmax$/.test(k) || /eternamax/.test(k); // Combats Max: Gigamax count as legendaries
// ---- v60.4: collection teams recalculated on the device (docs/sim.js = raid v2 / Max v1 simulations, same results at level 40, IV 15)
const SPGO = {}; // form key → GO data of the sp file
async function colSimPrep(keys) { const ids = [...new Set(keys.map(k => BY_KEY[k] ? BY_KEY[k].id : parseInt(k)).filter(Boolean))];
  await Promise.all(ids.map(id => loadSp(id).then(sp => { for (const [k, f] of Object.entries(sp.f || {})) if (f.go) SPGO[k] = goPatch(k, f.go); }).catch(() => {}))); }
const colGoSpecs = () => COLL.filter(e => !e.gone && colCur(e) === 'go' && BY_KEY[e.k]);
const specMax = e => e.st !== 's' && (e.dm || e.gx); // an Obscur cannot be Dynamax / Gigamax in GO (ignored if present in old data)
const specPlain = e => !e.fm && !e.c1 && !e.c2 && !e.lv && !colIvOk(e.iv) && e.st !== 's' && !(e.ml && e.ml.some(Boolean)); // = what the precomputed ranking assumes
function specLv(e, g) { if (e.lv) return e.lv; if (e.cp && colIvOk(e.iv) && g) for (let l = 1; l <= 50; l += 0.5) if (PKSIM.cp(g, e.iv, l) === e.cp) return l; return 40; } // level from CP + IV when not given
const specIv = e => colIvOk(e.iv) ? e.iv : [15, 15, 15];
const megasGo = p => p.mb ? [] : megasOf(p).filter(goMegaOn);
const specTag = e => !e ? 'marqué « Capturé » dans le dex GO' : [e.n ? '« ' + esc(e.n) + ' »' : '', e.st === 's' ? 'Obscur' : e.st === 'p' ? 'Purifié' : '', 'niv. ' + String(specLv(e, SPGO[e.k])).replace('.', ',') + (e.lv ? '' : (e.cp && colIvOk(e.iv) ? ' (d’après les PC)' : ' (supposé)')), colIvOk(e.iv) ? 'IV ' + e.iv.join('/') : 'IV 15/15/15 supposés', e.fm || e.c1 ? '' : 'meilleur moveset supposé'].filter(Boolean).join(' · ');
// v60.5: which Méga(s) a GO specimen brings to a raid. Sheet with the new field: only the form(s) ticked in « Combat dans Pokémon GO » (mgl 0 = Non), at its Méga level.
// Older sheet (no mgl): previous behaviour, every Méga registered in the GO dex or with Méga Énergie. An Obscur never Mega Evolves.
function specMega(e, p) { if (e.st === 's' || p.mb) return [];
  const ok = k => k && BY_KEY[k] && BY_KEY[k].mb === p.k, v = [[e.mg, e.mgl], [e.mg2, e.mgl2]].filter(([k]) => ok(k)).map(([k, l]) => ({ k, l: l || 1 }));
  if (v.length || e.mgl === 0 || e.mg) return v; return megasGo(p).map(m => ({ k: m.k, l: 1 })); }
const SIMC = new Map(); // cache: boss|pool|specimen signature → result
function colSig(e) { return JSON.stringify([e.id, e.k, e.fm, e.c1, e.c2, e.st, e.lv, e.iv, e.cp, e.dm, e.gx, e.ml, e.mg, e.mgl, e.mg2, e.mgl2]); }
// moves to test: the specimen's own moves when given (and valid for this form), else every move of the form, as the precomputed ranking
function specMoves(e, g) { const F = [...(g.fm || []), ...(g.fe || [])], C = [...(g.cm || []), ...(g.ce || [])].filter(c => !['FRUSTRATION', 'RETURN'].includes(c));
  const fm = e.fm && F.includes(e.fm) ? [e.fm] : F, cs = [e.c1, e.c2].filter(c => c && [...(g.cm || []), ...(g.ce || [])].includes(c)); return [fm, cs.length ? cs : C]; }
// Raid: candidates [k, sh, f, c, pct, specimen|null], best per specimen; % = score / n° 1 of the pool (same as the ranking)
function raidColl(rd, j, pool) { const L = [...rd.P[pool].b[j], ...((rd.P[pool].x || [])[j] || [])], F = rd.F, out = [], seen = new Set(), bs = rd.BS && rd.BS[j];
  const B = bs && { a: bs[0], d: bs[1], t: rd.B[j][3], fm: bs[2], cm: bs[3], cpm: bs[4], shadow: !!bs[5] }, top = rd.TOP && rd.TOP[pool][j];
  const pre = (k, sh) => L.find(r => F[r[0]][0] === k && F[r[0]][1] === sh);
  for (const e of colGoSpecs()) { const p = BY_KEY[e.k], sh = e.st === 's' ? 1 : 0; if (sh && pool === 'n') continue;
    const ml = sh ? [] : specMega(e, p); for (const k of [e.k, ...ml.map(m => m.k)]) { seen.add(k + '|' + sh); const mL = k === e.k ? 1 : ml.find(m => m.k === k).l;
      if ((specPlain(e) && mL === 1) || !B || !top) { const r = pre(k, sh); if (r) out.push([k, sh, rd.mv[r[1]], rd.mv[r[2]], r[3], e]); continue; }
      const g = SPGO[k]; if (!g || !g.a) continue; const ck = 'r|' + j + '|' + pool + '|' + k + '|' + colSig(e);
      if (!SIMC.has(ck)) { const [fm, cm] = specMoves(e, g), lv = specLv(e, SPGO[e.k]), iv = specIv(e); let best = null;
        for (const f of fm) for (const c of cm) { const v = PKSIM.raidScore({ a: g.a, d: g.d, s: g.s, t: (rd.TY && rd.TY[k]) || g.t, f, c, sh: !!sh, lv: lv + (mL === 4 ? 2 : 0), iv, pp: MEGA_PP[mL - 1] }, B); if (!best || v > best[2]) best = [f, c, v]; }
        SIMC.set(ck, best && [best[0], best[1], Math.round(best[2] / top * 1000) / 10]); }
      const r = SIMC.get(ck); if (r) out.push([k, sh, r[0], r[1], r[2], e]); } }
  for (const r of L) { const [k, sh] = F[r[0]]; if (sh || seen.has(k + '|0') || !tmHasGo(k)) continue; out.push([k, 0, rd.mv[r[1]], rd.mv[r[2]], r[3], null]); } // dex marks without specimen
  return out.sort((a, b) => b[4] - a[4]); }
function raidCollTeam(C) { const T = [], used = new Set(); let mega = 0; // 6 different Pokémon, at most 1 Méga, ≥ 40 % of the best
  for (const r of C) { const id = r[0] + '|' + r[1]; if (r[4] < 40 || used.has(id) || (r[5] && used.has(r[5].id))) continue; if (r[5]) used.add(r[5].id); const m = tmMega(r[0]); if (m && mega) continue; used.add(id); mega += m; T.push(r); if (T.length === 6) break; }
  return T; }
// Max: per role, candidates [k, f, c, pct, specimenId, specimen|null]; one row per specimen (Dynamax / Gigamax set in the collection) + dex marks without specimen
function maxColl(mx, j) { const F = mx.F, bs = mx.BS && mx.BS[j], N = mx.NM && mx.NM[j], out = { A: [], T: [], H: [] }, seen = new Set();
  const B = bs && { a: bs[0], d: bs[1], t: mx.B[j][3], hp: bs[2], cpm: bs[3], atkMult: bs[4], meMult: bs[5], rate: bs[6], limit: bs[7], enrageAt: bs[8], enrage: bs[9], moves: bs[10], meDec: bs[11] ?? 2 };
  const pre = (ro, k) => maxRows(mx.R, j, F, ro, x => x === k)[0];
  for (const e of colGoSpecs()) { const p = BY_KEY[e.k]; let k = null; if (!specMax(e)) continue;
    if (e.gx) { const x = isGmx(p) ? { g: p } : colGmax(p, 'go'); if (x) k = x.g.k; } if (!k && e.dm) k = e.k; if (!k) continue; seen.add(k);
    if (!B || !N || specPlain(e) && [...'ATH'].every(ro => pre(ro, k))) { for (const ro of 'ATH') { const r = pre(ro, k); if (r) out[ro].push([k, mx.mv[r[1]], mx.mv[r[2]], r[3], e.id, e]); } continue; } // not in the precomputed lists (too weak) → simulated
    const g = SPGO[k] || SPGO[e.k]; if (!g || !g.a) continue; const ck = 'm|' + j + '|' + k + '|' + colSig(e);
    if (!SIMC.has(ck)) { const [fm, cm] = specMoves(e, g), lv = specLv(e, SPGO[e.k]), iv = specIv(e), ml = (e.ml || [0, 0, 0]).map(n => n || 3), best = {};
      for (const f of fm) for (const c of cm) { const r = PKSIM.maxEval({ a: g.a, d: g.d, s: g.s, t: g.t, f, c, k, lv, iv, ml }, B); if (!r) continue; const v = PKSIM.maxRoles(r, N);
        for (const ro of 'ATH') if (!best[ro] || v[ro] > best[ro][2]) best[ro] = [f, c, v[ro]]; }
      SIMC.set(ck, Object.fromEntries(Object.entries(best).map(([ro, b]) => [ro, [b[0], b[1], Math.round(b[2] / N[ro] * 1000) / 10]]))); }
    const r = SIMC.get(ck); for (const ro of 'ATH') if (r[ro]) out[ro].push([k, r[ro][0], r[ro][1], r[ro][2], e.id, e]); }
  for (const ro of 'ATH') { for (const r of maxRows(mx.R, j, F, ro, k => !seen.has(k) && tmHasMax(k))) out[ro].push([F[r[0]], mx.mv[r[1]], mx.mv[r[2]], r[3], 'dex:' + F[r[0]], null]);
    out[ro].sort((a, b) => b[3] - a[3]); }
  return out; }
const OVT = 'Au-dessus de la référence calculée au niveau 40', pcB = x => `<b${x > 100 ? ` class="rkov" title="${OVT}"` : ''}>${String(x).replace('.', ',')} %${x > 100 ? '<sup aria-hidden="true">ⓘ</sup>' : ''}</b>`, ovN = xs => xs.some(x => x > 100) ? `<p class="note">ⓘ Plus de 100 % : votre Pokémon fait mieux que la référence du classement, calculée au niveau 40 avec les IV 15/15/15 (par exemple grâce à une meilleure attaque contre ce boss).</p>` : '';
async function renderRank() {
  const rv = $('#rank-view'); store.set('rank', { ...RK, q: '' });
  const head = `<div class="dtop"><div class="dnav"><a href="#/" aria-label="Retour à la liste">←</a><h1 class="rkh">Classements</h1><span class="sp"></span></div></div>`;
  let D; try { D = await loadRank(); } catch { rv.innerHTML = head + '<div class="rkwrap"><p class="note">Classements indisponibles hors-ligne. Ouvrez cet écran une fois avec une connexion Internet.</p></div>'; return; }
  const { go, pv, rd, mx, rk, sc } = D, M = go.moves; let EL = [];
  if (window.PKSIM) { PKSIM.setMoves(M); if (RK.s === 'raid' || RK.s === 'max') { const ks = []; for (const e of colGoSpecs()) { const p = BY_KEY[e.k]; ks.push(e.k, ...megasGo(p).map(m => m.k)); const g = e.gx && colGmax(p, 'go'); if (g) ks.push(g.g.k); } await colSimPrep(ks); if (!/^#\/classements/.test(location.hash)) return; } }
  const mn = k => k ? esc(M[k] ? M[k][0] : k) + (EL.includes(k) ? ' †' : '') : '', ms = (f, c, c2) => [mn(f), [mn(c), mn(c2)].filter(Boolean).join(', ')].filter(Boolean).join(' + ');
  const msE = (E, k, f, c, c2) => { EL = (E && E[k]) || []; const r = ms(f, c, c2); EL = []; return r; }; // « † » = attaque exclusive, comme sur la fiche
  const ELN = '<p class="note">† : attaque exclusive (disponible via événement / MT élite).</p>';
  let body = rkSeg('s', [['pvp', 'PvP'], ['raid', 'Raids'], ['max', 'Combats Max'], ['rocket', 'Team GO Rocket']]);
  if (RK.s === 'pvp') {
    const cupOver = !!(pv.cup && pv.cup.fin && TODAY > pv.cup.fin), L = Object.fromEntries(Object.entries(pv.L).filter(([k]) => !(k === 'c' && cupOver))); if (!L[RK.lg]) RK.lg = 'g'; const cur = L[RK.lg]; // v60.11: a themed cup past its last day (cup.fin) disappears instead of staying « en cours »
    body += `<div class="rkctl"><select id="rklg" aria-label="Ligue">${Object.entries(L).map(([k, v]) => `<option value="${k}"${k === RK.lg ? ' selected' : ''}>${esc(v.t)} — ${v.cp >= 10000 ? 'sans limite' : '≤ ' + v.cp.toLocaleString('fr-FR') + ' PC'}</option>`).join('')}</select>${rkSeg('sh', [[1, 'Avec Obscurs'], [0, 'Sans Obscurs']])}</div>`;
    const rows = cur.r.filter(r => RK.sh || !r[1]);
    body += `<ol class="rklist">${rows.map((r, i) => rkRow(i + 1, r[0], r[1], msE(pv.E, r[0], r[3], r[4], r[5]), `<b>${String(r[2]).replace('.', ',')}</b><small>score</small>`)).join('')}</ol>
      <p class="note">${RK.lg === 'c' && pv.cup && pv.cup.c ? `Coupe en cours (${esc(pv.cup.c)}). ${pv.cup.r ? esc(pv.cup.r) + ' ' : ''}` : ''}${RK.lg === 'l' ? 'Coupe des Jeunes : ≤ 500 PC, seuls les Pokémon qui peuvent évoluer et n’ont jamais évolué sont admis. ' : ''}Les ${cur.r.length} premiers sur ${cur.n} classés. Score PvPoke sur 100 et moveset le plus joué. Source : <a href="https://pvpoke.com/rankings/" target="_blank" rel="noopener">PvPoke</a>, classement « overall », données du ${new Date(RK.lg === 'c' && pv.cup && pv.cup.d ? pv.cup.d : pv.date).toLocaleDateString('fr-FR')}.</p>` + ELN;
  } else if (RK.s === 'raid') {
    const P = rd.P[RK.sh ? 's' : 'n'], F = rd.F, mvk = i => rd.mv[i];
    body += `<div class="rkctl">${rkSeg('rv', [['g', 'Global'], ['b', 'Par boss'], ['t', 'Par type de boss']])}${rkSeg('sh', [[1, 'Obscurs inclus'], [0, 'Sans Obscurs']])}</div>`;
    const cntRow = (r, i, nb) => rkRow(i + 1, F[r[0]][0], F[r[0]][1], msE(rd.E, F[r[0]][0], mvk(r[1]), mvk(r[2])), `<b>${r[3]}</b><small>n° 1</small>`, '') .replace('</small></span><span class="rkv">', ` · utile contre ${r[4]}${nb ? ' / ' + nb : ''} boss · meilleur ${String(r[5]).replace('.', ',')} %</small></span><span class="rkv">`);
    const pc = x => `<b>${String(x).replace('.', ',')} %</b><small>du meilleur</small>`;
    const tRows = T => `<ol class="rklist">${T.map((r, i) => rkRow(i + 1, F[r[0]][0], F[r[0]][1], msE(rd.E, F[r[0]][0], mvk(r[1]), mvk(r[2])), pc(r[3]))).join('')}</ol>`;
    const raidTeamsH = j => { const L = [...P.b[j], ...((P.x || [])[j] || [])], N = rd.P.n, LN = [...N.b[j], ...((N.x || [])[j] || [])];
      const sm = rd.B[j][2] === 'Super Méga', np = k => !sm || !tmPrimal(k), Lc = raidColl(rd, j, RK.sh ? 's' : 'n').filter(r => np(r[0]));
      let t1 = raidTeam(L, F, k => np(k)), t2 = raidTeam(L, F, k => np(k) && !tmLeg(k)), pool = RK.sh ? 's' : 'n', t3 = raidCollTeam(Lc), mo = raidMono(sm ? L.filter(r => np(F[r[0]][0])) : L, F);
      if (sm) { const kf = r => F[r[0]][0]; t1 = smTeam(t1, L, kf, () => true); t2 = smTeam(t2, L, kf, r => !tmLeg(kf(r))); t3 = smTeam(t3, Lc, r => r[0], r => r[4] >= 40 && !t3.some(x => x[0] === r[0])); }
      const nm = r => { const p = BY_KEY[F[r[0]][0]]; return esc(p ? fullN(p) : F[r[0]][0]) + (F[r[0]][1] ? ' obscur' : ''); };
      const monoH = mo ? `<p class="note"><b>Équipe mono</b> (6 fois le même, plus simple à préparer) : ${mo[0] === mo[1] ? '6 × ' + nm(mo[0]) : nm(mo[0]) + ' + 5 × ' + nm(mo[1]) + ' (un seul Méga par équipe)'}.</p>` : '';
      const cRows = T => `<ol class="rklist">${T.map((r, i) => rkRow(i + 1, r[0], r[1], msE(rd.E, r[0], r[2], r[3]) + `<br>${specTag(r[5])}${r[5] && r[0] !== r[5].k ? ' · ' + (r[5].mg ? 'niveau Méga ' + MEGA_LV[((r[0] === r[5].mg2 ? r[5].mgl2 : r[5].mgl) || 1) - 1] : 'Méga supposée (non indiquée sur la fiche), niveau Base') : ''}`, `${pcB(r[4])}<small>du meilleur</small>`)).join('')}</ol>`;
      const col = !tmAnyGo() ? '<p class="note">Marquez vos Pokémon « Capturé » dans Pokémon GO (fiche ou collection) pour voir cette équipe.</p>' : t3.length ? cRows(t3) + ovN(t3.map(r => r[4])) + (t3.length < 6 ? `<p class="note">Seulement ${t3.length} de vos Pokémon sont utiles ici (au moins 40 % du meilleur).</p>` : '') : '<p class="note">Aucun de vos Pokémon n’atteint 40 % du meilleur contre ce boss.</p>';
      const smH = sm ? smNote(rd.B[j], true) : '';
      return `${smH}<h3 class="rkh">Équipe conseillée</h3>${tRows(t1)}${monoH}<h3 class="rkh">Équipe conseillée sans légendaires</h3>${tRows(t2)}<p class="note">Sans Pokémon légendaires, fabuleux, Ultra-Chimères ni Paradoxes.</p><h3 class="rkh">Équipe avec ma collection</h3>${col}<p class="note">Vos Pokémon de la collection actuellement dans Pokémon GO, recalculés sur cet appareil avec leurs vraies attaques, leur niveau (ou celui déduit des PC et IV), leurs IV et leur état (Obscur : Attaque ×1,2, Défense ×0,83 ; Purifié : comme un normal). Ce qui n’est pas renseigné est supposé comme dans le classement : meilleur moveset, niveau 40, IV 15/15/15. S’y ajoutent les Pokémon marqués « Capturé » dans le dex GO sans fiche de collection, et leur Méga si elle est enregistrée ou si vous avez sa Méga-énergie. Avec deux attaques chargées, on retient la meilleure contre ce boss. Méga : seul l’exemplaire indiqué Méga dans sa fiche (bloc « Combat dans Pokémon GO ») est essayé sous cette forme, ou sous chacune s’il a Méga X et Méga Y (on garde la meilleure contre ce boss) ; une fiche plus ancienne sans ce champ garde l’ancienne règle (Méga enregistrée ou Méga-énergie), au niveau Base ; un Obscur ne méga-évolue jamais. Le niveau Méga n’agit sur les dégâts que via l’attaque chargée « + » de certaines Méga (puissance ×1 / ×1,1 / ×1,2 / ×1,3 du Niveau de Base au Super Niveau Max) et, au Super Niveau Max, +2 niveaux pendant la Méga-évolution ; le bonus d’équipe (+10 %, +30 % au même type, identique à tous les niveaux) profite aux autres Dresseurs et n’est pas compté.${RK.sh ? '' : ' Vos Obscurs sont pris en compte avec « Obscurs inclus ».'}</p><p class="note">Règles : 6 Pokémon différents (un Méga et sa forme de base comptent pour 2, un Obscur et sa version normale aussi ; pour deux exemplaires de la même espèce, le meilleur ; un même exemplaire ne compte qu’une fois, sous sa meilleure forme), jamais plus d’un Méga (un seul peut être actif à la fois). On prend les meilleurs contre ce boss dans l’ordre, sans moyenne. % = comparé au n° 1 du classement.</p>`; };
    if (RK.rv === 'g') body += `<ol class="rklist">${P.g.map((r, i) => cntRow(r, i, rd.nb)).join('')}</ol><p class="note">Classement contre les ${rd.nb} boss de raid testés, sans moyenne : d’abord le nombre de boss où ce Pokémon est n° 1, puis le nombre de boss où il est utile (au moins 60 % du meilleur), puis son meilleur % contre un boss.</p>`;
    else if (RK.rv === 't') { const T = Object.keys(P.t).sort((a, b) => TYPE_FR[a].localeCompare(TYPE_FR[b], 'fr')); if (!P.t[RK.ty]) RK.ty = T[0]; const [nb, L] = P.t[RK.ty];
      body += `<div class="rkctl"><select id="rkty" aria-label="Type du boss">${T.map(t => `<option value="${t}"${t === RK.ty ? ' selected' : ''}>${esc(TYPE_FR[t])} (${P.t[t][0]} boss)</option>`).join('')}</select></div><ol class="rklist">${L.map((r, i) => cntRow(r, i, nb)).join('')}</ol><p class="note">Boss de type ${esc(TYPE_FR[RK.ty])} (y compris double type) : même règle que le classement global, sur ces ${nb} boss seulement.</p>`; }
    else { const Bi = rd.B.map((b, j) => [j, b]).sort((x, y) => x[1][1].localeCompare(y[1][1], 'fr')); let j = rd.B.findIndex(b => b[0] + '|' + b[2] === RK.boss); if (j < 0) { const c = Bi.find(([, x]) => bossStatus(sc, 'raid', y => raidMatch(y, x))?.now); j = (c || Bi[0])[0]; } const b = rd.B[j];
      body += `<div class="rkctl rkboss"><input id="rkq" type="search" placeholder="Chercher un boss…" value="${esc(RK.q)}" autocomplete="off"><select id="rkb" aria-label="Boss">${bossOpts(Bi.filter(([, x]) => !RK.q || x[1].toLowerCase().includes(RK.q.toLowerCase())), 'raid', sc, raidMatch, x => x[0] + '|' + x[2], x => `${x[1]} (${x[2]})`, b[0] + '|' + b[2])}</select></div>${schedNote(sc, 'raid')}
        <p class="rkbt">${esc(b[1])} · ${esc(b[2])} · ${b[3].map(badge).join('')}</p><div class="pcslot" data-pck="${esc(raidBase(b[0]))}" data-psh="${/obscur/.test(b[2]) ? 1 : 0}" data-pmg="${/-(mega|primal)(-[xy])?$/.test(b[0]) ? 1 : 0}" data-pcr="${/-crowned$/.test(b[0]) ? 1 : 0}"></div><div class="rkctl">${rkSeg('bt', [['t', 'Équipes'], ['l', 'Classement']])}</div>${RK.bt === 't' ? raidTeamsH(j) : `<ol class="rklist">${P.b[j].map((r, i) => rkRow(i + 1, F[r[0]][0], F[r[0]][1], msE(rd.E, F[r[0]][0], mvk(r[1]), mvk(r[2])), `<b>${String(r[3]).replace('.', ',')} %</b><small>du meilleur</small>`)).join('')}</ol><p class="note">Les 20 meilleurs attaquants contre ce boss, chacun avec son meilleur moveset. % = dégâts par seconde pondérés par la survie, comparés au n° 1.</p>${b[2] === 'Super Méga' ? smNote(b, false) : ''}`}`; }
    body += ELN + `<p class="note">${esc(rd.src)}, ${new Date(rd.date).toLocaleDateString('fr-FR')}.</p>`;
  } else if (RK.s === 'rocket') {
    if (!rk) body += '<p class="note">Classement Team GO Rocket indisponible hors-ligne. Ouvrez cet écran une fois avec une connexion Internet.</p>';
    else { const F = rk.F, mvk = i => rk.mv[i]; const L = rk.L.find(x => x.id === RK.rl) || rk.L[0]; RK.rl = L.id;
      const ops = L.S.flat(), sp = o => { const p = BY_KEY[o[0]]; return p ? artImg(p, { w: 40 }) : ''; };
      const rkOld = !!(rk.valid && TODAY >= rk.valid); // v60.11: past the end of the lineup rotation → never presented as current
      if (rkOld) body += `<p class="note rkwarn">⚠️ Ces équipes étaient celles de la rotation du ${new Date(rk.upd).toLocaleDateString('fr-FR')} au ${new Date(rk.valid).toLocaleDateString('fr-FR')}. La Team GO Rocket a probablement changé ses équipes depuis : vérifiez en jeu avant de vous y fier. Les nouvelles équipes seront ajoutées dès leur publication.</p>`;
      body += `<div class="rkctl">${rkSeg('rl', rk.L.map(x => [x.id, x.n]))}${rkSeg('rr', [['g', 'Équipe complète'], ['o', 'Par adversaire']])}</div>`;
      body += `<div class="rklu">${L.S.map((sl, i) => `<div class="rkslot"><span class="rkslh">${i + 1}<small>${sl.length > 1 ? '1 parmi ' + sl.length : 'fixe'}</small></span>${sl.map(o => `<button type="button" class="rkop${RK.rr === 'o' && RK.rop === o[0] ? ' on' : ''}" data-rop="${esc(o[0])}">${sp(o)}<small>${esc(o[1])}${o[0] === L.catch ? ' ✦' : ''}</small></button>`).join('')}</div>`).join('')}</div>
        <p class="note">${L.role === 'Boss' ? 'Boss' : 'Leader'} de la Team GO Rocket · ✦ Pokémon Obscur à capturer après la victoire${L.catchNote ? ' (' + esc(L.catchNote) + ')' : ''}. Touchez un adversaire pour voir ses meilleurs contres.</p>`;
      const cc = v => v >= 2 ? 'g' : v >= 1 ? 'o' : 'n l', pf = x => String(Math.abs(x)).replace('.', ',');
      const chip = (o, [x, v]) => `<span class="rkc ${cc(v)}" title="${esc(o[1])} : ${v >= 2 ? 'gagne largement' : v >= 1 ? 'gagne de justesse' : 'perd'} (${pf(x)} % du meilleur contre)">${sp(o).replace(/40/g, '24')}<i>${v < 1 ? '✗' : Math.round(Math.abs(x))}</i></span>`;
      const covH = c => { let j = 0; return `<span class="rkcov">${L.S.map(sl => `<span class="rkcs">${sl.map(o => chip(o, c[j++])).join('')}</span>`).join('')}</span>`; };
      const withCov = (h, cov) => h.replace('</small></span><span class="rkv">', `</small>${cov}</span><span class="rkv">`);
      const teamH = (T, t, extra) => `<h3 class="rkh">${t}</h3><ol class="rklist">${T.map((r, i) => { const w = Math.min(...r[4].map(x => x[1])); return withCov(rkRow(i + 1, F[r[0]][0], F[r[0]][1], msE(rk.E, F[r[0]][0], mvk(r[1]), mvk(r[2]), r[3] >= 0 ? mvk(r[3]) : undefined) + ` · pour l’emplacement ${i + 1}`, `<b>${w >= 1 ? '✓' : '✗'}</b><small>${w >= 2 ? 'gagne largement' : w >= 1 ? 'gagne' : 'peut perdre'}</small>`), `<span class="rkcov"><span class="rkcs">${L.S[i].map((o, j) => chip(o, r[4][j])).join('')}</span></span>`); }).join('')}</ol>${extra}`;
      if (RK.rr === 'g' && L.team) body += teamH(L.team, 'Équipe conseillée', '') + (L.team2 ? teamH(L.team2, 'Équipe conseillée sans légendaires', `<p class="note">Sans Pokémon légendaires, fabuleux, Ultra-Chimères ni Paradoxes.${L.team2.some(r => Math.min(...r[4].map(x => x[1])) < 1) ? ' ✗ : aucun Pokémon de cette catégorie ne gagne contre toutes les options de cet emplacement ; celui-ci limite les dégâts face à la pire.' : ''}</p>`) : '') + `<p class="note">Un contre par emplacement : pour chacun, le Pokémon qui s’en sort le mieux face au PIRE des adversaires possibles à cet emplacement (pas de moyenne), sans prendre deux fois la même espèce. Le n° 1 vise le Pokémon fixe de l’emplacement 1. Vous ne savez pas à l’avance qui sortira aux emplacements 2 et 3 : ce choix limite le risque.</p><h3 class="rkh">Tous les contres</h3>`;
      if (RK.rr === 'g') body += `<ol class="rklist">${L.g.map((r, i) => withCov(rkRow(i + 1, F[r[0]][0], F[r[0]][1], msE(rk.E, F[r[0]][0], mvk(r[1]), mvk(r[2]), r[6] >= 0 ? mvk(r[6]) : undefined), `<b>${r[4]} / ${L.nOpp}</b><small>adversaires</small>`), r[7] ? covH(r[7]) : '')).join('')}</ol><p class="note">Sous chaque contre, son résultat face à chaque Pokémon possible de ${esc(L.n)}, emplacement par emplacement : en vert, vous gagnez largement (moins de la moitié de vos PV perdus) ; en orange, vous gagnez de justesse ; en gris avec ✗, vous perdez. Le nombre indique le % atteint par rapport au meilleur contre de cet adversaire. Classement sans moyenne : d’abord le nombre d’adversaires couverts (au moins 60 % du meilleur et duel gagné), puis le nombre d’adversaires où il est n° 1, puis son meilleur %.</p>`;
      else { const o = ops.find(x => x[0] === RK.rop) || ops[0]; RK.rop = o[0];
        body += `<p class="rkbt">${esc(o[1])} ${o[2].map(badge).join('')}</p><ol class="rklist">${o[3].map((r, i) => rkRow(i + 1, F[r[0]][0], F[r[0]][1], msE(rk.E, F[r[0]][0], mvk(r[1]), mvk(r[2]), r[5] >= 0 ? mvk(r[5]) : undefined), `<b>${String(r[3]).replace('.', ',')} %</b><small>du meilleur</small>`)).join('')}</ol><p class="note">Les 10 meilleurs contres face à ${esc(o[1])} de ${esc(L.n)}, chacun avec son meilleur moveset. % : rapport entre les PV adverses retirés et les PV perdus, comparé au n° 1, dans le pire cas parmi les attaques possibles de l’adversaire.</p>`; }
      body += `<p class="note">${esc(L.n)} a 2 boucliers pour tout le combat et les utilise sur vos premières attaques chargées, en général contre votre 1er Pokémon (lancez d’abord l’attaque la moins chère pour les faire tomber) et ses Pokémon ont des statistiques gonflées. Méga-Évolutions non utilisables. Vos contres : niveau 40, deux attaques chargées, un de vos 2 boucliers utilisé par duel ; on suppose ses boucliers épuisés après son 1er Pokémon (estimations calées sur Pokebattler). Pour les sbires, un Pokémon costaud qui frappe fort suffit en général.</p>${ELN}<p class="note">Équipes : ${esc(rk.src)}, ${rkOld ? 'qui étaient valables' : 'valables'} jusqu’au ${new Date(rk.valid).toLocaleDateString('fr-FR')}. Calcul du ${new Date(rk.date).toLocaleDateString('fr-FR')}.</p>`; }
  } else {
    const R = { A: 'Attaquant', T: 'Tank', H: 'Soigneur' }, RD = { A: 'dégâts infligés', T: '0,6 × jauge Max remplie + 0,2 × tenue + 0,2 × dégâts absorbés par Gardomax', H: '0,7 × PV soignés + 0,3 × survie' };
    if (!mx) body += '<p class="note">Classement des Combats Max indisponible hors-ligne. Ouvrez cet écran une fois avec une connexion Internet.</p>';
    else { const F = mx.F, mvk = i => mx.mv[i], X = mx.R[RK.ro];
      const msMax = (E, k, f, c) => { const p = BY_KEY[k], s = msE(E, k, f, c), gm = p && p.c === 'gmax' ? gmaxMoveOf(p) : null; return gm ? (s ? s + ' · ' : '') + esc(gm[0]) : s; }; // v60.17: G-Max name only on the Gigamax form, never on the Dynamax base
      body += `<div class="rkctl">${rkSeg('mv', [['g', 'Global'], ['b', 'Par boss']])}${RK.mv === 'b' && RK.bt === 't' ? '' : rkSeg('ro', Object.entries(R))}</div>`;
      const MT = X.gh && RK.mv === 'g' ? RK.mt : 'a', GL = MT === 'h' ? X.gh : MT === 'l' ? X.gl : X.g, NB = MT === 'h' ? mx.nbh : MT === 'l' ? mx.nbl : mx.nb, NBT = MT === 'h' ? 'Dynamax 5★ et Gigamax 6★' : MT === 'l' ? 'Dynamax 3★ et 4★' : 'Dynamax et Gigamax (3★ à 6★)';
      if (X.gh && RK.mv === 'g') body += `<div class="rkctl">${rkSeg('mt', [['a', 'Tous les boss'], ['h', '5★ et 6★'], ['l', '3★ et 4★']])}</div>`;
      const maxTeamsH = j => { const R3 = ['A', 'T', 'H'];
        const tH = T => `<ol class="rklist">${T.map((r, i) => rkRow(i + 1, F[r[0]], 0, `<b>${R[R3[i]]}</b> · ` + msMax(mx.E, F[r[0]], mvk(r[1]), mvk(r[2])), `<b>${String(r[3]).replace('.', ',')} %</b><small>du meilleur ${{ A: 'attaquant', T: 'tank', H: 'soigneur' }[R3[i]]}</small>`)).join('')}</ol>`;
        const t1 = maxTeam(R3.map(ro => maxRows(mx.R, j, F, ro, () => true))), t2 = maxTeam(R3.map(ro => maxRows(mx.R, j, F, ro, k => !tmLegMax(k)))), C = maxColl(mx, j), t3 = maxTeam(R3.map(ro => C[ro]));
        const cH = T => `<ol class="rklist">${T.map((r, i) => rkRow(i + 1, r[0], 0, `<b>${R[R3[i]]}</b> · ` + msMax(mx.E, r[0], r[1], r[2]) + `<br>${r[5] ? specTag(r[5]) + (r[5].ml && r[5].ml.some(Boolean) ? ' · attaques Max niv. ' + r[5].ml.map(n => n || 3).join('/') : '') : 'marqué dans le dex GO'}`, `${pcB(r[3])}<small>du meilleur ${{ A: 'attaquant', T: 'tank', H: 'soigneur' }[R3[i]]}</small>`)).join('')}</ol>`;
        const any = DYNAMAX.size || [...CAUGHT_G].some(x => /-gmax$/.test(x)) || colGoSpecs().some(specMax);
        const col = !any ? '<p class="note">Indiquez Dynamax ou Gigamax sur vos Pokémon GO dans la collection (ou marquez-les « Dynamax » / Gigamax « Capturé » sur leur fiche) pour voir cette équipe.</p>' : t3 ? cH(t3) + ovN(t3.map(r => r[3])) : '<p class="note">Vos Pokémon Dynamax / Gigamax ne suffisent pas pour former un trio (il en faut au moins un par rôle, un exemplaire ne pouvant tenir qu’un rôle).</p>';
        return `<h3 class="rkh">Équipe conseillée</h3>${t1 ? tH(t1) : ''}<h3 class="rkh">Équipe conseillée sans légendaires ni Gigamax</h3>${t2 ? tH(t2) : '<p class="note">Pas de trio possible.</p>'}<p class="note">Sans Pokémon légendaires, fabuleux, Ultra-Chimères, Paradoxes ni Gigamax (aussi rares à obtenir qu’un légendaire) : uniquement des Dynamax.</p><h3 class="rkh">Équipe avec ma collection</h3>${col}<p class="note">Vos Pokémon de la collection dans Pokémon GO indiqués Dynamax ou Gigamax, recalculés sur cet appareil avec leurs vraies attaques, leur niveau, leurs IV et les niveaux de leurs attaques Max ; ce qui n’est pas renseigné est supposé comme dans le classement (meilleur moveset, niveau 40, IV 15/15/15, attaques Max niveau 3). S’y ajoutent les Pokémon marqués « Dynamax » (ou Gigamax « Capturé ») dans le dex GO sans fiche de collection, un exemplaire chacun. Le même Pokémon peut tenir deux rôles s’il y a deux exemplaires.</p><p class="note">Règles : un Attaquant, un Tank et un Soigneur ; le même Pokémon peut occuper deux postes (par exemple deux Leuphorie). Parmi tous les trios possibles, on garde celui dont le membre le plus faible dans son rôle est le meilleur (puis le 2e plus faible), sans moyenne. % = comparé au n° 1 du rôle contre ce boss.</p>`; };
      if (RK.mv === 'g') body += `<ol class="rklist">${GL.map((r, i) => rkRow(i + 1, F[r[0]], 0, msMax(mx.E, F[r[0]], mvk(r[1]), mvk(r[2])), `<b>${r[3]}</b><small>n° 1</small>`).replace('</small></span><span class="rkv">', ` · utile contre ${r[4]} / ${NB} boss · meilleur ${String(r[5]).replace('.', ',')} %</small></span><span class="rkv">`)).join('')}</ol><p class="note">${esc(R[RK.ro])} (${RD[RK.ro]}) : classement contre les ${NB} boss ${NBT} testés, sans moyenne : d’abord le nombre de boss où ce Pokémon est n° 1 dans ce rôle, puis le nombre de boss où il est utile (au moins 60 % du meilleur), puis son meilleur % contre un boss.</p>`;
      else { const Bi = mx.B.map((b, j) => [j, b]).sort((x, y) => x[1][1].localeCompare(y[1][1], 'fr') || x[1][2] - y[1][2]); let j = mx.B.findIndex(b => b[0] === RK.mb); if (j < 0) { const c = Bi.find(([, x]) => bossStatus(sc, 'max', y => maxMatch(y, x))?.now); j = (c || Bi[0])[0]; } const b = mx.B[j], tl = (t, n) => t >= 6 ? (/Gigamax/.test(n) ? '6★' : 'Gigamax 6★') : (/Dynamax/.test(n) ? '' : 'Dynamax ') + t + '★'; // v60.11: the name of a Gigamax boss already says « Gigamax » → no « Dracaufeu Gigamax (Gigamax 6★) »
        body += `<div class="rkctl rkboss"><select id="rkmb" aria-label="Boss">${bossOpts(Bi, 'max', sc, maxMatch, x => x[0], x => `${x[1]} (${tl(x[2], x[1])})`, b[0])}</select></div>${schedNote(sc, 'max')}
          <p class="rkbt">${esc(b[1])} · ${tl(b[2], b[1])} · ${b[3].map(badge).join('')}</p><div class="rkctl">${rkSeg('bt', [['t', 'Équipes'], ['l', 'Classement']])}</div>${RK.bt === 't' ? maxTeamsH(j) : `<ol class="rklist">${X.b[j].map((r, i) => rkRow(i + 1, F[r[0]], 0, msMax(mx.E, F[r[0]], mvk(r[1]), mvk(r[2])), `<b>${String(r[3]).replace('.', ',')} %</b><small>du meilleur</small>`)).join('')}</ol><p class="note">Les 20 meilleurs ${{ A: 'attaquants', T: 'tanks', H: 'soigneurs' }[RK.ro]} contre ce boss, chacun avec son meilleur moveset pour ce rôle. % = score du rôle (${RD[RK.ro]}), comparé au n° 1.</p>`}`; }
      body += ELN + `<p class="note">${esc(mx.src)}, ${new Date(mx.date).toLocaleDateString('fr-FR')}.</p>`; }
  }
  rv.innerHTML = head + `<div class="rkwrap">${body}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#rank-view [data-rk]'); if (b) { const k = b.dataset.rk, v = b.dataset.v; RK[k] = k === 'sh' ? +v : v; renderRank(); return; }
  const op = e.target.closest('#rank-view [data-rop]'); if (op) { RK.rop = op.dataset.rop; RK.rr = 'o'; renderRank(); return; }
  if (e.target.closest('#rank-view a[data-go]')) { sheetPref = 'go'; fromRank = true; rankScroll = window.scrollY; }
});
document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('#rank-view')) return; if (t.id === 'rklg') RK.lg = t.value; else if (t.id === 'rkty') RK.ty = t.value; else if (t.id === 'rkb') RK.boss = t.value; else if (t.id === 'rkmb') RK.mb = t.value; else return; renderRank(); });
document.addEventListener('input', e => { if (e.target.id !== 'rkq') return; RK.q = e.target.value; const s = $('#rkb'), q = RK.q.toLowerCase(); if (!s) return; const D0 = RANKD; D0 && D0.then(({ rd, sc }) => { const opts = rd.B.map(x => [x[0] + '|' + x[2], x]).filter(([, x]) => !q || x[1].toLowerCase().includes(q)).sort((a, b) => a[1][1].localeCompare(b[1][1], 'fr')); s.innerHTML = bossOpts(opts, 'raid', sc, raidMatch, x => x[0] + '|' + x[2], x => `${x[1]} (${x[2]})`, null); if (opts[0]) { RK.boss = opts[0][0]; const k = RK.q; renderRank().then(() => { const i = $('#rkq'); if (i) { i.value = k; i.focus(); } }); } }); });
