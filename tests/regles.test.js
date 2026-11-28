// Règles de la simulation hors décisions : objectifs, gisements, améliorations, exploration, pirates, campagne, victoires.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./load.js');

const fresh = (seed = 7, lvl, leg) => {
  const S = loadSim();
  S.newGame(seed, lvl, leg);
  return S;
};
const proche = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, (m || '') + ' : ' + a + ' au lieu de ' + b);
const inconnu = S => S.G.sys.find(s => !S.G.emp[0].intel[s.id] && s.owner === null);

/* ---------- objectifs ---------- */
test('objectifs : quatre actifs, récompense versée une seule fois, le suivant prend la place', () => {
  const S = fresh(),
    p = S.G.emp[0];
  assert.deepEqual([...S.ev('objActive(G.emp[0])')], [0, 1, 2, 3]);
  for (const s of S.G.sys.filter(x => x.owner === null).slice(0, 2)) s.owner = 0;
  const metal = p.res.metal;
  S.ev('objectives()');
  assert.equal(p.res.metal, metal + 150, 'posséder 3 colonies rapporte 150 métal');
  assert.equal(p.obj, 1);
  assert.deepEqual([...S.ev('objActive(G.emp[0])')], [0, 2, 3, 4]);
  S.ev('objectives()');
  assert.equal(p.res.metal, metal + 150);
});

test('objectifs : chaque objectif a une mesure, un seuil et une récompense', () => {
  const S = fresh(),
    p = S.G.emp[0];
  for (const o of S.OBJ) {
    assert.ok(o.n && o.v > 0);
    assert.ok(Number.isFinite(o.f(p)), o.n);
    for (const k in o.r) assert.ok(S.RES.includes(k) && o.r[k] > 0);
  }
});

/* ---------- extraction et gisements ---------- */
const auTravail = S => {
  const p = S.G.emp[0],
    u = S.units(p, 'ext')[0],
    s = S.G.sys[p.cap],
    site = s.sites.find(x => x.t === 'ast');
  Object.assign(u, { m: { k: 'mine', to: s.id }, cr: 'metal', path: [], cargo: 0 });
  return { p, u, s, site, aiExt: S.ev('aiExt') };
};

test('extraction : 5 par cycle sur un gisement plein, plus lente quand il s’épuise', () => {
  const S = fresh(),
    { p, u, site, aiExt } = auTravail(S);
  const plein = site.amt;
  aiExt(u, p);
  proche(u.cargo, 5, 'cargaison');
  proche(site.amt, plein - 5, 'réserve');
  site.amt = site.max * 0.1;
  u.cargo = 0;
  aiExt(u, p);
  proche(u.cargo, 5 * (0.3 + 0.07), 'cadence réduite');
  p.tech.extr = 2;
  site.amt = site.max;
  u.cargo = 0;
  aiExt(u, p);
  proche(u.cargo, 7, 'cadence avec extraction niveau 2');
});

test('extraction : retour au dépôt au taux de remplissage fixé, puis livraison', () => {
  const S = fresh(),
    { p, u, aiExt } = auTravail(S);
  p.prof.ext.fill = 40;
  let cycles = 0;
  while (u.m.k === 'mine' && cycles < 20) {
    aiExt(u, p);
    cycles++;
  }
  assert.equal(cycles, 5, 'un peu moins de 5 par cycle : le seuil de 20 est franchi au cinquième');
  assert.deepEqual({ ...u.m }, { k: 'retour', why: 'plein' });
  const metal = p.res.metal,
    charge = u.cargo;
  assert.ok(charge >= 20 && charge < 25);
  aiExt(u, p);
  proche(p.res.metal, metal + charge, 'stock');
  proche(p.stats.deliv.metal, charge, 'livraison comptée');
  assert.equal(S.sx(p).trips, 1);
  assert.equal(u.cargo, 0);
});

test('extraction : la soute ne dépasse jamais sa capacité', () => {
  const S = fresh(),
    { p, u, aiExt } = auTravail(S);
  p.prof.ext.fill = 100;
  u.cargo = S.extCap(p) - 2;
  aiExt(u, p);
  assert.equal(u.cargo, S.extCap(p));
});

test('extraction : fuite devant une menace selon la doctrine', () => {
  for (const [menace, attendu] of [
    ['fuir', 'retour'],
    ['continuer', 'mine'],
  ]) {
    const S = fresh(),
      { p, u, s, aiExt } = auTravail(S);
    p.prof.ext.menace = menace;
    S.spawn(S.G.emp[4], 'pir', s.id);
    aiExt(u, p);
    assert.equal(u.m.k, attendu);
  }
});

test('gisements : régénération tous les 5 cycles, plus rapide quand la réserve est basse, plafonnée', () => {
  const S = fresh(),
    site = S.G.sys[S.G.emp[0].cap].sites.find(x => x.t === 'ast');
  site.amt = site.max / 2;
  S.G.tick = 6;
  S.ev('regenSites()');
  assert.equal(site.amt, site.max / 2);
  S.G.tick = 10;
  S.ev('regenSites()');
  proche(site.amt, site.max / 2 + 0.9 * 5 * 1.1, 'régénération');
  site.amt = site.max - 1;
  S.ev('regenSites()');
  assert.equal(site.amt, site.max);
});

