# Règles tranchées — v60.42 Évoli boss Combats Max

## Stats et types
- Retenu : Atq 104, Déf 114, PV 146, type Normal. PC max 1 210 (niv. 50) / 1 225 (niv. 51), déjà dans `docs/data/sp/133.json`.
- Accord unanime : Game Master (alexelgt et PokeMiners), PvPoke, GO Hub, PokéBase, Gameinfo, données de l’app.

## Attaques du boss
- Retenu, comme pour Hexagel et Solochi : **toutes les attaques chargées du pool**, exclusives comprises.
  `DIG` (Tunnel), `SWIFT` (Météores), `LAST_RESORT` (Dernier Recours, †), `BODY_SLAM` (Plaquage, †).
- Rapides (le boss de Combat Max n’en use pas, d’après `mecaniques.md`) : Vive-Attaque, Charge.
- Justification : la simulation (`docs/sim.js` / Combat Max v1) tire 2 chargées au hasard dans `B.moves`, y compris les exclusives. Kicklee inclut déjà Écrasement et Casse-Brique (†). Hexagel et Solochi prennent tout leur `cm` (ils n’ont pas de `ce`).
- Écarts :
  - PogoHelp (guide du 14/12) : Tunnel et Météores seulement. Incomplet au regard de la règle du projet et du Game Master (`eliteCinematicMove`).
  - GO Hub (guide du 27/08) : Tunnel, Météores, Plaquage — Plaquage est bien élite, Dernier Recours manque. Pas majoritaire face au GM + PvPoke + PokéBase + Gameinfo + l’app.
- Décision : pool complet GM / app (`cm` + `ce`). Les deux écarts sont notés, pas suivis.

## Niveau d’étoiles
- Retenu : **boss 3★**, paramètres communs (cpm 0,5, 10 000 PV, limite 480 s, enrageAt 300, atkMult 1, rate 10, enrage 9, meMult 1, meDec 0, même texte `approx` que Hexagel et Solochi).
- Leek Duck et le calendrier officiel de décembre ne publient pas le niveau. Hexagel et Solochi, mêmes Lundi Max de la rotation, sont déjà classés en 3★.
- Écart : GO Hub (27/08/2026) décrit le Combat Max « de base » d’Évoli Dynamax en niveau 2 (250 particules). PogoHelp indique « tier not announced » pour la semaine du 14/12.
- Décision : 3★, même méthode que 615 et 633. Les 1★ et 2★ restent hors classement (règle v60.7). Si une source de jeu publie un autre niveau après le 14/12, il faudra recalibrer.

## Champ E de rank-max.json
- `E['133']` vaut déjà `['LAST_RESORT', 'BODY_SLAM']`. C’est la marque « † » de l’attaquant, alignée sur `ce` et le Game Master. Contrôle : inchangé après `applyElite`.
