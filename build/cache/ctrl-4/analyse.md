# Lot 4 — analyse des écarts de lieux et de rencontres

Pokédex origin/main 491d119 (v60.46 d91) · pokedata 2026.12.17.1 (schéma 1.12.0) · script build/compare-pokedata-4.mjs · détail brut dans rapport.md / rapport.json.

## Volumes
- 1 501 formes, 42 028 couples forme × jeu ; 8 186 couples présents côté Pokédex, 7 202 avec rencontres côté pokedata.
- 17 810 lieux Pokédex comparés, 20 853 lieux pokedata.
- Écarts bruts : 859 lignes « lieu Pokédex seul », 1 360 « lieu pokedata seul », 656 « info Pokédex seul », 59 « info pokedata seul ».

## 1. Vraies erreurs du Pokédex (vérifiées sur Bulbapedia)

### Grotte Douche Froide (svmask, Masque Turquoise) — 58 formes
- Ce n'est pas un problème de nom : « Grotte Douche Froide (Septentria) » est bien rattaché à chilling-waterhead, dont le nom FR dans pokedata est « Grotte Douche Froide ».
- Les 52 rencontres de pokedata à ce lieu concernent 15 espèces (26 formes), exactement celles du tableau de Bulbapedia pour Chilling Waterhead.
- Aucune des 58 formes signalées (Abo, Pikachu, Sabelette, Caninos, Fantominus, Nigosier…) ne figure dans ce tableau.
- Échantillon vérifié : Abo, Caninos, Fantominus, Nigosier — Bulbapedia ne cite jamais la Grotte Douche Froide pour eux à Septentria.
- Conclusion : lieu en trop côté Pokédex pour ces formes (donnée Poképédia reprise telle quelle). Les 58 formes n'ont pas été vérifiées une par une, mais le tableau du lieu exclut toutes les espèces concernées.

### Autres lieux en trop côté Pokédex, vérifiés sur échantillon
- Miroir du Géant (sw) : 22 formes, dont Miaouss et Caninos ; absents des tableaux de Bulbapedia pour ce lieu.
- Mont Nappé (sv) : 24 formes, dont Taupiqueur ; absent du tableau de Bulbapedia pour Glaseado Mountain, et sa disponibilité SV ne le cite pas.
- Même profil que la Grotte Douche Froide (lieu bien rattaché, absent des sources) ; non vérifiés forme par forme.

### Listes partielles du Pokédex en Z-A
Échantillon de 5 espèces, comparé à Bulbapedia (Legends: Z-A) :
- Abo : Pokédex = Labos Lysandre, Zone sauvage nº 4. Bulbapedia et pokedata ajoutent les 2ᵉ et 3ᵉ arrondissements de Jaunemont, de Rosavilliers, les 3ᵉ et 8ᵉ de Maurouge. Liste partielle.
- Fantominus : Pokédex sans les arrondissements de Jaunemont, Rosavilliers et Maurouge, que Bulbapedia cite. Liste partielle.
- Évoli : Pokédex sans Rosavilliers 7ᵉ/9ᵉ, Maurouge 8ᵉ, Jaunemont 7ᵉ, que Bulbapedia cite. Liste partielle.
- Pikachu : Pokédex = Bulbapedia (Beau-Vert 8ᵉ, Zones sauvages 3 et 6). Complet.
- Lucario : Pokédex = Bulbapedia (Hôtel Z, Zone sauvage nº 20). Complet.
- Bilan : 3 listes partielles sur 5, toujours par absence d'arrondissements. Les 319 lieux « pokedata seul » de Z-A (309 en sauvage) sont surtout des arrondissements de Jaunemont, Rosavilliers et Maurouge : les listes Z-A du Pokédex semblent souvent incomplètes.

## 2. Écarts factuels côté pokedata (constats seulement)

- Pikachu en SV, Zone Ouest nº 2 : pokedata a 4 rencontres sauvages (niv. 28–30) par version. Bulbapedia (page de Pikachu et tableau de la Zone Ouest nº 2) ne le cite qu'en Zone Ouest nº 3 ; le Pokédex non plus.
- Taupiqueur en SV : pokedata liste des zones absentes de la disponibilité Bulbapedia (Zone Est nº 1 et 2, Zone Sud nº 1, Route de Cuchalaga, Tunnel Mezcla-Pincho, Zone Ouest nº 2). Non tranché lieu par lieu.
- Évolutions d'Évoli en N2/B2, Trouée Cachée : pas une erreur. Bulbapedia (Hidden Grotto) indique que ces évolutions y apparaissent seulement pendant les missions spéciales du Pokéwood. pokedata les enregistre comme rencontres hidden-grotto (shiny_locked = 1). C'est une question de convention : faut-il compter ces rencontres temporaires ?
- Abo à Septentria : pokedata donne Lac Cristallin en sauvage, que la disponibilité Bulbapedia d'Abo ne cite pas (non tranché).

## 3. Conventions, couverture et noms de lieux (questions de contrat)

- Formes héritées : 329 des 656 « info Pokédex seul » viennent de formes alternatives (Méga, Gigamax, cosmétiques, lettres de Zarbi…) auxquelles le Pokédex donne les lieux de la forme de base, alors que pokedata ne leur rattache pas de rencontres.
- Rencontres hors sauvage présentes seulement côté Pokédex : raids Dynamax/Téracristal (183), cadeaux et œufs (40), échanges (23), Pokémon errants (10), événements externes (3). pokedata range une partie de ces cas ailleurs ou ne les couvre pas.
- Apparitions massives et apparitions groupées (LA, SV, Septentria, Institut Myrtille) : 911 des 4 312 lieux « pokedata seul » sont uniquement des outbreak / massive-outbreak, que le Pokédex ne liste pas comme lieux.
- Méthodes que le Pokédex ne détaille pas : arbres à miel (BDSP, 150), coups d'tête (GS/C, ~90), appels à l'aide SOS (SM/USUL, ~100), Aventures Dynamax (Couronneige, 64).
- Lieux du Pokédex non rattachés à un lieu pokedata : 417 mentions (Poké Loisir, Ekaeka, Route 1 en SM/USUL ; Route 4 RB/J ; Île du Lointain FRLG ; sous-zones de la Route Victoire BDSP/ORAS ; « Égouts d'Illumis — Valcyan » et « Hôtel Z » en Z-A). Ce sont des noms de regroupement, de bâtiment ou de sous-zone, pas forcément des erreurs.
- Graphies différentes déjà absorbées par le script : accents, n°/nº, « District — nº arrondissement » (Pokédex) contre « nº arrondissement de District » (pokedata), suffixe régional « (Septentria) », « (Terres Sauvages) », cachettes BDSP, dimensions ZADLC regroupées en Hyperspace Lumiose.
- Coquille côté Pokédex : « Valcyan — 8er arrondissement » (Fantominus) au lieu de « 8e ».
- Pokémon obtenables seulement par évolution, transfert HOME ou reproduction : le Pokédex donne un texte (« Faire évoluer… », « À transférer par HOME ») alors que pokedata donne parfois un lieu d'apparition massive (évolutions LA, Voltorbe de Hisui, Colimucus de Hisui).
- Légendaires de scénario absents du Pokédex mais présents dans pokedata : Terapagos, Pêchaminus, Yveltal, Diancie, les quatre Pokémon du Paradoxe du Disque Indigo (rencontres static).

## Limites
- Le tri repose sur des échantillons vérifiés par groupe ; toutes les 2 934 lignes d'écart n'ont pas été vérifiées une par une.
- Aucune modification des données du Pokédex ni de pokedata.
