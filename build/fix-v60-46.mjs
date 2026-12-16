// v60.46 : présence, issue du contrôle Pokédex ↔ pokedata, lot 2b (build/cache/ctrl-2b sur la branche apercu-ctrl-2b).
// Lancé par apply-v34.mjs à la place de fix-v60-45.mjs. Idempotent : node build/fix-v60-46.mjs
// - Lance d’abord build/fix-v60-45.mjs (qui lance fix-v60-44.mjs, puis fix-v60-43.mjs) : les versions précédentes restent appliquées lors d’une reconstruction.
// - 1. Magearna Couleur du Passé (801-original) : sm et usum retirés de f.av (apparue dans ces jeux mais obtenable seulement depuis Pokémon HOME ; Bulbapedia, pokedata obtainable = false).
// - 2. 19 espèces obtenables dans Légendes Z-A de base seulement par transfert / échange (HOME, version 2.0.0+), hors du Pokédex de Lumiose, présentes dans le Pokédex Méga-Dimension :
//      254, 257, 260, 358, 380, 381, 384, 398, 485, 491, 623, 740, 768, 801, 807, 952, 970, 978, 998 : « za » retiré de f.av, « zadlc » gardé.
//      Même logique qu’ailleurs (espèce transfert seul hors dex : non marquée présente) et qu’en v60.45 (479, 849, 931 : zadlc seulement).
//      Leurs 6 Mégas marqués za + zadlc (Méga-Jungko, Méga-Braségali, Méga-Laggron, Méga-Latias, Méga-Latios, Méga-Rayquaza) : « za » retiré, comme les autres Mégas de ces espèces (zadlc seulement).
//      Les autres formes de ces espèces (978-droopy, 978-stretchy, autres Mégas, 801-original) n’avaient pas « za ».
//      Variantes femelles d’apparence (core.e.fe, 257 et 398) : fe.gb = gb de la base restreint aux jeux de génération IV et plus (règle de fix-v44c), donc « za » retiré aussi.
// - 3. Zeraora (807) : son lieu « Extra Illumis — Rencontre · Niv. 85 · unique » était rangé sous pl.za ; il passe sous pl.zadlc, comme les lieux Méga-Dimension des autres espèces de la liste.
// - core.e.gb est réaligné sur f.av. Les rencontres f.en / apprentissages f.lm ne sont pas touchés ; seul le lieu de Zeraora change (point 3).
// - Index dérivé : loc-index.json (présence) régénéré avec les fonctions de fix-v60-39.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildLocIndex, readLocSources, locIndexToJSON } from './fix-v60-39.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.join(HERE, '..');
const P = f => path.join(ROOT, f);
const read = f => fs.readFileSync(P(f), 'utf8');
let changed = [];
const writeIfChanged = (f, s) => { if (read(f) !== s) { fs.writeFileSync(P(f), s); changed.push(f); } };

// v60.45 (et v60.44, v60.43) conservées
execFileSync('node', [path.join(HERE, 'fix-v60-45.mjs')], { cwd: ROOT, stdio: 'inherit' });

const core = JSON.parse(read('docs/data/core.json'));
const GIDS = core.games.map(g => g.id);
const gbOf = av => GIDS.reduce((m, g, i) => m + (av.includes(g) ? 2 ** i : 0), 0);
const G4 = core.games.reduce((m, g, i) => m + (g.g >= 4 ? 2 ** i : 0), 0);
const sps = {};
const sp = id => sps[id] || (sps[id] = JSON.parse(read('docs/data/sp/' + id + '.json')));
const byGames = av => GIDS.filter(g => av.includes(g)); // ordre de core.games
const setAv = (id, key, f) => {
  const form = sp(id).f[key];
  if (!form || !Array.isArray(form.av)) throw new Error('v60.46 : ' + key + ' sans f.av');
  const neu = byGames(f(form.av));
  if (neu.length === form.av.length && neu.every(g => form.av.includes(g)) && form.av.every(g => neu.includes(g))) return;
  form.av = neu;
};

// 1. Magearna Couleur du Passé
setAv(801, '801-original', av => av.filter(g => g !== 'sm' && g !== 'usum'));

// 2. 19 espèces + 6 Mégas : Z-A de base retiré
export const ZA_TRANSFER = [254, 257, 260, 358, 380, 381, 384, 398, 485, 491, 623, 740, 768, 801, 807, 952, 970, 978, 998];
export const ZA_MEGAS = ['254-mega', '257-mega', '260-mega', '380-mega', '381-mega', '384-mega'];
for (const id of ZA_TRANSFER) {
  setAv(id, String(id), av => av.filter(g => g !== 'za'));
  // autres formes de l’espèce qui porteraient « za » : même traitement (aucune attendue hors des 6 Mégas)
  for (const [k, f] of Object.entries(sp(id).f)) {
    if (k === String(id) || !Array.isArray(f.av) || !f.av.includes('za')) continue;
    if (ZA_MEGAS.includes(k)) { setAv(id, k, av => av.filter(g => g !== 'za')); continue; }
    throw new Error('v60.46 : forme inattendue avec za : ' + k);
  }
}

// 3. Zeraora : lieu Extra Illumis de pl.za vers pl.zadlc
{
  const f = sp(807).f['807'];
  if (f.pl && Array.isArray(f.pl.za)) {
    const rows = f.pl.za.filter(r => r[0] === 'Extra Illumis'), rest = f.pl.za.filter(r => r[0] !== 'Extra Illumis');
    if (rows.length) {
      f.pl.zadlc = [...(f.pl.zadlc || []), ...rows.filter(r => !(f.pl.zadlc || []).some(x => JSON.stringify(x) === JSON.stringify(r)))];
      if (rest.length) f.pl.za = rest; else delete f.pl.za;
    }
  }
}

// présence : f.av -> core.e.gb
for (const [id, s] of Object.entries(sps)) {
  for (const [k, f] of Object.entries(s.f)) {
    const e = core.e.find(x => x.k === k);
    if (!e) continue;
    if (Array.isArray(f.av) && e.gb !== gbOf(f.av)) e.gb = gbOf(f.av);
    if (e.fe && ZA_TRANSFER.includes(e.id)) { const gbf = e.gb & G4; if (e.fe.gb !== gbf) e.fe.gb = gbf; }
  }
  writeIfChanged('docs/data/sp/' + id + '.json', JSON.stringify(s));
}
writeIfChanged('docs/data/core.json', JSON.stringify(core));

// index dérivé
writeIfChanged('docs/data/loc-index.json', locIndexToJSON(buildLocIndex(readLocSources())));

console.log(changed.length ? 'v60.46 : corrections appliquées (' + changed.join(', ') + ')' : 'v60.46 : déjà à jour');
