# Orion, centre d'opérations

Un jeu 4X spatial qui se joue presque tout seul, pensé pour la [BUSY Bar](https://docs.busy.app) de Flipper Devices : une barre de 72 x 16 LED posée sur le bureau, une molette et deux boutons. La Ligue d'Orion explore, colonise, commerce et se bat selon une doctrine réglée à l'avance ; la barre montre la partie et pose de temps en temps une question. Une partie dure une demi-journée.

![Tableau de bord et barre simulée](docs/images/tableau-de-bord.png)

Pour l'instant tout tourne dans une page web, où la barre est simulée pixel pour pixel. Le portage sur l'appareil est en préparation.

## Jouer

En ligne : **https://cchopin.github.io/la-galaxie-orion/**

Ou ouvrir `index.html` dans un navigateur après avoir récupéré le dépôt. C'est un fichier unique, sans installation ni connexion réseau ; la partie est enregistrée dans le navigateur et continue pendant les absences.

- Flèches gauche et droite : la molette. Entrée : le clic. Espace : Start/Pause. Échap : Back.
- Un tutoriel en 14 étapes s'ouvre à la première visite.
- La vitesse « bureau » avance d'un cycle toutes les 10 secondes ; le mode discret n'allume la barre que pour les alertes importantes et les décisions.

## La barre

Cinq vues tournent en boucle, et la molette permet de s'y promener.

| Carte de la galaxie connue | Zoom sur un système |
|---|---|
| ![Vue Carte](docs/images/barre-carte.png) | ![Vue Système](docs/images/barre-systeme.png) |
| **Troupes par type et par état** | **Ressources** |
| ![Vue Troupes](docs/images/barre-troupes.png) | ![Vue Ressources](docs/images/barre-ressources.png) |
| **Une décision à prendre** | **Une alerte importante** |
| ![Décision](docs/images/barre-decision.png) | ![Alerte](docs/images/barre-alerte.png) |

Les décisions se prennent sur la barre, jamais sur la page : chacune affiche d'abord ses fiches de contexte, puis la question. Sans réponse, un choix par défaut s'applique. Vingt et une situations existent, du convoi menacé à l'armada de fin de partie.

## Le tableau de bord

La page règle le comportement automatique des unités et montre ce qui se passe : synthèse et alertes, opérations, économie, renseignement, doctrine, statistiques, diplomatie, aide et journal.

| Doctrine | Statistiques et frise de la partie |
|---|---|
| ![Doctrine](docs/images/doctrine.png) | ![Statistiques](docs/images/statistiques.png) |

Elle reste utilisable sur un écran de téléphone.

<img src="docs/images/mobile.png" alt="La page à 390 pixels de large" width="260">

## Le jeu en bref

- Quatre empires et des pirates dans une galaxie de 38 systèmes, différente à chaque graine et rejouable à l'identique.
- Cinq types d'unités, chacun avec sa doctrine : explorateurs, extracteurs, gardes, assaut, constructeurs. Les unités qui survivent à trois engagements deviennent des vétérans nommés.
- L'information vieillit : hors de son réseau, la Ligue ne sait d'un système que ce que le dernier rapport en disait.
- Trois victoires possibles : domination, ascension scientifique, porte stellaire.
- Une campagne : chaque victoire rend la galaxie suivante plus disputée.

## Organisation

- `sim.js` : simulation pure, sans interface. Aléa déterministe, état complet dans `G`, un appel à `tick` par cycle. Les valeurs d'équilibrage sont des constantes nommées en tête de fichier.
- `ui.js` : pages du tableau de bord, construites en HTML avec quelques assistants (`table`, `tr`, `mini`, `segments`, `stepper`, `card`, `meter`).
- `bar_base.js`, `bar.js` : primitives pixel, polices, vues de la barre, écran de décision, alertes, écran de fin, commandes.
- `legend.js`, `tut.js`, `loop.js` : légende contextuelle, tutoriel, boucle principale.
- `shell.html` : structure et styles.
- `build.py` : assemble le tout dans `index.html`, un seul fichier autonome.
- `tests/` : tests, états de référence, batterie de simulation et parcours d'interface.
- `docs/` : mesures de référence (`mesures.md`) et plan de travail (`plan.md`).

## Commandes

```
npm install          # eslint, prettier, playwright
npm run build        # assemble index.html
npm test             # 147 tests, environ 40 s
npm run lint         # 0 avertissement attendu
npm run format
npm run batterie     # 48 parties simulées, environ 15 s
npm run parcours     # parcours de l'interface dans un navigateur, environ 45 s
npm run rendu        # compare le rendu à sa référence
npm run etat         # poids de l'état de jeu par partie (ajouter -- --appareil pour les limites de la barre)
npm run captures     # reprend les captures d'écran de ce README dans docs/images/
node tests/golden.js --ecrire   # régénère golden.json après un changement de règle
node tests/rendu.js --ecrire    # régénère la référence de rendu après un changement d'affichage
node tests/batterie.js --niveau 3 --graines 24   # autre niveau de campagne, davantage de graines
```

`ORION_REGLAGES='{"PART_DOMINATION":0.6}' npm run batterie` essaie d'autres valeurs d'équilibrage sans modifier `sim.js`.

Avant chaque commit : `npm run format`, `npm run lint`, `npm test` et `npm run build` doivent passer. Le parcours utilise Google Chrome s'il est installé, sinon le Chromium de Playwright (`npx playwright install chromium`).

## Règles de non-régression

- Un refactoring ne change pas le comportement : `tests/golden.json` (état après 700 cycles pour trois graines) et `tests/golden-rendu.json` (empreintes du HTML des pages et des tampons de la barre) restent identiques.
- Un changement de règle de jeu se fait dans un commit séparé, qui régénère `golden.json` et l'explique.
- Un changement voulu de l'affichage régénère la référence de rendu avec `node tests/rendu.js --ecrire`, dans le commit qui fait ce changement.
- La barre ne tire jamais dans l'aléa de la simulation : elle a son propre générateur (`barRnd`). Une partie donne le même résultat, affichée ou non.

## Tests

| Fichier | Contenu |
|---|---|
| `tests/sim.test.js` | Déterminisme, génération de galaxie, invariants sur 1 200 cycles, effectif, traités, porte stellaire, capture, sauvegarde |
| `tests/decisions.test.js` | Les dix décisions de `DEC` : fiche affichée et effet de chaque option, file d'attente, expiration |
| `tests/regles.test.js` | Objectifs, extraction et régénération des gisements, améliorations, exploration et rapports, pirates, sièges, campagne, victoires |
| `tests/interface.test.js` | Interface chargée dans Node avec un faux document : tampon 72x16 de chaque vue, décisions, alertes, tutoriel, pages sans « undefined » ni « NaN », rattrapage après absence, référence de rendu |
| `tests/module.test.js` | `sim.js` importé comme module ES rejoue les états de référence |
| `tests/etat.test.js` | Historique en colonnes, limites de mémoire réglables, reprise d'une sauvegarde antérieure, poids de l'état |
| `tests/batterie.js` | 12 graines x 4 profils de joueur : issue des parties, décisions, inactivité, blocages, taille de la sauvegarde, temps par cycle, invariants |
| `tests/parcours.js` | Navigateur réel : tutoriel, tous les boutons, commandes de la barre, décisions, rechargement, absence, écrans de fin, quatre largeurs |

`tests/load.js` charge la simulation seule (`loadSim`) ou toute l'interface (`loadUI`). Sa fonction `ev` évalue une expression dans la portée du jeu, ce qui donne accès aux fonctions internes sans les exporter.

## Modules ES

`sim.js` est un module ES : il se termine par un bloc d'export (simulation, tables, `getGame`, `setGame`) et peut être importé tel quel, par les tests comme par un futur portage sur la barre. `build.py` et `tests/load.js` retirent ce bloc pour le charger comme un script classique.

Les autres fichiers restent des scripts concaténés, pour deux raisons :

- La sortie doit rester un seul fichier HTML ouvrable directement. Une page ouverte en `file://` ne peut pas importer de modules voisins et un module écrit dans la page ne peut pas en importer un autre : la concaténation reste donc nécessaire dans tous les cas.
- `ui.js`, `bar.js`, `legend.js` et `tut.js` partagent une trentaine de variables modifiables (page et vue courantes, vitesse, sélection, alerte en cours, partie `G` elle-même). Un module ne peut pas réaffecter une variable importée : les convertir demande de regrouper d'abord cet état dans des objets, ce qui est un chantier à part, à mener avec le portage.

## Portage sur la BUSY Bar

À préparer, pas encore commencé. Les contraintes vérifiées dans la documentation officielle et leurs conséquences sont dans `docs/plan.md`, ainsi que la voie ouverte par le firmware alternatif VeryBUSY, dont l'API JavaScript affiche une image complète de 72x16 pixels : `framePixels()` dans `bar.js` livre déjà l'image de la barre à ce format. La cible est le firmware VeryBUSY. L'état de jeu pèse 127 Kio en JSON sur la page et 87 Kio avec les limites prévues pour la barre (`setLimits`), pour un tas de 128 à 512 Kio qui doit aussi contenir le programme. Prochaine étape : une mesure dans le moteur JerryScript.

## Licence

MIT, voir le fichier `LICENSE`.