test('station minière : produit sur chaque gisement de la colonie et entame la réserve à moitié', () => {
  const S = fresh(),
    p = S.G.emp[0],
    s = S.G.sys[p.cap],
    avant = s.sites.map(x => x.amt);
  s.bld.mine = 1;
  S.ev('economy')(p);
  s.sites.forEach((x, i) => proche(x.amt, avant[i] - 0.75, 'réserve de ' + x.t));
  proche(p.fa.metal.mines, 1.5, 'métal des mines');
});

/* ---------- améliorations ---------- */
test('améliorations : achat automatique du type prioritaire au-dessus de la réserve de 30 %', () => {
  const S = fresh(),
    p = S.G.emp[0];
  p.surplus = 'ameliorations';
  S.G.tick = 6;
  for (const k of S.RES) p.res[k] = S.stockCap(p, k);
  p.res.metal = 140 + S.stockCap(p, 'metal') * 0.3 - 1;
  S.surplus(p);
  assert.equal(p.up.ext, 0, 'réserve insuffisante');
  p.res.metal += 1;
  S.surplus(p);
  assert.equal(p.up.ext, 1);
  assert.equal(p.gate.pts.metal, 0, 'rien pour la porte en mode améliorations');
});

test('améliorations : les unités en service gagnent 15 % de résistance en gardant leur état', () => {
  const S = fresh(),
    p = S.G.emp[0],
    u = S.units(p, 'gar')[0];
  u.hp = u.max / 2;
  Object.assign(p.res, { metal: 300, energie: 300, credits: 300 });
  S.buyUp(p, 'gar', true);
  proche(u.max, S.UT.gar.hp * 1.15, 'maximum');
  proche(u.hp, u.max / 2, 'points de vie');
  proche(S.spawn(p, 'gar', p.cap).max, S.UT.gar.hp * 1.15, 'nouvelle unité');
});

/* ---------- infrastructures et niveau de colonie ---------- */
test('entrepôt : +50 au plafond de chaque stock, +30 pour les crédits', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap],
    metal = S.stockCap(p, 'metal'),
    credits = S.stockCap(p, 'credits');
  S.ev('BUILD_DONE').entrepot(p, cap);
  assert.equal(S.stockCap(p, 'metal'), metal + 50);
  assert.equal(S.stockCap(p, 'credits'), credits + 30);
});

test('habitat : +1 de population maximale, et la population reprend sa croissance', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap],
    popCap = S.ev('popCap');
  const max = popCap(cap);
  cap.pop = max;
  S.ev('colonyCycle')(p, cap);
  assert.equal(cap.pop, max, 'population plafonnée');
  S.ev('BUILD_DONE').habitat(p, cap);
  proche(popCap(cap), max + 1, 'plafond');
  S.ev('colonyCycle')(p, cap);
  assert.ok(cap.pop > max);
});

test('laboratoire : 0,25 point de recherche par cycle, même sans cristaux', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap];
  p.focus = 'extr';
  p.res.cristaux = 0;
  S.ev('research')(p, S.own(p));
  assert.equal(p.rp.extr, 0);
  S.ev('BUILD_DONE').labo(p, cap);
  S.ev('BUILD_DONE').labo(p, cap);
  S.ev('research')(p, S.own(p));
  proche(p.rp.extr, 0.5, 'deux laboratoires');
});

test('infrastructures : coût et durée multipliés par le rang', () => {
  const S = fresh(),
    cap = S.G.sys[S.G.emp[0].cap],
    cost = S.ev('buildCost');
  assert.deepEqual({ ...cost('entrepot', cap) }, { metal: 110 });
  cap.bld.ent = 2;
  assert.deepEqual({ ...cost('entrepot', cap) }, { metal: 330 });
  assert.equal(S.ev('buildRank')('entrepot', cap), 3);
  cap.bld.tour = 3;
  assert.deepEqual({ ...cost('tourelle', cap) }, { metal: 45 }, 'les autres bâtiments gardent leur prix');
});

test('niveau de colonie : un niveau toutes les trois infrastructures, +10 % de revenus par niveau', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap],
    level = S.ev('colonyLevel');
  const revenu = () => {
    p.fa = {};
    S.ev('colonyCycle')(p, cap);
    return p.fa.credits.colonies;
  };
  cap.pop = 3;
  const base = revenu();
  assert.equal(level(cap), 1);
  Object.assign(cap.bld, { ent: 2, hab: 1 });
  cap.pop = 3;
  assert.equal(level(cap), 2);
  proche(revenu(), base * 1.1, 'revenu au niveau 2');
  Object.assign(cap.bld, { ent: 3, hab: 3, labo: 2 });
  assert.equal(level(cap), 3, 'jamais plus que métropole');
  assert.equal(S.ev('snap')(cap).lvl, 3, 'le niveau fait partie du renseignement');
});

test('infrastructures : lancées seulement quand le métal dépasse 45 % du plafond', () => {
  const options = metal => {
    /* un rival : la Ligue, elle, s'arrête pour demander quel site coloniser */
    const S = fresh(),
      p = S.G.emp[1];
    p.res.metal = S.stockCap(p, 'metal') * metal;
    const vus = [];
    for (let i = 0; i < 30; i++) {
      const t = S.ev('bldTarget')(p);
      if (!t) break;
      vus.push(t[1]);
      S.units(p, 'bld')[0].m = null;
      S.spawn(p, 'bld', p.cap).m = { to: t[0], b: t[1] };
    }
    return vus;
  };
  const infra = b => ['entrepot', 'habitat', 'labo'].includes(b);
  assert.ok(!options(0.3).some(infra), 'aucune infrastructure à 30 % de métal');
  assert.ok(options(0.9).some(infra), 'des infrastructures à 90 % de métal');
});

