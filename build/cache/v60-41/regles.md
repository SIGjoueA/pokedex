# Règles tranchées — Méga-Mélodelfe attaquant (v60.41)

Principe : données de jeu (Game Master) d’abord ; à défaut, majorité 2/3 des sources recoupées, écart noté. Rien n’est laissé en « non vérifié ».

## Stats GO (retenues)

- Attaque 253, Défense 205, PV 216, types Fée / Vol.
- PC max niv. 50 (IV 15) : 4 266 ; niv. 51 (meilleur copain) : 4 316, avec les CPM du Game Master (0,8403 et 0,8453), même formule que le reste de l’appli.
- Sources d’accord : Game Master (`tempEvoOverrides.stats`), GO Hub, PvPoke, Bulbapedia, Gameinfo. Écart mineur : PokéBase affiche 4 265 au niv. 50 (arrondi de CPM) ; on suit le GM et la formule du projet (4 266).

## Attaques (retenues)

Rapides (identiques à Mélodelfe) : Rayon Chargé, Psykoud’Boul, Charme, Vent Féérique ; Écras’Face en attaque élite (†).

Chargées : Éclat Magique, Psyko, Pouvoir Lunaire, Poing Météore, Météores, Vampibaiser, et **Pouvoir Lunaire+** (`MOONBLAST_PLUS`) uniquement en Méga.

Pouvoir Lunaire+ (Game Master `VM_MOVE_TEMP_EVOLUTION_MEGA_V0036_POKEMON_CLEFABLE`, confirmé par l’annonce officielle, GO Hub, PvPoke, Leek Duck) :

- Raids / arènes : puissance 160, énergie 100, durée 4 000 ms (fenêtre 2 300–3 800), type Fée.
- Combats de dresseurs : puissance 80, énergie 50, 10 % de chance de baisser l’Attaque adverse d’un cran.
- Nom FR : « Pouvoir Lunaire+ » (nom officiel de l’attaque de base + « + », convention déjà utilisée dans `go.json` pour Colère+, Feu Ensorcelé+, etc.).

Écart écarté : PokéBase liste aussi Feu Ensorcelé+ sur Méga-Mélodelfe. Cette attaque + est celle de Méga-Goupelin (`MYST_FIRE_PLUS`) dans le Game Master et dans l’appli. Aucune autre source (GM, PvPoke, GO Hub, Leek Duck, annonce officielle, Bulbapedia) ne la donne à Mélodelfe. Non retenue.

## Bonus Méga (retenu, Game Master niveaux 0 à 4)

Bonus d’équipe, identique du niveau de base au Super Max :

- attaques du même type que la Méga (Fée et Vol) : ×1,3 ;
- autres types : ×1,1 ;
- plus, selon le niveau, des bonus de capture (bonbons, PX, XL).

Super Max (niveau 4) : en plus, `selfCpBoostAdditionalLevel: 2` (PC comme si le Pokémon avait deux niveaux de plus). L’annonce officielle confirme que la puissance de Pouvoir Lunaire+ augmente avec le niveau Méga ; l’appli applique déjà ×1,3 au Super Max sur les attaques « + » (`pp` dans `docs/sim.js`). Table usuelle (communautaire, Kakao, cohérente avec ×1,3 au Super Max) : ×1,0 / ×1,1 / ×1,2 / ×1,3 aux niveaux base / élevé / max / Super Max. Le multiplicateur par palier n’apparaît pas dans les modèles `MEGA_EVOLUTION_LEVEL_*` du Game Master (seulement le boost d’équipe et le +2 niveaux de PC au Super Max) : le classement ne s’en sert pas (voir ci-dessous).

## Classement (comme les autres attaquants)

Simulation `docs/sim.js` (`raidScore`) : niveau 40, IV 15/15/15, sans météo ni esquive, **Méga au niveau de base** (puissance de Pouvoir Lunaire+ = 160, pas de bonus Super Max ni de défi mondial). Score = ∛(DPS³ × TDO). Utile si le score atteint 60 % du meilleur attaquant (pour une Méga : du meilleur tout compris). C’est déjà la règle de `rank-raid.json` / de la fiche.

Le défi mondial (bonus temporaire de puissance de Pouvoir Lunaire+ et de PC au Super Max, du 30/11 au 13/12 2026, heure du Pacifique) n’entre pas dans le classement, comme la météo.
