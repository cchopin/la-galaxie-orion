// Chaque décision de DEC : fiche produite par mk, effet de chaque option de fx.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.js');

const fresh = (seed = 7) => {
  const S = loadSim();
  S.newGame(seed);
  return S;
};
/* pose une décision et applique l'option i ; renvoie la décision telle qu'elle était affichée */
const poser = (S, k, p, i) => {
  S.addDec(k, p);
  const d = S.G.dec[S.G.dec.length - 1];
  assert.equal(d.k, k);
  S.decide(d.id, i);
  assert.equal(S.G.dec.length, 0, 'la décision est retirée de la file');
  return d;
};
const libre = S => S.G.sys.filter(s => s.owner === null).map(s => s.id);
const parametres = S => {
  const ext = S.units(S.G.emp[0], 'ext')[0],
    L = libre(S);
  return {
    convoi: { u: ext.id, s: ext.loc, n: 2 },
    colonie: { a: L[0], b: L[1] },
    marchand: { r: 'metal', sens: 'vente' },
    sabotage: { o: 1 },
    aide: { o: 2, f: 1 },
    gisement: { s: L[0], r: 'metal', amt: 800 },
    traite: { o: 2 },
    paix: { o: 1 },
    anomalie: { s: L[0] },
    epave: { s: L[0] },
  };
};

test('chaque type de décision produit une fiche complète pour la barre', () => {
  const S = fresh(),
    P = parametres(S);
  assert.deepEqual(Object.keys(S.DEC).sort(), Object.keys(P).sort(), 'tous les types sont couverts');
  for (const k in P) {
    const d = { k, ...P[k], t: 0, ttl: 30 };
    const f = S.DEC[k].mk(d);
    assert.ok(f.title && f.sh && f.q, k + ' : titre, intitulé court et question');
    assert.ok(f.so.length >= 2 && f.so.length <= 3, k + ' : deux ou trois options');
    assert.ok(f.def >= 0 && f.def < f.so.length, k + ' : choix par défaut valide');
    assert.ok(f.ck.length >= 4, k + ' : au moins quatre fiches de contexte');
    for (const [lib, val] of f.ck) {
      assert.equal(typeof lib, 'string');
      assert.ok(!/undefined|NaN/.test(lib + val), k + ' : fiche lisible (' + lib + ' ' + val + ')');
    }
    for (const o of f.so) assert.ok(o.length <= 10, k + ' : option courte (' + o + ')');
  }
});

test('convoi : rappeler, escorter ou continuer', () => {
  for (const i of [0, 1, 2]) {
    const S = fresh(),
      p = S.G.emp[0],
      u = S.units(p, 'ext')[0],
      avant = JSON.stringify(u.m);
    poser(S, 'convoi', { u: u.id, s: u.loc, n: 2 }, i);
    const g = S.units(p, 'gar')[0];
    if (i === 0) assert.deepEqual({ ...u.m }, { k: 'retour', why: 'menace' });
    else if (i === 1) assert.deepEqual({ ...g.m }, { k: 'escorte', esc: u.id });
    else {
      assert.equal(JSON.stringify(u.m), avant);
      assert.equal(g.m, null);
    }
  }
});

test('convoi : sans effet si le convoi a disparu entre-temps', () => {
  const S = fresh(),
    u = S.units(S.G.emp[0], 'ext')[0];
  S.addDec('convoi', { u: u.id, s: u.loc, n: 1 });
  u.dead = 1;
  S.decide(S.G.dec[0].id, 1);
  assert.equal(S.units(S.G.emp[0], 'gar')[0].m, null);
});

test('colonie : le site choisi devient prioritaire', () => {
  for (const i of [0, 1]) {
    const S = fresh(),
      [a, b] = libre(S);
    poser(S, 'colonie', { a, b }, i);
    assert.equal(S.G.emp[0].colPick, i === 0 ? a : b);
  }
});

test('marchand : vente, achat, refus et stock insuffisant', () => {
  const cas = (sens, res, i) => {
    const S = fresh(),
      p = S.G.emp[0];
    Object.assign(p.res, res);
    poser(S, 'marchand', { r: 'metal', sens }, i);
    return { metal: p.res.metal, credits: p.res.credits };
  };
  assert.deepEqual(cas('vente', { metal: 300, credits: 10 }, 0), { metal: 100, credits: 140 });
  assert.deepEqual(cas('vente', { metal: 300, credits: 10 }, 1), { metal: 300, credits: 10 });
  assert.deepEqual(cas('vente', { metal: 150, credits: 10 }, 0), { metal: 150, credits: 10 });
  assert.deepEqual(cas('achat', { metal: 20, credits: 200 }, 0), { metal: 170, credits: 90 });
  assert.deepEqual(cas('achat', { metal: 20, credits: 200 }, 1), { metal: 20, credits: 200 });
  assert.deepEqual(cas('achat', { metal: 20, credits: 100 }, 0), { metal: 20, credits: 100 });
});

