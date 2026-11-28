# Mesures de référence

Relevé du 28 novembre 2026, sur les sources importées sans modification (commit « Import des sources d'Orion, centre d'opérations »), avant tout refactoring et tout changement de règle. Ces chiffres servent de point de comparaison pour les étapes 2 et 3.

Environnement : Node 26.13.1, Python 3.15.2, Google Chrome piloté par Playwright 1.65, macOS sur 12 cœurs.

## Reproduire

```
npm run batterie     # 48 parties, environ 15 s, résultat dans tests/sortie/batterie.md et .json
npm run parcours     # environ 45 s, résultat et captures dans tests/sortie/parcours/
```

Les deux commandes renvoient un code de sortie non nul en cas d'écart (invariant rompu, anomalie d'interface). Le dossier `tests/sortie/` n'est pas versionné.

## État des quatre commandes

| Commande | Résultat |
|---|---|
| `npm run format` | Aucun fichier modifié |
| `npm run lint` | 0 erreur, 46 avertissements |
| `npm test` | 16 tests sur 16 |
| `npm run build` | `index.html` identique à celui de l'archive (241 580 octets) |

Détail du lint :

| Fichier | Fonctions de plus de 60 lignes | Complexité supérieure à 15 | Variable inutilisée |
|---|---|---|---|
| `ui.js` | 9 | 4 | 1 (`p` dans `pgSynth`) |
| `sim.js` | 5 | 14 | 0 |
| `bar.js` | 5 | 7 | 0 |
| `legend.js` | 1 | 0 | 0 |
| Total | 20 | 25 | 1 |

## Batterie de simulation

### Protocole

- 12 graines (1000 + 7919 x i, i de 0 à 11) x 4 profils, 3 000 cycles au plus, niveau de campagne 0, sans héritage.
- Profil défaut : doctrine d'origine, aucune réponse aux décisions (choix par défaut à expiration).
- Profil agressif : guerre opportuniste, paix jamais, tempérament audacieux, 6 assauts et 3 gardes visés, groupe de 3, aucune réponse.
- Profil passif : guerre jamais, paix et traités toujours, 1 assaut et 5 gardes visés, assauts sur les pirates, aucune réponse.
- Profil actif : doctrine d'origine, réponse à chaque décision 3 cycles après son apparition, avec le choix qu'un joueur attentif ferait (escorter si un garde existe, accepter le marchand si le stock le permet, saboter si 150 crédits, aider si les ressources suffisent, signer les traités, accepter la paix sauf nette supériorité, étudier les anomalies, récupérer les épaves).
- Durées converties à vitesse x1 : 2 secondes par cycle.

### Issue des parties

| Mesure | Valeur |
|---|---|
| Types de victoire | Porte stellaire 44, domination 3, ascension 1 |
| Vainqueurs | Ligue d'Orion 25, Guilde de Sel 16, Chœur Lumen 4, Hégémonie Vaar 3 |
| Parties sans vainqueur à 3 000 cycles | 0 |
| Ligue anéantie | 0 partie sur 48 |
| Rang final de la Ligue au score | 1er 21, 2e 16, 3e 10, 4e 1 |
| Colonies de la Ligue en fin de partie | médiane 9, de 3 à 23 |

Les trois dominations sont toutes obtenues par le profil agressif (cycles 809, 968 et 1 068). La seule ascension est celle de la Guilde, au cycle 2 664. Les 23 défaites de la Ligue sont des courses à la porte perdues (Guilde 15, Lumen 4, Vaar 3) plus cette ascension.

| Profil | Victoires de la Ligue | Types de victoire | Cycle de fin, médiane (min à max) | Durée à x1 | Rang médian |
|---|---|---|---|---|---|
| Défaut | 4 sur 12 | Porte 12 | 1 649 (1 452 à 2 303) | 55 min | 2 |
| Agressif | 7 sur 12 | Porte 9, domination 3 | 1 597 (809 à 2 183) | 53 min | 1 |
| Passif | 5 sur 12 | Porte 12 | 1 514 (1 194 à 2 481) | 50 min | 2 |
| Actif | 9 sur 12 | Porte 11, ascension 1 | 1 869 (1 304 à 2 664) | 62 min | 2 |
| Ensemble | 25 sur 48 | Porte 44, domination 3, ascension 1 | 1 636 (809 à 2 664) | 55 min (27 à 89) | 2 |

Première colonie fondée : cycle 13 en médiane, quel que soit le profil.

### Décisions

| Profil | Décisions pour 1 000 cycles (médiane) | Plus long creux sans nouvelle décision (médiane) | Plus long temps sans aucune décision en attente (médiane) |
|---|---|---|---|
| Défaut | 8,5 | 450 | 421 |
| Agressif | 11,8 | 294 | 265 |
| Passif | 8,0 | 438 | 409 |
| Actif | 9,1 | 342 | 338 |
| Ensemble | 9,1 | 367 | 355 |

