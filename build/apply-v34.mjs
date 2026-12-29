// v34 audit fixes, applied after a rebuild (end of build-data.mjs) or alone: node apply-v34.mjs. Every step is idempotent.
import { execFileSync } from 'node:child_process';
const H = new URL('.', import.meta.url).pathname, R = new URL('..', import.meta.url).pathname;
const node = f => execFileSync('node', [H + f], { stdio: 'inherit' }), py = f => execFileSync('python3', [H + f], { stdio: 'inherit', cwd: R });
node('fix-v34-types.mjs');      // Arceus / Silvallié: type of each plate / memory
node('fix-v34-lgpe.mjs');       // Let's Go: Kanto + Meltan / Melmetal only
node('fix-v34-merge.mjs');      // Papilord / Lépidonille / Pérégrain: one form each (core.mg → migration in the app)
node('fix-v34-names.mjs');      // Noyau, Zygarde 10 %, Floette Fleur …, Zygarde 10 % in Z-A, Xerneas / Koraidon / Miraidon battle forms
py('fix-v34-frlgsw-loc.py');    // RF/VF Switch: no GBA-only rows, « Centre Pokémon »
py('fix-v34-desc.py');          // leftover machine translations (units)
node('fix-v34-za-alpha.mjs');   // Z-A Barons from Poképédia (needs pokepedia.mjs apply first)
node('fix-v35-formnames.mjs');  // v35: official name of default forms (core fn) + aligned sibling names
node('fix-v35-sprites.mjs');   // v35: HOME / animated sprite file of each form (core hs / as)
node('fetch-home.mjs');        // v35: self-hosted HOME webp (img/h, core hh)
node('apply-go-overrides.mjs'); // GO releases / Mordudor / evolution items (go-overrides.json), after the type fix
node('fix-v36.mjs');           // v36: Gigamax, Théffroi / Polthégeist Authentique, talents sans \\n
node('fix-v37.mjs');           // v37: Gigamax → forme de base, Salarsen Gigamax Aigüe / Grave
node('fix-v38.mjs');           // v38: Dynamax GO, icônes Énergie Primo
node('fix-v39.mjs');           // v39: revue v33 (RF/VF Switch hors dex, Isolarmure, Méga-Gemmes, Casino, shiny Z-A, noms de formes, Meltan GO)
node('fix-v42.mjs');           // v42: lieux GBA / DS depuis Poképédia (espèces sans rencontre PokéAPI)
node('fix-v44.mjs');           // v44: Salarsen Gigamax = une seule fiche
node('fix-v44c.mjs');          // v44: différences mâle / femelle d’apparence = une seule entrée (core fe, bouton ♀)
node('fix-v44d.mjs');          // v44: Méga-Mistigrix une seule entrée (image ♂ / ♀), « mâle » / « femelle » sur les 4 vraies différences
node('fix-v47.mjs');           // v47: GO depuis le game master (refresh-go + overrides), descriptions Poképédia, images des Méga-Gemmes Z-A, Grotte Métamo
node('fix-v60-21.mjs');      // v60.21: Pichu Troizépi sans talent caché (faiblesses selon le talent)
node('fix-v60-22.mjs');      // v60.22: lieux / méthodes d’obtention Poképédia des anciens jeux (Gén. I–VII, Hors dex, RF/VF Switch), textes N2B2 officiels, pna des jeux sans Pokédex National
node('fix-v60-23.mjs');      // v60.23: où obtenir la Méga-Gemme / Gemme Bleue / Gemme Rouge de chaque Méga / Primo (pages d’objets Poképédia), Heatranite, Draco Ascension
node('fix-v60-24.mjs');      // v60.24: raids Dynamax d’Épée / Bouclier : antres réels (zone, lettre, faisceau) au lieu des numéros de table, jeu (ÉB / Isolarmure / Couronneige), taux par version, IV, talent caché, Expédition Dynamax
node('fix-v60-26.mjs');      // v60.26: historique des pools d’œufs GO par saison (Serebii + Leek Duck), go-eggs.json
node('fix-v60-27.mjs');      // v60.27: raids Téracristal d’Écarlate / Violet (Paldea, Masque Turquoise, Disque Indigo) : étoiles, version, type Téra s’il est fixe, talent caché (l’Antre Interdit d’Ogerpon reste un lieu, pas un raid)
node('fix-v60-29.mjs');      // v60.29: précision des formes — disponibilité par jeu (Méga du DLC Z-A, formes régionales / Gigamax / alternatives) et textes officiels des Méga / Primo (Poképédia)
node('fix-v60-30.mjs');      // v60.30: index compact des raids Dynamax (ÉB) et Téracristal (ÉV) → docs/data/raids.json (filtre « Dispo en raid » et vue Raids)
node('fix-v60-31.mjs');      // v60.31: raids Téracristal 7★ événementiels d’Écarlate / Violet → docs/data/tera7.json
node('fix-v60-32.mjs');      // v60.32: classements des meilleurs attaquants des raids Téracristal 7★ et 6★ → docs/data/rank-sv-raid.json
node('fix-v60-33.mjs');      // v60.33: classements des meilleurs attaquants des raids Téracristal 5★, Dynamax 5★ et Aventure Dynamax → docs/data/rank-sv-raid.json
node('fix-v60-34.mjs');      // v60.34: illustrations HOME par défaut (y compris shiny HOME) et secours sprite officiel
node('fix-v60-35.mjs');      // v60.35: téléchargement optionnel des illustrations shiny HOME dans le pack hors-ligne
node('fix-v60-36.mjs');      // v60.36: secours HOME puis sprite officiel quand le sprite animé manque
node('fix-v60-37.mjs');      // v60.37: index compact capacités / talents pour la recherche de la liste (learn-index.json)
node('fix-v60-38.mjs');      // v60.38: journal des versions v35–v60.37 dans le README
node('fix-v60-39.mjs');      // v60.39: index compact des lieux pour la recherche de la liste (loc-index.json)
node('fix-v60-40.mjs');      // v60.40: conditions de combat du tableau des faiblesses (pas de nouveau fichier de données)
node('fix-v60-41.mjs');      // v60.41: Méga-Mélodelfe attaquant des raids GO (Pouvoir Lunaire+, classement)
// fix-v60-42.mjs n’est plus lancé (v60.43) : il remettrait Évoli (133) comme boss 3★ des Combats Max.
// fix-v60-43.mjs n’est plus lancé directement (v60.44) : fix-v60-44.mjs le lance lui-même, la v60.43 reste donc appliquée.
// fix-v60-44.mjs n’est plus lancé directement (v60.45) : fix-v60-45.mjs le lance lui-même, la v60.44 (et la v60.43) restent donc appliquées.
// fix-v60-45.mjs n’est plus lancé directement (v60.46) : fix-v60-46.mjs le lance lui-même, la v60.45 (et la v60.44, v60.43) restent donc appliquées.
node('fix-v60-46.mjs');      // v60.46: présence (Magearna Couleur du Passé hors SL/USUL ; 19 espèces et 6 Mégas transfert seul hors de Z-A de base)
node('fix-v60-52.mjs');      // v60.52: Méga-Momartik boss et attaquant des raids GO (Ball’Météo+)
