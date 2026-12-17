// Lot 6 (phase A) : contrôle en lecture seule des données Pokémon GO du Pokédex vs pokedata.
// Usage : node build/compare-pokedata-6.mjs   (lit docs/data du worktree et /workspace/pokedata-ro, écrit build/cache/ctrl-6/rapport.{json,md})
// Pokédex : sp.f[k].go = { a, d, s (Atq/Déf/End GO), m50, m51 (PC max niv. 50 / 51 « meilleur ami »), t (types GO), bd (distance compagnon),
//   fm/cm (attaques immédiates/chargées), fe/ce (Élite immédiates/chargées), shm/pum (Frustration/Retour), th, r (1 = disponible dans GO), sh (sources de chromatique),
//   rg (régional), cl (classe), eg (œufs) }. core.e[].go / fe.go = espèce dans GO. shadow.json, shiny.json, raid-bosses.json, rank-*.json, go-eggs.json : contenus propres au Pokédex.
//   Formes femelles « -female » et Gigamax « -gmax » du Pokédex : pas de ligne propre dans pokedata (on les compare à la forme de base / au Dynamax de la base).
// pokedata : go_pokemon.csv (stats, types, compagnon ; lignes courantes valid_to vide), go_release.csv (form_id × variant normal/shiny/shadow/shadow-shiny/purified/mega),
//   go_learnset.csv (form_id × go_move_id × status normal/elite/legacy/shadow-only/purified-only), go_move.csv + go_move_stats.csv, go_cp_multiplier.csv, go_max_form.csv.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PD = process.env.POKEDATA_RO || '/workspace/pokedata-ro';
const OUT = path.join(ROOT, 'build/cache/ctrl-6');
fs.mkdirSync(OUT, { recursive: true });
const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
function csv(file) {
  const txt = fs.readFileSync(file, 'utf8');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const h = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}

// ---------- pokedata ----------
const forms = Object.fromEntries(csv(PD + '/db/data/form.csv').map(r => [r.id, r]));
const gp = {};
for (const r of csv(PD + '/db/data/go_pokemon.csv')) if (!r.valid_to) gp[r.form_id] = r;
const rel = {};
for (const r of csv(PD + '/db/data/go_release.csv')) ((rel[r.form_id] ||= {})[r.variant] = r);
const ls = {};
for (const r of csv(PD + '/db/data/go_learnset.csv')) if (!r.valid_to) ((ls[r.form_id] ||= {})[r.go_move_id] = r.status);
const moves = Object.fromEntries(csv(PD + '/db/data/go_move.csv').map(r => [r.id, r]));
const mstats = {};
for (const r of csv(PD + '/db/data/go_move_stats.csv')) if (!r.valid_to) mstats[r.go_move_id] = r;
const cpm = Object.fromEntries(csv(PD + '/db/data/go_cp_multiplier.csv').map(r => [r.level, +r.cpm]));
const maxForms = new Set(csv(PD + '/db/data/go_max_form.csv').filter(r => !r.valid_to).map(r => r.form_id));
const pdName = {};
for (const r of csv(PD + '/db/data/translation.csv')) if (r.language_id === 'fr' && r.field === 'name' && /^go/.test(r.entity_type) && !r.game_id) pdName[r.entity_id] = r.text;

// ---------- Pokédex ----------
const D = ROOT + '/docs/data/';
const core = json(D + 'core.json');
const pk = {}, names = {};
for (const fn of fs.readdirSync(D + 'sp')) { const s = json(D + 'sp/' + fn); for (const [k, v] of Object.entries(s.f)) if (v.go) { pk[k] = v.go; names[k] = v.n; } }
const GOM = json(D + 'go.json').moves; // id -> [nom FR, type, puissance PvP?, énergie?, durée, immédiate?]
const pdMoveset = id => {
  const cur = moves[id]; return cur ? cur.kind : null;
};

