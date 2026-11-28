/*
 * Poids de l'état de jeu : taille de la sauvegarde JSON par partie de l'état, et estimation du tas occupé.
 * Usage : node tests/etat.js [--graine 1000] [--cycles 500,1000,1500] [--appareil]
 * --appareil applique les limites prévues pour la barre (historiques courts) avant de jouer.
 *
 * L'estimation du tas compte ce qu'un moteur JavaScript embarqué doit allouer : un en-tête par objet ou tableau,
 * une case par propriété ou élément, huit octets par nombre non entier, la longueur de chaque chaîne.
 * C'est un ordre de grandeur pour comparer deux versions, pas une mesure sur l'appareil.
 */
const { loadSim } = require('./load.js');

const OCTETS = { objet: 16, case: 8, flottant: 8, chaine: 8 };

/* parcours de l'état : nombre d'objets, de cases, de flottants, de caractères, et estimation en octets */
function peser(valeur, acc = { objets: 0, cases: 0, flottants: 0, caracteres: 0, chaines: 0 }) {
  if (valeur === null || valeur === undefined || typeof valeur === 'boolean') return acc;
  if (typeof valeur === 'number') {
    if (!Number.isInteger(valeur)) acc.flottants++;
    return acc;
  }
  if (typeof valeur === 'string') {
    acc.chaines++;
    acc.caracteres += valeur.length;
    return acc;
  }
  acc.objets++;
  const elements = Array.isArray(valeur) ? valeur : Object.values(valeur);
  acc.cases += elements.length;
  for (const x of elements) peser(x, acc);
  return acc;
}
const tas = p =>
  p.objets * OCTETS.objet +
  p.cases * OCTETS.case +
  p.flottants * OCTETS.flottant +
  p.chaines * OCTETS.chaine +
  p.caracteres;

function mesurer(G) {
  const parts = {};
  for (const cle of Object.keys(G)) {
    if (cle === 'emp') continue;
    parts[cle] = G[cle];
  }
  /* les empires sont détaillés : renseignement, journal des ordres, statistiques, le reste */
  const champsEmpire = ['intel', 'rep', 'sx'];
  for (const champ of champsEmpire) parts['emp.' + champ] = G.emp.map(e => e[champ]);
  parts['emp.autres'] = G.emp.map(e =>
    Object.fromEntries(Object.entries(e).filter(([k]) => !champsEmpire.includes(k))),
  );
  const lignes = Object.entries(parts)
    .map(([cle, v]) => ({ cle, json: v === undefined ? 0 : JSON.stringify(v).length, tas: tas(peser(v)) }))
    .sort((a, b) => b.tas - a.tas);
  return { json: JSON.stringify(G).length, tas: tas(peser(G)), lignes };
}

const kio = n => (n / 1024).toFixed(1).replace('.', ',');
function rapport(G, titre) {
  const m = mesurer(G),
    out = [];
  out.push('### ' + titre, '');
  out.push('Sauvegarde JSON : ' + kio(m.json) + ' Kio. Tas estimé : ' + kio(m.tas) + ' Kio.', '');
  out.push('| Partie de l’état | JSON (Kio) | Tas estimé (Kio) | Part du tas |', '|---|---|---|---|');
  for (const l of m.lignes.filter(x => x.tas > 300))
    out.push(
      '| `' +
        l.cle +
        '` | ' +
        kio(l.json) +
        ' | ' +
        kio(l.tas) +
        ' | ' +
        Math.round((l.tas / m.tas) * 100) +
        ' % |',
    );
  return out.join('\n') + '\n';
}

function principal() {
  const a = process.argv.slice(2),
    v = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
    graine = +v('graine', 1000),
    cycles = String(v('cycles', '500,1000,1500')).split(',').map(Number),
    appareil = a.includes('--appareil');
  const S = loadSim();
  S.newGame(graine);
  if (appareil) S.ev('setLimits')({ hist: 30, log: 30, rep: 10, jalons: 20 });
  const out = ['## Poids de l’état' + (appareil ? ', limites de l’appareil' : ''), ''];
  for (const fin of cycles) {
    while (S.G.tick < fin && !S.G.winner) S.tick();
    out.push(rapport(S.G, 'Graine ' + graine + ', cycle ' + S.G.tick));
  }
  process.stdout.write(out.join('\n'));
}

if (require.main === module) principal();
module.exports = { mesurer, peser, tas };
