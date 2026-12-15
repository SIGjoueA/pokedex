## Lecture du résultat

Les deux sources décrivent des choses voisines mais différentes :
- **Pokédex** : présence réelle. Pokédex régional par jeu (`dex/{jeu}.json`), masque de présence par forme (`core.e.gb`), et liste « Hors dex » (espèces obtenables hors du dex régional : `x`, `hors-sv.json`, `hors-sw.json`, `sp.hx`). Le suivi « Hors dex » ne concerne que la forme par défaut de l'espèce.
- **pokedata** : `pokedex_entry` (appartenance et numéro, par Pokédex), `availability` (statut par forme et par version : wild, evolve, breed, gift, npc-trade, trade-version-exclusive, transfer, event, form-change, unobtainable, plus le drapeau `in_regional_dex`) et `form_game` (tables de données du jeu, vues au lot 1).

## Résultat en bref

- **Pokédex régionaux : accord complet.** 6 530 appartenances (espèce, Pokédex) et 7 610 numéros comparés sur 28 jeux : aucun écart, y compris les trois Pokédex de Kalos (X/Y), les quatre îles d'Alola (S/L et US/UL) et les extensions. Seule exception : Mew dans la version Switch de Rouge Feu / Vert Feuille (pokedata 151 entrées, Pokédex 150), qui n'a pas de Pokédex propre dans pokedata.
- **Obtenabilité des espèces : accord quasi total.** 22 550 couples (espèce, jeu ou sauvegarde) : aucun écart réel. Les 18 différences sont une convention (voir plus bas).
- **Présence des formes : 34 écarts réels** sur 10 450 couples (forme, jeu ou sauvegarde), plus 667 lignes de périmètre.

## Conventions (bruit, non comptées comme erreurs)