const isFemale = k => /-female$/.test(k), isGmax = k => /-gmax$/.test(k);
const baseOf = k => k.replace(/-(amped|low-key)?-?gmax$/, '').replace(/-gmax$/, '');
const R = { volumes: {}, disponibilite: {}, stats: {}, types: {}, attaques: {}, attaques_dict: {}, couverture_pokedex: {} };
R.volumes.formes_go_pokedex = Object.keys(pk).length;
R.volumes.formes_pokedex_femelles = Object.keys(pk).filter(isFemale).length;
R.volumes.formes_pokedex_gigamax = Object.keys(pk).filter(isGmax).length;
R.volumes.lignes_go_pokemon_pokedata = Object.keys(gp).length;
R.volumes.pokedata_costumes = Object.keys(gp).filter(k => (forms[k] || {}).category === 'go-costume').length;

// ---------- 1. disponibilité ----------
const avail = { comparees: 0, accord_disponible: 0, accord_indisponible: 0, pokedex_dispo_pokedata_non_sorti: [], pokedex_indispo_pokedata_sorti: [], pokedex_sans_ligne_pokedata: [], pokedata_sans_pokedex: [] };
for (const [k, g] of Object.entries(pk)) {
  if (isFemale(k) || isGmax(k)) continue;
  const p = gp[k];
  if (!p) { avail.pokedex_sans_ligne_pokedata.push({ k, n: names[k], r: g.r }); continue; }
  const rr = rel[k] || {};
  const pdRel = !!(rr.normal || rr.mega);
  avail.comparees++;
  if (g.r === 1 && pdRel) avail.accord_disponible++;
  else if (g.r !== 1 && !pdRel) avail.accord_indisponible++;
  else if (g.r === 1) avail.pokedex_dispo_pokedata_non_sorti.push({ k, n: names[k], pd_variants: Object.keys(rr).join('/') });
  else avail.pokedex_indispo_pokedata_sorti.push({ k, n: names[k], pd_variants: Object.entries(rr).map(([a, c]) => a + ':' + c.released_on).join('/') });
}
for (const k of Object.keys(gp)) if (!pk[k]) avail.pokedata_sans_pokedex.push({ k, cat: (forms[k] || {}).category, variants: Object.keys(rel[k] || {}).join('/') });
// femelles / gigamax : héritage de la base
const inherit = { femelles: [], gigamax: [] };
for (const [k, g] of Object.entries(pk)) {
  if (isFemale(k)) { const b = k.replace(/-female$/, ''); inherit.femelles.push({ k, r: g.r, base_r: pk[b] ? pk[b].r : null, pd_base_sorti: !!(rel[b] && rel[b].normal) }); }
  if (isGmax(k)) { const b = baseOf(k); inherit.gigamax.push({ k, r: g.r, base_r: pk[b] ? pk[b].r : null, pd_base_max: maxForms.has(b), nosh: g.nosh || 0 }); }
}
avail.femelles = { n: inherit.femelles.length, differentes_de_la_base: inherit.femelles.filter(x => x.r !== x.base_r) };
avail.gigamax = { n: inherit.gigamax.length, liste: inherit.gigamax };
R.disponibilite = avail;

// chromatique / obscur
const shiny = { pk_formes_avec_sh: 0, accord: 0, pk_shiny_pd_non: [], pd_shiny_pk_non: [] };
const shadow = { accord: 0, pk_obscur_pd_non: [], pd_obscur_pk_non: [] };
for (const [k, g] of Object.entries(pk)) {
  if (isFemale(k) || isGmax(k)) continue;
  if (!gp[k]) continue;
  const rr = rel[k] || {};
  const pkSh = !!(g.sh && g.sh.length) && !g.nosh;
  if (g.sh && g.sh.length) shiny.pk_formes_avec_sh++;
  if (pkSh === !!rr.shiny) shiny.accord++; else if (pkSh) shiny.pk_shiny_pd_non.push({ k, n: names[k], r: g.r, sh: g.sh }); else shiny.pd_shiny_pk_non.push({ k, n: names[k], r: g.r, nosh: g.nosh || 0 });
  const pkOb = !!g.shm;
  if (pkOb === !!rr.shadow) shadow.accord++; else if (pkOb) shadow.pk_obscur_pd_non.push({ k, n: names[k], r: g.r }); else shadow.pd_obscur_pk_non.push({ k, n: names[k], r: g.r });
}
// shadow.json (liste du Pokédex)
const shadowJson = json(D + 'shadow.json');
R.disponibilite.shiny = shiny; R.disponibilite.obscur = shadow;
R.disponibilite.shadow_json_cles = Object.keys(shadowJson);