Sur l'ensemble : quartiles du plus long creux à 285 et 467 cycles, maximum 916. Le creux dépasse 150 cycles dans 46 parties sur 48.

| Type de décision | Total sur 48 parties | Pour 1 000 cycles |
|---|---|---|
| Marchand itinérant | 196 | 2,4 |
| Sabotage de porte | 147 | 1,8 |
| Gisement riche | 82 | 1,0 |
| Aide à un allié | 77 | 1,0 |
| Site de colonie | 49 | 0,6 |
| Paix | 49 | 0,6 |
| Anomalie | 44 | 0,5 |
| Convoi menacé | 43 | 0,5 |
| Traité | 37 | 0,5 |
| Épave | 21 | 0,3 |

### Unités inactives de la Ligue

Part des cycles où une unité n'a ni mission ni trajet, médiane sur les parties.

| Type | Défaut | Agressif | Passif | Actif | Ensemble |
|---|---|---|---|---|---|
| Explorateurs | 1 % | 7 % | 1 % | 1 % | 1 % |
| Extracteurs | 0 % | 0 % | 0 % | 0 % | 0 % |
| Gardes | 0 % | 0 % | 0 % | 0 % | 0 % |
| Assaut | 37 % | 32 % | 53 % | 41 % | 40 % |
| Constructeurs | 93 % | 89 % | 92 % | 94 % | 92 % |

### Blocages les plus fréquents

Un blocage est compté à chaque cycle où il est signalé dans le journal des ordres. Total sur 48 parties (80 797 cycles).

| Blocage | Cycles signalés | Pour 1 000 cycles |
|---|---|---|
| Production : effectif maximum atteint | 2 081 | 25,8 |
| Construction : colonie en attente, manque de métal | 1 296 | 16,0 |
| Production : assaut en attente, manque de métal | 1 005 | 12,4 |
| Logistique : convoi rappelé, menace | 661 | 8,2 |
| Construction : tourelle en attente, manque de métal | 493 | 6,1 |
| Production : garde en attente, manque de métal | 278 | 3,4 |
| Construction : station minière en attente, manque de métal | 240 | 3,0 |
| Production : extracteur en attente, manque de métal | 204 | 2,5 |
| Construction : balise en attente, manque de métal | 184 | 2,3 |
| Production : constructeur en attente, manque de métal | 158 | 2,0 |

### Invariants et ressources techniques

| Mesure | Valeur |
|---|---|
| Invariants, contrôlés tous les 10 cycles | Aucun écart sur 48 parties |
| Sauvegarde JSON en fin de partie | médiane 183 Kio, maximum 202 Kio |
| Temps par cycle (Node, 8 parties en parallèle) | 1,1 ms en moyenne, 2,5 ms au 95e centile, pire cycle 25 ms |

Composition de la sauvegarde (graine 1000, cycle 1 500, 187 Kio) : historique des statistiques `G.stat` 40 %, empires 25 % (dont renseignement et journal des ordres de la Ligue), unités 15 %, journal `G.log` 15 %, systèmes 5 %.

Invariants contrôlés : stocks finis, positifs et sous le plafond pour chaque empire ; points de vie finis, strictement positifs et sous leur maximum ; position valide ; cargaison des extracteurs entre zéro et la soute ; intégrité des colonies entre 0 et 100 ; réserve des gisements entre zéro et leur maximum ; cinq décisions en attente au plus.

## Parcours d'interface

Résultat : aucune anomalie. Durée 45 secondes environ.

| Étape | Contenu | Résultat |
|---|---|---|
| Tutoriel à 1 440 px | 14 étapes, barre allumée à chaque étape | Les trois boutons restent à la même position |
| Pages | 700 cycles simulés, puis clic sur tous les boutons, listes, curseurs et cases de chaque page | 112 actions, aucune erreur |
| Barre latérale | Vitesses, légende, réouverture du tutoriel | Conforme |
| Commandes de la barre | Molette, clic, Start/Pause, Back, touches du clavier | Les cinq vues sont atteintes |
| Décisions | Les 10 types de `DEC` (le marchand dans les deux sens), affichés, parcourus à la molette, validés au clic ; report par Back | 11 sur 11 |
| Rechargement | Cycle conservé, tutoriel non rouvert | Conforme |
| Absence | 10 minutes simulées, rapport affiché puis fermé | 300 cycles rejoués |
| Largeurs | 9 pages à 1 440, 1 024, 768 et 390 px | Aucun débordement horizontal |
| Tutoriel à 390 px | 14 étapes | Boutons à position fixe |
| Fins de partie | Victoire puis défaite, sur la page et sur la barre | Galaxie suivante lancée depuis la barre, puis depuis la page |
| Nouvelle partie | Double clic de confirmation | Conforme |

