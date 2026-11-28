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
    raid: { s: S.G.emp[0].cap, n: 3, lair: L[1] },
    ultimatum: { o: 1 },
    refugies: { o: 2 },
    tempete: { s: ext.loc },
    greve: { s: S.G.emp[0].cap },
    mercenaires: {},
    percee: { a: 'prop', b: 'arme' },
    comete: {},
    transfuge: { o: 2 },
    armada: { o: 0, n: 8, s: L[0] },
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

test('raid : défendre rappelle tous les gardes sur la colonie visée', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cible = S.G.adj[p.cap][0];
  Object.assign(S.G.sys[cible], { owner: 0, pop: 1, def: 1 });
  S.spawn(p, 'gar', p.cap);
  S.G.tick = 300;
  poser(S, 'raid', { s: cible, n: 3, lair: 5 }, 0);
  const gardes = S.units(p, 'gar');
  assert.equal(gardes.length, 2);
  for (const g of gardes) {
    assert.deepEqual({ ...g.m }, { k: 'defense', to: cible, until: 380 });
    assert.equal(g.path[g.path.length - 1], cible);
  }
  S.ev('aiGar')(gardes[0], p, 0, 2);
  assert.equal(gardes[0].m.k, 'defense', 'le garde ne repart pas en patrouille pendant l’alerte');
  S.G.tick = 381;
  S.ev('aiGar')(gardes[0], p, 0, 2);
  assert.notEqual(gardes[0].m && gardes[0].m.k, 'defense', 'fin de l’alerte');
});

test('raid : payer renvoie la bande à son repaire, sans crédits le raid continue', () => {
  const cas = credits => {
    const S = fresh(),
      p = S.G.emp[0],
      repaire = S.G.sys.find(s => s.repaire);
    p.res.credits = credits;
    const bande = [0, 1, 2].map(() => {
      const u = S.spawn(S.G.emp[4], 'pir', repaire.id);
      Object.assign(u, { home: repaire.id, raid: p.cap });
      return u;
    });
    poser(S, 'raid', { s: p.cap, n: 3, lair: repaire.id }, 1);
    return [p.res.credits, bande.filter(u => u.raid === p.cap).length];
  };
  assert.deepEqual(cas(100), [40, 0]);
  assert.deepEqual(cas(30), [30, 3]);
});

test('ultimatum : payer achète une trêve, refuser ou ne pas pouvoir payer déclenche la guerre', () => {
  const cas = (credits, i) => {
    const S = fresh(),
      [p, o] = S.G.emp;
    p.res.credits = credits;
    S.setRel(p, o, 0);
    S.G.tick = 50;
    const avant = o.res.credits;
    poser(S, 'ultimatum', { o: 1 }, i);
    return [p.status[1], p.res.credits, o.res.credits - avant, o.tcd.treve0, p.rel[1]];
  };
  assert.deepEqual(cas(100, 0), ['paix', 40, 60, 250, 5]);
  assert.deepEqual(cas(100, 1), ['guerre', 100, -40, 250, -30]);
  assert.deepEqual(cas(20, 0), ['guerre', 20, -40, 250, -30]);
});

test('ultimatum : un rival pose la question au lieu d’attaquer la Ligue, et respecte la trêve', () => {
  const S = fresh(),
    [p, o] = S.G.emp;
  const considerWar = S.ev('considerWar');
  /* une colonie du rival au contact de la capitale de la Ligue : frontière commune */
  Object.assign(S.G.sys[S.G.adj[p.cap][0]], { owner: 1, pop: 1, def: 1 });
  for (let i = 0; i < 12; i++) S.spawn(o, 'ass', o.cap);
  o.res.credits = 200;
  considerWar(o, [p]);
  assert.equal(p.status[1], 'paix');
  assert.equal(S.G.dec.map(d => d.k).join(), 'ultimatum');
  considerWar(o, [p]);
  assert.equal(S.G.dec.length, 1, 'un seul ultimatum à la fois');
  S.decide(S.G.dec[0].id, 0);
  considerWar(o, [p]);
  assert.equal(S.G.dec.length, 0, 'pas de nouvel ultimatum pendant la trêve');
  assert.equal(p.status[1], 'paix');
});

