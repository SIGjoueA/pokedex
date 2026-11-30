# Sources — v60.42 Évoli boss 3★ des Combats Max

Consultées le 30/11/2026 (heure de Paris, CET), avant l’écriture des données.

## Événement
- Leek Duck, Lundi Max du 14 au 20/12/2026 : https://leekduck.com/events/max-mondays-2026-12-14/
  Évoli Dynamax en Combats Max toute la semaine, fenêtre du lundi 6 h–21 h (heure locale). La page ne donne ni le niveau d’étoiles, ni les attaques du boss.
- Calendrier officiel de décembre relaté par The Click (26/11/2026) : même rotation (Hexagel 30/11–6/12, Solochi 7–13/12, Évoli 14–20/12, Sabelette d’Alola, Magicarpe). Le niveau d’étoiles n’est pas annoncé.

## Données de jeu
- Game Master alexelgt (`/tmp/gm-v6041/alexelgt-gm.json`, dump déjà utilisé en v60.41, 27/11/2026 18:51 heure de Paris) : `V0133_POKEMON_EEVEE` et `_NORMAL`.
  Stats 104 / 114 / 146, type Normal, rapides `QUICK_ATTACK_FAST` / `TACKLE_FAST`, chargées `DIG` / `SWIFT`, élites `LAST_RESORT` / `BODY_SLAM`. Paramètres visuels Dynamax (`breadOverrides`) présents. Extrait : `game-master-extrait.json`.
- Game Master PokeMiners `latest` (même dossier, plus ancien : 28/08/2026) : mêmes stats et mêmes attaques.

## Bases communautaires (movepool)
- PvPoke, entrée `eevee` (`pvpoke-pokemon.json` du 29/11/2026, recoupée avec le dépôt pvpoke) : attaques identiques, `eliteMoves` = Last Resort, Body Slam, stats 104 / 114 / 146.
- GO Hub, fiche Dynamax Évoli : https://db.pokemongohub.net/pokemon/133-Dynamax — Charge / Vive-Attaque ; les attaques Max du dresseur (Pas Max, etc.), pas le moveset du boss.
- GO Hub, guide « How to Beat Dynamax Eevee » (27/08/2026) : https://pokemongohub.net/post/guide/how-to-beat-dynamax-eevee-best-counters-guide/
  Liste boss : rapides Charge / Vive-Attaque ; chargées Tunnel, Météores, Plaquage. Omet Dernier Recours. Présente aussi Évoli comme Combat Max de niveau 2 (250 particules) — combat « de base », pas le Lundi Max de décembre.
- PokéBase : https://pokebase.app/pokemon-go/pokemon/dynamax-eevee — Charge, Vive-Attaque ; Tunnel, Météores, Plaquage (élite), Dernier Recours (élite).
- Gameinfo : https://pokemon.gameinfo.io/en/pokemon/133-eevee/dynamax — même pool.
- PogoHelp, guide du Lundi Max 14/12/2026 (relevé au 25/11/2026) : https://pogohelp.app/en/raids/max/max-x-133-2026-12-14
  Niveau « not announced ». Attaques du boss : Charge / Vive-Attaque et Tunnel / Météores seulement (pas les élites).

## Règle du projet
- Même méthode que Hexagel (615) et Solochi (633) : paramètres communs 3★ (feuille No-Floats-Left), pool de chargées = `cm` + `ce`.
- `docs/data/rank-max.json` champ `E['133']` = `LAST_RESORT`, `BODY_SLAM` : marque « † » de l’attaquant Évoli Dynamax (ses élites), pas le moveset réduit du boss. Contrôlé, inchangé.