test('infrastructures : jamais plus que le maximum par colonie', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap];
  Object.assign(cap.bld, { ent: 3, hab: 3, labo: 2 });
  p.res.metal = S.stockCap(p, 'metal');
  const propose = [];
  S.ev('infraOptions')(cap, { stocksFull: true }, (id, b) => propose.push(b));
  assert.deepEqual(propose, []);
});

/* ---------- exploration ---------- */
const eclaireur = (S, eq) => {
  const p = S.G.emp[0],
    u = S.units(p, 'exp')[0];
  u.eq = eq;
  return { p, u, exploreAt: S.ev('exploreAt'), upload: S.ev('upload') };
};

test('exploration : hors réseau, l’observation reste à bord jusqu’au retour', () => {
  const S = fresh(),
    { p, u, exploreAt, upload } = eclaireur(S, 'sci'),
    s = inconnu(S);
  s.sites = [{ t: 'ast', amt: 300, max: 300 }];
  u.loc = s.id;
  exploreAt(u, p);
  assert.equal(p.intel[s.id], undefined);
  assert.equal(u.pend.length, 1);
  assert.equal(u.pend[0].disc, true);
  assert.equal(u.found, 1);
  S.G.tick = 12;
  u.loc = p.cap;
  upload(u, p);
  assert.equal(p.intel[s.id].seen, 0, 'le rapport garde la date de l’observation');
  assert.equal(u.pend.length, 0);
  assert.equal(u.found, 0);
  assert.equal(S.sx(p).reports, 1);
  assert.equal(S.sx(p).disc, 1);
});

test('exploration : dans le réseau, l’information est immédiate', () => {
  const S = fresh(),
    { p, u, exploreAt } = eclaireur(S, 'sci'),
    voisin = S.G.adj[p.cap][0];
  S.G.tick = 9;
  u.loc = voisin;
  exploreAt(u, p);
  assert.equal(p.intel[voisin].seen, 9);
  assert.equal(u.pend.length, 0);
});

test('exploration : un rapport plus ancien ne remplace pas une information plus récente', () => {
  const S = fresh(),
    { p, u, exploreAt, upload } = eclaireur(S, 'sci'),
    s = inconnu(S);
  u.loc = s.id;
  exploreAt(u, p);
  S.G.tick = 20;
  S.ev('observe')(p, s.id, true);
  u.loc = p.cap;
  upload(u, p);
  assert.equal(p.intel[s.id].seen, 20);
  assert.equal(S.sx(p).reports, 0);
});

test('exploration : le cartographe relève aussi les systèmes voisins', () => {
  const S = fresh(),
    { p, u, exploreAt } = eclaireur(S, 'carto'),
    s = inconnu(S),
    voisins = S.G.adj[s.id].filter(a => !p.intel[a]);
  u.loc = s.id;
  exploreAt(u, p);
  assert.equal(u.pend.length, 1 + voisins.length);
  assert.equal(u.found, 1 + voisins.length);
});

test('exploration : le diplomate améliore la relation au premier contact seulement', () => {
  const S = fresh(),
    { p, u, exploreAt } = eclaireur(S, 'diplo'),
    o = S.G.emp[2],
    rel = p.rel[2];
  u.loc = o.cap;
  exploreAt(u, p);
  assert.equal(p.rel[2], rel + 15);
  assert.equal(o.rel[0], rel + 15);
  exploreAt(u, p);
  assert.equal(p.rel[2], rel + 15);
});

test('exploration : épave, anomalie et gisement riche remontent en décisions au rapport', () => {
  const S = fresh(),
    { p, u, exploreAt, upload } = eclaireur(S, 'sci'),
    s = inconnu(S);
  s.sites = [{ t: 'ast', amt: 800, max: 800 }, { t: 'epa' }, { t: 'ano' }];
  u.loc = s.id;
  exploreAt(u, p);
  assert.equal(S.G.dec.length, 0, 'rien tant que le rapport n’est pas remonté');
  u.loc = p.cap;
  upload(u, p);
  assert.equal(
    S.G.dec
      .map(d => d.k)
      .sort()
      .join(),
    'anomalie,epave,gisement',
  );
  assert.ok(s.looted && s.studied);
  u.loc = s.id;
  exploreAt(u, p);
  u.loc = p.cap;
  upload(u, p);
  assert.equal(S.G.dec.length, 3, 'une épave et une anomalie ne sont signalées qu’une fois');
});

test('exploration : seul un scientifique analyse une anomalie', () => {
  const S = fresh(),
    { p, u, exploreAt } = eclaireur(S, 'carto'),
    s = inconnu(S);
  s.sites = [{ t: 'ano' }];
  u.loc = s.id;
  exploreAt(u, p);
  assert.ok(!s.studied);
});

test('exploration : retour au réseau après le nombre de découvertes fixé par la doctrine', () => {
  const S = fresh(),
    { p, u } = eclaireur(S, 'sci');
  p.prof.exp.retour = 2;
  u.found = 2;
  u.loc = inconnu(S).id;
  u.path = [];
  u.m = null;
  S.ev('aiExp')(u, p);
  assert.deepEqual({ ...u.m }, { k: 'retour', why: 'rapport' });
  assert.ok(u.path.length > 0);
});

/* ---------- pirates ---------- */
const repaires = S => S.G.sys.filter(s => s.repaire);