test('sabotage : laisser ne coûte rien, crédits insuffisants annule', () => {
  for (const [credits, i] of [
    [200, 1],
    [100, 0],
  ]) {
    const S = fresh(),
      [p, o] = S.G.emp;
    p.res.credits = credits;
    o.gate.ph = 3;
    S.setRel(p, o, 0);
    poser(S, 'sabotage', { o: 1 }, i);
    assert.equal(p.res.credits, credits);
    assert.equal(p.rel[1], 0);
    assert.equal(o.gate.ph, 3);
  }
});

test('sabotage : trois chances sur quatre de faire reculer la porte', () => {
  let recul = 0;
  const N = 200;
  for (let seed = 1; seed <= N; seed++) {
    const S = fresh(7);
    S.G.rng = seed * 7919;
    const [p, o] = S.G.emp;
    p.res.credits = 200;
    o.gate.ph = 3;
    o.gate.pts.metal = 50;
    poser(S, 'sabotage', { o: 1 }, 0);
    if (o.gate.ph === 2) {
      recul++;
      assert.equal(o.gate.pts.metal, 0, 'la phase en cours est perdue');
      assert.equal(S.sx(p).sab, 1);
    } else assert.equal(o.gate.pts.metal, 50);
  }
  assert.ok(recul / N > 0.65 && recul / N < 0.85, 'taux observé ' + recul / N);
});

test('aide : envoyer, refuser, ou refus forcé faute de ressources', () => {
  const cas = (res, i) => {
    const S = fresh(),
      p = S.G.emp[0],
      o = S.G.emp[2];
    Object.assign(p.res, res);
    S.setRel(p, o, 10);
    const metalAllie = o.res.metal;
    poser(S, 'aide', { o: 2, f: 1 }, i);
    return [p.res.metal, p.res.credits, o.res.metal - metalAllie, p.rel[2]];
  };
  assert.deepEqual(cas({ metal: 100, credits: 50 }, 0), [20, 10, 80, 22]);
  assert.deepEqual(cas({ metal: 100, credits: 50 }, 1), [100, 50, 0, 4]);
  assert.deepEqual(cas({ metal: 50, credits: 50 }, 0), [50, 50, 0, 4]);
});

test('gisement : prioriser pendant 80 cycles ou ignorer', () => {
  const S = fresh(),
    s = libre(S)[0];
  S.G.tick = 100;
  poser(S, 'gisement', { s, r: 'metal', amt: 800 }, 1);
  assert.equal(S.G.emp[0].focusSite, undefined);
  poser(S, 'gisement', { s, r: 'metal', amt: 800 }, 0);
  assert.deepEqual({ ...S.G.emp[0].focusSite }, { id: s, until: 180 });
});

test('traité : signer ou refuser', () => {
  const cas = i => {
    const S = fresh(),
      p = S.G.emp[0],
      o = S.G.emp[2];
    S.setRel(p, o, 30);
    poser(S, 'traite', { o: 2 }, i);
    return [p.status[2], o.status[0], p.rel[2]];
  };
  assert.deepEqual(cas(0), ['traite', 'traite', 40]);
  assert.deepEqual(cas(1), ['paix', 'paix', 22]);
});

test('traité et paix : sans effet si l’empire a été anéanti', () => {
  const S = fresh(),
    p = S.G.emp[0],
    o = S.G.emp[2];
  S.setRel(p, o, 30);
  o.alive = false;
  poser(S, 'traite', { o: 2 }, 0);
  poser(S, 'paix', { o: 2 }, 0);
  assert.equal(p.status[2], 'paix');
  assert.equal(p.rel[2], 30);
});

test('paix : accepter met fin à la guerre, continuer la prolonge', () => {
  const cas = i => {
    const S = fresh(),
      [p, o] = S.G.emp;
    p.status[1] = o.status[0] = 'guerre';
    S.setRel(p, o, -50);
    poser(S, 'paix', { o: 1 }, i);
    return [p.status[1], o.status[0], p.rel[1]];
  };
  assert.deepEqual(cas(0), ['paix', 'paix', -40]);
  assert.deepEqual(cas(1), ['guerre', 'guerre', -50]);
});

