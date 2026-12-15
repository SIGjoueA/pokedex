# Contrôle Pokédex ↔ pokedata — lot 1 (données de base)

Rapport généré par `node build/compare-pokedata.mjs` (lecture seule).

- Version de pokedata comparée : **2026.12.12.1** (schéma 1.11.0, CSV de db/data de la copie en lecture seule)
- Espèces : Pokédex 1025 / pokedata 1025
- Formes : Pokédex 1501 entrées (+ 40 cosmétiques regroupées par core.mg) / pokedata 1706 ; clés communes : 1500
- Paires (forme, jeu) comparées : 17011 (types 17011, stats 17011, talents 14557)
- Lignes : 31 écarts de données, 25 de couverture, 665 de bruit de convention

## Écarts à examiner (données)

| Catégorie | Nb | Exemples |
|---|---|---|
| Le Pokédex marque la forme de base comme présente dans le jeu ; pokedata n’a que d’autres formes de l’espèce (régionale ou propre au jeu), pas la base (`presence-base-remplacee-par-autre-forme`) | 17 | 58 Caninos @la ; 59 Arcanin @la ; 100 Voltorbe @la ; 101 Électrode @la ; 157 Typhlosion @la ; 211 Qwilfish @la ; 503 Clamiral @la ; 549 Fragilady @la ; 550 Bargantua @la ; 570 Zorua @la ; 571 Zoroark @la ; 628 Gueriaigle @la ; 705 Colimucus @la ; 706 Muplodocus @la ; 713 Séracrawl @la ; 724 Archéduc @la ; 386 Deoxys @e |
| Stats de base différentes (`stats`) | 4 | 121-mega Méga-Staross @zadlc,za : Pokédex 60/100/105/130/105/120 / pokedata 60/140/105/130/105/120 ; 303-mega Méga-Mysdibule @zadlc,za : Pokédex 50/105/125/55/95/50 / pokedata 50/147/125/55/95/50 ; 308-mega Méga-Charmina @zadlc,za : Pokédex 60/100/85/80/85/100 / pokedata 60/140/85/80/85/100 ; 615 Hexagel @oras,xy,b2w2,bw : Pokédex 70/30/50/95/135/105 / pokedata 70/50/30/95/135/105 |
| Stats : pokedata a une valeur propre au jeu, le Pokédex affiche celle d’un autre jeu de la même génération (il ne sait pas faire du par-jeu à l’intérieur d’une génération) (`stats-granularite`) | 3 | 307 Méditikka @zadlc,za : Pokédex 30/40/55/40/55/60 / pokedata 30/56/55/40/55/60 ; 308 Charmina @zadlc,za : Pokédex 60/60/75/60/75/80 / pokedata 60/84/75/60/75/80 ; 421-sunshine Ceriflor Ensoleillé @la : Pokédex 70/60/70/87/78/85 / pokedata 70/90/70/87/117/85 |
| Talents différents (`talents`) | 2 | 109 Smogo @usum,sm,oras,xy,b2w2,bw : Pokédex [Lévitation / caché Puanteur] / pokedata [Lévitation] ; 110 Smogogo @usum,sm,oras,xy,b2w2,bw : Pokédex [Lévitation / caché Puanteur] / pokedata [Lévitation] |
| Le Pokédex marque la forme présente dans le jeu ; pokedata n’a aucune donnée pour elle dans ce jeu (`presence-pokedex-sans-donnees-pokedata`) | 2 | 716-neutral Xerneas Mode Paisible @za ; 716-neutral Xerneas Mode Paisible @xy |
| Clé de forme par défaut inversée : pokedata 716 = Mode Paisible (défaut), 716-active = Mode Déchaîné ; Pokédex 716 = Mode Déchaîné, 716-neutral = Mode Paisible (`cle-defaut-inversee`) | 1 | 716-active (Xerneas) |
| Forme présente dans le Pokédex seulement (aucune forme pokedata sous cette clé) (`forme-pokedex-seule`) | 1 | 716-neutral (Xerneas Mode Paisible) |
| Nom FR de talent différent (`talent-nom`) | 1 | 35 : Pokédex « Lumiattirance » / pokedata « Luminescence » |

## Écarts de couverture (une forme ou un talent existe d’un seul côté)