- **Sauvegarde complète** : pokedata cumule le dex et les statuts des extensions avec le jeu de base (`in_regional_dex = 1` pour des espèces qui ne sont pas dans le `pokedex_entry` de l'extension : 1 625 lignes) ; le Pokédex garde un dex propre par extension. Les comparaisons de présence se font donc par sauvegarde (sw / swisle / swcrown, sv / svmask / svdisk, za / zadlc).
- **Espèce représentée par une autre forme** (18) : le dex du Pokédex est au niveau espèce. Dans Légendes Arceus (16 espèces avec forme de Hisui) et pour Deoxys dans Émeraude et Rouge Feu / Vert Feuille (obtenable par événement, mais forme Vitesse ou autre), pokedata n'a que d'autres formes. Les corrections v60.44 gèrent déjà l'affichage de ces 16 formes de base.
- **Formes cosmétiques sans ligne propre** (53) : pokedata ne crée pas de statut pour elles (Pichu Troizépi, etc.) ; elles suivent la base.

## Périmètre : suivi « Hors dex » limité à la forme par défaut (667 lignes)

pokedata donne un statut pour chaque forme dans chaque jeu ; le Pokédex ne suit hors dex que la forme par défaut. 665 lignes en résultent : Zarbi B à Z, ! et ? (243, obtenables dans RF/VF et ROSA/ARSA hors dex), formes Alola / Galar par transfert, formes de Deoxys, Morphéo, Ceriflor, etc. Les statuts sont surtout « transfer » (218), « form-change » (200), « trade-version-exclusive » (152), plus 54 « wild » (formes d'espèces hors dex comme Zarbi). Cela relève d'une décision de structure (suivre le hors dex par forme) et non d'une correction de données. Les 2 autres lignes : version Switch de RF/VF sans `availability` ni Pokédex propre dans pokedata.

## Vrais écarts vérifiés

| Écart | Qui a raison | Source |
|---|---|---|
| Floette Fleur Éternelle 670-eternal marquée présente dans X/Y et Ultra-Soleil/Ultra-Lune | **pokedata** : obtenable seulement dans Légendes Z-A (cadeau), ce que le Pokédex n'a pas (ni za ni zadlc) | Bulbapedia, Floette : « first appeared in X and Y but was not legitimately obtainable until Legends: Z-A » |
| 12 formes présentes dans Légendes Z-A (avec Méga-Dimension) non marquées par le Pokédex (Floette éternelle comprise) : Motisma Chaleur / Lavage / Froid / Hélice / Tonte, Salarsen Forme Grave, Tapatoès Plumage Bleu / Jaune / Blanc, Nigirigon Affalée / Raide, et Floette éternelle (ligne précédente) | **pokedata** (formes présentes dans le jeu) | Bulbapedia : Toxtricity (« Hyperspace Lumiose, both forms »), entrées Z-A propres à chaque forme de Rotom, Squawkabilly et Tatsugiri |
| Lougaroc Forme Crépusculaire 745-dusk : pas de statut dans Ultra-Soleil/Ultra-Lune | **Pokédex** (obtenable par évolution du Rockruff Tempo Perso ; entrées Ultra-Soleil / Ultra-Lune propres à la forme) ; pokedata a des lignes pour Épée/Bouclier, Écarlate/Violet et leurs extensions mais pas pour USUM | Bulbapedia, Lycanroc |
| Magearna Couleur du Passé 801-original : pas de statut dans Soleil/Lune ni Ultra-Soleil/Ultra-Lune | **Pokédex** (obtenable par scan de QR code à Hau’oli City, dans les deux paires de versions) | Bulbapedia, Magearna |
| Zarbi : lettres B à Z, ! et ? présentes dans RF/VF (Ruines Tanoby) et ROSA/ARSA (Grotte Mirage) | **pokedata** pour l'obtenabilité ; mais ce sont des formes d'une espèce hors dex, donc hors du suivi du Pokédex (convention ci-dessus) | Bulbapedia, Unown |

## Écarts non tranchés

- **Cheniselle Sable / Déchet 413-sandy et 413-trash** : le Pokédex les marque présentes dans Diamant/Perle, Platine et X/Y (manteau qui change selon le lieu du combat) ; pokedata n'a des statuts que pour Légendes Arceus et Diamant Étincelant / Perle Scintillante. Bulbapedia ne liste que le manteau Plante dans les lieux : c'est une règle de changement de forme, pas un lieu. À trancher avec PokéData (statut « form-change » ?).
- **Formes de combat ou de monture** que le Pokédex marque présentes sans statut pokedata : Gigamax de Gorythmic (812), Pyrobut (815), Lézargus (818), Shifours (892) et Éthernatos Infinimax (890) dans Épée/Bouclier ; Mordudor Forme Marche (999), Koraidon Forme de Course / de Vol (1007), Miraidon Mode Terrestre / Aérien (1008) dans Écarlate/Violet. Même type, non vérifiés un par un (échantillon : aucun, faute de source précise sur leur suivi).
- **Mew dans RF/VF Switch** : Pokédex 150, pokedata 151 (Pokédex de la version GBA). Bulbapedia ne dit pas si la version Switch garde 151 entrées ; à vérifier sur le jeu.
- **Ecart de Pokédex sans pokedata** (frlgsw) : pokedata n'a ni `availability` ni Pokédex propre pour la version Switch, donc le Pokédex est la seule source.

## Corrections

**Simples** (données du Pokédex seulement, sans toucher à app.js ni à la structure : `core.e.gb` et `sp.f[k].av`) :
1. 670-eternal : retirer xy et usum, ajouter za et zadlc.
2. Z-A : ajouter za et zadlc pour (en plus de 670-eternal) 479-heat, 479-wash, 479-frost, 479-fan, 479-mow, 849-low-key (déjà dans sv, sw, swcrown), 931-blue-plumage, 931-yellow-plumage, 931-white-plumage, 978-droopy, 978-stretchy. Effet à vérifier : la fiche de ces formes dans Z-A et les compteurs de collection du jeu.

**À signaler à pokedata** (pokedata incomplet ou dans le doute, rien à changer côté Pokédex) : 745-dusk dans usum ; 801-original dans sm et usum ; cloaks de Cheniselle (413-sandy, 413-trash) dans dp, pt, xy ; Mew dans la version Switch.

**Délicates** (décision ou structure) :
1. Suivi « Hors dex » par forme (665 lignes) : demande une structure par forme (`sp.hx` aujourd'hui par espèce) et du code dans app.js.
2. Sauvegardes avec extensions : pokedata cumule le dex ; le Pokédex a un dex par extension. Si le Pokédex est un jour généré depuis pokedata, il faudra dériver le dex propre d'une extension depuis `pokedex_entry`, pas depuis `in_regional_dex`.
3. Version Switch de RF/VF : pas de Pokédex ni de statuts dans pokedata ; la décision sur Mew dépend d'une source de jeu.
4. Formes de combat et de monture (Gigamax, Infinimax, Koraidon / Miraidon, Mordudor) : décider si elles comptent comme « présentes » dans le jeu.
5. Dex au niveau espèce et forme régionale (Légendes Arceus, Deoxys) : v60.44 contourne dans app.js ; une règle générale (dériver la présence d'une forme de base de la présence de ses formes) serait plus simple à maintenir.
