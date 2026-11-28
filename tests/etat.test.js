// Poids de l'état : historique en colonnes, limites réglables, reprise d'une sauvegarde antérieure.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim, hash } = require('./load.js');
const { mesurer } = require('./etat.js');

const run = (seed, n, setup) => {
  const S = loadSim();
  S.newGame(seed);
  if (setup) setup(S);
  for (let i = 0; i < n; i++) S.tick();
  return S;
};

test('historique : des colonnes d’entiers, relues sous la forme attendue par le tableau de bord', () => {
  const S = run(7, 120),
    H = S.G.stat,
    n = S.ev('histLength()');
  assert.equal(n, 60, 'un relevé tous les deux cycles');
  for (const col in H) {
    assert.equal(H[col].length, n, 'colonne ' + col);
    assert.ok(H[col].every(Number.isInteger), 'colonne ' + col + ' en entiers');
  }
  const dernier = S.ev('histAt')(n - 1),
    p = S.G.emp[0];
  assert.equal(dernier.t, 120);
  assert.equal(dernier.units, S.units(p).length);
  assert.equal(dernier.cols, S.own(p).length);
  assert.equal(dernier.deliv.metal, Math.round(p.stats.deliv.metal));
  assert.equal(dernier.score[0], S.score(p));
  assert.ok(dernier.avail >= 0 && dernier.avail <= 1);
  assert.ok(Math.abs(dernier.pow - S.combatPow(p)) <= 0.05);
  assert.equal(S.ev('histAt')(n), undefined);
  assert.equal(S.ev('histAll()').length, n);
});

test('historique : un empire anéanti a un score nul dans les relevés', () => {
  const S = run(7, 10);
  S.G.emp[3].alive = false;
  S.G.tick = 11;
  S.ev('stats()');
  const dernier = S.ev('histAt')(S.ev('histLength()') - 1);
  assert.equal(dernier.score[3], null);
  assert.ok(dernier.score[0] > 0);
});

test('historique : 200 relevés au plus sur la page, moins si l’hôte le demande', () => {
  const page = run(7, 500);
  assert.equal(page.ev('histLength()'), 200);
  assert.equal(page.ev('histAt')(0).t, 102, 'les plus anciens relevés sont partis');
  const barre = run(7, 500, S => S.ev('setLimits')({ hist: 30 }));
  assert.equal(barre.ev('histLength()'), 30);
  assert.equal(hash(page.G), hash(barre.G), 'la longueur de l’historique ne change pas la partie');
});

test('historique : une sauvegarde antérieure, en liste d’objets, est convertie au chargement', () => {
  const S = run(7, 40);
  const ancien = JSON.parse(JSON.stringify(S.G));
  ancien.stat = S.ev('histAll()').map(r => ({ ...r, res: { metal: 1 } }));
  const migre = S.ev('migrateState')(ancien);
  assert.deepEqual(JSON.parse(JSON.stringify(migre.stat)), JSON.parse(JSON.stringify(S.G.stat)));
  assert.equal(S.ev('migrateState')(migre), migre, 'une sauvegarde déjà à jour n’est pas touchée');
  assert.equal(S.G.tick, 40, 'la partie en cours n’est pas remplacée');
});

test('journal : longueurs réglables par l’hôte, sans effet sur la partie', () => {
  const page = run(7, 600),
    barre = run(7, 600, S => S.ev('setLimits')({ log: 30, rep: 10, jalons: 5 }));
  assert.ok(page.G.log.length > 30 && page.G.log.length <= 300);
  assert.equal(barre.G.log.length, 30);
  assert.ok(barre.G.emp[0].rep.length <= 10);
  assert.ok(barre.G.jalons.length <= 5 && barre.G.jalons[0].s === 'DEPART');
  assert.equal(barre.G.logN, page.G.logN, 'le compteur de lignes ne dépend pas de la longueur gardée');
  assert.equal(hash(page.G), hash(barre.G));
});

test('journal : une sauvegarde antérieure perd ses marqueurs « déjà vu » et reçoit le compteur de lignes', () => {
  const S = run(7, 60),
    ancien = JSON.parse(JSON.stringify(S.G));
  delete ancien.logN;
  ancien.log.forEach(l => (l._s = 1));
  const migre = S.ev('migrateState')(ancien);
  assert.equal(migre.logN, migre.log.length);
  assert.ok(migre.log.every(l => !('_s' in l)));
});

test('poids de l’état : la sauvegarde reste sous 140 Kio après 1 500 cycles', () => {
  const S = run(1000, 1500),
    m = mesurer(S.G);
  assert.ok(m.json < 140 * 1024, 'sauvegarde de ' + Math.round(m.json / 1024) + ' Kio');
  assert.equal(m.json, JSON.stringify(S.G).length);
});
