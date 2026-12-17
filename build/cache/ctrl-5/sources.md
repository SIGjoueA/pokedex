# Lot 5 — sources et vérifications

Contrôle en lecture seule. Pokédex : 491d119 (v60.46 d91). pokedata : data_version 2026.12.17.1, schéma 1.12.0 (/workspace/pokedata-ro).
Sources lues par API MediaWiki (wikitexte) : Bulbapedia, Poképédia. PokéAPI (api/v2/pokemon) sert de recoupement secondaire, tiré des données du jeu ; il est incomplet pour les capacités œuf de SV (listes vides ou partielles), donc il n'a pas servi à trancher les capacités œuf.

## Dictionnaire des capacités

| Sujet | Source | Constat |
|---|---|---|
| 508 Change-Vitesse | Poképédia « Change-Vitesse » | « Change-Vitesse (Chgt Vitesse avant EV) » : le nom actuel est Change-Vitesse. Pokédex « Chgt Vitesse » = ancien nom ; pokedata « Change-Vitesse » = nom actuel |
| 521 Change-Éclair | Poképédia « Change-Éclair » | « Change-Éclair (ChangeÉclair durant la 5e génération, puis Change Éclair avant EV) » : nom actuel Change-Éclair. Pokédex « Change Éclair » = ancien nom |
| PP Soin (Recover) | Bulbapedia Recover (move) | 20 PP gén. I-III, 10 PP gén. IV à VIII, 5 PP depuis la gén. IX. pokedata : 20 / 10 / 5. Pokédex : 20 avant DP, puis 5 dès DP |
| PP Repos, Lait à Boire, Paresse, Atterrissage, E-Coque, Amass’Sable | Bulbapedia Rest, Milk Drink, Slack Off, Roost, Soft-Boiled, Shore Up (move) | 5 PP, « 10 prior to Generation IX ». Pokédex : 5 avant SV |
| Lumi-Éclat 295 (Luster Purge, pas Éclat Magique) | Bulbapedia Luster Purge (move) | puissance 95, « 70 prior to Generation IX ». Pokédex 95 partout |
| Sheauriken | Bulbapedia Water Shuriken (move) | « Water Shuriken is a physical move in this generation » (gén. VI). pokedata : physique en XY/ORAS ; Pokédex : spéciale |
| Gliss’Herbe | Bulbapedia Grassy Glide (move) | 70 en gén. VIII, 60 puis 55 en SV. Pokédex 55 en SwSh ; pokedata 70 |
| Poing Obscur | Bulbapedia Wicked Blow (move) | « 80 in Generation VIII ». Pokédex 75 ; pokedata 80 |
| Lance de Glace | Bulbapedia Glacial Lance (move) | « 130 in Generation VIII ». Pokédex 120 ; pokedata 130 |
| Lire-Esprit PP | Bulbapedia Mind Reader, Poképédia Lire-Esprit | PP actuel 5 ; aucun changement de PP documenté dans les pages lues. Non tranché |
| Danse Lune 461, Furie Dimension 621 | Bulbapedia Lunar Dance, Hyperspace Fury ; PokéAPI Cresselia, Hoopa Déchaîné | capacités signature apprises par niveau (Cresselia, Hoopa Déchaîné) ; pokedata les a dans ses apprentissages ; absentes de moves.json du Pokédex |
| Coup Victoire 557 | Bulbapedia V-create (move) ; pokedata | capacité d'événement puis signature en gén. VIII ; une ligne d'apprentissage pokedata en SwSh ; absente du Pokédex |

## Apprentissages

| Sujet | Source | Constat |
|---|---|---|
| Porygon2, Giratina en LA | PokéAPI porygon2, giratina-altered (legends-arceus) ; pokedata | apprentissages LA existants des deux côtés de la source ; Pokédex : aucun apprentissage LA pour 233 ni pour 487 (seulement 487-origin) |
| Goupix / Feunard d'Alola, Shaymin Céleste en LA | PokéAPI vulpix-alola, ninetales-alola, shaymin-sky (legends-arceus) ; pokedata | mêmes capacités par niveau que pokedata ; Pokédex : seulement l'onglet Tuteur, pas de capacités par niveau |
| Blabla Dodo, Atterrissage, Vibrobscur en ORAS | Bulbapedia Move Tutor, section ORAS | seul Blabla Dodo (Snore) est un tuteur en ORAS ; Atterrissage (CT19) et Vibrobscur (CT97) sont des CT. pokedata range Atterrissage et Vibrobscur à la fois en CT et en tuteur, toujours pour des formes qui les ont déjà en CT |
| CT des casquettes de Pikachu en SV | PokéAPI pikachu-original-cap (scarlet-violet) | 7 CT en plus (Mitra-Poing, Chargeur, Sabotage, Effort, Toile Élek, Voix Envoûtante, Prio-Parade) = pokedata ; absents du Pokédex |
| Ursaking Lune Vermeille CT | PokéAPI ursaluna-bloodmoon | = pokedata ; le Pokédex ajoute 8 CT (dont Métronome, Charme, Close Combat) |
| Wimessir femelle CT | PokéAPI indeedee-female | = pokedata (Voix Envoûtante en plus) ; le Pokédex a Gravité, Vaste Pouvoir, Dissonance Psy en plus et pas Voix Envoûtante |
| Archéduc, Typhlosion, Clamiral (formes d'origine) au Disque Indigo, CT | PokéAPI decidueye, typhlosion, samurott | = pokedata ; le Pokédex ajoute des CT (Archéduc 11, Typhlosion 5, Clamiral 4) |
| Capacités œuf SV / extensions | Bulbapedia, pages des espèces, section « By breeding » gén. IX (extraction automatique, 210 couples forme×jeu en écart) | recompté : extensions, Pokédex = Bulbapedia et pokedata ≠ Bulbapedia pour 129 couples (87 Disque Indigo, 42 Masque Turquoise) ; pokedata = Bulbapedia et Pokédex ≠ Bulbapedia pour 6 couples (Sonistrelle, Rocabot, Mimantis en SV et au Masque Turquoise) ; SV de base : Pokédex = Bulbapedia pour 4 couples ; les deux bases s'écartent de Bulbapedia pour 71 couples (37 identiques entre elles, 34 différentes), non tranchés ligne par ligne |

## Non vérifié sur source externe

Formes des extensions SwSh, Ramoloss/Flagadoss/Roigada de Galar en SwSh, Paragruel femelle en LA, Miaouss d'Alola et Axoloto de Paldea au Disque Indigo sans apprentissage Pokédex ; capacités œuf GS ; tuteurs NB/NB2 ; CT de 413-trash en BDSP ; Silvallié en SwSh. Aucune nouvelle requête web n'a été faite pour la clôture.
