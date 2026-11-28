/*
 * États de référence de la simulation : empreinte de la partie après 700 cycles pour trois graines.
 * Usage : node tests/golden.js            compare avec tests/golden.json
 *         node tests/golden.js --ecrire   régénère la référence après un changement voulu des règles
 */
const fs = require('fs');
const path = require('path');
const { loadSim, hash } = require('./load.js');

const REFERENCE = path.join(__dirname, 'golden.json');
const GRAINES = [11, 4242, 90210],
  CYCLES = 700;

function etats() {
  const out = {};
  for (const seed of GRAINES) {
    const S = loadSim();
    S.newGame(seed);
    for (let i = 0; i < CYCLES; i++) S.tick();
    out[seed] = hash(S.G);
  }
  return out;
}

if (require.main === module) {
  const cur = etats();
  if (process.argv.includes('--ecrire')) {
    fs.writeFileSync(REFERENCE, JSON.stringify(cur));
    console.log('États de référence écrits.');
  } else {
    const ref = JSON.parse(fs.readFileSync(REFERENCE, 'utf8')),
      diff = GRAINES.filter(g => ref[g] !== cur[g]);
    console.log(
      diff.length
        ? 'États modifiés pour les graines ' + diff.join(', ') + '.'
        : 'États identiques à la référence.',
    );
    if (diff.length) process.exitCode = 1;
  }
}

module.exports = { etats };
