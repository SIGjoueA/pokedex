# Règles tranchées — v60.43 Sabelette d’Alola et Magicarpe, boss Combats Max

## Formes Dynamax
- Retenu : les deux ont une forme Dynamax dans le Game Master (`breadOverrides` / `BREAD_MODE`).
- Contraste : Sabelette de Kanto n’a pas de `breadOverrides`. Seule la forme d’Alola est prévue en Dynamax.

## Stats et types
- Sabelette d’Alola (`27-alola`) : Atq 125, Déf 129, PV 137, types Glace / Acier, PC max 1 462 / 1 479. Accord unanime (GM, PvPoke, app).
- Magicarpe (`129`) : Atq 29, Déf 85, PV 85, type Eau, PC max 310 / 314. Accord unanime.

## Attaques des boss
- Sabelette d’Alola : **Blizzard**, **Gyroballe**, **Tranche-Nuit** (`BLIZZARD`, `GYRO_BALL`, `NIGHT_SLASH`). Pas d’attaque élite. Accord unanime (GM, PvPoke, GO Hub, Dittobase, PogoHelp, app).
- Magicarpe : unique chargée **Lutte** (`STRUGGLE`). Rapide Trempette (non utilisée par le boss). Accord unanime (GM, PvPoke, PokéBase, PogoHelp, app). Aucune élite.
- Simulation : un seul coup chargé est géré comme Terhal (`docs/sim.js`, `maxEval`) : le coup est dupliqué, la ciblée (×2) et la zone sont toutes les deux Lutte. Lutte a un coût d’énergie 0 dans `go.json` ; le boss n’utilise pas l’énergie, seulement la puissance et le type (Normal, 35).

## Niveau d’étoiles
- Retenu pour ce classement : **boss 3★**, paramètres communs (cpm 0,5, 10 000 PV, limite 480 s, enrageAt 300, atkMult 1, rate 10, enrage 9, meMult 1, meDec 0, même texte `approx`), comme Évoli en v60.42.
- Leek Duck, GO Hub (calendrier du 1/12) et The Click ne publient pas le niveau des Lundis Max de décembre. PogoHelp indique « tier not announced ».
- Écart notable : Bulbapedia (et, pour Magicarpe, son apparition du 17/08/2026) les décrivent en **1★**. Timesaver : 1★ = 250 particules, 3★ = 400.
- Conséquences si le combat est en réalité un 1★ : d’après la règle v60.7, les 1★ et 2★ restent hors classement (faciles en solo). Les classer en 3★ leur donne 10 000 PV et le multiplicateur de combat d’un 3★, donc un combat bien plus long et plus dur qu’un 1★. L’ordre relatif des attaquants (types et Attaque Max) devrait rester proche, mais les scores de tank / soigneur et le temps de combat changeraient. Si une source de jeu confirme le 1★ après le 21/12 ou le 28/12, il faudra les retirer du classement ou recalibrer.