Contrôles appliqués à chaque étape : aucune exception JavaScript, aucune erreur console, ni « undefined » ni « NaN » dans le texte affiché ou dans un attribut. Le débordement horizontal est recherché élément par élément, car `body` porte `overflow-x: clip` et masquerait un défilement de page ; les éléments placés dans un conteneur à défilement horizontal (tableaux, carte, navigation étroite) ne comptent pas.

Limites du parcours : il s'appuie sur les fonctions globales de la page (`tick`, `addDec`, `decide`, `save`, `render`) pour avancer la simulation et provoquer les décisions, et sur la sauvegarde locale pour lire l'état. Les polices distantes sont remplacées par une réponse vide pour que le test tourne sans réseau.

## Écarts avec les chiffres annoncés

| Annoncé | Mesuré | Commentaire |
|---|---|---|
| 44 parties sur 48 finissent par la porte | 44 sur 48 | Identique |
| Le joueur n'est jamais anéanti | 0 sur 48 | Identique |
| Le joueur finit premier ou deuxième | 37 sur 48, mais 10 troisièmes places et 1 quatrième | Le classement au score n'est pas la victoire : la Ligue perd 23 parties sur 48, presque toujours une course à la porte contre la Guilde |
| Creux médian de 350 cycles | 367 | Proche |
| Constructeurs inactifs 91 % du temps | 92 % | Proche |
| Parties de 35 à 55 minutes à x1 | médiane 55 min, de 27 à 89 min | Les parties mesurées ici sont un peu plus longues |
| Sauvegarde d'environ 170 Ko | 183 Kio en médiane, 202 au plus | Un peu plus lourde en fin de partie |

## État après l'étape 2

Relevé du 28 novembre 2026, à la fin du refactoring sans changement de règle.

| Mesure | Avant | Après |
|---|---|---|
| Avertissements de lint | 46 | 0 |
| Tests unitaires | 16 | 88 |
| `tests/golden.json` | référence | identique |
| Batterie, 48 parties | référence | identique, partie par partie (issue, décisions, inactivité, blocages, taille de la sauvegarde) |
| Parcours d'interface | aucune anomalie | aucune anomalie, cinq passages de suite |
| Temps par cycle | 1,1 ms | 0,9 ms, écart dans le bruit de mesure |

La batterie étant identique, tous les chiffres de jeu ci-dessus restent la référence pour l'étape 3.

Changements visibles, hors refactoring, chacun dans son commit :

- La barre a son propre aléa : une partie donne le même résultat, affichée ou non. Les parties jouées dans la page ne suivent donc plus exactement la même histoire qu'avant pour une graine donnée ; les états de `golden.json`, calculés sans interface, ne changent pas.
- L'écran de fin de la barre affiche le type de victoire en entier, en alternance avec le cycle de fin et l'invitation à cliquer.
- La légende revient à la fermeture du tutoriel si elle était ouverte.
- La carte « Coûts de production » affiche la soute réelle des extracteurs, améliorations comprises.
- Le libellé sous la barre a une hauteur fixe de deux lignes : les boutons du tutoriel ne bougent plus d'un pixel selon le texte.

Deux défauts trouvés par le parcours pendant cette étape :

- Le libellé de hauteur variable ci-dessus, présent dans les sources d'origine.
- Une régression introduite puis corrigée dans la même étape : l'écran de fin se figeait quand une partie terminée était rechargée, à cause d'un pas de temps négatif à la première image. Le pas de temps est désormais borné à zéro et un test couvre le cas.

## Étape 3 : suivi des améliorations de jeu

Chaque point reprend les mesures de la batterie après son changement. La référence est la section « Batterie de simulation » en tête de ce document.

### Point 5 : vitesse « bureau »

Aucune règle de simulation ne change : `golden.json` et la batterie sont identiques.

| Vitesse | Secondes par cycle | Durée médiane d'une partie (1 636 cycles) | Partie la plus courte et la plus longue |
|---|---|---|---|
| Bureau, par défaut | 10 | 4 h 33 | 2 h 15 à 7 h 24 |
| x1 | 2 | 55 min | 27 à 89 min |
| x5 | 0,4 | 11 min | 5 à 18 min |
| x20 | 0,1 | 3 min | 1 à 4 min |

Le rattrapage après absence rejoue au rythme choisi, x1 au plus, dans la limite d'une heure : 360 cycles au plus à la vitesse bureau, 1 800 à x1 comme avant, rien en pause. Une nuit d'absence ne termine donc plus une partie à elle seule.

### Point 4 : infrastructures et niveaux de colonie

Trois infrastructures que les constructeurs bâtissent dans les colonies quand le métal dépasse 45 % de son plafond : entrepôt (plafonds de stock), habitat (population maximale), laboratoire (recherche sans cristaux). Coût et durée multipliés par le rang ; trois entrepôts, trois habitats et deux laboratoires au plus par colonie. Trois infrastructures font monter la colonie d'un niveau (avant-poste, colonie, métropole), chaque niveau ajoutant 10 % à ses revenus. La croissance automatique des effectifs relève moins vite la cible des constructeurs.

