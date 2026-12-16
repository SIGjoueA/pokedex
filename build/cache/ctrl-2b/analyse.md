## Analyse (lot 2b)

Sens des données : le Pokédex note la présence d'une forme par jeu (`sp.f[k].av`, identique à `core.e.gb` pour les 1501 formes) ; pour une espèce, la présence comprend aussi le Pokédex régional et la liste « Hors dex » (`dex/{jeu}.x`, `hors-sv`, `hors-sw`, `sp.hx`). pokedata `obtainable` = au moins un statut `availability` autre que « unobtainable », **transfert compris**. Le booléen seul ne suffit donc pas : les statuts servent à classer.

### Pokédex présent / pokedata non obtenable

| Forme | Jeu | Verdict | Source |
|---|---|---|---|
| 801-original Magearna Couleur du Passé | sm, usum | **le Pokédex a tort** | Bulbapedia, Magearna (Pokémon) : Original Color « first appeared in Pokémon Sun, Moon, Ultra Sun, and Ultra Moon but was not made legitimately available until the release of Pokémon HOME » ; pokedata obtainable = false |
| 413-sandy / 413-trash Cheniselle Sable / Déchet | dp, pt, xy | non tranché (comme au lot 2) : manteau changé selon le lieu du combat, règle de forme plutôt que lieu | Bulbapedia, Burmy (lot 2, sources.md) |

Périmètre ou convention : 11 formes de combat ou de monture (Gigamax 812, 815, 818, 892 ×2, 890-eternamax, 999-roaming, modes 1007 ×2 et 1008 ×2), décision déjà ouverte au lot 2 ; 73 lignes de formes cosmétiques ou sans ligne `form_game` ; 716-neutral (mapping Xerneas, lot 1). 745-dusk (usum) et 670-eternal ne sont plus en écart.

### pokedata obtenable / Pokédex absent (sens inverse)

**Aucun écart réel.** Tout relève du périmètre :
- extension de la même sauvegarde (forme présente dans un autre jeu du groupe sw/sv/za) : 2381 ;
- transfert seul : 930 ;
- forme d'une espèce hors dex ou absente du jeu (Zarbi B–?, Deoxys, Prismillon, Flabébé/Floette/Florges, Sancoki… ; le Pokédex ne suit le hors dex qu'au niveau espèce) : 516 ;
- changement de forme en combat seulement : 25.

### Espèces marquées za, hors de dex/za.json

19 espèces, toutes dans le Pokédex de Méga-Dimension et marquées aussi zadlc : 254 Jungko, 257 Braségali, 260 Laggron, 358 Éoko, 380 Latias, 381 Latios, 384 Rayquaza, 398 Étouraptor, 485 Heatran, 491 Darkrai, 623 Golemastoc, 740 Crabominable, 768 Sarmuraï, 801 Magearna, 807 Zeraora, 952 Scovilain, 970 Floréclat, 978 Nigirigon, 998 Glaivodo.
- pokedata en za : transfer (HOME) pour 18 ; 801 gift, in_regional_dex = 0.
- Bulbapedia (Sceptile, Blaziken, Swampert, Chimecho, Latias, Zeraora, Magearna, Tatsugiri) : « Legends: Z-A Trade Version 2.0.0+ », puis « Mega Dimension Hyperspace Lumiose … » ; Magearna : « Trade (regular form) Version 2.0.0+ », « Pokémon HOME (Original Color) ». Le « Trade » de la version 2.0.0 correspond à l'arrivée de HOME / des échanges : pas d'obtention dans le jeu de base.
- Les 113 autres espèces du Pokédex Méga-Dimension absentes du Pokédex de Lumiose ne sont pas marquées za (dont 479, 849, 931), comme les 11 formes ajoutées en v60.45. Les Mégas de ces espèces suivent zadlc seulement, sauf Méga-Jungko, Méga-Braségali, Méga-Laggron, Méga-Latias, Méga-Latios et Méga-Rayquaza, marqués za + zadlc.

### Logique déjà en place pour les espèces « transfert seul »

- Écarlate/Violet et Épée/Bouclier : une espèce hors du dex régional et obtenable seulement par transfert est rangée dans « Hors dex » (`hors-sv.json` 69, `hors-sw.json` 80) et **n'est pas** marquée présente (`gb`) : 0 espèce de ces listes n'est dans le `gb` du groupe. Exemple : Jungko en SwSh (hors-sw, pas de gb sw) ; en SV il est dans le Disque Indigo seulement (gb svdisk).
- Jeux plus anciens : liste `x` du dex du jeu ou `sp.hx` (hors dex), sans marque de présence.
- Transfert seul mais espèce inscrite au Pokédex régional (Parc des Amis, Capsule Temporelle, Banque, HOME avec entrée de dex) : marquée présente, normal (218 lignes).
- Z-A n'a pas de liste « Hors dex » ; 3 espèces transfert seul sont au Pokédex de Lumiose (664, 665, 718) et marquées za, normal.
- Donc les 19 espèces ci-dessus ne suivent pas la logique appliquée ailleurs ni celle de la v60.45 (« un simple transfert depuis HOME ne compte pas »).

### Pour une v60.46 (proposition, à décider)

1. 801-original : retirer sm et usum.
2. Les 19 espèces : retirer za (garder zadlc), si la règle de la v60.45 s'applique ; et les 6 Mégas marqués za.
3. Cheniselle 413-sandy / 413-trash : toujours à trancher.

### À signaler à PokéData

Rien de confirmé comme erreur de pokedata dans ce lot. Cheniselle (statut « form-change » ?) reste en suspens depuis le lot 2. Éventuel point de vocabulaire : Bulbapedia écrit « Trade » là où pokedata écrit « transfer (home) » pour Z-A 2.0.0.