test('armada : fortifier, mobiliser ou attendre', () => {
  const cas = (res, i) => {
    const S = fresh(),
      p = S.G.emp[0],
      cap = S.G.sys[p.cap],
      def = cap.def,
      gardes = S.units(p, 'gar').length;
    Object.assign(p.res, res);
    poser(S, 'armada', { o: 0, n: 8, s: 5 }, i);
    return [p.res.metal, p.res.credits, cap.def - def, S.units(p, 'gar').length - gardes];
  };
  assert.deepEqual(cas({ metal: 200, credits: 200 }, 0), [50, 200, 4, 0]);
  assert.deepEqual(cas({ metal: 200, credits: 200 }, 1), [200, 50, 0, 3]);
  assert.deepEqual(cas({ metal: 200, credits: 200 }, 2), [200, 200, 0, 0]);
  assert.deepEqual(cas({ metal: 100, credits: 200 }, 0), [100, 200, 0, 0], 'pas assez de métal');
});

test('armada : le choix par défaut dépend de la cible', () => {
  const S = fresh(),
    def = o => S.DEC.armada.mk({ o, n: 8, s: 5 }).def;
  assert.equal(def(0), 0, 'visée, la Ligue fortifie');
  assert.equal(def(2), 2, 'spectatrice, elle attend');
  S.G.emp[0].dip.temper = 'audacieuse';
  assert.equal(def(0), 1);
});

/* ---------- situations d'ambiance ---------- */
test('réfugiés : accueillir coûte 40 énergie et peuple la capitale, refuser fâche leur empire d’origine', () => {
  const cas = (energie, i) => {
    const S = fresh(),
      p = S.G.emp[0],
      cap = S.G.sys[p.cap],
      pop = cap.pop;
    p.res.energie = energie;
    S.setRel(p, S.G.emp[2], 0);
    poser(S, 'refugies', { o: 2 }, i);
    return [p.res.energie, +(cap.pop - pop).toFixed(2), p.rel[2]];
  };
  assert.deepEqual(cas(80, 0), [40, 0.8, 3]);
  assert.deepEqual(cas(80, 1), [80, 0, -4]);
  assert.deepEqual(cas(10, 0), [10, 0, -4], 'pas assez d’énergie : refus');
});

test('tempête ionique : rappeler évacue le site 30 cycles, continuer expose les unités présentes', () => {
  const pret = () => {
    const S = fresh(),
      p = S.G.emp[0],
      s = S.G.sys[S.G.adj[p.cap][0]],
      u = S.units(p, 'ext')[0];
    Object.assign(u, { loc: s.id, path: [], m: { k: 'mine', to: s.id }, cr: 'metal' });
    return { S, p, s, u };
  };
  const a = pret();
  a.S.G.tick = 100;
  poser(a.S, 'tempete', { s: a.s.id }, 0);
  assert.equal(a.u.m.k, 'retour');
  assert.deepEqual({ ...a.p.storm }, { id: a.s.id, until: 130 });
  assert.equal(a.S.ev('siteScore')(a.p, a.p.prof.ext, a.s.id, null, 'metal', a.p.cap), null, 'site évité');
  a.S.G.tick = 131;
  assert.notEqual(a.S.ev('siteScore')(a.p, a.p.prof.ext, a.s.id, null, 'metal', a.p.cap), null);
  let avaries = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const b = pret();
    b.S.G.rng = seed * 7919;
    poser(b.S, 'tempete', { s: b.s.id }, 1);
    if (b.u.hp < b.u.max) {
      avaries++;
      assert.ok(b.u.hp >= 1 && Math.abs(b.u.max - b.u.hp - b.u.max * 0.4) < 1e-9);
    }
    assert.equal(b.u.m.k, 'mine', 'l’extraction continue');
  }
  assert.ok(avaries > 10 && avaries < 30, avaries + ' avaries sur 40');
});

test('grève : payer 50 crédits, ou 15 cycles de retard sur les constructions', () => {
  const cas = (credits, i) => {
    const S = fresh(),
      p = S.G.emp[0];
    p.build = [{ t: 'ext', loc: p.cap, w: 4 }];
    p.res.credits = credits;
    poser(S, 'greve', { s: p.cap }, i);
    return [p.res.credits, p.build[0].w];
  };
  assert.deepEqual(cas(60, 0), [10, 4]);
  assert.deepEqual(cas(60, 1), [60, 19]);
  assert.deepEqual(cas(20, 0), [20, 19]);
});

