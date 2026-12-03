# Sources — v60.43 Sabelette d’Alola et Magicarpe, boss 3★ des Combats Max

Consultées le 3/12/2026 (heure de Paris, CET), avant l’écriture des données.

## Événements
- Leek Duck, Lundi Max du 21 au 27/12/2026 : https://leekduck.com/events/max-mondays-2026-12-21/ — Sabelette d’Alola Dynamax. Ni niveau d’étoiles, ni attaques du boss.
- Leek Duck, Lundi Max du 28/12/2026 au 3/01/2027 : https://leekduck.com/events/max-mondays-2026-12-28/ — Magicarpe Dynamax. Même silence sur le niveau et les attaques.
- Liste des événements : https://leekduck.com/events/
- Calendrier officiel de décembre (relaté par The Click, 26/11/2026, et GO Hub le 1/12/2026) : même rotation. Niveau d’étoiles non annoncé.

## Données de jeu
- Game Master alexelgt (`/tmp/gm-v6043/alexelgt-gm.json`, téléchargé le 3/12/2026, `uploadTime` 1/12/2026 à 22:01 heure de Paris). Extrait : `game-master-extrait.json`.
  - `V0027_POKEMON_SANDSHREW_ALOLA` : 125 / 129 / 137, types Glace / Acier, rapides `METAL_CLAW_FAST` / `POWDER_SNOW_FAST`, chargées `BLIZZARD` / `GYRO_BALL` / `NIGHT_SLASH`, pas d’élite.
  - `EXTENDED_V0027_POKEMON_SANDSHREW_ALOLA` : `breadOverrides` (forme Dynamax). Les templates Kantonais `EXTENDED_V0027_POKEMON_SANDSHREW` et `_NORMAL` n’ont pas ce bloc.
  - `V0129_POKEMON_MAGIKARP` et `_NORMAL` : 29 / 85 / 85, type Eau, rapide `SPLASH_FAST`, chargée unique `STRUGGLE`, pas d’élite.
  - `EXTENDED_V0129_POKEMON_MAGIKARP` et `_NORMAL` : `breadOverrides` (forme Dynamax).
- Game Master PokeMiners `latest` : horodatage du 28/08/2026, plus ancien, non utilisé comme source prioritaire pour la forme Dynamax d’Alola (sortie prévue le 21/12).

## Bases communautaires (movepool)
- PvPoke (`pvpoke-pokemon.json` du 3/12/2026) : `sandshrew_alolan` et `magikarp`, mêmes stats et mêmes attaques, aucune élite.
- GO Hub, attaques de Sabelette d’Alola : https://db.pokemongohub.net/pokemon/27-Alola/moves — Griffe Acier, Poudreuse ; Blizzard, Gyroballe, Tranche-Nuit.
- Dittobase, Dynamax Sabelette d’Alola : https://www.dittobase.com/pokemon-go/pokedex/sandshrew-alola-dynamax/moves — même pool, pas d’élite.
- PokéBase, Dynamax Magicarpe : https://pokebase.app/pokemon-go/pokemon/dynamax-magikarp — Trempette + Lutte.
- PogoHelp, guides des Lundis Max (relevés les 2/12 et 3/12/2026) :
  - https://pogohelp.app/en/raids/max/max-x-27-alolan-2026-12-21 — Blizzard / Gyroballe / Tranche-Nuit ; « tier not announced ».
  - https://pogohelp.app/en/raids/max/max-x-129-2026-12-28 — Lutte seule ; « tier not announced ».

## Niveau d’étoiles (autres sources)
- Bulbapedia, Dynamax (GO), consultée le 3/12/2026 : https://bulbapedia.bulbagarden.net/wiki/Dynamax_(GO)
  Magicarpe Dynamax est apparu en Combats Max **1★** le 17/08/2026 ; Sabelette d’Alola Dynamax est annoncée en **1★** le 21/12/2026.
- Digancy (11/08/2026) : début de Magicarpe Dynamax en niveau 1, 250 particules.
- Timesaver (mis à jour le 1/12/2026) : un Combat Max 1★ coûte 250 particules ; 3★, 400.

## Règle du projet
- Même méthode que la v60.42 (Évoli) et que Hexagel / Solochi : paramètres communs 3★, pool de chargées = `cm` + `ce`.
- Clé de forme : `27-alola` (convention de l’app, `docs/data/sp/27.json`) ; Magicarpe : `129` (pas `129-female`).
