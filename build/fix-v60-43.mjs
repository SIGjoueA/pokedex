// v60.43 : Évoli (133) retiré du classement des Combats Max (boss 2★, 1★ selon une source ; règle v60.7 : 1★ et 2★ hors classement).
// Annule l’ajout de la v60.42 (build/fix-v60-42.mjs). Appelé par apply-v34.mjs à la place de fix-v60-42.mjs, qui n’est plus lancé.
// Idempotent : node build/fix-v60-43.mjs
// - build/max-bosses.json : retire l’entrée 133 ; build/max-bosses-build.mjs : retire 133 de B3.
// - docs/data/rank-max.json et docs/data/raid-moves.json : si le boss 133 est présent, restaure l’état exact d’avant la v60.42,
//   conservé dans build/cache/v60-43/ (rank-max-avant-v60-42.json, raid-moves-avant-v60-42.json). Les classements globaux (g, gh, gl)
//   et les listes des fiches ne peuvent pas être recalculés exactement à partir des seuls tops 60 enregistrés, d’où la restauration.
//   Garde-fou : refus si les autres boss ne sont pas ceux d’avant la v60.42 (un boss ajouté depuis serait perdu).
// - build/dex-boss-lists.mjs : la simulation Max de référence redevient sim-p50-l40-v60.20.json (sans Évoli) ; l’option --max-only est gardée.
// - E['133'] (marque † de l’attaquant Évoli Dynamax) n’est pas touché : l’attaquant reste, seul le boss sort.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const P = f => path.join(ROOT, f);
const K = '133';
const read = f => fs.readFileSync(P(f), 'utf8');
const writeIfChanged = (f, s) => { if (read(f) !== s) { fs.writeFileSync(P(f), s); console.log('v60.43 :', f, 'mis à jour'); return true; } return false; };
let changed = false;

// max-bosses.json
{ const s = read('build/max-bosses.json'), mb = JSON.parse(s);
  const n = mb.bosses.length;
  mb.bosses = mb.bosses.filter(b => b.key !== K);
  if (mb.bosses.length !== n) changed = writeIfChanged('build/max-bosses.json', JSON.stringify(mb, null, 1) + '\n') || changed;
}

// max-bosses-build.mjs (B3)
{ const s = read('build/max-bosses-build.mjs');
  if (s.includes(",['133','Évoli']")) changed = writeIfChanged('build/max-bosses-build.mjs', s.replace(",['133','Évoli']", '')) || changed;
  if (/\[\s*'133'\s*,/.test(read('build/max-bosses-build.mjs'))) throw new Error('v60.43 : 133 encore présent dans max-bosses-build.mjs sous une forme inattendue');
}

// rank-max.json
{ const s = read('docs/data/rank-max.json'), rm = JSON.parse(s);
  if (rm.B.some(b => b[0] === K)) {
    const ref = read('build/cache/v60-43/rank-max-avant-v60-42.json'), pre = JSON.parse(ref);
    const others = rm.B.map(b => b[0]).filter(k => k !== K);
    if (JSON.stringify(others) !== JSON.stringify(pre.B.map(b => b[0]))) throw new Error('v60.43 : les autres boss de rank-max.json diffèrent de l’état d’avant la v60.42 ; restauration refusée');
    changed = writeIfChanged('docs/data/rank-max.json', ref) || changed;
  }
}

// raid-moves.json (listes des fiches)
{ const s = read('docs/data/raid-moves.json'), rd = JSON.parse(s);
  if ((rd.mb || []).some(b => b[0] === K)) {
    const ref = read('build/cache/v60-43/raid-moves-avant-v60-42.json'), pre = JSON.parse(ref);
    const others = rd.mb.map(b => b[0]).filter(k => k !== K);
    if (JSON.stringify(others) !== JSON.stringify(pre.mb.map(b => b[0]))) throw new Error('v60.43 : les autres boss de raid-moves.json diffèrent de l’état d’avant la v60.42 ; restauration refusée');
    changed = writeIfChanged('docs/data/raid-moves.json', ref) || changed;
  }
}

// dex-boss-lists.mjs
{ const s = read('build/dex-boss-lists.mjs');
  if (s.includes('sim-p50-l40-v60.42.json')) changed = writeIfChanged('build/dex-boss-lists.mjs', s.replaceAll('sim-p50-l40-v60.42.json', 'sim-p50-l40-v60.20.json').replace(' ; v60.42: sim Max avec Évoli boss 3★', ' ; v60.42: sim Max avec Évoli boss 3★ ; v60.43: retour à la sim v60.20, Évoli retiré')) || changed;
}

// contrôle final
{ const rm = JSON.parse(read('docs/data/rank-max.json')), rd = JSON.parse(read('docs/data/raid-moves.json')), mb = JSON.parse(read('build/max-bosses.json'));
  if (rm.B.some(b => b[0] === K) || (rd.mb || []).some(b => b[0] === K) || mb.bosses.some(b => b.key === K)) throw new Error('v60.43 : 133 encore présent');
  if (JSON.stringify(rm.E[K]) !== JSON.stringify(['LAST_RESORT', 'BODY_SLAM'])) throw new Error('v60.43 : E[\'133\'] modifié');
}
console.log(changed ? 'v60.43 : Évoli (133) retiré du classement des Combats Max' : 'v60.43 : déjà à jour (133 absent du classement des Combats Max)');
