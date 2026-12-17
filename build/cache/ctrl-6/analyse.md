# Lot 6 — Pokémon GO : classement des écarts

- Pokédex : origin/main 0e33363b (v60.46, d92). Données GO de go.json datées « ts » 2026-10-18.
- pokedata : /workspace/pokedata-ro, commit 9168242, data_version 2026.12.17.1, schéma 1.12.0.
- Script : build/compare-pokedata-6.mjs (lecture seule). Rapport brut : rapport.{md,json}.
- Volumes : 1 452 formes GO côté Pokédex (dont 101 femelles et 18 Gigamax) ; 1 512 lignes go_pokemon côté pokedata (dont 115 costumes GO).
- Non revérifié : les 6 évolutions GO manquantes déjà vues au lot 3.

## 1. Vraies erreurs côté Pokédex

Disponibilité (le Pokédex indique « pas encore sorti », alors que la sortie est confirmée) :
- Concombaffe (771) : sorti le 01/12/2026 (événement Tropical Paradise ; pokemon.com, 01/12/2026). pokedata : 2026-12-01.
- Virovent (946) et Virevorreur (947) : sortis le 13/10/2026 (Fall Marathon: Buddy Trek). pokedata : 2026-10-13.
- Météno Noyau Rouge (774-red) et Noyau Bleu (774-blue) : sortis le 11/12/2026 (Minior Showers: Geminids). pokedata : 2026-12-11. Les noyaux Vert et Jaune sont bien marqués sortis des deux côtés.
- Tutafeh de Galar (562-galar) : sorti le 23/10/2020, chromatique le 20/10/2022 (pokemongohub). Ce n'est pas une question de fraîcheur récente.

Chromatiques GO : 228 formes où pokedata a une sortie « shiny » alors que le Pokédex n'a pas de champ sh (l'appli affiche alors « pas de shiny dans GO »).
- 73 espèces de base, par exemple Monorpale, Dimoclès, Scalproie (chromatiques sortis le 20/02/2026 au GO Tour Kalos, liste Fandom des sorties chromatiques), Lézargus (04/07/2026), Pomdramour (29/09/2026).
- 155 formes : 153 ont leur forme de base marquée chromatique côté Pokédex (lettres de Zarbi, motifs de Prismillon, formes régionales, etc.), 2 non (681-blade, 719-mega).
- Réserve : 91 de ces 228 lignes pokedata n'ont pas de date, et au moins une est fausse (Hoopa, voir §2). Le nombre réel d'erreurs du Pokédex est donc inférieur à 228 ; il faudra trier au moment de corriger.
- Aucun cas inverse (chromatique côté Pokédex, absent côté pokedata).

Attaques GO :
- Grondogue (942) et Dogrino (943) : le Pokédex leur donne Représailles (Payback) en attaque chargée. Serebii ne liste que Mâchouille, Crocs Psy et Tunnel. pokedata ne l'a pas non plus.

## 2. Écarts factuels côté pokedata (faits seuls, sans solution)

