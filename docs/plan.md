# Plan de travail pour les étapes 2 et 3

Plan établi le 28 novembre 2026 à partir de `docs/mesures.md`. L'étape 2 ne change aucune règle de jeu et peut avancer sans validation. L'étape 3 attend une validation, lot par lot.

## Étape 2 : qualité du code

État au 28 novembre 2026 : terminée. Lint à 0 avertissement, 88 tests, `golden.json` et batterie identiques. Le bilan chiffré est à la fin de `docs/mesures.md`. Restent deux défauts en attente d'une décision : le libellé de l'alerte « stock au plafond » et la police chargée depuis Google Fonts. Le texte ci-dessous est le plan d'origine.

Règle commune : `tests/golden.json` reste identique, la batterie donne les mêmes 48 résultats et le parcours reste sans anomalie après chaque commit. Objectif final : 0 avertissement de lint au lieu de 46.

| Lot | Contenu | Commits prévus | Avertissements levés |
|---|---|---|---|
| A. Filet de tests | Chaque décision de `DEC` et chaque option, objectifs, extraction et régénération des gisements, améliorations, exploration et remontée des rapports, pirates, rattrapage après absence, campagne. Rendu de la barre : chaque vue, chaque décision, alerte et écran de fin produisent un tampon de 72x16 sans exception, avec un faux `document` | 4 | 0 |
| B. Barre indépendante de l'aléa | `pickZoom` utilise un générateur propre à la barre au lieu de `pick` et `rnd`. Test : une partie affichée et une partie non affichée donnent le même état | 1 | 0 |
| C. `sim.js` | Bloc de constantes d'équilibrage en tête de fichier, noms explicites, découpage de `bldTarget`, `aiExt`, `economy`, `aiBld`, `situations`, `production`, `upload`, `exploreAt`, `kill` et des autres fonctions signalées | 8 | 19 |
| D. `bar.js` et `legend.js` | Découpage de `barFrame`, `vMap`, `vSys`, `vDec`, `siteIco`, `vAlert`, `mapLegendFull` | 5 | 13 |
| E. `ui.js` | Assistants `table`, `tuiles`, `jauge`, `segments`, puis découpage de `pgDoct`, `alerts`, `pgLogi`, `pgOps`, `mapSVG`, `excHTML`, `pgIntel`, `kpiData` et du gestionnaire de clics | 9 | 14 |
| F. Modules ES et construction | Voir ci-dessous | 2 | 0 |

Total : une trentaine de petits commits.

### Modules ES

Un fichier HTML ouvert en `file://` ne peut pas importer de modules voisins, et un module en ligne ne peut pas en importer un autre. La sortie en un seul fichier impose donc de garder la concaténation. Proposition : écrire les sources en modules ES (`export` et `import` explicites), et faire retirer ces lignes par `build.py` au moment de l'assemblage. Les tests importent alors les modules directement, sans `vm`, et le portage sur la barre, dont la chaîne d'outils compile du TypeScript, part d'un `sim.js` déjà modulaire. Si un obstacle apparaît (variables partagées entre `ui.js` et `bar.js`, nombreuses), seul `sim.js` passe en module et la raison est documentée dans le README.

### Défauts relevés à la lecture

Ils ne sont pas des refactorings. Chacun fera l'objet d'un commit séparé, sans effet sur `golden.json` sauf mention contraire.

| Défaut | Correction proposée |
|---|---|
| `build.py` écrit `/tmp/main2.js`, hors du dépôt, reste d'un ancien outil de test | Supprimer cette écriture, le lot A la remplace |
| Alerte « stock au plafond » : le bouton annonce des extracteurs et des gardes, mais ajoute un garde et un assaut | Aligner le libellé sur l'effet, ou l'inverse (à trancher) |
| Écran de fin de la barre : « PORTE STEL C1008 », le type de victoire est tronqué à 10 caractères | Texte défilant ou libellés courts dédiés (PORTE, DOMINATION, ASCENSION) |
| `buyUp` : une ligne calcule `u.max` puis la suivante l'écrase | Supprimer la ligne morte |
| La légende reste masquée après le tutoriel | La rouvrir à la fermeture si elle était ouverte |
| `shell.html` charge IBM Plex depuis Google Fonts : le fichier n'est pas autonome hors ligne | Garder le repli sur la police système et retirer le lien, ou embarquer la police (plus lourd) |
| Rattrapage après absence : toujours rejoué au rythme x1, quel que soit le réglage | À traiter avec la vitesse « bureau » (étape 3, point 5) |

