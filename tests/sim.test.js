const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim, hash } = require('./load.js');
const golden = require('./golden.json');

const run = (seed, n, setup) => {
  const S = loadSim();
  S.newGame(seed);
  if (setup) setup(S);
  for (let i = 0; i < n; i++) S.tick();
  return S;
};
const fresh = (seed = 7) => run(seed, 0);

test('une graine rejoue exactement la même partie', () => {
  assert.equal(hash(run(123, 400).G), hash(run(123, 400).G));
  assert.notEqual(hash(run(123, 400).G), hash(run(124, 400).G));
});

test('non-régression : états de référence après 700 cycles', () => {
  for (const seed in golden) assert.equal(hash(run(+seed, 700).G), golden[seed], 'graine ' + seed);
});

test('la galaxie générée est jouable', () => {
  for (const seed of [1, 2, 3, 99, 2026]) {
    const { G, own, units } = fresh(seed);
    assert.equal(G.sys.length, 38);
    const seen = new Set([0]);
    for (const q of seen) for (const a of G.adj[q]) seen.add(a);
    assert.equal(seen.size, G.sys.length, 'toutes les voies sont reliées');
    for (const e of G.emp.slice(0, 4)) {
      assert.equal(own(e).length, 1);
      assert.equal(units(e).length, 7);
      const cap = G.sys[e.cap];
      assert.ok(cap.sites.some(s => s.t === 'ast') && cap.sites.some(s => s.t === 'gaz'));
    }
  }
});

test('invariants tenus pendant 1 200 cycles', () => {
  for (const seed of [5, 77]) {
    const S = fresh(seed);
    for (let i = 1; i <= 1200 && !S.G.winner; i++) {
      S.tick();
      if (i % 20) continue;
      for (const e of S.majors())
        for (const k of S.RES) {
          assert.ok(Number.isFinite(e.res[k]), 'stock fini');
          assert.ok(e.res[k] >= -1e-6, 'stock positif');
          assert.ok(e.res[k] <= S.stockCap(e, k) + 1e-6, 'stock sous le plafond');
        }
      for (const u of S.G.units) {
        assert.ok(u.hp > 0 && Number.isFinite(u.hp));
        assert.ok(S.G.sys[u.loc]);
        if (u.t === 'ext' && u.emp < 4) assert.ok(u.cargo <= S.extCap(S.G.emp[u.emp]) + 1e-6);
      }
      for (const s of S.G.sys) {
        assert.ok(s.integ >= 0 && s.integ <= 100);
        for (const st of s.sites) if (st.max) assert.ok(st.amt >= 0 && st.amt <= st.max + 1e-6);
      }
      assert.ok(S.G.dec.length <= 5);
    }
  }
});

test("plafond d'effectif : 8, +3 par colonie, +4 tous les deux niveaux de logistique", () => {
  const S = fresh();
  const p = S.G.emp[0];
  assert.equal(S.maxUnits(p), 11);
  p.tech.logi = 2;
  assert.equal(S.maxUnits(p), 15);
});

test('améliorations : coût croissant, niveau maximum, paiement', () => {
  const S = fresh();
  const p = S.G.emp[0];
  assert.deepEqual({ ...S.upCost(0) }, { metal: 140, energie: 70, credits: 50 });
  assert.equal(S.upCost(2).metal, 420);
  Object.assign(p.res, { metal: 300, energie: 300, credits: 300 });
  assert.ok(!S.buyUp(p, 'ext', true));
  assert.equal(p.up.ext, 1);
  assert.equal(p.res.metal, 160);
  assert.equal(S.extCap(p), S.UT.ext.cap + 10);
  p.up.ext = 5;
  assert.equal(S.buyUp(p, 'ext', true), 'niveau maximum');
});

test('traité : revenu partagé et relation en hausse', () => {
  const S = fresh();
  const [a, b] = S.G.emp;
  a.status[b.id] = b.status[a.id] = 'traite';
  S.setRel(a, b, 10);
  assert.ok(S.ally(0, 1) && !S.hostile(0, 1));
  for (let i = 0; i < 20; i++) S.tick();
  assert.ok(a.rel[b.id] > 10);
});

