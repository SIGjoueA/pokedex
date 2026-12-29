// v61 : calendrier des boss (raids + Combats Max) → docs/data/boss-schedule.json
// Source : ScrapedDuck (github.com/bigfoott/ScrapedDuck, branche data : events.json, copie JSON des événements de Leek Duck, mise à jour plusieurs fois par jour).
// Pour les Lundis Max, la page Leek Duck de l'événement donne la semaine complète (« from … through … »).
// Heures = heure locale du joueur (pas de « Z ») ; les rares horaires en UTC (« Z ») sont gardés tels quels.
// Fenêtre : en cours + début dans les 15 prochains jours. Les noms non reconnus ou absents de nos classements sont listés dans « nm » (jamais supprimés en silence).
// Si la liste bosses de ScrapedDuck est vide, les noms sont repris du titre (ex. « Cresselia and Darkrai in 5-star Raid Battles »), puis de la liste shinies.
// Les événements annulés (titre « [Canceled] … » ou « [Cancelled] … ») sont ignorés. Sans dates, ou dates invalides : pas dans le calendrier, listés dans nm.
// Usage : node build/fetch-boss-schedule.mjs [--out chemin]   (routine du lundi et du jeudi ; --out pour un essai sans écraser le fichier publié)
import fs from 'node:fs';
const R = new URL('..', import.meta.url).pathname, D = R + 'docs/data';
const SRC = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json';
const UA = { 'user-agent': 'Mozilla/5.0 (pokedex boss-schedule)' };
const ev = await (await fetch(SRC, { headers: UA })).json();
const core = JSON.parse(fs.readFileSync(D + '/core.json')).e;
const rd = JSON.parse(fs.readFileSync(D + '/rank-raid.json')), mx = JSON.parse(fs.readFileSync(D + '/rank-max.json'));
const EN = new Map(core.filter(e => e.en).map(e => [e.en.toLowerCase(), e.k]));
const BASEF = new Set(['normal', 'altered', 'incarnate', 'land', 'ordinary', 'aria', 'standard', 'hero', 'average', 'baile', 'midday', 'red striped', 'solo', 'disguised', 'amped', 'full belly', 'single strike']);
const ALIAS = { 'zacian (crowned sword)': '888-crowned', 'zamazenta (crowned shield)': '889-crowned' }; // v60.9 : noms Leek Duck sans équivalent direct dans core.json
const toKey = raw => { // nom anglais Leek Duck → clé de l'appli
  let n = normalizeForm(raw).trim(), sh = 0;
  if (/^shadow /i.test(n)) { sh = 1; n = n.slice(7); }
  if (ALIAS[n.toLowerCase()]) return { k: ALIAS[n.toLowerCase()], sh };
  const m = /^(.*?) \((.*)\)$/.exec(n), base = m ? m[1] : n, form = m ? m[2] : '';
  const c = form ? (BASEF.has(form.toLowerCase()) ? [base] : [`${form} ${base}`, `${base} ${form}`, `${base} (${form})`]) : [n];
  for (const x of c) { const k = EN.get(x.toLowerCase()); if (k) return { k, sh }; }
  return { k: null, sh };
};
const normalizeForm = s => String(s).replace(/\u00a0|&nbsp;/g, ' ')
  .replace(/\(\s*Formes?\s+(Totémiques?|Avatar)\s*\)/ig, (_, f) => /^tot/i.test(f) ? '(Therian)' : '(Incarnate)')
  .replace(/\s+(?:Formes?|Forms?)\s*\)/ig, ')');