| Mesure | Avant | Après | Cible |
|---|---|---|---|
| Constructeurs inactifs (médiane) | 92 % | 47 % | 50 % au plus |
| Par profil : défaut, agressif, passif, actif | 93, 89, 92, 94 % | 50, 31, 50, 53 % | |
| Types de victoire | Porte 44, domination 3, ascension 1 | Porte 27, ascension 17, domination 4 | traité au point 1 |
| Vainqueurs | Ligue 25, Guilde 16, Lumen 4, Vaar 3 | Ligue 21, Guilde 16, Vaar 8, Lumen 3 | |
| Victoires de la Ligue | porte 21, domination 3, ascension 0 | porte 9, ascension 8, domination 4 | |
| Rang final de la Ligue | 1er 21, 2e 16, 3e 10, 4e 1 | 1er 21, 2e 16, 3e 11 | |
| Cycle de fin, médiane (min à max) | 1 636 (809 à 2 664) | 1 929 (770 à 2 601) | |
| Durée médiane : x1, bureau | 55 min, 4 h 33 | 64 min, 5 h 21 | une demi-journée |
| Plus long creux sans décision (médiane) | 367 | 399 | traité au point 3 |
| Sauvegarde en fin de partie | 183 Kio, 202 au plus | 183 Kio, 209 au plus | |
| Invariants | aucun écart | aucun écart | |

Lecture : les constructeurs restent très occupés pendant les 400 premiers cycles puis travaillent par à-coups jusqu'à la fin, au rythme du métal disponible. Les infrastructures prennent une part des excédents qui allait à la porte stellaire, ce qui allonge les parties de 18 % et ouvre la voie de l'ascension : les laboratoires la rendent accessible à la Ligue (8 victoires) comme à la Guilde (7). Le profil actif reste le moins efficace sur ce point (53 %), parce qu'il gagne souvent par l'ascension après avoir tout bâti.

Premier essai écarté : sans coût croissant, toutes les infrastructures étaient bâties avant le cycle 900 et l'inactivité ne descendait qu'à 60 %.

### Point 1 : variété des victoires

Constat de départ, mesuré après le point 4 : en fin de partie, l'empire de tête ne tenait en médiane que 70 % des systèmes exigés pour la domination, alors que l'ascension était à 94 % et la porte à 100 %. La domination était hors d'atteinte sans guerre totale.

Changements : la domination demande la moitié des systèmes (19 sur 38, au lieu de 23) tenue 200 cycles de suite, avec un compte à rebours annoncé à tous et remis à zéro si l'empire repasse sous le seuil. Une colonie coûte 50 % de plus par colonie déjà possédée au-delà de la troisième.

| Mesure | Départ | Après le point 4 | Après le point 1 | Cible |
|---|---|---|---|---|
| Porte stellaire | 44 (92 %) | 27 (56 %) | 20 (42 %) | 55 % au plus |
| Domination | 3 (6 %) | 4 (8 %) | 16 (33 %) | 20 % au moins |
| Ascension | 1 (2 %) | 17 (35 %) | 12 (25 %) | 15 % au moins |
| Vainqueurs | Ligue 25, Guilde 16, Lumen 4, Vaar 3 | Ligue 21, Guilde 16, Vaar 8, Lumen 3 | Ligue 22, Vaar 14, Guilde 12, Lumen 0 | |
| Rang final de la Ligue | 1er 21, 2e 16, 3e 10, 4e 1 | 1er 21, 2e 16, 3e 11 | 1er 21, 2e 18, 3e 8, 4e 1 | |
| Cycle de fin, médiane (min à max) | 1 636 (809 à 2 664) | 1 929 (770 à 2 601) | 1 894 (785 à 2 292) | |
| Guerres déclarées par partie | | 4,5 | 6 | |
| Constructeurs inactifs | 92 % | 47 % | 44 % | 50 % au plus |

| Profil | Victoires de la Ligue | Types de victoire de la partie |
|---|---|---|
| Défaut | 4 sur 12 | Porte 6, domination 4, ascension 2 |
| Agressif | 9 sur 12 | Domination 7, ascension 3, porte 2 |
| Passif | 5 sur 12 | Porte 8, domination 2, ascension 2 |
| Actif | 4 sur 12 | Ascension 5, porte 4, domination 3 |

Lecture : les trois voies sont maintenant crédibles et chaque personnalité a la sienne. Les dominations viennent de l'Hégémonie Vaar, par la guerre, et de la Ligue quand sa doctrine est agressive ; la Guilde gagne par la porte et l'ascension.

Variantes écartées :

