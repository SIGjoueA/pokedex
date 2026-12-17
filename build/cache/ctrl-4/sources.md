# Lot 4 — sources et vérifications

Contrôle en lecture seule. Pokédex : origin/main 491d119 (v60.46 d91). pokedata : data_version 2026.12.17.1, schéma 1.12.0 (copie /workspace/pokedata-ro, git pull --ff-only).

Bulbapedia est lu par son API (action=parse, wikitexte), les pages HTML étant bloquées par Cloudflare. Les vérifications déjà faites ne sont pas refaites.

## Vérifications faites (Bulbapedia sauf mention)

| Sujet | Source consultée | Constat |
|---|---|---|
| Boréas / Fulguris en Noir/Blanc | Tornadus, Thundurus ; Poképédia (Boréas) ; Serebii | Présence liée aux versions/événements, à classer en convention |
| Artikodin | Articuno | Rencontre fixe, Pokédex seul (info) |
| Ronflex | Snorlax | Rencontre fixe avec Pokéflûte, Pokédex seul |
| Taupiqueur | Diglett | SV : Zone Sud nº 2/6, Caverne de la Crique, Grotte d'Alforneira, Zone Est nº 3, Désert Rôtissable ; pas de Mont Nappé. LA : non obtenable |
| Gravalanch | Graveler | Contrôle de présence |
| Rattata | Rattata | USUL : présence |
| Flabébé | Flabébé | USUL |
| Électrode | Electrode | Rencontres fixes (Repaire Rocket, Centrale) |
| Pérégrain | Scatterbug | Z-A |
| Sancoki / Tritosor | Shellos, Gastrodon | Formes selon la région |
| Florges | Florges | SV Zone Nord nº 3 |
| Diancie | Diancie | Z-A |
| Yveltal | Yveltal | Z-A |
| Pêchaminus | Pecharunt | Disque Indigo |
| Terapagos | Terapagos | Disque Indigo, Abîme Zéro |
| Pichu Troizépi | Spiky-eared Pichu | HGSS, événement |
| Rémoraid | Remoraid | Cristal : pêche Route 44 |
| Aquali, Phyllali | Vaporeon, Leafeon | N2/B2 : évolution d'Évoli seulement dans le tableau de disponibilité |
| Trouée Cachée N2/B2 | Hidden Grotto | Les évolutions d'Évoli (Aquali, Voltali, Pyroli, Mentali, Noctali, Phyllali, Givrali) et Évoli apparaissent dans les Trouées Cachées seulement pendant les missions spéciales du Pokéwood (« Funfest Missions »), « Sometimes, only during special Funfest mission » |
| Grotte Douche Froide | Chilling Waterhead (tableau Pokémon) | 15 espèces : Magicarpe, Léviator, Axoloto, Maraiste, Insolourdo, Farfuret, Marcacrin, Cochignon, Stalgamin, Anchwatt, Kungfouine, Mucuscule, Embrochet, Hastacuda, Deusolourdo. pokedata y a exactement ces 15 espèces (26 formes, 52 rencontres) |
| Abo, Caninos, Fantominus, Nigosier (Septentria) | Ekans, Growlithe, Gastly, Cramorant | Aucun ne cite Chilling Waterhead dans le Masque Turquoise ; le Pokédex l'indique pour les 4 |
| Pikachu en SV | Pikachu ; West Province (Area Two) ; West Province (Area Three) | Disponibilité SV : Zone Sud nº 2/4, Mezclamora, Zone Est nº 1, Zone Ouest nº 3 ; pas de Zone Ouest nº 2. La page de la Zone Ouest nº 2 ne contient pas Pikachu, celle de la Zone Ouest nº 3 oui |
| Z-A, échantillon | Ekans, Pikachu, Gastly, Eevee, Lucario | Voir analyse.md |
| Miroir du Géant (Épée/Bouclier) | Giant's Mirror (tableaux Pokémon) ; Pikachu ; Growlithe | Miaouss et Caninos absents des tableaux du lieu ; Caninos (Bouclier) est sur Route 3, Plaines, etc., pas au Miroir du Géant |
| Mont Nappé (SV) | Glaseado Mountain (tableau Pokémon) ; Tauros | Taupiqueur absent du tableau du Mont Nappé |

## Données internes consultées
- Pokédex : docs/data/sp/*.json (pl = lieux Poképédia, pln = texte Poképédia, en = rencontres PokéAPI), loc.json, loc-index.json.
- pokedata : db/data/encounter.csv, location.csv, location_game.csv, translation.csv, external_id.csv, availability.csv.
