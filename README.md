# Orion, centre d'opérations

Jeu 4X spatial automatique pour la BUSY Bar, avec un tableau de bord web de configuration.

## Organisation

- `sim.js` : simulation pure, sans interface. Aléa déterministe, état complet dans `G`.
- `ui.js` : pages du tableau de bord.
- `bar_base.js`, `bar.js` : rendu LED 72x16 et commandes de la barre.
- `legend.js`, `tut.js`, `loop.js` : légende, tutoriel, boucle principale.
- `shell.html` : structure et styles.
- `build.py` : assemble le tout dans `index.html`.
- `tests/` : tests unitaires de la simulation, états de référence, batterie de simulation et parcours d'interface.
- `docs/` : mesures de référence et plan de travail.

## Commandes

```
npm run build
npm test
npm run lint
npm run format
npm run batterie
npm run parcours
```

`npm install` installe eslint, prettier et playwright. Le parcours utilise Google Chrome s'il est installé, sinon le Chromium de Playwright (`npx playwright install chromium`).

## Tests

`tests/sim.test.js` couvre le déterminisme, la génération de galaxie, les invariants sur 1 200 cycles, les règles (effectif, améliorations, traités, décisions, sabotage, porte stellaire, victoire, capture, campagne) et la reprise après sauvegarde.

`tests/golden.json` contient l'état attendu après 700 cycles pour trois graines. Un changement volontaire des règles impose de le régénérer.

`tests/batterie.js` joue 12 graines avec 4 profils de joueur et mesure l'issue des parties, les décisions, l'inactivité des unités, les blocages, la taille de la sauvegarde et le temps par cycle, en contrôlant les invariants. `tests/parcours.js` déroule l'interface dans un navigateur : tutoriel, tous les boutons, commandes de la barre, décisions, rechargement, quatre largeurs d'écran. Les résultats de référence sont dans `docs/mesures.md`.

## Dette connue

Le lint signale encore des fonctions trop longues ou trop complexes, surtout dans `ui.js` (pages Doctrine, Logistique, Opérations, alertes) et dans `sim.js` (`bldTarget`, `aiExt`, `economy`).