| Variante | Résultat | Raison du rejet |
|---|---|---|
| Seuil à 50 % seul | Porte 20, domination 15, ascension 13 | Une partie gagnée au cycle 251 par simple course à la colonisation, sans contact avec un rival |
| Seuil à 50 % et porte 28 % plus chère | Ascension 25, domination 14, porte 9 | La porte devient marginale |
| Seuil à 50 %, surcoût de 20 % par colonie | Porte 20, ascension 15, domination 13 | Partie la plus courte au cycle 521 |
| Seuil à 50 %, tenue de 150 cycles | Porte 23, ascension 14, domination 11 | Partie la plus courte au cycle 401 |

Points à surveiller dans la suite :

- Le Chœur Lumen ne gagne plus aucune partie. Sa personnalité défensive n'a pas de voie propre depuis que la porte n'est plus dominante ; à traiter avec le point 2.
- Le profil actif ne gagne que 4 parties sur 12, moins que le profil agressif (9). Répondre aux décisions ne paie pas assez face à une doctrine offensive.
- Le coût de la porte n'a pas eu besoin de changer : les infrastructures absorbent déjà une part des excédents.

### Point 2 : risque et niveau de campagne

Constat de départ : le niveau de campagne ne durcissait rien. Aux niveaux 0, 3 et 6, la Ligue gagnait 22, 23 puis 25 parties sur 48 (son héritage compensait largement le bonus des rivaux), n'était jamais anéantie et ne perdait une colonie que dans 4 à 6 parties sur 48.

Changements :

- Raids pirates : à partir du cycle 200, une bande quitte régulièrement un repaire pour assiéger la colonie la moins défendue à sa portée, jamais une capitale. Une colonie assiégée par des pirates dont l'intégrité tombe à zéro est mise à sac : elle redevient libre et perd ses bâtiments. La Ligue est prévenue par une décision (défendre, payer, ignorer) ; les rivaux défendent toujours.
- Ultimatum : un rival ne déclare plus la guerre à la Ligue par surprise. Il exige d'abord un tribut ; payer achète 200 cycles de trêve, refuser déclenche la guerre.
- Niveau de campagne, compté jusqu'à 8 : un repaire de plus tous les 3 niveaux, raids plus fréquents (240 cycles moins 40 par niveau, 110 au moins), plus gros (3 pillards plus un tous les 2 niveaux) et attirés par la Ligue ; rivaux plus productifs (+9 % par niveau), mieux armés au départ, plus prompts à la guerre, y compris les pacifiques à partir du niveau 2.

Mesures sur 24 graines x 4 profils, soit 96 parties par niveau. Douze graines ne suffisent pas à comparer deux profils : l'issue d'une partie est chaotique et l'écart entre deux profils sur 12 parties tient souvent du hasard.

| Mesure | Niveau 0 | Niveau 3 | Niveau 6 | Cible |
|---|---|---|---|---|
| Victoires de la Ligue sans intervenir (profil défaut) | 54 % | 42 % | 29 % | 40 % au niveau 0, 25 % au niveau 3 |
| Victoires en répondant aux décisions (profil actif) | 54 % | 58 % | 42 % | 60 % au niveau 3 |
| Profil agressif | 75 % | 58 % | 42 % | |
| Profil passif | 50 % | 50 % | 29 % | |
| Ligue anéantie | 0 % | 0 % | 0 % | 5 à 10 % au niveau 3 |
| Au moins une colonie perdue | 8 % | 13 % | 18 % | une partie sur trois |
| Unités perdues par partie (médiane) | 6 | 11 | 11 | |
| Raids contre la Ligue par partie | 1,2 | 2,9 | 3,4 | |
| Ultimatums par partie | 0,0 | 0,1 | 0,2 | |
| Vainqueurs | Ligue 58 %, Vaar 19 %, Guilde 13 %, Lumen 10 % | Ligue 52 %, Vaar 29 %, Guilde 10 %, Lumen 8 % | Ligue 35 %, Vaar 29 %, Guilde 20 %, Lumen 16 % | |
| Types de victoire | Porte 48 %, ascension 33 %, domination 19 % | Porte 52 %, domination 26 %, ascension 22 % | Porte 56 %, domination 27 %, ascension 17 % | porte 55 % au plus |
| Cycle de fin médian | 1 949 | 1 809 | 1 658 | |
| Invariants | aucun écart | aucun écart | aucun écart | |

Cibles atteintes : le niveau de campagne est maintenant un vrai levier de difficulté (54, 42 puis 29 % de victoires sans intervenir), répondre aux décisions rapporte davantage quand le niveau monte (58 % contre 42 % au niveau 3), et le Chœur Lumen retrouve des victoires.

Cibles non atteintes, et pourquoi :