## Étape 3 : améliorations de jeu

État au 28 novembre 2026 : terminée. Les cinq points et les quatre idées sont livrés, chacun dans son commit de règle, avec ses mesures et ses variantes écartées dans `docs/mesures.md` (section « Bilan de l'étape 3 »). Écarts assumés : la Ligue est anéantie dans 2 % des parties au niveau 3 au lieu de 5 à 10 %, et le Chœur Lumen ne gagne presque jamais. Le texte ci-dessous est le plan d'origine.

Chaque point est un commit de règle distinct, qui régénère `golden.json`, explique le changement et reporte la nouvelle mesure dans `docs/mesures.md`. La batterie sera étendue pour tourner aux niveaux de campagne 0, 3 et 6.

| Point | Mesure actuelle | Cible | Leviers proposés |
|---|---|---|---|
| 1. Variété des victoires | Porte 92 %, domination 6 %, ascension 2 % | Porte 55 % au plus, domination 20 % au moins, ascension 15 % au moins | Porte : coût des phases relevé d'environ un tiers et dernière phase conditionnée à 6 colonies. Ascension : les 36 niveaux coûtent 12 080 cristaux pour un débit de 3 par cycle environ, soit 4 000 cycles ; laboratoire (point 4) et débit de recherche lié à la population pour la ramener vers 1 800 cycles. Domination : seuil de 60 % à 50 % des systèmes (19 au lieu de 23), rivaux plus enclins à la guerre quand ils dominent |
| 2. Risque | Ligue anéantie 0 %, victoires 33 % sans intervenir et 75 % en répondant | Niveau 0 : anéantissement 2 % au plus, victoires 40 % sans intervenir. Niveau 3 : anéantissement 5 à 10 %, victoires 25 % sans intervenir et 60 % en répondant. Au moins une colonie perdue dans une partie sur trois | `G.lvl` pilote la taille et la fréquence des raids pirates, le seuil de déclaration de guerre des rivaux et leur bonus d'effectif. Une alerte et une décision précèdent toujours une menace grave, pour que la perte ne soit jamais une surprise |
| 3. Creux sans décision | Médiane 367 cycles, 46 parties sur 48 au-dessus de 150 | Médiane 120 au plus, 9e décile 150 au plus, 14 décisions pour 1 000 cycles au plus, aucun type au-dessus de 25 % du total | Un ordonnanceur déclenche une situation après 100 cycles de calme, en tirant le type le moins récent. Huit situations nouvelles, chacune avec ses fiches de contexte : réfugiés, tempête ionique, grève d'un chantier, mercenaires, choix d'une percée scientifique, tribut exigé par un rival, comète riche, transfuge. Marchand et sabotage gardent leurs limites |
| 4. Constructeurs | Inactifs 92 % du temps | 50 % au plus, sans dégrader la production d'unités | Trois niveaux de colonie (avant-poste, colonie, métropole) et trois bâtiments : entrepôt (plafond de stock), habitat (population maximale), laboratoire (recherche). Coûts surtout en métal |
| 5. Durée | 55 min à x1 en médiane | Une demi-journée de bureau | Vitesse « bureau » à 10 secondes par cycle, proposée par défaut : 4 h 30 en médiane pour 1 636 cycles. Ordre des vitesses : pause, bureau, x1, x5, x20. Le rattrapage après absence suit la vitesse choisie |

Ordre conseillé : 5 (indépendant et rapide), 4, 1 (qui dépend du laboratoire), 2, 3. Les points 1 et 2 demanderont plusieurs passes de réglage contre la batterie ; il faut prévoir de l'ordre de 3 à 5 commits de règles par point.

Contraintes reprises pour chaque nouveauté : décision sur la barre uniquement avec fiches de contexte, entrée dans Aide, dans la légende de la barre et dans le tutoriel si la lecture d'un écran change, indicateur dans Statistiques, page utilisable à 390 px (contrôlé par le parcours).

### Idées du point 6, à valider avant tout code

| Idée | Argument | Coût | Avis |
|---|---|---|---|
| Crise de fin de partie | Répond aux points 1 et 2 à la fois : vers le cycle 1 200, une menace commune (essaim, le blason existe déjà dans `EMB`) attaque le meneur et rebat le classement. Donne un récit à la fin de partie | Élevé : nouvel acteur, équilibrage, 3 décisions, écrans | Oui, après les points 1 à 4, sinon elle masque leurs défauts |
| Unités vétéranes nommées | Crée de l'attachement et des notifications personnelles (« Le garde Ilya tient Rorix »), ce qui convient à un jeu qu'on regarde | Moyen : nom et grade par unité, bonus léger, alourdit la sauvegarde | Oui, limité aux unités ayant survécu à 3 engagements |
| Mode discret | Indispensable pour un objet de bureau : la barre reste sombre ou sur une vue fixe et ne s'anime que pour les alertes importantes et les décisions | Faible : un réglage et un filtre dans `barFrame` | Oui, en premier |
| Frise chronologique de fin | Donne une conclusion à la partie et un usage au journal. Sur la barre : défilement des dates clés | Moyen : jalons à enregistrer pendant la partie | Oui, les jalons serviront aussi à Statistiques |

## Portage sur la BUSY Bar

Points vérifiés dans la documentation officielle le 28 novembre 2026 ([guide des applications JS](https://docs.busy.app/bar/dev/js-apps), [référence](https://developer.busy.app/javascript-applications.html), [schéma du manifeste](https://developer.busy.app/javascript-applications-manifest-schema.html)).

| Point annoncé | Vérification |
|---|---|
| Applications JavaScript depuis le firmware 1.3.1 | Confirmé : le guide demande le firmware 1.3.1 ou plus récent. Moteur JerryScript, gabarit en TypeScript |
| Tas de 128 Kio par défaut, 512 Kio au plus | Confirmé : champ `heap_size_kib` du manifeste, de 1 à 512 |
| Une seule application à la fois | Confirmé |
| Dessin par éléments | Confirmé : texte, images, animations, comptes à rebours, rectangles et bitmaps, envoyés par requête à `/api/display/draw`. Aucun tampon de pixels documenté. Les requêtes sont traitées une par une et le guide conseille de ne redessiner que si l'affichage change |
| Appui long sur Back pour quitter | Confirmé : géré hors de l'application. L'appui court sur Back reste disponible |

Non précisé par la documentation : niveau du langage accepté par le moteur, nombre maximal d'éléments, cadence de rafraîchissement, taille du stockage, comportement exact en cas de mémoire pleine.

Conséquences à préparer dès maintenant :

- La sauvegarde pèse 183 Kio en JSON, plus que le tas par défaut. L'historique `G.stat` en représente 40 % et le journal 15 % : les sortir de l'état de jeu ou les échantillonner est le premier gain, à viser dès l'étape 2 sous forme de mesure et à l'étape 3 pour la réduction.
- `localStorage.setItem` réécrit tout ce que l'application a enregistré, en mémoire flash : sauvegarder rarement et petit.
- Le rendu actuel recalcule 1 152 pixels à chaque image. Sur l'appareil, il faudra soit un élément bitmap plein écran rafraîchi lentement, soit des vues recomposées en éléments. Séparer dans `bar.js` le contenu d'une vue de son tracé prépare les deux voies.
- Entrées : molette (`encoder`), clic (`ok`), `start`, `back`, ce qui correspond aux quatre commandes déjà simulées.
- `sim.js` reste sans DOM ; la batterie mesure déjà la taille de l'état et le temps par cycle.

### Firmware VeryBUSY : une voie de portage plus directe

Dépôt lu le 28 novembre 2026 : [VeryBUSY](https://code.mccullough.dev/christian/VeryBUSY), version r17, firmware alternatif bâti sur le firmware officiel 1.4.1 (« tout ce qui existe d'origine fonctionne encore »). Licence GPLv2 ou ultérieure pour le code du firmware ; une application qui se contente d'appeler son API n'en hérite pas.

Ce qu'il apporte au portage, relevé dans le README, la documentation et l'exemple `app.busy.hello` :

| Besoin d'Orion | Firmware officiel | VeryBUSY |
|---|---|---|
| Afficher la barre 72x16 | Éléments (texte, rectangles, bitmaps) envoyés par requête, une à la fois | `busy.display.drawPixels("front", pixels, 72, 16)` : une image complète, un entier 0xRRGGBB par pixel |
| Commandes | `listen("input", …)` : `encoder`, `ok`, `start`, `back` | `busy.input.onButton(event)` : touches `up` et `down` pour la molette, appui court ou long |
| Écran arrière | Non utilisé | `busy.display.setText("back", …)`, environ 19 caractères par ligne : place pour le cycle, le classement, la décision en attente |
| Voyants | Non utilisés | `busy.lights.setColor` : alerte ou guerre |
| Boucle | `setInterval` | `setInterval`, arrêté automatiquement par Back ; l'exemple anime à 60 ms par image |
| Mise au point | Paquet à installer | Console JavaScript dans l'interface web, éditeur de fichiers sur l'appareil, journal en direct, rapport de plantage |
| Autres voies | JavaScript seulement | Applications natives `.fap` en C et MicroPython, avec le même lanceur |

Conséquences :

- Le rendu de `bar.js` se porte tel quel. Le tampon de la barre est déjà une image 72x16 ; `framePixels()` la livre au format de `drawPixels`, dans un tableau alloué une seule fois. Le chantier « recomposer chaque vue en éléments » disparaît.
- Les quatre commandes simulées (`wheelB`, `clickB`, `startB`, `backB`) se branchent directement sur `onButton`.
- La contrainte de mémoire reste entière et devient le vrai sujet : le tas JavaScript va de 128 à 512 Kio (`heap_size_kib`), et l'exemple prévient qu'allouer un tableau par image sur un petit tas fait planter le firmware. L'état de jeu pèse 183 Kio en JSON ; il faut le réduire (historique `G.stat`, journal, renseignement) avant tout essai sur l'appareil, et traquer les allocations par image dans `bar.js` (tableaux de couleurs créés à chaque appel de `px`).
- La simulation ne tient peut-être pas dans 512 Kio avec le moteur JerryScript. Si c'est le cas, VeryBUSY offre un repli que le firmware officiel n'a pas : une application native `.fap`, comme son Tower Defense ou son Doom, au prix d'une réécriture en C.

Points à vérifier avant de s'y fier :

- Stockage persistant : le README dit que les scripts n'accèdent qu'à `busy.display`, `busy.input`, `busy.lights` et `busy.device`. La présence de `localStorage`, nécessaire à la sauvegarde, reste à confirmer sur l'appareil.
- Niveau du langage accepté par JerryScript 3.0 : l'exemple est écrit en ES5 (`var`, fonctions classiques). `sim.js` et `bar.js` utilisent des fonctions fléchées, la décomposition et `const` ; une transpilation sera sans doute nécessaire.
- Cadence réelle de `drawPixels` et coût du rendu d'une image en JavaScript sur le microcontrôleur.
- Dépendance : le jeu ne tournerait que sur une barre flashée avec VeryBUSY. À décider : viser ce firmware seul, ou garder aussi un rendu par éléments pour le firmware officiel.

Ordre conseillé pour le portage, quand il sera lancé : mesurer d'abord la mémoire d'une partie dans JerryScript sur ordinateur, réduire l'état en conséquence, puis porter le rendu par `drawPixels` et les commandes, et enfin la sauvegarde.

### État d'avancement du portage

Au 28 novembre 2026. Cible retenue : le firmware VeryBUSY seul, pas de rendu par éléments pour le firmware officiel.

Fait :

- Image de la barre au format de `drawPixels` (`framePixels`), dans un tableau alloué une seule fois.
- La barre n'écrit plus dans l'état de jeu et n'utilise plus son aléa : elle peut être remplacée par un autre afficheur sans toucher à la simulation.
- État de jeu réduit de 192 à 87 Kio en JSON avec les limites de l'appareil (`setLimits`), sans changer l'issue d'une partie. Détail dans `docs/mesures.md`.
- `sim.js` est un module ES qui s'importe sans la page.

À faire, dans l'ordre :

1. Mesurer dans JerryScript sur ordinateur : le programme se charge-t-il, que pèsent le code compilé et une partie de 1 500 cycles, combien de temps prend un cycle. Demande `cmake` pour construire le moteur, ou la console JavaScript d'une barre sous VeryBUSY.
2. Selon le résultat : transpiler vers ES5 si le moteur refuse une partie du langage, remplacer `normalize` par une table d'accents, et alléger l'état restant (renseignement, observations embarquées) si le tas ne suffit pas.
3. Écrire l'application : `scripts/main.js` qui importe la simulation et les vues, branche `busy.input.onButton` sur les quatre commandes, appelle `drawPixels` à chaque image et un cycle toutes les 10 secondes ; manifeste avec `heap_size_kib`.
4. Sauvegarde : vérifier que `localStorage` existe sous VeryBUSY ; écrire rarement, l'état entier étant réécrit à chaque fois.
5. Écran arrière et voyants : cycle, classement, décision en attente, alerte.