test('pirates : deux repaires au départ, loin des capitales', () => {
  for (const seed of [3, 7, 21]) {
    const S = fresh(seed);
    assert.equal(repaires(S).length, 2);
    for (const s of repaires(S)) assert.ok(s.owner === null && s.lairHp === 40);
  }
});

test('pirates : chaque repaire arme un pillard tous les 34 cycles, trois au plus au début', () => {
  const S = fresh(),
    P = S.G.emp[4];
  for (const t of [34, 68, 102, 136, 170]) {
    S.G.tick = t;
    S.ev('pirates()');
    for (const u of S.units(P)) u.path = [];
  }
  for (const s of repaires(S)) assert.equal(S.units(P).filter(u => u.home === s.id).length, 3);
  S.G.tick = 33;
  const n = S.units(P).length;
  S.ev('pirates()');
  assert.equal(S.units(P).length, n);
});

test('pirates : les pillards se renforcent avec le temps', () => {
  const S = fresh();
  S.G.tick = 600;
  S.ev('pirates()');
  const u = S.units(S.G.emp[4])[0];
  proche(u.max, 9 + 6, 'points de vie au cycle 600');
});

test('pirates : un repaire assiégé sans défenseur tombe et rapporte 150 crédits', () => {
  const S = fresh(),
    p = S.G.emp[0],
    s = repaires(S)[0];
  for (let i = 0; i < 4; i++) S.spawn(p, 'ass', s.id);
  const credits = p.res.credits;
  let cycles = 0;
  while (s.repaire && cycles < 50) {
    S.ev('combat()');
    cycles++;
  }
  assert.equal(cycles, 9, '40 points à 4,8 par cycle');
  assert.equal(p.res.credits, credits + 150);
  assert.equal(p.stats.lairs, 1);
});

test('pirates : un nouveau repaire apparaît quand tous sont détruits', () => {
  const S = fresh();
  for (const s of repaires(S)) s.repaire = false;
  S.G.tick = 79;
  S.ev('pirates()');
  assert.equal(repaires(S).length, 0);
  S.G.tick = 80;
  S.ev('pirates()');
  assert.equal(repaires(S).length, 1);
});

test('pirates : une colonie sans défenseur est pillée et abîmée, jamais capturée', () => {
  const S = fresh(),
    p = S.G.emp[0],
    s = S.G.sys.find(x => x.owner === null && !x.repaire);
  Object.assign(s, { owner: 0, pop: 1, def: 0, integ: 100 });
  S.spawn(S.G.emp[4], 'pir', s.id);
  const credits = p.res.credits;
  S.ev('combat()');
  assert.equal(s.integ, 98);
  assert.equal(p.res.credits, credits - 4);
  assert.equal(s.owner, 0);
});

/* ---------- raids et pression du niveau de campagne ---------- */
test('raid : pas avant le cycle 200, puis une bande de trois pillards vers une colonie qui n’est pas une capitale', () => {
  const S = fresh(),
    P = S.G.emp[4],
    repaire = repaires(S)[0],
    cible = S.G.sys[S.G.adj[repaire.id][0]];
  Object.assign(cible, { owner: 2, pop: 1, def: 1 });
  S.G.tick = 199;
  S.ev('pirateRaid')(P);
  assert.equal(S.units(P).length, 0);
  S.G.tick = 200;
  S.ev('pirateRaid')(P);
  const bande = S.units(P);
  assert.equal(bande.length, 3);
  const visee = S.G.sys[bande[0].raid];
  assert.ok(visee.owner !== null && S.G.emp[visee.owner].cap !== visee.id);
  assert.ok(bande.every(u => u.raid === visee.id && u.hp > 9 * 1.3));
  assert.equal(S.G.raidT, 440, 'prochain raid dans 240 cycles au niveau 0');
  S.ev('pirateRaid')(P);
  assert.equal(S.units(P).length, 3, 'pas de second raid avant le délai');
});

test('raid : la Ligue visée reçoit une décision, un rival visé envoie ses gardes', () => {
  const lancer = owner => {
    const S = fresh(),
      repaire = repaires(S)[0];
    for (const s of repaires(S).slice(1)) s.repaire = false;
    for (const s of S.G.sys) if (s.owner !== null && S.G.emp[s.owner].cap !== s.id) s.owner = null;
    const cible = S.G.sys[S.G.adj[repaire.id][0]];
    Object.assign(cible, { owner, pop: 1, def: 1 });
    S.G.tick = 300;
    S.ev('pirateRaid')(S.G.emp[4]);
    return { S, cible };
  };
  const ligue = lancer(0);
  assert.equal(ligue.S.G.dec.map(d => d.k + ':' + d.s).join(), 'raid:' + ligue.cible.id);
  const rival = lancer(2);
  assert.equal(rival.S.G.dec.length, 0);
  const garde = rival.S.units(rival.S.G.emp[2], 'gar')[0];
  assert.deepEqual({ ...garde.m }, { k: 'defense', to: rival.cible.id, until: 380 });
});

test('mise à sac : une colonie assiégée par des pirates tombe à zéro d’intégrité et redevient libre', () => {
  const S = fresh(),
    p = S.G.emp[0],
    s = S.G.sys.find(x => x.owner === null && !x.repaire);
  Object.assign(s, { owner: 0, pop: 2, def: 0, integ: 4, bld: { ent: 1, tour: 1 } });
  const bande = [0, 1].map(() => Object.assign(S.spawn(S.G.emp[4], 'pir', s.id), { raid: s.id }));
  S.ev('combat()');
  assert.equal(s.owner, null);
  assert.equal(s.pop, 0);
  assert.deepEqual({ ...s.bld }, {});
  assert.equal(S.sx(p).sacked, 1);
  assert.equal(S.sx(p).captL, 1);
  assert.ok(
    bande.every(u => u.raid === null),
    'les pillards reprennent leurs rapines',
  );
});

