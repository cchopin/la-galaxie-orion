# Orion, centre d'opérations

Jeu 4X spatial automatique pour la BUSY Bar, avec un tableau de bord web de configuration.

## Organisation

- `sim.js` : simulation pure, sans interface. Aléa déterministe, état complet dans `G`.
- `ui.js` : pages du tableau de bord.
- `bar_base.js`, `bar.js` : rendu LED 72x16 et commandes de la barre.
- `legend.js`, `tut.js`, `loop.js` : légende, tutoriel, boucle principale.
- `shell.html` : structure et styles.
- `build.py` : assemble le tout dans `index.html`.
- `tests/` : tests unitaires de la simulation et états de référence.

## Commandes

```
npm run build
npm test
npm run lint
npm run format
```

## Tests

`tests/sim.test.js` couvre le déterminisme, la génération de galaxie, les invariants sur 1 200 cycles, les règles (effectif, améliorations, traités, décisions, sabotage, porte stellaire, victoire, capture, campagne) et la reprise après sauvegarde.

`tests/golden.json` contient l'état attendu après 700 cycles pour trois graines. Un changement volontaire des règles impose de le régénérer.

## Dette connue

Le lint signale encore des fonctions trop longues ou trop complexes, surtout dans `ui.js` (pages Doctrine, Logistique, Opérations, alertes) et dans `sim.js` (`bldTarget`, `aiExt`, `economy`).