const splitOutside = s => {
  const res = []; let depth = 0, part = '';
  const re = /,\s*(?:and\s+)?|\s+(?:and|&)\s+/iy;
  for (let i = 0; i < s.length;) {
    if (s[i] === '(') depth++;
    if (s[i] === ')') depth = Math.max(0, depth - 1);
    if (!depth) {
      re.lastIndex = i; const m = re.exec(s);
      if (m) { if (part.trim()) res.push(part.trim()); part = ''; i += m[0].length; continue; }
    }
    part += s[i++];
  }
  if (part.trim()) res.push(part.trim());
  return res;
};
const split = s => { // « Cresselia and Darkrai », « Deoxys (Normal, Defense, Attack, and Speed Formes) », « Tornadus, Thundurus, and Landorus (Therian Formes) »
  const n = normalizeForm(s);
  const m = /^(.*?) \(([^)]*,[^)]*)\)$/.exec(n);
  if (m) {
    const bases = splitOutside(m[1]), forms = splitOutside(m[2]);
    if (bases.length === 1) return forms.map(f => `${bases[0]} (${f})`);
    return splitOutside(n);
  }
  const shared = /^(.*?) \(([^()]+)\)$/.exec(n);
  if (shared) {
    const names = splitOutside(shared[1]);
    if (names.length > 1) {
      const form = shared[2].trim();
      const plural = /\((?:[^()]*)\s+(?:Formes|Forms)\s*\)/i.test(s);
      const variants = names.map(x => x.includes('(') ? x : `${x} (${form})`);
      if (plural || variants.every(x => toKey(x).k)) return variants;
      return names;
    }
  }
  return splitOutside(n);
};
const canceled = n => /\[\s*cancell?ed\s*\]/i.test(n || '');
const BYK = new Map(core.map(e => [e.k, e]));
const raidNames = (x, n) => { // liste bosses, sinon titre, sinon shinies ; compléter une forme omise avec les autres données du même événement
  const listed = (x.extraData?.raidbattles?.bosses || []).map(b => b.name).filter(Boolean);
  const shinies = (x.extraData?.raidbattles?.shinies || []).map(b => b.name).filter(Boolean);
  const m = /^(.*?)\s+in\s+(.+)$/i.exec(n);
  const title = m && /\braids?\b/i.test(m[2]) ? split(m[1]) : [];
  const names = listed.length ? listed : title.length ? title : shinies;
  const candidates = [...(listed.length ? title : []), ...shinies].map(c => ({ c, k: toKey(c).k })).filter(x => x.k && !/-(mega|primal)(-[xy])?$/.test(x.k));
  return names.map(name => {
    const k = toKey(name).k, e = k && BYK.get(k);
    if (!e || String(e.id) !== String(k) || name.includes('(')) return name;
    // Garder tel quel un événement qui cite explicitement plusieurs formes de la même espèce.
    const inNames = new Set(names.map(v => toKey(v).k).filter(v => v && BYK.get(v)?.id === e.id));
    if (inNames.size > 1) return name;
    const titleForms = listed.length ? candidates.filter(x => title.includes(x.c) && BYK.get(x.k)?.id === e.id) : [];
    const pool = titleForms.length ? titleForms : candidates.filter(x => BYK.get(x.k)?.id === e.id);
    const forms = [...new Set(pool.map(x => x.k))];
    if (forms.length === 1 && forms[0] !== k) {
      const chosen = pool.find(x => x.k === forms[0]).c.replace(/^shadow\s+/i, '');
      return /^shadow\s+/i.test(name) ? 'Shadow ' + chosen : chosen;
    }
    return name;
  });
};
const RAIDK = new Set(rd.B.map(b => b[0] + '|' + (/obscur/.test(b[2]) ? 1 : 0))), MAXK = new Set(mx.B.map(b => b[0]));
const now = new Date(), lim = new Date(now.getTime() + 15 * 864e5);
const loc = s => s && s.replace(/\.000(Z?)$/, '$1').replace(/:00$/, '');
const pages = new Map();
const page = async u => {
  if (!u) return { text: '', html: '' };
  if (!pages.has(u)) pages.set(u, (async () => {
    try {
      const r = await fetch(u, { headers: UA });
      if (!r.ok) return { text: '', html: '' };
      const html = await r.text();
      const meta = [...html.matchAll(/<meta\s+[^>]*(?:name|property)=["'](?:description|og:description)["'][^>]*>/ig)].map(m => /content=["']([^"']*)["']/i.exec(m[0])?.[1] || '').join(' ');
      const text = (html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/ig, ' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/ig, ' ').replace(/<[^>]+>/g, ' ') + ' ' + meta)
        .replace(/&nbsp;|&#160;/ig, ' ').replace(/&amp;/ig, '&').replace(/\s+/g, ' ');
      return { text, html };
    } catch { return { text: '', html: '' }; }
  })());
  return pages.get(u);
};
const MO = 'January February March April May June July August September October November December'.split(' ');
const DATE = `(?:${MO.flatMap(m => [m, m.slice(0, 3)]).join('|')})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?`;
const validDay = d => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return false;
  const t = new Date(d + 'T00:00:00Z');
  return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d;
};
const parseDay = (s, year) => {
  const m = /([A-Z][a-z]*)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/i.exec(s || '');
  if (!m) return null;
  const month = MO.findIndex(x => x.toLowerCase() === m[1].toLowerCase() || x.slice(0, 3).toLowerCase() === m[1].toLowerCase());
  const y = m[3] || year;
  if (month < 0 || !y) return null;
  const d = `${y}-${String(month + 1).padStart(2, '0')}-${String(m[2]).padStart(2, '0')}`;
  return validDay(d) ? d : null;
};
const maxWeek = day => { // Lundi Max : le Pokémon reste disponible du lundi au dimanche
  day = String(day || '').slice(0, 10);
  if (!validDay(day)) return null;
  const t = new Date(day + 'T00:00:00Z');
  if (t.getUTCDay() !== 1) return null;
  t.setUTCDate(t.getUTCDate() + 6);
  return [day + 'T00:00', t.toISOString().slice(0, 10) + 'T23:59'];
};
const maxMondayNames = title => {
  let n = String(title || '').replace(/\u00a0|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  n = n.replace(/^Max\s+Mondays?\s*(?:[:–—-]|with|featuring)?\s*/i, '')
    .replace(/\s*(?:(?:during|for|on|in)\s+|[:–—-]\s*)?Max\s+Mondays?$/i, '').trim();
  return split(n).map(x => x.replace(/^Dynamax\s+/i, '').replace(/^(.+?)\s+Dynamax$/i, '$1').trim()).filter(Boolean);
};
const maxMondayDates = (x, p) => {
  const re = new RegExp(`(?:from\\s+|between\\s+|available\\s+)(${DATE})\\s*(?:through|thru|to|until|till|and|–|—|-)\\s*(${DATE})`, 'i');
  const w = re.exec(p.text);
  if (w) {
    const y1 = /\d{4}/.exec(w[1])?.[0], y2 = /\d{4}/.exec(w[2])?.[0];
    const fallbackYear = (x.start || x.end || x.eventID || x.link || '').match(/\d{4}-\d{2}-\d{2}/)?.[0]?.slice(0, 4);
    let a = parseDay(w[1], y1 || y2 || fallbackYear), b = parseDay(w[2], y2 || y1 || fallbackYear);
    if (a && b && a > b && !y1 && y2) a = String(+a.slice(0, 4) - 1) + a.slice(4);
    if (a && b && a > b && y1 && !y2) b = String(+b.slice(0, 4) + 1) + b.slice(4);
    if (a && b && a <= b) return { range: [a + 'T00:00', b + 'T23:59'], week: true };
  }
  return null;
};
const out = [], nm = [];
const add = (name, kind, s, e, l, link, shF) => {
  const r = toKey(name), k = r.k, sh = r.sh || shF || 0; const ok = k && (kind === 'raid' ? RAIDK.has(k + '|' + sh) : MAXK.has(k));
  if (ok) out.push({ k, ...(sh ? { sh } : {}), kind, s, e, l });
  else nm.push({ n: name, ...(k ? { k } : {}), ...(sh ? { sh } : {}), kind, s, e, l, why: k ? 'pas dans nos classements' : 'nom non reconnu', u: link });
};
const noDates = (x, why, s, e) => { if (/raid|max/.test(x.eventType)) nm.push({ n: x.name, kind: /max/.test(x.eventType) ? 'max' : 'raid', s, e, why, u: x.link }); };
for (const sourceEvent of ev) {
  let x = sourceEvent;
  if (canceled(x.name)) continue;
  if (x.eventType === 'max-mondays' && (!x.start || !x.end || Number.isNaN(+new Date(x.start)) || Number.isNaN(+new Date(x.end)))) {
    const p = await page(x.link);
    let range = maxMondayDates(x, p)?.range;
    if (!range) {
      const segment = /data-segment[^>]*data-start=["'](\d{4}-\d{2}-\d{2})/i.exec(p.html);
      const eventTime = new RegExp(`Event Time\\s+(?:Monday,?\\s+)?(${DATE})`, 'i').exec(p.text);
      const slug = /(?:^|\/)max-mondays?-(\d{4}-\d{2}-\d{2})(?:\/|$)/i.exec(x.link || '') || /^max-mondays?-(\d{4}-\d{2}-\d{2})$/i.exec(x.eventID || '');
      for (const day of [segment?.[1], eventTime && parseDay(eventTime[1]), (x.start && x.start.slice(0, 10)), (x.end && x.end.slice(0, 10)), slug?.[1]]) {
        range = maxWeek(day);
        if (range) break;
      }
    }
    if (range) x = { ...x, start: range[0] + ':00', end: range[1] + ':00' };
  }
  if (!x.start || !x.end) { noDates(x, 'dates non publiées par la source', null, null); continue; }
  const s0 = new Date(x.start), e0 = new Date(x.end);
  if (Number.isNaN(+s0) || Number.isNaN(+e0)) { noDates(x, 'dates invalides', x.start, x.end); continue; }
  if (e0 < now || s0 > lim) continue;
  let s = loc(x.start), e = loc(x.end); const t = x.eventType, n = x.name;
  if (t === 'raid-battles' || /elite/.test(t)) {
    const l = /shadow/i.test(n) ? 'Raids obscurs' : /mega/i.test(n) ? 'Raids Méga' : /elite/i.test(n + t) ? 'Raids Élite' : /5-star/i.test(n) ? 'Raids 5★' : 'Raids';
    const names = raidNames(x, n);
    if (!names.length) nm.push({ n, kind: 'raid', s, e, l, why: 'aucun boss dans la source', u: x.link });
    else for (const b of names) add(b, 'raid', s, e, l, x.link, l === 'Raids obscurs' ? 1 : 0);
  } else if (t === 'raid-hour') { for (const b of split(n.replace(/ Raid Hour$/, ''))) add(b, 'raid', s, e, 'Heure de raids', x.link); }
  else if (t === 'raid-day') { const m = /^(.*?) (Super )?(Mega )?Raid Day$/.exec(n); const b = m && m[1] ? ((m[2] || m[3]) && !/^Mega /.test(m[1]) ? 'Mega ' + m[1] : m[1]) : n; add(b, 'raid', s, e, m && m[2] ? 'Journée Super Méga-Raids' : 'Journée Raids', x.link); }
  else if (t === 'max-mondays') {
    const p = await page(x.link), w = maxMondayDates(x, p);
    if (w) { [s, e] = w.range; } // le boss reste toute la semaine ; le lundi = Power Spots en plus (6 h–21 h)
    const names = maxMondayNames(n);
    for (const name of names.length ? names : [n]) add(name, 'max', s, e, 'Lundi Max', x.link);
  }
  else if (t === 'max-battles') { for (const b of split(n.replace(/ (Returns|in Max Battles|Max Battle Day).*$/, ''))) add(b, 'max', s, e, 'Combats Max (événement)', x.link); }
}
// Combats Max saisis à la main (build/max-schedule-manual.json)
const FR = new Map(); for (const e of core) for (const n of [e.n, e.fn]) if (n && !FR.has(n.toLowerCase())) FR.set(n.toLowerCase(), e.k);
const MAN = fs.existsSync(R + 'build/max-schedule-manual.json') ? JSON.parse(fs.readFileSync(R + 'build/max-schedule-manual.json')).entries || [] : [];
for (const x of MAN) {
  if (!x.start || !x.end || new Date(x.end) < now || new Date(x.start) > lim) continue;
  const n = String(x.name || '').trim(), g = String(x.tier) === '6', l = x.label || (g ? 'Combats Max Gigamax 6★' : 'Combats Max Dynamax 5★');
  const c = g ? [n + ' Gigamax', 'Gigantamax ' + n, n] : [n];
  let k = null; for (const y of c) { k = FR.get(y.toLowerCase()) || EN.get(y.toLowerCase()) || null; if (k) break; }
  if (k && g && !/-gmax$|-eternamax$/.test(k) && MAXK.has(k + '-gmax')) k += '-gmax';
  if (k && MAXK.has(k)) out.push({ k, kind: 'max', s: x.start, e: x.end, l, m: 1 });
  else nm.push({ n, ...(k ? { k } : {}), kind: 'max', s: x.start, e: x.end, l, why: k ? 'pas dans nos classements' : 'nom non reconnu', u: 'build/max-schedule-manual.json' });
}
out.sort((a, b) => a.s.localeCompare(b.s));
// Dédupliquer même boss / même fenêtre (manuel + ScrapedDuck) : garder m:1 et le libellé le plus précis
{ const seen = new Map(), dedup = [];
  for (const e of out) {
    const key = [e.k, e.s, e.e, e.kind, e.sh || 0].join('|');
    const i = seen.get(key);
    if (i == null) { seen.set(key, dedup.length); dedup.push(e); continue; }
    const cur = dedup[i];
    const prefer = (e.m && !cur.m) || ((e.l || '').length > (cur.l || '').length && /événement/i.test(cur.l || ''));
    if (prefer) dedup[i] = { ...e, ...(cur.m || e.m ? { m: 1 } : {}) };
  }
  out.length = 0; out.push(...dedup); }
const doc = { date: now.toISOString(), src: 'Leek Duck via ScrapedDuck (events.json)', S: out, nm };
const destArg = process.argv.indexOf('--out'), dest = destArg >= 0 && process.argv[destArg + 1] ? process.argv[destArg + 1] : D + '/boss-schedule.json';
fs.writeFileSync(dest, JSON.stringify(doc));
console.log(`boss-schedule.json : ${out.length} entrées, ${nm.length} non reliées`);
for (const x of out) console.log(' ', x.kind, x.k + (x.sh ? ' (obscur)' : ''), x.s, '→', x.e, x.l);
for (const x of nm) console.log('  ! non relié :', x.kind, x.n, x.s, '→', x.e, x.l, '—', x.why);