test('mise à sac : jamais la capitale', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap];
  for (const u of S.units(p)) u.dead = 1;
  Object.assign(cap, { def: 0, integ: 2 });
  S.spawn(S.G.emp[4], 'pir', cap.id);
  S.ev('combat()');
  assert.equal(cap.integ, 0);
  assert.equal(cap.owner, 0);
});

test('niveau de campagne : plus de repaires, raids plus fréquents et plus gros, tributs plus élevés', () => {
  const a = fresh(9, 0, 0),
    b = fresh(9, 6, 6);
  assert.equal(repaires(a).length, 2);
  assert.equal(repaires(b).length, 4);
  assert.equal(a.ev('raidTribute()'), 60);
  assert.equal(b.ev('raidTribute()'), 150);
  assert.equal(b.ev('ultimatumTribute()'), 180);
  for (const s of repaires(b))
    Object.assign(b.G.sys[b.G.adj[s.id][0]], { owner: 2, pop: 1, def: 1, repaire: false });
  b.G.tick = 200;
  b.ev('pirateRaid')(b.G.emp[4]);
  assert.equal(b.G.raidT, 200 + 110, 'période plancher');
  assert.equal(b.units(b.G.emp[4]).length, 6);
  b.G.lvl = 20;
  assert.equal(b.ev('pressure()'), 8, 'la pression est comptée jusqu’au niveau 8');
});

test('niveau de campagne : rivaux mieux armés au départ, plus productifs et plus belliqueux', () => {
  const a = fresh(9, 0, 0),
    b = fresh(9, 6, 6);
  assert.equal(b.units(b.G.emp[1], 'ass').length - a.units(a.G.emp[1], 'ass').length, 4);
  assert.equal(b.units(b.G.emp[0], 'ass').length, a.units(a.G.emp[0], 'ass').length, 'pas la Ligue');
  const revenu = (S, e) => {
    const avant = e.res.credits;
    S.ev('colonyCycle')(e, S.G.sys[e.cap]);
    return e.res.credits - avant;
  };
  proche(revenu(b, b.G.emp[1]) / revenu(a, a.G.emp[1]), 1.54, 'revenus des rivaux au niveau 6');
  proche(revenu(b, b.G.emp[0]) / revenu(a, a.G.emp[0]), 1, 'revenus de la Ligue');
  assert.equal(a.ev('warMode')(a.G.emp[2]), 'jamais', 'la Guilde reste pacifique au niveau 0');
  assert.equal(b.ev('warMode')(b.G.emp[2]), 'ecrasant');
  assert.equal(b.ev('warMode')(b.G.emp[0]), 'jamais', 'la doctrine de la Ligue n’est pas touchée');
  proche(a.ev('warRatio')(a.G.emp[1], 'opportuniste'), 1.35, 'ratio au niveau 0');
  proche(b.ev('warRatio')(b.G.emp[1], 'opportuniste'), 1.05, 'ratio plancher');
});

test('flux : seule la Ligue tient une comptabilité par origine, les stocks des rivaux évoluent quand même', () => {
  const S = fresh();
  for (let i = 0; i < 60; i++) S.tick();
  const [p, o] = S.G.emp;
  assert.ok(p.fl && Object.keys(p.fl.metal).length > 0);
  assert.equal(o.fa, undefined);
  assert.equal(o.fl, undefined);
  assert.equal(o.stats.fills, undefined);
  assert.ok(o.stats.deliv.metal > 0, 'les rivaux livrent toujours');
  assert.ok(
    p.stats.fills.every(
      v => Math.round(v * 100) === v * 100 || Math.abs(v * 100 - Math.round(v * 100)) < 1e-9,
    ),
  );
});

/* ---------- crise de fin de partie ---------- */
test('crise : pas avant le cycle 900, déclenchée par un empire à 70 % d’une victoire, ou au cycle 1 500', () => {
  const crisis = S => S.ev('crisis')(S.G.emp[4]);
  const a = fresh();
  a.G.emp[2].gate.ph = 4;
  a.G.tick = 899;
  crisis(a);
  assert.equal(a.G.crise, undefined);
  a.G.tick = 900;
  crisis(a);
  assert.equal(a.G.crise.e, 2, 'le meneur est visé');
  assert.equal(a.G.crise.n, 8);
  const b = fresh();
  b.G.tick = 1499;
  crisis(b);
  assert.equal(b.G.crise, undefined, 'personne n’approche d’une victoire');
  b.G.tick = 1500;
  crisis(b);
  assert.ok(b.G.crise);
});

