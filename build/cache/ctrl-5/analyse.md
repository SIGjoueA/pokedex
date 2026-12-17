# Lot 5 — analyse : capacités et apprentissages (hors GO)

Pokédex 491d119 (v60.46 d91) contre pokedata 2026.12.17.1 (schéma 1.12.0). Script : build/compare-pokedata-5.mjs. Détail brut : rapport.md / rapport.json. Sources : sources.md.

Volumes : dictionnaire 819 capacités Pokédex, 848 normales pokedata, 8 293 comparaisons capacité × jeu (18 jeux ; pokedata n'a pas de valeurs par jeu pour BDSP, LA, Let's Go, Z-A). Apprentissages : 7 114 couples forme × jeu comparés, 369 084 lignes.

## 1. Vraies erreurs côté Pokédex

Dictionnaire
- Noms FR : 508 « Chgt Vitesse » et 521 « Change Éclair » sont les anciens noms ; les noms actuels sont « Change-Vitesse » et « Change-Éclair » (Poképédia).
- PP de Soin : 20 PP en gén. I-III, 10 en gén. IV-VIII, 5 depuis la gén. IX (Bulbapedia). Le Pokédex passe de 20 à 5 dès Diamant/Perle : faux de DP à Épée/Bouclier.
- PP de Repos, Lait à Boire, Paresse, Atterrissage, E-Coque, Amass’Sable : 10 PP avant la gén. IX (Bulbapedia). Le Pokédex affiche 5 avant SV.
- Lumi-Éclat (295) : 70 de puissance avant la gén. IX (Bulbapedia). Le Pokédex affiche 95 partout.
- Sheauriken : physique en gén. VI (Bulbapedia). Le Pokédex l'affiche spéciale en XY/ORAS.
- Gliss’Herbe, Poing Obscur, Lance de Glace en SwSh : 70, 80, 130 en gén. VIII (Bulbapedia). Le Pokédex affiche 55, 75, 120.
- Capacités absentes du dictionnaire alors qu'elles sont apprises : Danse Lune (Cresselia, par niveau), Furie Dimension (Hoopa Déchaîné, par niveau), Coup Victoire (SwSh).

Apprentissages
- Porygon2 (233) et Giratina (487) en LA : aucun apprentissage dans le Pokédex, alors que les deux ont des apprentissages LA (PokéAPI, pokedata). Giratina Origine en a.
- Goupix et Feunard d'Alola, Shaymin Céleste en LA : le Pokédex n'a que l'onglet Tuteur ; les capacités par niveau manquent (PokéAPI, pokedata).
- CT : casquettes de Pikachu en SV, 7 CT manquants ; Ursaking Lune Vermeille, 8 CT en trop ; Wimessir femelle, 3 CT en trop et Voix Envoûtante manquante ; Archéduc, Typhlosion et Clamiral (formes d'origine) au Disque Indigo, CT en trop (11, 5, 4). Recoupé avec PokéAPI, qui concorde avec pokedata.
- Capacités œuf : Sonistrelle, Rocabot et Mimantis en SV (et au Masque Turquoise) : une capacité œuf manque au Pokédex (Passe-Passe, Coup Bas, Surpuissance), présente dans pokedata et Bulbapedia.
- Niveau 0 au lieu de 1 pour les capacités de départ de Serpente-Eau et Vert-de-Fer (Disque Indigo) : l'appli affiche « — » au lieu de « Niv. 1 ». Écart de présentation, non vérifié sur source externe.

## 2. Écarts factuels côté pokedata (faits seuls)

- Capacités œuf en SV : dans les extensions (Disque Indigo, Masque Turquoise), pour 129 couples forme × jeu, la liste œuf du Pokédex correspond à la section « By breeding » de Bulbapedia, alors que pokedata est vide ou incomplète (ex. Dracaufeu, Leveinard, Leuphorie, starters et évolutions présents au Disque Indigo). En SV de base, même constat pour Leveinard, Leuphorie, Corvaillus, Blancoton.
- Capacités œuf des formes régionales : Sablaireau, Feunard, Gravalanch et Grolem d'Alola, Feunard d'Alola au Masque Turquoise / Disque Indigo : pokedata donne une autre liste que le Pokédex et que Bulbapedia pour la forme concernée (pour Sablaireau d'Alola, PokéAPI concorde aussi avec le Pokédex).
- ORAS : pokedata enregistre Atterrissage et Vibrobscur comme tuteur en plus de CT, pour des formes qui les apprennent déjà par CT ; Bulbapedia ne liste pas ces deux capacités parmi les tuteurs ORAS. Blabla Dodo est bien à la fois CT et tuteur.
- Numéros de CT en BDSP : pokedata numérote les CS comme CT93 à CT100, alors que le Pokédex garde CS01 à CS08.

## 3. Conventions / couverture / granularité

- Z-A et Méga-Dimension : aucun apprentissage dans le Pokédex (l'appli l'annonce). Couverture, pas une erreur de donnée.
- LA : pokedata a les niveaux de maîtrise (mastery, 2 114 lignes) et la liste complète des tuteurs (3 559 lignes) ; le Pokédex n'affiche qu'une partie des tuteurs (329 lignes). Choix d'affichage.
- SV : pokedata a une méthode « reminder » (316 lignes) que le Pokédex n'a pas.
- Couples présents seulement côté pokedata (9 236) : surtout des formes que le Pokédex ne marque pas présentes dans le jeu, plus Z-A. Couples présents seulement côté Pokédex (316) : formes cosmétiques (Zarbi, Charmilly), Mewtwo Armure, Pichu Troizépi.
- Extensions : pokedata range les apprentissages des extensions avec le jeu de base ; côté Pokédex, les apprentissages des extensions sont identiques à ceux du jeu de base quand les deux existent.
- Méthodes « Autre » du Pokédex (Électacle de Pichu avec Balle Lumière, Cube Zygarde, Motisma, Surf de Pikachu de Stadium) : méthodes spéciales non suivies par pokedata.
- Formes de combat (Mégas, Morphéo, etc.) avec capacités œuf côté Pokédex en SL/USUL et EB : héritage d'affichage.
- Dictionnaire : 6 449 « absentes de pokedata » = capacités qui n'existaient pas encore dans le jeu ; puissance 0 contre vide pour des capacités de statut SV.
- Numéros de CT : 297 écarts ne sont qu'un zéro de remplissage (CT029 / CT29) ; en Z-A, tm.json n'a que 107 CT contre 160 dans pokedata.
- Xerneas : mapping 716 / 716-neutral appliqué comme aux lots précédents.

## Non tranché
- Lire-Esprit : PP 40 dans le Pokédex de la gén. II à la gén. IV, 5 dans pokedata ; aucun changement de PP trouvé dans les pages lues.
- Capacités œuf où le Pokédex et pokedata s'accordent mais s'écartent de Bulbapedia : Paradoxes et Pokémon légendaires (aucune capacité œuf chez Bulbapedia), Zangoose, Flagadoss et Roigada, plusieurs évolutions (Massko, Galifeu, etc.). À examiner avant de conclure.
