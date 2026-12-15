# v60.45 — sources (présence dans Légendes Z-A / Méga-Dimension)

Contrôle : lot 2 (build/cache/ctrl-2 sur la branche apercu-ctrl-2, commit bfeaccc). Données pokedata en lecture seule : /workspace/pokedata-ro, data_version 2026.12.12.1 (tables availability, pokedex_entry).
Pages consultées le 15/12/2026. Les vérifications sont gardées ici : pas de nouvelle vérification tant que la source ne change pas.

## Règle de présence du Pokédex
`f.av` = jeux où la forme existe dans le jeu (Pokédex régional ou obtenable en jeu). Un simple transfert depuis HOME n'y compte pas : les espèces 479, 849, 931 et 978 n'ont déjà que « zadlc » sur leur forme de base alors que pokedata leur donne aussi une ligne « legends-za / transfer » (in_regional_dex = 0). Le contrôle du lot 2 regroupait les deux jeux (« zadlc+za ») ; ici, chaque forme est rattachée au jeu précis.

## Résultat par forme

| Forme | Jeu retenu | pokedata (availability) | Bulbapedia | Pokédex régional |
|---|---|---|---|---|
| 670-eternal Floette Fleur Éternelle | za + zadlc | legends-za : gift (dex 1) ; mega-dimension : gift (dex 1) | « Eternal Flower Floette is available in Legends: Z-A » ; « first appeared in X and Y but was not legitimately obtainable until Legends: Z-A » ; X/Y, ROSA, SL/UL : « Unreleased » ; page Floette, Lumiose #039 | Floette (670) dans le Pokédex Lumiose (za) |
| 479-heat / wash / frost / fan / mow Motisma | zadlc seulement | legends-za : transfer (dex 0) ; mega-dimension : wild (dex 1) | Rotom : Z-A, « Mega Dimension, Hyperspace Lumiose (5★ Electric-type wild zones) (All Forms) », Hyperspace #022 ; Lumiose #— | Rotom (479) dans le Pokédex Méga-Dimension (zadlc) seulement |
| 849-low-key Salarsen Forme Grave | zadlc seulement | legends-za : transfer (dex 0) ; mega-dimension : evolve + wild (dex 1) | Toxtricity : « Mega Dimension, Hyperspace Lumiose (4★ Electric-type wild zones) (Both Forms) », Hyperspace #103 ; Lumiose #— | 849 dans le Pokédex Méga-Dimension seulement |
| 931-blue / yellow / white-plumage Tapatoès | zadlc seulement | legends-za : transfer (dex 0) ; mega-dimension : wild (dex 1) | Squawkabilly : « Mega Dimension, Hyperspace Lumiose (1★ Normal-type wild zones) (All Plumages) », Hyperspace #086 ; Lumiose #— | 931 dans le Pokédex Méga-Dimension seulement |
| 978-droopy / stretchy Nigirigon | zadlc seulement | legends-za : transfer (dex 0) ; mega-dimension : wild (dex 1) | Tatsugiri : « Mega Dimension, Hyperspace Lumiose (4★ Water-type wild zones) (All Forms) », Hyperspace #031 ; Lumiose #— ; « Introduced with Mega Dimension » | 978 dans le Pokédex Méga-Dimension seulement |

Pages : https://bulbapedia.bulbagarden.net/wiki/Rotom_(Pokémon), Squawkabilly_(Pokémon), Tatsugiri_(Pokémon), Toxtricity_(Pokémon), Floette_(Pokémon).

## Écart constaté, non corrigé ici
Nigirigon de base (978) : le Pokédex a « za » dans sa présence (f.av = zadlc, sv, za), alors que pokedata ne le donne qu'en transfert dans Légendes Z-A (in_regional_dex = 0), que Bulbapedia indique « Lumiose #— » et qu'il n'est pas dans le Pokédex Lumiose (dex/za.json) du Pokédex. Hors périmètre de cette version : à décider.

## Règle des formes par contexte (décidée le 11/10/2026)
FLINK / FSHORT dans docs/app.js, non modifiés. 479, 670, 849, 931 et 978 ne sont pas dans FLINK : chaque forme a ses propres marques dans tous les contextes. 479 est dans FSHORT : bouton « Cocher toutes les formes » dans son bloc Formes.