// ---------- 2. stats ----------
const st = { comparees: 0, ecarts: [], cpm_niveaux: Object.keys(cpm).length };
const cp = (g, L) => { const m = cpm[L] ?? cpm[L.toFixed(1)]; return Math.max(10, Math.floor((g.a + 15) * Math.sqrt(g.d + 15) * Math.sqrt(g.s + 15) * m * m / 10)); };
for (const [k, g] of Object.entries(pk)) {
  const src = isFemale(k) ? (gp[k] ? k : k.replace(/-female$/, '')) : isGmax(k) ? baseOf(k) : k;
  const p = gp[src]; if (!p) continue;
  st.comparees++;
  const d = {};
  if (+p.base_atk !== g.a) d.a = [g.a, +p.base_atk];
  if (+p.base_def !== g.d) d.d = [g.d, +p.base_def];
  if (+p.base_sta !== g.s) d.s = [g.s, +p.base_sta];
  // PC max recalculé depuis les stats pokedata et ses multiplicateurs (niveau 50 et 51)
  const gg = { a: +p.base_atk, d: +p.base_def, s: +p.base_sta };
  if (cp(gg, 50) !== g.m50) d.m50 = [g.m50, cp(gg, 50)];
  if (cp(gg, 51) !== g.m51) d.m51 = [g.m51, cp(gg, 51)];
  if (p.buddy_km !== '' && g.bd !== undefined && +p.buddy_km !== g.bd) d.bd = [g.bd, +p.buddy_km];
  const pt = [p.type1_id, p.type2_id].filter(Boolean).sort().join('/');
  const kt = [...g.t].sort().join('/');
  if (pt !== kt) d.t = [kt, pt];
  if (Object.keys(d).length) st.ecarts.push({ k, n: names[k], src, d });
}
R.stats = st;

// ---------- 3. attaques GO ----------
const atk = { comparees: 0, formes_avec_ecart: 0, ecarts: [] };
const setEq = (a, b) => a.length === b.length && a.every(x => b.includes(x));
for (const [k, g] of Object.entries(pk)) {
  const src = isFemale(k) ? (gp[k] ? k : k.replace(/-female$/, '')) : isGmax(k) ? baseOf(k) : k;
  const L = ls[src]; if (!L) { if (!isFemale(k) && !isGmax(k) && gp[src]) (atk.pokedata_sans_learnset ||= []).push(k); continue; }
  atk.comparees++;
  const kind = m => pdMoveset(m);
  const pdFast = [], pdCharged = [], pdFe = [], pdCe = [];
  for (const [m, s] of Object.entries(L)) {
    const f = kind(m) === 'fast';
    if (s === 'normal') (f ? pdFast : pdCharged).push(m);
    else if (s === 'elite' || s === 'legacy') (f ? pdFe : pdCe).push(m);
  }
  const d = {};
  const chk = (lab, a, b) => { a = a || []; if (!setEq([...a].sort(), [...b].sort())) d[lab] = { pk_seul: a.filter(x => !b.includes(x)), pd_seul: b.filter(x => !a.includes(x)) }; };
  chk('fm', g.fm, pdFast); chk('cm', g.cm, pdCharged); chk('fe', g.fe, pdFe); chk('ce', g.ce, pdCe);
  if (Object.keys(d).length) { atk.formes_avec_ecart++; atk.ecarts.push({ k, n: names[k], src, r: g.r, d }); }
}
R.attaques = atk;