| Catégorie | Nb | Exemples |
|---|---|---|
| Talent du Pokédex absent de pokedata (id au-delà de 307) (`talent-absent-pd`) | 7 | 308 « Transperceuse » ; 309 « Peau Draconique » ; 310 « Méga-Soleil » |
| Forme pokedata absente du Pokédex, avec des données propres — catégorie « totem » (`forme-pokedata-seule-totem`) | 6 | 101-lord (Électrode) ; 105-totem (Ossatueur) ; 20-totem-alola (Rattatac) |
| Forme pokedata absente du Pokédex, avec des données propres — catégorie « alternate » (`forme-pokedata-seule-alternate`) | 6 | 133-starter (Évoli) ; 25-starter (Pikachu) ; 658-battle-bond (Amphinobi) |
| Forme pokedata absente du Pokédex, avec des données propres — catégorie « battle-only » (`forme-pokedata-seule-battle-only`) | 4 | 1017-cornerstone-tera (Ogerpon) ; 1017-hearthflame-tera (Ogerpon) ; 1017-teal-tera (Ogerpon) |
| Forme pokedata sans aucune ligne forme×jeu (GO seulement ?) et absente du Pokédex (`forme-pokedata-seule-sans-jeu`) | 2 | 249-apex (Lugia) [event] ; 250-apex (Ho-Oh) [event] |

## Bruit de convention (non compté comme erreur)

| Catégorie | Nb | Exemples |
|---|---|---|
| Libellé de forme : pokedata n’a pas de form_name fr pour cette forme (le Pokédex compose le nom complet) (`conv-nom-forme-absent-pd`) | 422 | 3-mega ; 3-gmax ; 6-mega-x |
| Costumes GO : hors de core.e, gérés à part (costumes.json) (`conv-costumes-go`) | 115 | 1-fall2019 ; 10-gofest2026 ; 114-winter202601 |
| Forme de combat ou cosmétique « présente » au Pokédex mais sans ligne propre dans pokedata : elle suit la base (convention pokedata documentée) (`conv-forme-de-combat-suit-la-base`) | 55 | 172-spiky-eared @za ; 658-ash @svdisk ; 172-spiky-eared @svmask |
| Formes cosmétiques regroupées sur la base (core.mg) côté Pokédex (`conv-mg`) | 40 | 414-sandy → 414 ; 414-trash → 414 ; 664-archipelago → 664 |
| Forme pokedata absente du Pokédex mais aux mêmes types, stats et talents que sa base dans chaque jeu (variante visuelle ou de situation) (`conv-variante-identique`) | 28 | 1007-limited-build (Koraidon) [alternate] ; 1007-swimming-build (Koraidon) [alternate] ; 1008-aquatic-mode (Miraidon) [alternate] |
| Forme femelle : le Pokédex porte le genre par le drapeau « fe » de la forme de base (`conv-genre`) | 4 | 592-female (Viskuse) ; 593-female (Moyade) ; 668-female (Némélios) |
| Libellé FR de forme abrégé d’un côté (« Forme X » / « X ») (`conv-nom-forme-abrege`) | 1 | 745-dusk : « Crépusculaire » / « Forme Crépusculaire » |

## Périmètre différent (hors lot 1)

| Catégorie | Nb | Exemples |
|---|---|---|
| Lignes forme×jeu de pokedata sans présence correspondante dans le Pokédex (pokedata liste les tables de données du jeu, le Pokédex la présence / le dex) : à traiter au lot « présence en jeu » (`perimetre-pokedata-plus-large`) | 23 | frlgsw : 264 ; zadlc : 233 ; za : 174 |

## Conventions de forme (décrites à part, non comptées comme erreurs)

- **Clés identiques** : pokedata reprend les identifiants du Pokédex (`6-mega-x`, `25-alola-cap`, jeux `sv`, `za`, `zadlc`…). Aucun mapping nécessaire pour les 1 501 formes de core.e (sauf Xerneas, voir plus bas).
- **Granularité** : le Pokédex stocke types / stats / talents « actuels » + un historique par génération (`pt`, `ps`, `pa`, seuil = génération maximale) ; pokedata stocke une ligne par forme × jeu (17 497 lignes). Le contrôle déduit la valeur du Pokédex pour chaque jeu avec la même règle que l'application (`pickGen`).
- **Talents** : aucune donnée de talent avant la génération III, ni dans Let's Go, Légendes Arceus, Z-A et Méga-Dimension (des deux côtés). Talent caché : génération V et suivantes uniquement.
- **Cosmétiques** : les 40 formes de core.mg (Flabébé, Vivaldaim…) sont regroupées sur la base côté Pokédex ; pokedata les a comme formes `cosmetic`.
- **Costumes GO** : 115 formes `go-costume` dans pokedata, gérées par costumes.json côté Pokédex.
- **Formes de combat / cosmétiques sans entrée propre** (Ceriflor Ensoleillé avant Légendes Arceus, Morphéo, Silvallié…) : pokedata n'a pas de ligne dans ces jeux (elles suivent la base), le Pokédex les marque présentes via le masque de jeux de la base. Convention documentée dans le plan de pokedata.
- **Genre** : le Pokédex porte les formes femelles par le drapeau `fe` de la forme de base (592, 593, 668, 678-mega) ; pokedata a une forme `gender` à part.
- **Variantes visuelles / de situation** : 28 formes pokedata que le Pokédex ne liste pas ont exactement les mêmes types, stats et talents que leur base dans chaque jeu (Pikachu cosplay, Météno météore, Koraidon/Miraidon, Totems d’Alola…).
- **Libellés de formes** : pokedata n'a un `form_name` FR que pour 1 219 formes ; le Pokédex compose le nom complet (« Méga-Dracaufeu X »). Pas comparable ligne à ligne.

