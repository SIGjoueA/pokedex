## Analyse (lot 3)

### Où sont les évolutions et conventions
- Pokédex : `docs/data/evo.json`, 545 arêtes `[de, vers, détails[], GO?]`, clés de forme (évolutions propres aux formes régionales). Détail `{v, df, g, x[]}` : `v` = ordre de groupe de versions (`core.games[].evo`), `x` = texte FR. Pour un jeu, `pickDetails` (app.js) garde les détails `v <= ordre`, le plus récent par clé `g`. `df` n'est pas lu par app.js. Le 4e élément décrit GO (bonbons `c`, objet `i`, leurre `l`, km, moment, sexe).
- pokedata : `evolution` (597 arêtes forme → forme), `evolution_method` par jeu (trigger, min_level, item_id, held_item_id, known_move_id, time_of_day, gender, conditions JSON) ; GO = `game_id = go`.
- Correspondance : arête par clés de forme ; méthode par jeu après sélection des détails comme l'app ; GO par arête.

### Volumes
- 542 arêtes communes ; 7 088 comparaisons arête × jeu ; 513 comparaisons GO.
- Arêtes Pokédex seul (3) : 665>666, 710>711-small (GO seulement), 744>745-dusk. pokedata les détaille par motif / forme (665>666-icy-snow, 744-own-tempo>745-dusk) : convention de regroupement des formes cosmétiques.
- Arêtes pokedata seul (55) : motifs de Prismillon, manteaux de Cheniti, 854-antique, 868 bonbons, 999-roaming, 718 formes, 420>421-sunshine : formes cosmétiques ou de combat que le Pokédex regroupe : convention / périmètre.

### Présence par jeu
- « Pokédex seul » : 2 247 lignes, dont environ 2 180 où la forme de départ n'est pas présente dans le jeu (le Pokédex garde la méthode héritée même si l'espèce n'est pas dans le jeu) : convention d'affichage.
- Là où la forme de départ est présente : évolutions régionales dont le texte précise « à Alola / Galar / Hisui » et qui ne sont possibles que dans cette région (convention) ; évolutions vers une cible absente du jeu dans Let's Go (convention) ; et :
  - 109>110 Smogo → Smogogo @sw : le Pokédex montre l'évolution alors qu'à Galar Smogo évolue en Smogogo de Galar. **Pokédex a tort.** Bulbapedia, Koffing : « In Galar, Koffing evolves into Galarian Weezing starting at level 35 ».
  - 808>809 Meltan : méthode GO (« Donner 400 Bonbons Meltan ») affichée dans Let's Go et Méga-Dimension : présentation.
- « pokedata seul » : 11 lignes, toutes dans le jeu de base (sw, sv, svmask) alors que le Pokédex commence la méthode à l'ordre de l'extension (swisle 23, svmask 28, svdisk 29) : 79-galar, 840>1011, 1011>1019, 884>1018, 891, 1012. Convention (même sauvegarde).

### Méthodes (84 lignes, regroupées)
| Cas | Jeux | Verdict |
|---|---|---|
| 155>156 Héricendre → Feurisson : Pokédex « Niv. 17, à Hisui » | sv, svmask, svdisk | **Pokédex a tort** : le détail Hisui (v26, df 0) est retenu pour les jeux suivants. Bulbapedia, Cyndaquil : « evolves into Quilava starting at level 14 … In Hisui, it evolves into Quilava starting at level 17 » ; pokedata 14 |
| 349>350 Barpau → Milobellus : Pokédex seulement « beauté ≥ 170 » | sm, usum, sw + extensions, sv + extensions, za, zadlc, oras | **Pokédex a tort** : le détail ORAS (v18, df 0, beauté) masque l'échange tenu Bel'Écaille (v15). Bulbapedia, Feebas : « when leveled up with its Beautiful condition high enough, or when traded while holding a Prism Scale » ; pokedata a les deux |
| Évolutions par échange dans Légendes Arceus (64>65, 67>68, 75>76, 93>94 ; objets tenus 95>208, 112>464, 123>212, 125>466, 126>467, 137>233, 233>474) et 82>462 / 299>476 en LA, 133>470 en BDSP affiché par lieu | la, bdsp | présentation : en LA l'échange est remplacé par le Fil de Liaison / l'objet utilisé ; BDSP partage l'ordre 12 avec DP (granularité), comme pickGen |
| Bonheur et objets tenus en Or/Argent/Cristal (172>25, 173>35, 174>39, 42>169, 113>242, 175>176 ; 61>186, 79>199, 95>208, 117>230, 123>212, 137>233) | gs, c | **pokedata** ne note ni `high_friendship` ni l'objet tenu dans ces jeux ; le Pokédex a raison. Bulbapedia, Pichu : évolue « when leveled up with high friendship » |
| 440>113, 207>472, 215>461, 215-hisui>903 en LA : tours au lieu de l'objet tenu | la | présentation (mécanique des tours de LA) |
| 19-alola>20-alola « de nuit », 52-alola>53-alola bonheur en Let's Go | lgpe | Let's Go n'a ni jour/nuit ni bonheur ; pokedata : niveau seul / Niv. 28. Écart réel probable côté Pokédex, non vérifié par source externe |
| 57>979, 211-hisui>904, 234>899 (utiliser une capacité N fois), 868>869 (bonbon) | divers | faux positifs de lecture du texte (« Utiliser … » lu comme un objet) |
| 854>855 : Théière Fêlée / Ébréchée | sw, sv | convention : le Pokédex regroupe les deux formes de Théffroi |

### GO (20 lignes)
- Leurres (`l`) lus comme absents par le script : faux positifs (82>462, 133>470, 133>471, 299>476, 705>706, 705-hisui>706-hisui, 737>738, 739>740).
- 999>1000 : coût en Pièces de Mordudor, pas en bonbons : convention.
- 665>666, 710>711-small, 206>982 / 982-three-segment, 422-east : regroupement de formes : convention.
- **GO absent côté Pokédex** alors que l'espèce est dans GO (`core.e.go = 1`) : 420>421 (50 bonbons), 422>423 (50), 585>586 (50), 669>670 (25), 670>671 (100), 1012>1013 (50). Bulbapedia : Cherubi « Evolution Requirement: 50 », Flabébé 25, Poltchageist 50 ; Dunsparce 50. **Pokédex incomplet.**

### À corriger dans le Pokédex (proposition)
1. 155>156 : ne plus appliquer « Niv. 17, à Hisui » hors Légendes Arceus.
2. 349>350 : afficher aussi l'échange tenu Bel'Écaille à partir de Noir/Blanc.
3. 109>110 : ne pas proposer Smogo → Smogogo dans Épée/Bouclier.
4. Ajouter les évolutions GO manquantes : 420>421, 422>423, 585>586, 669>670, 670>671, 1012>1013.
5. À vérifier : 19-alola et 52-alola dans Let's Go.

### À signaler à PokéData (info seulement)
- En Or/Argent/Cristal, `evolution_method` n'indique ni le bonheur élevé (bébés, Nosferalto, Leuphorie, Togetic) ni l'objet tenu des évolutions par échange (Roche Royale, Peau Métal, Écaille Draco, Améliorator).