test('crise : huit croiseurs résistants, une décision pour la Ligue, une seule crise par partie', () => {
  const S = fresh(),
    P = S.G.emp[4];
  S.G.emp[0].gate.ph = 4;
  S.G.tick = 1000;
  S.ev('crisis')(P);
  const flotte = S.ev('armada()');
  assert.equal(flotte.length, 8);
  proche(flotte[0].max, (9 + 10) * 5, 'points de vie d’un croiseur');
  const origine = S.G.sys[flotte[0].loc];
  assert.ok(origine.owner === null && S.ev('hops')(origine.id, S.G.emp[0].cap) >= 3);
  assert.equal(S.G.dec.map(d => d.k).join(), 'armada');
  assert.equal(S.G.dec[0].o, 0);
  assert.ok(S.G.log.some(l => /Une armada du Vide surgit/.test(l.m)));
  S.ev('crisis')(P);
  assert.equal(S.ev('armada()').length, 8);
  assert.ok(
    flotte.every(u => u.raid === S.G.emp[0].cap),
    'sans autre colonie, la capitale est visée',
  );
});

test('crise : l’armada vise les colonies extérieures avant la capitale, et un rival défend', () => {
  const S = fresh(),
    o = S.G.emp[2],
    colonie = S.G.sys[S.G.adj[o.cap][0]];
  Object.assign(colonie, { owner: 2, pop: 1, def: 1 });
  o.gate.ph = 4;
  S.G.tick = 1000;
  S.ev('crisis')(S.G.emp[4]);
  S.ev('crisis')(S.G.emp[4]);
  assert.ok(S.ev('armada()').every(u => u.raid === colonie.id));
  assert.equal(S.units(o, 'gar')[0].m.k, 'defense');
});

test('crise : une capitale mise à sac passe à la colonie la plus peuplée, un empire sans colonie est anéanti', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cap = S.G.sys[p.cap],
    autre = S.G.sys.find(s => s.owner === null && !s.repaire);
  Object.assign(autre, { owner: 0, pop: 2, def: 0 });
  for (const u of S.units(p)) u.dead = 1;
  Object.assign(cap, { def: 0, integ: 1 });
  const croiseur = Object.assign(S.spawn(S.G.emp[4], 'pir', cap.id), { armada: 1, raid: cap.id });
  S.ev('combat()');
  assert.equal(cap.owner, null, 'une armada met à sac même une capitale');
  assert.equal(p.cap, autre.id);
  assert.equal(autre.bld.chantier, 1);
  assert.ok(p.alive);
  Object.assign(autre, { def: 0, integ: 1 });
  Object.assign(croiseur, { loc: autre.id, raid: autre.id });
  S.ev('combat()');
  assert.equal(p.alive, false);
  S.ev('checkEnd()');
  assert.equal(S.G.winner.k, 'Anéantissement');
});

