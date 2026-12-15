## Conventions de forme (décrites à part, non comptées comme erreurs)

- **Clés identiques** : pokedata reprend les identifiants du Pokédex (`6-mega-x`, `25-alola-cap`, jeux `sv`, `za`, `zadlc`…). Aucun mapping nécessaire pour les 1 501 formes de core.e (sauf Xerneas, voir plus bas).
- **Granularité** : le Pokédex stocke types / stats / talents « actuels » + un historique par génération (`pt`, `ps`, `pa`, seuil = génération maximale) ; pokedata stocke une ligne par forme × jeu (17 497 lignes). Le contrôle déduit la valeur du Pokédex pour chaque jeu avec la même règle que l'application (`pickGen`).
- **Talents** : aucune donnée de talent avant la génération III, ni dans Let's Go, Légendes Arceus, Z-A et Méga-Dimension (des deux côtés). Talent caché : génération V et suivantes uniquement.
- **Cosmétiques** : les 40 formes de core.mg (Flabébé, Vivaldaim…) sont regroupées sur la base côté Pokédex ; pokedata les a comme formes `cosmetic`.
- **Costumes GO** : 115 formes `go-costume` dans pokedata, gérées par costumes.json côté Pokédex.
- **Formes de combat / cosmétiques sans entrée propre** (Ceriflor Ensoleillé avant Légendes Arceus, Morphéo, Silvallié…) : pokedata n'a pas de ligne dans ces jeux (elles suivent la base), le Pokédex les marque présentes via le masque de jeux de la base. Convention documentée dans le plan de pokedata.
- **Genre** : le Pokédex porte les formes femelles par le drapeau `fe` de la forme de base (592, 593, 668, 678-mega) ; pokedata a une forme `gender` à part.
- **Variantes visuelles / de situation** : 28 formes pokedata que le Pokédex ne liste pas ont exactement les mêmes types, stats et talents que leur base dans chaque jeu (Pikachu cosplay, Météno météore, Koraidon/Miraidon, Totems d’Alola…).
- **Libellés de formes** : pokedata n'a un `form_name` FR que pour 1 219 formes ; le Pokédex compose le nom complet (« Méga-Dracaufeu X »). Pas comparable ligne à ligne.

## Vrais écarts vérifiés (voir sources.md)

| Écart | Qui a raison | Source |
|---|---|---|
| Méga-Staross 121, Méga-Mysdibule 303, Méga-Charmina 308 dans Z-A : Attaque 140 / 147 / 140 | **pokedata** (le Pokédex a 100 / 105 / 100) | Bulbapedia (Starmie, Mawile, Medicham) |
| Méditikka 307 (Atq 56) et Charmina 308 (Atq 84) dans Z-A | **pokedata** (le Pokédex garde 40 / 60) | Bulbapedia (Meditite, Medicham) |
| Ceriflor Ensoleillé 421-sunshine dans Légendes Arceus : Atq 90, Déf. Spé. 117 | **pokedata** (le Pokédex a 60 / 78) | Bulbapedia (Cherrim) |
| Hexagel 615 en génération V-VI : Atq 50, Déf. 30 | **pokedata** (le Pokédex a 30 / 50, inversés) | Bulbapedia (Cryogonal) |
| Smogo 109 / Smogogo 110 en gén. V à VII : pas de talent caché | **pokedata** (le Pokédex ajoute Puanteur caché) | Bulbapedia (Koffing : changements de talents en gén. VIII) |
| Deoxys 386 (Normal) marqué présent dans Émeraude | **pokedata** (seule la Forme Vitesse y existe) | Bulbapedia (Deoxys) |
| 16 formes de base marquées présentes dans Légendes Arceus (Caninos, Arcanin, Voltorbe, Électrode, Typhlosion, Qwilfish, Clamiral, Fragilady, Bargantua, Zorua, Zoroark, Gueriaigle, Colimucus, Muplodocus, Séracrawl, Archéduc) | **pokedata** (seules les formes de Hisui y existent) | Bulbapedia (Pokédex de Hisui) |
| Xerneas : clés inversées | **convention** : pokedata met Mode Paisible en défaut (716) et Mode Déchaîné en 716-active ; le Pokédex fait l'inverse. Les données sont identiques ; ce n'est une erreur d'aucun côté, mais il faudra un mapping | Bulbapedia (Xerneas : Mode Paisible hors combat) |
| Talent 35 : « Lumiattirance » (Pokédex) / « Luminescence » (pokedata) | **pokedata** (nom actuel depuis Le Masque Turquoise) | Poképédia |
| Talents 312, 313, 314 : noms FR restés en anglais dans le Pokédex (« eelevate », « fire-mane », « aura-guard ») | **le Pokédex doit corriger** : Lévitaboost, Crinière de Feu, Aura Protectrice | Poképédia |
| Talents 308 à 314 (Transperceuse, Peau Draconique, Méga-Soleil, Habanéruption, Lévitaboost, Crinière de Feu, Aura Protectrice) absents de pokedata | **couverture** : talents de Méga introduits par Pokémon Champions, que pokedata ne couvre pas | Poképédia |

## Écarts non tranchés / à décider

- Formes pokedata absentes du Pokédex avec des données propres (couverture) : Totems et Seigneurs/Dames de Légendes Arceus (6), Pikachu et Évoli partenaires de Let's Go (2), Amphinobi (talent Battle Bond), Zygarde 10 % et 50 % (talent Rassemblement), Rocabot (talent Tempo Perso) — ces trois-là ont des talents propres, formes Téracristal d'Ogerpon (4), Lugia et Ho-Oh Apex (GO seulement). Décision de périmètre, pas de correction de donnée.
- 716-neutral : à traiter avec le mapping Xerneas ci-dessus.
- Le Pokédex affiche encore la valeur de la génération pour Z-A / Légendes Arceus (granularité) : corriger exige soit des valeurs par jeu, soit des exceptions ; à trancher au moment du contrat.
- Libellés de formes et noms de formes en FR : pokedata ne couvre que 1 219 formes, comparaison ligne à ligne impossible sans règle de composition du nom.