## Vrais écarts vérifiés (voir sources.md)

| Écart | Qui a raison | Source |
|---|---|---|
| Méga-Staross 121, Méga-Mysdibule 303, Méga-Charmina 308 dans Z-A : Attaque 140 / 147 / 140 | **pokedata** (le Pokédex a 100 / 105 / 100) | Bulbapedia (Starmie, Mawile, Medicham) |
| Méditikka 307 (Atq 56) et Charmina 308 (Atq 84) dans Z-A | **pokedata** (le Pokédex garde 40 / 60) | Bulbapedia (Meditite, Medicham) |
| Ceriflor Ensoleillé 421-sunshine dans Légendes Arceus : Atq 90, Déf. Spé. 117 | **pokedata** (le Pokédex a 60 / 78) | Bulbapedia (Cherrim) |
| Hexagel 615 en génération V-VI : Atq 50, Déf. 30 | **pokedata** (le Pokédex a 30 / 50, inversés) | Bulbapedia (Cryogonal) |
| Smogo 109 / Smogogo 110 en gén. V à VII : pas de talent caché | **pokedata** (le Pokédex ajoute Puanteur caché) | Bulbapedia (Koffing : changements de talents en gén. VIII) |
| Deoxys 386 (Normal) marqué présent dans Émeraude | **pokedata** (seule la Forme Vitesse y existe) | Bulbapedia (Deoxys) |
| 16 formes de base marquées présentes dans Légendes Arceus (Caninos, Arcanin, Voltorbe, Électrode, Typhlosion, Qwilfish, Clamiral, Fragilady, Bargantua, Zorua, Zoroark, Gueriaigle, Colimucus, Muplodocus, Séracrawl, Archéduc) | **pokedata** (seules les formes de Hisui y existent) | Bulbapedia (Pokédex de Hisui) |
| Xerneas : clés inversées | **convention** : pokedata met Mode Paisible en défaut (716) et Mode Déchaîné en 716-active ; le Pokédex fait l'inverse. Les données sont identiques ; ce n'est une erreur d'aucun côté, mais il faudra un mapping | Bulbapedia (Xerneas : Mode Paisible hors combat) |
| Talent 35 : « Lumiattirance » (Pokédex) / « Luminescence » (pokedata) | **pokedata** (nom actuel depuis Le Masque Turquoise) | Poképédia |
| Talents 312, 313, 314 : noms FR restés en anglais dans le Pokédex (« eelevate », « fire-mane », « aura-guard ») | **le Pokédex doit corriger** : Lévitaboost, Crinière de Feu, Aura Protectrice | Poképédia |
| Talents 308 à 314 (Transperceuse, Peau Draconique, Méga-Soleil, Habanéruption, Lévitaboost, Crinière de Feu, Aura Protectrice) absents de pokedata | **couverture** : talents de Méga introduits par Pokémon Champions, que pokedata ne couvre pas | Poképédia |

## Écarts non tranchés / à décider

- Formes pokedata absentes du Pokédex avec des données propres (couverture) : Totems et Seigneurs/Dames de Légendes Arceus (6), Pikachu et Évoli partenaires de Let's Go (2), Amphinobi (talent Battle Bond), Zygarde 10 % et 50 % (talent Rassemblement), Rocabot (talent Tempo Perso) — ces trois-là ont des talents propres, formes Téracristal d'Ogerpon (4), Lugia et Ho-Oh Apex (GO seulement). Décision de périmètre, pas de correction de donnée.
- 716-neutral : à traiter avec le mapping Xerneas ci-dessus.
- Le Pokédex affiche encore la valeur de la génération pour Z-A / Légendes Arceus (granularité) : corriger exige soit des valeurs par jeu, soit des exceptions ; à trancher au moment du contrat.
- Libellés de formes et noms de formes en FR : pokedata ne couvre que 1 219 formes, comparaison ligne à ligne impossible sans règle de composition du nom.