test('crise : elle s’achève quand l’armada est détruite, ou se disperse après 450 cycles', () => {
  const lancer = () => {
    const S = fresh();
    S.G.emp[1].gate.ph = 4;
    S.G.tick = 1000;
    S.ev('crisis')(S.G.emp[4]);
    return S;
  };
  const a = lancer();
  for (const u of a.ev('armada()')) u.dead = 1;
  a.ev('crisis')(a.G.emp[4]);
  assert.equal(a.G.crise.etat, 'détruite');
  assert.ok(a.G.log.some(l => /L'armada du Vide est détruite/.test(l.m)));
  const b = lancer();
  b.G.tick = 1451;
  b.ev('crisis')(b.G.emp[4]);
  assert.equal(b.G.crise.etat, 'dispersée');
  assert.equal(b.ev('armada()').length, 0, 'les croiseurs redeviennent de simples pillards');
  assert.equal(b.units(b.G.emp[4]).length, 8);
});

test('crise : l’armada grossit avec le niveau de campagne, jusqu’au niveau 4', () => {
  const taille = lvl => {
    const S = fresh(9, lvl, lvl);
    S.G.emp[1].gate.ph = 4;
    S.G.tick = 1000;
    S.ev('crisis')(S.G.emp[4]);
    return S.G.crise.n;
  };
  assert.deepEqual([0, 2, 4, 8].map(taille), [8, 11, 14, 14]);
});

/* ---------- combat et capture ---------- */
test('siège : une colonie défendue par une unité armée ne perd ni défense ni intégrité', () => {
  const S = fresh(),
    [p, o] = S.G.emp;
  p.status[1] = o.status[0] = 'guerre';
  const s = S.G.sys[o.cap];
  for (let i = 0; i < 3; i++) S.spawn(p, 'ass', s.id);
  S.spawn(o, 'gar', s.id);
  const def = s.def;
  S.ev('colonySiege')(
    S.G.units.filter(u => u.loc === s.id),
    s,
  );
  assert.equal(s.def, def);
  assert.equal(s.integ, 100);
});

test('siège : sans défenseur, la défense fond puis la colonie est capturée', () => {
  const S = fresh(),
    [p, o] = S.G.emp;
  p.status[1] = o.status[0] = 'guerre';
  const s = S.G.sys[o.cap];
  for (const u of S.units(o)) u.dead = 1;
  for (let i = 0; i < 3; i++) S.spawn(p, 'ass', s.id);
  s.def = 0.5;
  const us = S.G.units.filter(u => !u.dead && u.loc === s.id),
    pop = s.pop;
  S.ev('colonySiege')(us, s);
  proche(s.def, 0.08, '3 assauts retirent 0,42 de défense par cycle');
  assert.equal(s.owner, 1);
  assert.equal(s.integ, 94);
  S.ev('colonySiege')(us, s);
  assert.equal(s.owner, 0);
  proche(s.pop, pop * 0.6, 'population après capture');
});

/* ---------- campagne ---------- */
test('campagne : héritage plafonné à huit victoires', () => {
  const a = fresh(9, 0, 0),
    b = fresh(9, 0, 20);
  assert.equal(b.G.emp[0].res.metal - a.G.emp[0].res.metal, 320);
  assert.equal(b.G.emp[0].res.energie - a.G.emp[0].res.energie, 200);
  assert.equal(b.G.emp[0].res.credits - a.G.emp[0].res.credits, 160);
  assert.equal(b.G.emp[1].res.metal, a.G.emp[1].res.metal, 'les rivaux n’héritent de rien');
});

test('campagne : effectif des rivaux +1 par niveau jusqu’à 6, porte jamais sous 85 % du coût', () => {
  const S = fresh(9, 0, 0),
    [p, o] = S.G.emp,
    base = S.maxUnits(o);
  proche(S.gateNeed(o, 'metal'), S.GATE[0].metal * 1.3, 'niveau 0');
  S.G.lvl = 4;
  assert.equal(S.maxUnits(o), base + 4);
  assert.equal(S.maxUnits(p), base, 'la Ligue n’a pas de bonus');
  proche(S.gateNeed(o, 'metal'), S.GATE[0].metal * 1.06, 'niveau 4');
  S.G.lvl = 12;
  assert.equal(S.maxUnits(o), base + 6);
  proche(S.gateNeed(o, 'metal'), S.GATE[0].metal * 0.85, 'niveau 12');
  proche(S.gateNeed(p, 'metal'), S.GATE[0].metal, 'coût de la Ligue');
});

test('campagne : la même graine donne la même galaxie à tous les niveaux', () => {
  const a = fresh(9, 0, 0),
    b = fresh(9, 5, 3);
  const plan = S => JSON.stringify([S.G.sys.map(s => [s.x, s.y, s.n, s.sites.length]), S.G.lanes]);
  assert.equal(plan(a), plan(b));
});

/* ---------- vétérans ---------- */
test('vétéran : promu après trois engagements terminés, pas avant ni en plein combat', () => {
  const S = fresh(),
    p = S.G.emp[0],
    u = S.units(p, 'ass')[0],
    note = S.ev('noteFight'),
    promote = S.ev('promote');
  const engagement = debut => {
    for (let t = debut; t < debut + 4; t++) {
      S.G.tick = t;
      note(u);
    }
  };
  engagement(10);
  assert.equal(u.nf, 1, 'quatre tirs rapprochés ne font qu’un engagement');
  engagement(40);
  S.G.tick = 60;
  promote(u, p);
  assert.ok(!u.vet, 'deux engagements ne suffisent pas');
  engagement(80);
  S.G.tick = 85;
  promote(u, p);
  assert.ok(!u.vet, 'le troisième engagement n’est pas terminé');
  const max = u.max;
  u.hp = max / 2;
  S.G.tick = 95;
  promote(u, p);
  assert.equal(u.vet, 1);
  proche(u.max, max * 1.1, 'résistance');
  proche(u.hp, u.max / 2, 'état conservé');
  assert.match(u.name, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
  assert.equal(S.sx(p).vets, 1);
  assert.ok(S.G.log[0].m.includes(u.name + ' devient vétéran après 3 engagements'));
  assert.equal(S.G.jalons[S.G.jalons.length - 1].s, 'PREMIER VETERAN');
  promote(u, p);
  assert.equal(S.sx(p).vets, 1, 'une seule promotion');
});

test('vétéran : +15 % de dégâts, bonus conservé après une amélioration, perte annoncée par son nom', () => {
  const S = fresh(),
    p = S.G.emp[0],
    u = S.units(p, 'ass')[0],
    cible = S.units(S.G.emp[1], 'gar')[0],
    tir = () => S.ev('shotDamage')(u, cible);
  const avant = tir();
  Object.assign(u, { nf: 3, lf: 0 });
  S.G.tick = 20;
  S.ev('promote')(u, p);
  const atk = S.UT.ass.atk,
    arm = S.UT.gar.arm;
  proche(avant, atk * 0.6 - arm * 0.4, 'dégâts de base');
  proche(tir(), atk * 1.15 * 0.6 - arm * 0.4, 'dégâts du vétéran');
  Object.assign(p.res, { metal: 300, energie: 300, credits: 300 });
  S.buyUp(p, 'ass', true);
  proche(u.max, S.UT.ass.hp * 1.15 * 1.1, 'résistance après amélioration');
  u.dead = 1;
  S.kill(u, null);
  assert.ok(S.G.log[0].m.startsWith('Assaut vétéran ' + u.name + ' détruit à '), S.G.log[0].m);
  assert.equal(S.sx(p).vetsLost, 1);
});

test('vétéran : un rival promu n’a pas de nom et n’alimente pas le journal', () => {
  const S = fresh(),
    o = S.G.emp[1],
    u = S.units(o, 'ass')[0],
    lignes = S.G.log.length;
  Object.assign(u, { nf: 3, lf: 0 });
  S.G.tick = 20;
  S.ev('promote')(u, o);
  assert.equal(u.vet, 1);
  assert.equal(u.name, undefined);
  assert.equal(S.G.log.length, lignes);
});

/* ---------- frise de la partie ---------- */
test('jalons : le départ, puis les faits marquants qui concernent la Ligue', () => {
  const S = fresh(),
    [p, o] = S.G.emp,
    log = S.ev('log');
  assert.equal(S.G.jalons.map(j => j.s).join(), 'DEPART');
  log('dip', 'Premier contact avec ' + o.n + '.', [0, 1]);
  S.ev('declareWar')(o, p);
  S.ev('makePeace')(p, o);
  S.ev('declareWar')(o, S.G.emp[2]);
  log('sci', 'Percée : Extraction niveau 2.', [0]);
  log('sci', 'Percée : Extraction niveau 6.', [0]);
  log('sci', 'Porte stellaire : phase 2 sur 5 terminée.', [0]);
  log('evt', 'Porte stellaire de ' + o.n + ' : phase 2 sur 5 terminée.', [1]);
  log('evt', 'Porte stellaire de ' + o.n + ' : phase 4 sur 5 terminée.', [1]);
  assert.equal(
    S.G.jalons.map(j => j.s).join(' | '),
    'DEPART | CONTACT VAAR | GUERRE VAAR | PAIX VAAR | NIVEAU 6 | PORTE PHASE 2 | PORTE VAAR',
  );
  assert.ok(S.G.jalons.every(j => Number.isFinite(j.t) && j.m && j.c));
});

test('jalons : les colonies qui font date, pas chacune', () => {
  const S = fresh(),
    p = S.G.emp[0],
    libres = S.G.sys.filter(s => s.owner === null);
  for (let i = 0; i < 6; i++) {
    libres[i].owner = 0;
    S.ev('log')('col', p.n + ' fonde une colonie sur ' + libres[i].n + '.', [0]);
  }
  assert.equal(S.G.jalons.map(j => j.s).join(), 'DEPART,2 SYSTEMES,5 SYSTEMES');
});

test('jalons : soixante au plus, le départ est toujours conservé', () => {
  const S = fresh();
  for (let i = 0; i < 90; i++) {
    S.G.tick = i + 1;
    S.ev('log')('dip', 'Premier contact avec ' + S.G.emp[1].n + '.', [0, 1]);
  }
  assert.equal(S.G.jalons.length, 60);
  assert.equal(S.G.jalons[0].s, 'DEPART');
  assert.equal(S.G.jalons[59].t, 90);
});

/* ---------- victoires ---------- */
test('victoire par domination : la moitié des systèmes, tenue 200 cycles de suite', () => {
  const S = fresh(),
    p = S.G.emp[0],
    seuil = Math.ceil(S.G.sys.length * 0.5),
    libres = S.G.sys.filter(s => s.owner === null);
  assert.equal(seuil, 19);
  for (const s of libres.slice(0, seuil - 2)) Object.assign(s, { owner: 0, pop: 1, def: 1 });
  S.ev('checkEnd()');
  assert.equal(p.domT, 0, 'sous le seuil, pas de compte à rebours');
  Object.assign(libres[seuil - 2], { owner: 0, pop: 1, def: 1 });
  for (let i = 0; i < 200; i++) S.ev('checkEnd()');
  assert.equal(S.G.winner, null);
  assert.equal(S.ev('dominationLeft')(p), 1);
  assert.ok(S.G.log.some(l => /domine la galaxie : victoire dans 200 cycles/.test(l.m)));
  S.ev('checkEnd()');
  assert.deepEqual({ ...S.G.winner }, { e: 0, k: 'Domination', t: 0 });
});

test('domination : repasser sous le seuil remet le compte à rebours à zéro', () => {
  const S = fresh(),
    p = S.G.emp[0],
    libres = S.G.sys.filter(s => s.owner === null);
  for (const s of libres.slice(0, 18)) Object.assign(s, { owner: 0, pop: 1, def: 1 });
  for (let i = 0; i < 150; i++) S.ev('checkEnd()');
  assert.equal(p.domT, 150);
  libres[0].owner = null;
  S.ev('checkEnd()');
  assert.equal(p.domT, 0);
  assert.equal(S.ev('dominationLeft')(p), null);
  assert.ok(S.G.log.some(l => /ne domine plus/.test(l.m)));
  libres[0].owner = 0;
  for (let i = 0; i < 200; i++) S.ev('checkEnd()');
  assert.equal(S.G.winner, null, 'le compte repart de zéro');
});

test('colonies : prix de base pour les trois premières, +50 % par colonie au-delà', () => {
  const S = fresh(),
    p = S.G.emp[0],
    cost = () => ({ ...S.ev('buildCost')('colonie', null, p) }),
    libres = S.G.sys.filter(s => s.owner === null);
  assert.deepEqual(cost(), { metal: 80, energie: 20, credits: 30 });
  libres.slice(0, 2).forEach(s => (s.owner = 0));
  assert.deepEqual(cost(), { metal: 80, energie: 20, credits: 30 }, 'trois colonies');
  libres.slice(2, 4).forEach(s => (s.owner = 0));
  assert.deepEqual(cost(), { metal: 160, energie: 40, credits: 60 }, 'cinq colonies');
});

test('victoire par ascension quand les six domaines sont au niveau 6', () => {
  const S = fresh(),
    o = S.G.emp[2];
  for (const t of S.TECH) o.tech[t.k] = 6;
  o.tech.capt = 5;
  S.ev('checkEnd()');
  assert.equal(S.G.winner, null);
  o.tech.capt = 6;
  S.ev('checkEnd()');
  assert.deepEqual({ ...S.G.winner }, { e: 2, k: 'Ascension', t: 0 });
});

test('défaite par anéantissement : le vainqueur est le rival au meilleur score', () => {
  const S = fresh();
  S.G.emp[0].alive = false;
  S.G.sys.filter(s => s.owner === null)[0].owner = 3;
  S.ev('checkEnd()');
  assert.equal(S.G.winner.k, 'Anéantissement');
  assert.equal(S.G.winner.e, 3);
});