- Hoopa (720) : go_release.csv a une ligne « shiny » (sans date). Bulbapedia, Hoopa (GO) : « Shiny Hoopa has not yet been released in Pokémon GO ». Le Pokédex n'indique pas de chromatique.
- Mordudor (999) : la sortie du 27/02/2023 (normal et shiny) est enregistrée sur la forme 999 = « gimmighoul-chest » (Forme Coffre). Les stats GO sont sur 999-roaming (V0999_POKEMON_GIMMIGHOUL_NORMAL), sans ligne de sortie. Bulbapedia : seule la Forme Marche existe dans GO. Côté Pokédex, 999 est « pas encore sorti » et 999-roaming « disponible ».
- Mimiqui Forme Démasquée (778-busted, catégorie battle-only) : sortie « normal » au 01/04/2026. gameinfo.io : « cannot currently be obtained in Pokémon GO ». Le Pokédex la marque « pas encore sorti ».
- Attaques signatures absentes de go_learnset : Draco-Ascension (Rayquaza, Élite), Hurle-Temps (Dialga Originel), Spatio-Rift (Palkia Originel), Feu Glacé (Kyurem Blanc), Éclair Gelé (Kyurem Noir), Choc Météore (Necrozma Crinière du Couchant), Rayon Spectral (Necrozma Ailes de l'Aurore), Gladius Maximus (Zacian Épée Suprême), Aegis Maxima (Zamazenta Bouclier Suprême). Serebii liste Draco-Ascension, Hurle-Temps et Gladius Maximus pour ces Pokémon. Le Pokédex les a.
- Chromatiques obscurs : pokedata a 182 lignes « shadow-shiny », shadow.json du Pokédex en compte 357 (construit sur Bulbapedia et Fandom, 24/11/2026). Aucune ligne pokedata n'est absente de shadow.json. Non revérifié un par un.

## 3. Conventions / couverture / fraîcheur GO

Fraîcheur :
- Les sorties manquantes du Pokédex datent surtout d'octobre à décembre 2026 (Virovent 13/10, Concombaffe 01/12, noyaux de Météno 11/12), alors que pokedata les a.
- Attaques : 43 des ajouts présents seulement côté pokedata datent du 08/12/2026 (valid_from 2026-12-08), par exemple Météore (Swift) sur Hélionceau et Némélios, confirmé par une vidéo du 04/12/2026. Le Pokédex a des données GO datées du 18/10/2026.
- pokedata suit donc les nouveautés GO plus vite que le Pokédex aujourd'hui. C'est un élément pour la question « qui gère la fraîcheur GO ».

Conventions :
- Attaques « legacy » (11 lignes) que pokedata garde et que le Pokédex ne liste pas en Élite : Acide sur Tadmorv, Smogo, etc., Vive-Attaque sur Stari, Pichu, Porygon, Lutte sur Terhal, Ebullition sur Têtarte, Rafale Psy sur Leveinard.
- Femelles : 101 formes femelles côté Pokédex ; pokedata n'a de ligne propre que pour 6 d'entre elles (592, 593, 668, 678, 876, 916). Les stats et PC max concordent partout après ce rapprochement. 4 femelles ont un moveset différent du mâle côté Pokédex (26, 229, 678, 876) ; 678 et 876 sont de vraies différences entre sexes, 26-female (Électacle) et 229-female (Calcination, Changement de Vitesse) non vérifiées.
- Gigamax : 18 formes côté Pokédex, absentes de go_pokemon ; pokedata les suit via go_max_form (Dynamax de la base). Les 18 ont une base Dynamax côté pokedata.
- Mégas : pokedata enregistre leur sortie sous la variante « mega » (64 lignes) et n'a pas de go_learnset pour les Mégas (65 formes Pokédex non comparées sur les attaques).
- Formes marquées disponibles côté Pokédex sans sortie « normal » côté pokedata : Zarbi F/M, Prismillon Motif Archipel (shiny seulement côté pokedata), Necrozma Crinière du Couchant / Ailes de l'Aurore (shiny seulement), Théffroyable Forme Exceptionnelle, Deusolourdo Forme Triple, Mordudor Forme Marche (aucune ligne de sortie).
- pokedata a 115 costumes GO comme formes, plus Zarbi ! et ?, Polthégeist/Théffroi Forme Authentique, Pikachu Pop Star / Rock Star, les Apex de Lugia et Ho-Oh, etc. Le Pokédex suit les costumes dans costumes.json (317 costumes).
- Dictionnaire des attaques : 324 attaques côté Pokédex, 431 côté pokedata. Types, puissance, énergie et durée PvE : 0 écart sur les attaques communes. pokedata a en plus les attaques Max (VN_BM_*), les attaques de Méga temporaires, et des variantes (_BLASTOISE, enveloppes de Morpeko…). Le Pokédex a en plus 16 attaques « + » d'aventure (suffixe _PLUS).
- Stats GO (Atq/Déf/End), PC max niveau 50 et 51 (recalculés avec les multiplicateurs pokedata), types GO, distance compagnon : 0 écart sur 1 451 formes comparées.
- Obscurs : shadow.json (484 entrées) concorde avec les sorties « shadow » de pokedata (486), aux deux Apex près, que le Pokédex rattache à l'espèce. Le champ shm (Frustration) du Pokédex est recopié sur les Mégas et formes : ce n'est pas un indicateur d'obscur.

Couverture propre au Pokédex (absente de pokedata) : raid-bosses.json (132 boss, 26 chromatiques), boss-schedule, rank-raid (simulation PvE), rank-max (Combats Max), rank-pvp (PvPoke), rank-rocket (Team GO Rocket), go-eggs (pools d'œufs par saison), shadow.json (dates de sortie des obscurs), costumes.json, déguisements de Métamorph. pokedata a en revanche les coupes PvP, saisons, coûts, multiplicateurs de PC, énergie Méga et Combats Max.