test('anomalie : étudier fait avancer la recherche en cours', () => {
  const S = fresh(),
    p = S.G.emp[0],
    s = libre(S)[0];
  p.cur = 'extr';
  poser(S, 'anomalie', { s }, 0);
  assert.equal(p.rp.extr, S.ev('tcost(0)') * 0.6);
});

test('anomalie : exploiter rapporte 80 cristaux ou libère deux pillards, ignorer ne fait rien', () => {
  let gains = 0,
    pieges = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = fresh(),
      p = S.G.emp[0],
      s = libre(S)[0];
    S.G.rng = seed * 104729;
    const cristaux = p.res.cristaux,
      unites = S.G.units.length;
    poser(S, 'anomalie', { s }, 1);
    if (p.res.cristaux === cristaux + 80) {
      gains++;
      assert.equal(S.G.units.length, unites);
    } else {
      pieges++;
      const pir = S.G.units.slice(unites);
      assert.equal(pir.length, 2);
      assert.ok(pir.every(u => u.t === 'pir' && u.emp === 4 && u.loc === s && u.home === s));
    }
  }
  assert.ok(gains > pieges && pieges > 5, gains + ' gains, ' + pieges + ' pièges');
  const S = fresh(),
    avant = JSON.stringify(S.G.emp[0].res);
  poser(S, 'anomalie', { s: libre(S)[0] }, 2);
  assert.equal(JSON.stringify(S.G.emp[0].res), avant);
});

test('épave : récupérer rapporte 60 à 140 crédits ou réveille un pillard', () => {
  let gains = 0,
    pieges = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = fresh(),
      p = S.G.emp[0],
      s = libre(S)[0];
    S.G.rng = seed * 104729;
    const credits = p.res.credits,
      unites = S.G.units.length;
    poser(S, 'epave', { s }, 0);
    const g = p.res.credits - credits;
    if (g) {
      gains++;
      assert.ok(g >= 60 && g <= 140, 'gain ' + g);
    } else {
      pieges++;
      assert.equal(S.G.units.length, unites + 1);
    }
  }
  assert.ok(gains > pieges && pieges > 3, gains + ' gains, ' + pieges + ' pièges');
});

test('épave : signaler améliore de 2 la relation avec chaque empire', () => {
  const S = fresh(),
    p = S.G.emp[0],
    avant = [1, 2, 3].map(i => p.rel[i]);
  poser(S, 'epave', { s: libre(S)[0] }, 1);
  assert.deepEqual(
    [1, 2, 3].map(i => p.rel[i]),
    avant.map(v => v + 2),
  );
});

test('décision : un gain ne laisse pas un stock au-dessus de son plafond', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.stockCap(p, 'credits');
  Object.assign(p.res, { metal: 300, credits: cap - 10 });
  poser(S, 'marchand', { r: 'metal', sens: 'vente' }, 0);
  assert.equal(p.res.credits, cap);
  assert.equal(p.res.metal, 100);
});

test('file de décisions : pas de doublon, paix et traité passent malgré la limite de trois', () => {
  const S = fresh();
  S.addDec('sabotage', { o: 1 });
  S.addDec('sabotage', { o: 1 });
  assert.equal(S.G.dec.length, 1);
  S.addDec('sabotage', { o: 2 });
  S.addDec('sabotage', { o: 3 });
  S.addDec('epave', { s: 3 });
  assert.equal(S.G.dec.length, 3);
  S.addDec('paix', { o: 1 });
  S.addDec('traite', { o: 2 });
  assert.equal(S.G.dec.length, 5);
});

test('expiration : le choix par défaut suit le tempérament', () => {
  const cas = temper => {
    const S = fresh(),
      p = S.G.emp[0],
      o = S.G.emp[2];
    p.dip.temper = temper;
    S.setRel(p, o, 30);
    S.addDec('traite', { o: 2 });
    for (let i = 0; i < 30; i++) S.ev('expireDecisions()');
    assert.equal(S.G.dec.length, 0);
    assert.equal(S.sx(p).decAuto, 1);
    return p.status[2];
  };
  assert.equal(cas('prudente'), 'traite');
  assert.equal(cas('audacieuse'), 'paix');
});