- Ligue anéantie : toujours 0 %. Un rival ne peut attaquer la Ligue qu'en paix sans traité, avec une frontière commune et une nette supériorité ; les traités signés par défaut la protègent, et seule Vaar les refuse. Ce filet est un choix de jeu voulu (signer achète la sécurité). Le risque d'anéantissement est renvoyé à la crise de fin de partie, à remesurer alors.
- Colonie perdue : 13 % des parties au niveau 3 au lieu d'une sur trois. Le choix par défaut « défendre » repousse la plupart des raids, ce qui est le comportement attendu d'un jeu automatique ; la perte survient quand les gardes manquent ou arrivent trop tard.

Variantes écartées : rivaux à 90 ou 95 % des revenus de la Ligue au niveau 0 (la Ligue gagnait alors 58 à 67 % des parties sans intervenir) ; pente plus douce, +5 % de revenus et 25 cycles de moins par niveau (le palier visé au niveau 3 n'arrivait qu'au niveau 6).

Mesure d'ablation sur le profil actif (12 graines, donc indicative) : laisser le choix par défaut pour les épaves et les anomalies fait passer la Ligue de 2 à 5 victoires. Signaler une épave (+2 de relation avec tous) vaut mieux que la fouiller ; l'écart reste dans le bruit mais invite à revoir ces deux décisions au point 3.

### Point 3 : creux sans décision

Changement : un ordonnanceur pose une situation d'ambiance dès que 120 cycles se sont écoulés sans nouvelle décision et que rien n'attend sur la barre. Il choisit, parmi les situations possibles à cet instant, celle qui n'a pas été vue depuis le plus longtemps. Sept situations nouvelles : réfugiés, tempête ionique, grève au chantier, mercenaires, percée scientifique, comète, transfuge. Le marchand et le sabotage gardent leurs limites.

| Mesure, niveau 0, 48 parties | Départ | Avant ce point | Après | Cible |
|---|---|---|---|---|
| Plus long creux, médiane | 367 | 323 | 120 | 120 au plus |
| Plus long creux, 9e décile | | | 120 | 150 au plus |
| Plus long creux, maximum | 916 | 769 | 120 | |
| Parties où le creux dépasse 150 cycles | 46 sur 48 | | 0 sur 48 | |
| Décisions pour 1 000 cycles | 9,1 | 9,6 | 13,9 | 14 au plus |
| Type le plus fréquent | Marchand 26 % | | Marchand 18 % | 25 % au plus |
| Types de décision différents | 10 | 12 | 19 | |

À la vitesse bureau, 120 cycles font 20 minutes : la barre pose au moins une question toutes les 20 minutes, et une toutes les 12 minutes en moyenne.

| Type de décision | Total sur 48 parties | Part |
|---|---|---|
| Marchand itinérant | 221 | 18 % |
| Aide à un allié | 136 | 11 % |
| Gisement riche | 83 | 7 % |
| Sabotage de porte | 81 | 7 % |
| Réfugiés | 74 | 6 % |
| Transfuge | 70 | 6 % |
| Percée scientifique | 70 | 6 % |
| Mercenaires | 69 | 6 % |
| Tempête ionique | 61 | 5 % |
| Comète | 60 | 5 % |
| Site de colonie | 56 | 5 % |
| Paix | 47 | 4 % |
| Anomalie | 44 | 4 % |
| Traité | 44 | 4 % |
| Convoi menacé | 39 | 3 % |
| Raid pirate | 29 | 2 % |
| Épave | 21 | 2 % |
| Grève au chantier | 9 | 1 % |

Effet sur le reste, niveau 0 : victoires domination 18, porte 16, ascension 14 ; Ligue 19 victoires sur 48, Vaar 17, Guilde 12 ; constructeurs inactifs 42 % ; partie médiane de 1 899 cycles ; aucun écart d'invariant. La grève est rare parce qu'elle demande un chantier en cours au moment où l'ordonnanceur se déclenche.

### Idées retenues : mode discret, frise, vétérans

Le mode discret et la frise ne touchent pas à la simulation : `golden.json` est resté identique pour ces deux changements. La frise ajoute environ 2 Ko à la sauvegarde (21 jalons sur une partie de 1 939 cycles, 60 au plus).

Vétérans : une unité d'assaut ou un garde qui survit à trois engagements gagne 15 % de dégâts et 10 % de résistance, pour tous les empires ; seuls ceux de la Ligue portent un nom. Sur six parties, la Ligue forme 4,7 vétérans par partie en moyenne.

| Mesure, niveau 0, 48 parties | Avant les vétérans | Après |
|---|---|---|
| Types de victoire | Domination 18, porte 16, ascension 14 | Porte 22, ascension 16, domination 10 |
| Vainqueurs | Ligue 19, Vaar 17, Guilde 12 | Ligue 24, Guilde 12, Vaar 11, Lumen 1 |
| Cycle de fin médian | 1 899 | 1 921 |
| Plus long creux sans décision | 120 | 120 |
| Décisions pour 1 000 cycles | 13,9 | 14,1 |
| Constructeurs inactifs | 42 % | 43 % |
| Invariants | aucun écart | aucun écart |