// dictionnaire des attaques GO
const dict = { pokedex: Object.keys(GOM).length, pokedata: Object.keys(moves).length, absentes_pokedata: [], absentes_pokedex: [], ecarts: [], exemple_pokedex: GOM[Object.keys(GOM)[0]] };
for (const id of Object.keys(GOM)) if (!moves[id]) dict.absentes_pokedata.push(id);
for (const id of Object.keys(moves)) if (!GOM[id]) dict.absentes_pokedex.push(id);
for (const [id, m] of Object.entries(GOM)) {
  const s = mstats[id]; if (!s) continue;
  const d = {};
  if (s.type_id !== m[1]) d.type = [m[1], s.type_id];
  // [nom, type, ?, ?, ?, immédiate?] : on relève les valeurs pour interprétation
  d._pk = m.slice(2); d._pd = { kind: moves[id].kind, pve_power: s.pve_power, pve_energy: s.pve_energy, pve_duration_ms: s.pve_duration_ms, pvp_power: s.pvp_power, pvp_energy: s.pvp_energy, pvp_turns: s.pvp_turns };
  if (d.type || true) dict.ecarts.push({ id, ...d });
}
R.attaques_dict = dict;

// ---------- 4. couverture propre au Pokédex ----------
const cov = {};
for (const f of ['shadow.json', 'shiny.json', 'raid-bosses.json', 'rank-raid.json', 'rank-max.json', 'rank-pvp.json', 'rank-rocket.json', 'go-eggs.json', 'costumes.json', 'mega-energy.json', 'boss-schedule.json', 'pvp.json', 'raids.json']) {
  try { const j = json(D + f); cov[f] = Array.isArray(j) ? 'array ' + j.length : Object.fromEntries(Object.entries(j).map(([a, v]) => [a, Array.isArray(v) ? 'array ' + v.length : typeof v === 'object' && v ? Object.keys(v).length + ' clés' : v]).slice(0, 12)); } catch { cov[f] = 'absent'; }
}
cov.pokedata_tables_go = fs.readdirSync(PD + '/db/data').filter(f => f.startsWith('go_'));
R.couverture_pokedex = cov;

fs.writeFileSync(OUT + '/rapport.json', JSON.stringify(R, null, 1));
const md = [];
md.push('# Lot 6 — Pokémon GO (rapport brut)');
md.push('## Volumes\n' + Object.entries(R.volumes).map(([a, b]) => '- ' + a + ' : ' + b).join('\n'));
md.push('## Disponibilité\n' + JSON.stringify({ ...avail, pokedata_sans_pokedex: avail.pokedata_sans_pokedex.length }, null, 1));
md.push('## Shiny / obscur\n' + JSON.stringify({ shiny, shadow }, null, 1));
md.push('## Stats\n' + JSON.stringify(st, null, 1));
md.push('## Attaques\n' + JSON.stringify(atk, null, 1));
md.push('## Dictionnaire\n' + JSON.stringify({ ...dict, ecarts: dict.ecarts.slice(0, 6) }, null, 1));
md.push('## Couverture\n' + JSON.stringify(cov, null, 1));
fs.writeFileSync(OUT + '/rapport.md', md.join('\n\n'));
console.log(JSON.stringify(R.volumes), 'dispo', JSON.stringify({ c: avail.comparees, ok: avail.accord_disponible, nok: avail.accord_indisponible, a: avail.pokedex_dispo_pokedata_non_sorti.length, b: avail.pokedex_indispo_pokedata_sorti.length, c2: avail.pokedex_sans_ligne_pokedata.length }), 'shiny', shiny.pk_shiny_pd_non.length, shiny.pd_shiny_pk_non.length, 'obscur', shadow.pk_obscur_pd_non.length, shadow.pd_obscur_pk_non.length, 'stats', st.comparees, st.ecarts.length, 'atk', atk.comparees, atk.formes_avec_ecart);
