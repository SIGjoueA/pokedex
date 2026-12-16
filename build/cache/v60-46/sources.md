# v60.46 — sources (présence : Magearna Couleur du Passé ; espèces transfert seul en Légendes Z-A)

Contrôle : lot 2b (build/cache/ctrl-2b sur la branche apercu-ctrl-2b, commit 23a703b), formes jeu par jeu comparées à `obtainable` de pokedata (2026.12.16.1). Vérifications du lot 2b réutilisées, sans nouvelle vérification.

- 801-original Magearna Couleur du Passé, sm et usum : Bulbapedia, Magearna (Pokémon) : Original Color « first appeared in Pokémon Sun, Moon, Ultra Sun, and Ultra Moon but was not made legitimately available until the release of Pokémon HOME » ; pokedata obtainable = false. Verdict du lot 2b : le Pokédex a tort.
- 19 espèces marquées za, hors de dex/za.json, toutes dans le Pokédex Méga-Dimension et marquées zadlc : 254, 257, 260, 358, 380, 381, 384, 398, 485, 491, 623, 740, 768, 801, 807, 952, 970, 978, 998. pokedata en za : transfer (HOME) pour 18 ; 801 gift, in_regional_dex = 0. Bulbapedia (Sceptile, Blaziken, Swampert, Chimecho, Latias, Zeraora, Magearna, Tatsugiri) : « Legends: Z-A Trade Version 2.0.0+ », puis « Mega Dimension Hyperspace Lumiose … ».
- Logique déjà en place : espèce hors dex obtenable seulement par transfert = non marquée présente (hors-sv, hors-sw ; v60.45 pour 479, 849, 931).
- Les 6 Mégas marqués za + zadlc : 254-mega, 257-mega, 260-mega, 380-mega, 381-mega, 384-mega. Les autres Mégas de ces espèces sont zadlc seulement.

## Constat
- Zeraora (807) : sa fiche rangeait le lieu « Extra Illumis — Rencontre · Niv. 85 · unique » sous `pl.za` (les autres espèces de la liste ont leurs lieux Méga-Dimension sous `pl.zadlc`). Déplacé sous `pl.zadlc` ; loc-index.json le donne sous Méga-Dimension.
- Les 19 espèces ne sont pas dans le Pokédex de Lumiose : le compteur de collection Z-A ne les comptait pas, il ne change pas.