Les trois voies de victoire restent dans leurs cibles (porte 46 %, ascension 33 %, domination 21 %). Le recul de la domination profite surtout aux défenseurs : les gardes vétérans tiennent mieux les colonies. L'écart est de l'ordre du bruit observé d'une batterie à l'autre sur 48 parties.

### Crise de fin de partie

À partir du cycle 900, dès qu'un empire a parcouru 70 % du chemin vers une victoire (au plus tard au cycle 1 500), une armada du Vide surgit à trois sauts au moins de sa capitale et marche sur ses colonies, la plus proche d'abord, la capitale en dernier. Ses croiseurs ont cinq fois la résistance d'un pillard et 2,2 fois ses dégâts, et peuvent mettre à sac une capitale. Huit croiseurs au niveau 0, 1,5 de plus par niveau jusqu'au niveau 4. La Ligue reçoit une décision (fortifier, mobiliser, attendre) ; un rival visé défend chaque colonie menacée. L'armada disparaît une fois détruite, ou se disperse après 450 cycles.

Mesures sur 96 parties par niveau, à comparer au tableau du point 2 :

| Mesure | Niveau 0 | Niveau 3 | Niveau 6 | Cible |
|---|---|---|---|---|
| Ligue anéantie | 0 % | 2 % | 5 % | 2 % au plus au niveau 0, 5 à 10 % au niveau 3 |
| Au moins une colonie perdue | 16 % | 33 % | 40 % | une partie sur trois au niveau 3 |
| Unités perdues par partie (médiane) | 14 | 33 | 50 | |
| Victoires de la Ligue : défaut, agressif, passif, actif | 58, 75, 63, 63 % | 54, 50, 46, 71 % | 42, 71, 46, 38 % | |
| Crise déclenchée | 95 parties sur 96 | 92 | 87 | |
| Cible de l'armada | Ligue 47, Guilde 23, Vaar 19, Lumen 6 | Vaar 37, Ligue 34, Guilde 16, Lumen 5 | Vaar 34, Ligue 30, Guilde 18, Lumen 5 | |
| Issue | détruite 95 | détruite 80, dispersée 10, en cours 2 | détruite 39, dispersée 43, en cours 5 | |
| Types de victoire | Ascension 44 %, porte 41 %, domination 16 % | Porte 41 %, ascension 30 %, domination 27 %, anéantissement 2 % | Domination 45 %, porte 25 %, ascension 25 %, anéantissement 5 % | |

La cible « une colonie perdue dans une partie sur trois au niveau 3 » est atteinte, et la Ligue peut désormais être anéantie. Le taux reste sous la fourchette visée au niveau 3 (2 % au lieu de 5 à 10 %) : c'est un choix, le réglage au-dessus étant punitif.

Variantes écartées :

| Variante | Ligue anéantie aux niveaux 0, 3, 6 | Raison du rejet |
|---|---|---|
| 5 croiseurs plus un par niveau, résistance x2,5 | 0, 0, 0 % | Armada détruite dans toutes les parties, sans effet |
| 8 croiseurs plus un par niveau, résistance x4 | 0, 1, 2 % | Trop peu de pertes au niveau 3 (23 % de parties avec une colonie perdue) |
| 12 croiseurs plus un par niveau, résistance x6 | 9, 26, 31 % | Punitif dès le niveau 0 |
| 8 croiseurs plus 1,5 par niveau sans plafond, résistance x4,5 | 0, 2, 16 % | Au niveau 6, 17 croiseurs rasent le meneur dans une partie sur trois |

À surveiller : au niveau 6, la domination passe à 45 % des victoires, parce que l'armada affaiblit le meneur et qu'un autre empire s'étend sur ses ruines. Les rivaux sont plus souvent anéantis que la Ligue (Guilde et Lumen, par les guerres de Vaar comme par l'armada).

## Bilan de l'étape 3

Batterie de référence, 12 graines x 4 profils, niveau 0, après tous les changements.

| Constat de départ | Mesure de départ | Mesure finale | Cible |
|---|---|---|---|
| Victoires uniformes | Porte 92 %, domination 6 %, ascension 2 % | Porte 40 %, ascension 33 %, domination 27 % | Porte 55 % au plus, domination 20 % au moins, ascension 15 % au moins |
| Aucun risque | Jamais anéantie, une colonie perdue dans 1 partie sur 10, niveau de campagne sans effet | Anéantie dans 0, 2 et 5 % des parties aux niveaux 0, 3 et 6 ; une colonie perdue dans 16, 33 et 40 % | Pression réelle, sans jeu punitif |
| Creux sans décision | Médiane 367 cycles, maximum 916 | 120 cycles dans toutes les parties | 150 au plus |
| Décisions | 10 types, 9,1 pour 1 000 cycles, marchand à 26 % | 20 types, 14,2 pour 1 000 cycles, aucun au-dessus de 18 % | Variété sans répétition |
| Constructeurs inactifs | 92 % | 44 % | 50 % au plus |
| Durée d'une partie | 55 min à x1 | 5 h 21 en vitesse bureau (1 928 cycles), 64 min à x1 | Une demi-journée |
| Sauvegarde | 183 Kio, 202 au plus | 187 Kio, 206 au plus | À réduire pour le portage |
| Temps par cycle | 1,1 ms | 1,3 ms | |
| Invariants | aucun écart | aucun écart | |