test('traité rompu quand la relation tombe sous -30', () => {
  const S = fresh();
  const [a, b] = S.G.emp;
  a.status[b.id] = b.status[a.id] = 'traite';
  S.setRel(a, b, -40);
  S.tick();
  assert.equal(a.status[b.id], 'paix');
});

test('décisions : trois en attente au plus, choix par défaut à expiration', () => {
  const S = fresh();
  for (const o of [1, 2, 3]) S.addDec('sabotage', { o });
  S.addDec('marchand', { r: 'metal', sens: 'vente' });
  assert.equal(S.G.dec.length, 3);
  for (let i = 0; i < 31; i++) S.tick();
  assert.equal(S.sx(S.G.emp[0]).decAuto >= 3, true);
});

test('sabotage : coûte 150 crédits et 30 de relation', () => {
  const S = fresh();
  const [p, o] = S.G.emp;
  p.res.credits = 200;
  o.gate.ph = 3;
  S.setRel(p, o, 0);
  S.addDec('sabotage', { o: 1 });
  S.decide(S.G.dec[0].id, 0);
  assert.equal(p.res.credits, 50);
  assert.equal(p.rel[1], -30);
  assert.ok(o.gate.ph === 2 || o.gate.ph === 3);
});

test('porte stellaire : la réserve protégée est respectée', () => {
  const S = fresh();
  const p = S.G.emp[0];
  p.surplus = 'porte';
  p.keep = 0.5;
  const cap = S.stockCap(p, 'metal');
  p.res.metal = cap;
  S.surplus(p);
  assert.ok(p.gate.pts.metal > 0);
  assert.ok(p.res.metal >= cap * 0.5);
  p.res.metal = cap * 0.4;
  const before = p.gate.pts.metal;
  S.surplus(p);
  assert.equal(p.gate.pts.metal, before);
});

test('porte des rivaux plus chère au niveau 0, moins chère ensuite', () => {
  const S = fresh();
  const [p, o] = S.G.emp;
  assert.ok(S.gateNeed(o, 'metal') > S.gateNeed(p, 'metal'));
  S.G.lvl = 5;
  assert.ok(Math.abs(S.gateNeed(o, 'metal') - S.gateNeed(p, 'metal')) < 1e-6);
});

test("victoire par la porte : la simulation s'arrête", () => {
  const S = fresh();
  S.G.emp[0].gate.ph = S.GATE.length;
  S.tick();
  assert.equal(S.G.winner.k, 'Porte stellaire');
  assert.equal(S.G.winner.e, 0);
  const t = S.G.tick;
  S.tick();
  assert.equal(S.G.tick, t);
});

test('capture : la colonie change de main et perd de la population', () => {
  const S = fresh();
  const cap = S.G.sys[S.G.emp[1].cap];
  const pop = cap.pop;
  S.capture(cap, 0);
  assert.equal(cap.owner, 0);
  assert.ok(cap.pop < pop);
  assert.equal(S.G.emp[1].alive, false, 'un empire sans colonie est anéanti');
  assert.equal(S.sx(S.G.emp[0]).capt, 1);
});

test('héritage de campagne : ressources de départ en plus', () => {
  const a = loadSim();
  a.newGame(9, 0, 0);
  const b = loadSim();
  b.newGame(9, 2, 3);
  assert.equal(b.G.emp[0].res.metal - a.G.emp[0].res.metal, 120);
  assert.equal(b.maxUnits(b.G.emp[1]) - a.maxUnits(a.G.emp[1]), 2);
});

test("la sauvegarde JSON restitue une partie qui continue à l'identique", () => {
  const A = run(31, 200);
  const B = loadSim();
  B.G = JSON.parse(JSON.stringify(A.G));
  for (let i = 0; i < 200; i++) {
    A.tick();
    B.tick();
  }
  assert.equal(hash(A.G), hash(B.G));
});
