// sim.js importé comme module ES : même simulation que chargé comme script dans la page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { hash } = require('./load.js');
const golden = require('./golden.json');

test('module ES : sim.js s’importe et rejoue les états de référence', async () => {
  const sim = await import('../sim.js');
  for (const seed in golden) {
    sim.newGame(+seed);
    for (let i = 0; i < 700; i++) sim.tick();
    assert.equal(hash(sim.getGame()), golden[seed], 'graine ' + seed);
  }
});

test('module ES : la partie se remplace par setGame et les tables sont exportées', async () => {
  const sim = await import('../sim.js');
  sim.newGame(5);
  const copie = JSON.parse(JSON.stringify(sim.getGame()));
  for (let i = 0; i < 50; i++) sim.tick();
  assert.equal(sim.getGame().tick, 50);
  sim.setGame(copie);
  assert.equal(sim.getGame().tick, 0);
  assert.equal(sim.units(sim.getGame().emp[0]).length, 7);
  assert.ok(Object.keys(sim.DEC).length >= 10 && sim.DEC.convoi && sim.DEC.epave);
  assert.equal(sim.GATE.length, 5);
});