Vainqueurs au niveau 0 : Ligue 22 parties sur 48, Vaar 16, Guilde 9, Lumen 1. La Ligue gagne 5 parties sur 12 sans intervenir, 7 avec une doctrine agressive.

Ce qui reste en deçà des cibles ou mérite une suite :

- Anéantissement de la Ligue au niveau 3 : 2 % au lieu de 5 à 10 %.
- Le Chœur Lumen ne gagne presque jamais (1 partie sur 48) : sa personnalité défensive n'a pas de voie de victoire propre.
- Le profil qui répond aux décisions ne fait pas nettement mieux que le profil par défaut au niveau 0 ; l'écart apparaît au niveau 3 (71 % contre 54 %). Les choix par défaut sont souvent déjà les bons.
- La taille de la sauvegarde n'a pas baissé. C'est le premier chantier du portage, voir `docs/plan.md`.

## Réduction de l'état de jeu

Relevé du 28 novembre 2026, en vue du portage sur la barre avec le firmware VeryBUSY (tas JavaScript de 128 à 512 Kio). Outil : `npm run etat`, qui donne pour chaque partie de l'état sa taille dans la sauvegarde JSON et une estimation du tas (16 octets par objet ou tableau, 8 par case, 8 par nombre non entier, la longueur de chaque chaîne). L'estimation sert à comparer deux versions ; ce n'est pas une mesure sur l'appareil.

Graine 1000, cycle 1 500 :

| Étape | Sauvegarde JSON | Tas estimé |
|---|---|---|
| Départ | 191,7 Kio | 244,3 Kio |
| Historique des statistiques en colonnes d'entiers | 132,1 Kio | 206,7 Kio |
| Flux et remplissage des convois tenus pour la Ligue seule | 127,0 Kio | 202,8 Kio |
| Même état avec les limites de l'appareil | 86,6 Kio | 128,6 Kio |

Limites de l'appareil, posées par `setLimits` : 30 relevés d'historique au lieu de 200, 30 lignes de journal au lieu de 300, 10 lignes de journal des ordres au lieu de 80, 20 jalons au lieu de 60. La page garde ses valeurs, son affichage ne change pas. Aucune de ces étapes ne modifie l'issue d'une partie : les 48 parties de la batterie et `golden.json` sont restés identiques à chaque commit.

Ce qui reste, avec les limites de l'appareil :

| Partie de l'état | JSON | Tas estimé | Part |
|---|---|---|---|
| Unités (110 au cycle 1 500, dont 52 à la Ligue) | 32,3 Kio | 46,4 Kio | 36 % |
| Renseignement des quatre empires (38 systèmes chacun) | 23,5 Kio | 36,9 Kio | 29 % |
| Systèmes | 10,7 Kio | 13,5 Kio | 11 % |
| Reste des empires | 8,9 Kio | 10,7 Kio | 8 % |
| Historique, journal, statistiques, voies, jalons | 11 Kio environ | 21 Kio environ | 16 % |

L'état est déjà à 86 Kio au cycle 500 : il ne grossit presque plus ensuite, ce qui écarte le risque d'une fuite au fil d'une longue partie.

Ce qui reste est de l'état de jeu réel. Le réduire encore demande de changer des structures (renseignement en tableaux plats, observations embarquées par les unités, qui pèsent 12 Kio à elles seules) ou une règle (un seul renseignement partagé par les rivaux). Ces pistes ne valent d'être suivies qu'après une mesure dans le vrai moteur, pour deux raisons :

- Le tas de l'appareil contient aussi le programme. `sim.js` pèse 129 Kio de source, `bar_base.js` et `bar.js` 39 Kio ; une fois compilés par JerryScript, ils peuvent occuper autant que l'état, voire plus.
- Le moteur doit accepter le langage utilisé : 360 fonctions fléchées, la décomposition, `Object.fromEntries`, l'opérateur de puissance, `Set`, et `String.prototype.normalize`, appelé pour retirer les accents des textes de la barre et que les moteurs embarqués n'offrent pas toujours.

Cette mesure n'a pas été faite : construire JerryScript demande `cmake`, absent de cette machine, et rien n'a été installé sans accord.