test('mercenaires : deux gardes pour 120 crédits', () => {
  const cas = (credits, i) => {
    const S = fresh(),
      p = S.G.emp[0],
      gardes = S.units(p, 'gar').length;
    p.res.credits = credits;
    poser(S, 'mercenaires', {}, i);
    return [p.res.credits, S.units(p, 'gar').length - gardes];
  };
  assert.deepEqual(cas(150, 0), [30, 2]);
  assert.deepEqual(cas(150, 1), [150, 0]);
  assert.deepEqual(cas(100, 0), [100, 0]);
});

test('percée scientifique : un demi-niveau dans le domaine choisi', () => {
  for (const i of [0, 1]) {
    const S = fresh(),
      p = S.G.emp[0];
    poser(S, 'percee', { a: 'prop', b: 'arme' }, i);
    assert.equal(p.rp[i ? 'arme' : 'prop'], S.ev('tcost(0)') * 0.5);
    assert.equal(p.rp[i ? 'prop' : 'arme'], 0);
  }
});

test('comète : exploiter rapporte métal et cristaux, parfois des pillards ; observer fait avancer la recherche', () => {
  let pillards = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = fresh(),
      p = S.G.emp[0],
      avant = { ...p.res },
      unites = S.G.units.length;
    S.G.rng = seed * 104729;
    poser(S, 'comete', {}, 0);
    assert.equal(p.res.metal, avant.metal + 120);
    assert.equal(p.res.cristaux, avant.cristaux + 60);
    if (S.G.units.length > unites) {
      pillards++;
      assert.equal(S.G.units.length, unites + 2);
    }
  }
  assert.ok(pillards > 4 && pillards < 22, pillards + ' attaques sur 40');
  const S = fresh(),
    p = S.G.emp[0];
  p.cur = 'capt';
  poser(S, 'comete', {}, 1);
  assert.equal(p.rp.capt, 40);
});

test('transfuge : accueillir livre les cartes du rival, le livrer améliore la relation', () => {
  const cas = i => {
    const S = fresh(),
      p = S.G.emp[0],
      o = S.G.emp[2];
    S.setRel(p, o, 0);
    p.cur = 'extr';
    poser(S, 'transfuge', { o: 2 }, i);
    return [p.rel[2], !!p.intel[o.cap], p.rp.extr];
  };
  assert.deepEqual(cas(0), [-10, true, 30 * 0.3]);
  assert.deepEqual(cas(1), [8, false, 0]);
});

test('ordonnanceur : après 120 cycles sans décision, la situation la moins récente se présente', () => {
  const S = fresh(),
    p = S.G.emp[0],
    vues = [];
  const ambient = S.ev('ambientSituation');
  S.G.tick = 119;
  ambient(p);
  assert.equal(S.G.dec.length, 0, 'pas avant 120 cycles de calme');
  for (let n = 0; n < 10; n++) {
    S.G.tick += 121;
    ambient(p);
    assert.equal(S.G.dec.length, 1, 'une situation au cycle ' + S.G.tick);
    vues.push(S.G.dec[0].k);
    ambient(p);
    assert.equal(S.G.dec.length, 1, 'jamais deux à la fois');
    S.decide(S.G.dec[0].id, 1);
  }
  /* en début de partie, trois situations seulement sont possibles : elles tournent sans se répéter */
  assert.equal(
    new Set(vues.slice(0, 3)).size,
    3,
    'aucune répétition avant un tour complet : ' + vues.join(', '),
  );
  assert.deepEqual(vues.slice(3, 6).sort(), vues.slice(0, 3).sort());
  assert.ok(vues.every(k => S.ev('AMBIANCE')[k]));
});

test('ordonnanceur : une décision ordinaire remet le compteur de calme à zéro', () => {
  const S = fresh(),
    p = S.G.emp[0];
  S.G.tick = 300;
  S.addDec('epave', { s: 5 });
  S.decide(S.G.dec[0].id, 1);
  S.G.tick = 400;
  S.ev('ambientSituation')(p);
  assert.equal(S.G.dec.length, 0);
  S.G.tick = 420;
  S.ev('ambientSituation')(p);
  assert.equal(S.G.dec.length, 1);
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
  S.addDec('raid', { s: S.G.emp[0].cap, n: 3, lair: 5 });
  S.addDec('ultimatum', { o: 3 });
  assert.equal(S.G.dec.length, 7, 'raid et ultimatum ne sont jamais écartés');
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
