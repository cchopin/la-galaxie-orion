/*
 * Empreintes de rendu : HTML de chaque page, légendes, tutoriel et tampons de la barre, pour des parties fixées.
 * Sert de non-régression pendant un refactoring de l'interface : rien de ce qui est affiché ne doit changer.
 * Usage : node tests/rendu.js            compare avec tests/golden-rendu.json
 *         node tests/rendu.js --ecrire   régénère la référence après un changement voulu de l'affichage
 */
const fs = require('fs');
const path = require('path');
const { loadUI, fnv } = require('./load.js');

const REFERENCE = path.join(__dirname, 'golden-rendu.json');
const PARTIES = [
  [11, 0],
  [11, 400],
  [4242, 1000],
];
const PAGES = ['pgSynth', 'pgOps', 'pgLogi', 'pgIntel', 'pgDoct', 'pgStat', 'pgDip', 'pgAide', 'pgLog'];
const VUES = ['vMap', 'vSys', 'vNotif', 'vTroops', 'vRes'];
const LEGENDES = ['carte', 'systeme', 'notif', 'troupes', 'res', 'dec', 'alerte', 'veille'];
const IMAGES = 40,
  PAS = 0.35;

/* les espaces insécables de toLocaleString varient selon la version d'ICU */
const html = s => fnv(String(s).replace(/[  ]/g, ' '));

/* paramètres valides pour construire chaque type de décision dans l'état courant */
const PARAMS_DEC = `(() => {
  const p = G.emp[0], u = units(p, 'ext')[0] || units(p)[0];
  const L = [5, 9];
  return {
    convoi: { u: u.id, s: u.loc, n: 2 }, colonie: { a: L[0], b: L[1] }, marchand: { r: 'metal', sens: 'vente' },
    sabotage: { o: 1 }, aide: { o: 2, f: 1 }, gisement: { s: L[0], r: 'metal', amt: 800 }, traite: { o: 2 },
    paix: { o: 1 }, anomalie: { s: L[0] }, epave: { s: L[0] },
    raid: { s: p.cap, n: 3, lair: L[1] }, ultimatum: { o: 1 }, refugies: { o: 2 }, tempete: { s: u.loc },
    greve: { s: p.cap }, mercenaires: {}, percee: { a: 'prop', b: 'arme' }, comete: {}, transfuge: { o: 2 },
    armada: { o: 0, n: 8, s: L[0] },
  };
})()`;

/* joue IMAGES images d'un écran de la barre et renvoie l'empreinte de tous les tampons */
function filmer(S, appel, images = IMAGES) {
  S.ev('__h = 2166136261');
  for (let i = 0; i < images; i++) {
    S.ev(
      `tt += ${PAS}; buf.fill(0); ${appel};
       for (let i = 0; i < buf.length; i++) __h = Math.imul(__h ^ Math.round(buf[i]), 16777619);`,
    );
  }
  return (S.ev('__h') >>> 0).toString(16);
}
const RAZ =
  'tt=0;viewT=0;notifT=0;notifI=0;navT=0;selSys=null;zoomSys=G.emp[0].cap;sysT=0;sysLast=null;' +
  'cine=null;notifQ.length=0;decT=0;decShown=null;decTouch=0;decSel=0;gap=0';

function empreintesPartie(S, seed, cycles) {
  const E = {};
  S.ev(`G = newGame(${seed}); AWAY = null; buildPix()`);
  for (let i = 0; i < cycles; i++) S.tick();
  for (const pg of PAGES) E[pg] = html(S.ev(pg + '()'));
  for (const v of VUES) {
    S.ev(RAZ);
    E[v] = filmer(S, `viewT += ${PAS}; ${v}(${PAS})`);
  }
  S.ev(RAZ + ';selSys=G.emp[0].cap;navT=99');
  E.vMapSelection = filmer(S, `vMap(${PAS})`, 6);
  const params = S.ev(PARAMS_DEC);
  for (const k of Object.keys(S.DEC)) {
    S.ev(`__d = { id: 9000, k: '${k}', ...${JSON.stringify(params[k])}, t: G.tick, ttl: 17 };
          Object.assign(__d, DEC.${k}.mk(__d))`);
    S.ev(RAZ);
    E['fiches ' + k] = filmer(S, `vDec(__d, ${PAS})`);
    S.ev(RAZ + ';decTouch=1e9;decSel=1');
    E['question ' + k] = filmer(S, `vDec(__d, ${PAS})`, 4);
  }
  return E;
}

function empreintesCommunes(S) {
  const E = {};
  S.ev('G = newGame(11); AWAY = null; buildPix()');
  for (let i = 0; i < 300; i++) S.tick();
  S.ev('legOpen = true');
  for (const k of LEGENDES) {
    S.ev(`legKey = null; navT = 0; quiet = ${k === 'veille'}; view = ${Math.max(0, LEGENDES.indexOf(k)) % 5};
          cine = ${k === 'alerte' ? '{}' : 'null'};
          G.dec = ${k === 'dec' ? '[{ id: 1, def: 0 }]' : '[]'}; snooze = 0; paintLegend(true)`);
    E['légende ' + k] = html(S.el('legend').innerHTML);
  }
  S.ev('cine = null; G.dec = []; view = 0; quiet = false');
  S.ev(`${RAZ}; quiet = true`);
  E.veille = filmer(S, `barFrame(${PAS}); tt -= ${PAS}`, 8);
  S.ev('quiet = false');
  E.legendeCarte = html(S.ev('mapLegendFull()'));
  S.ev('tutOpen()');
  for (let i = 0; i < S.ev('TUT.length'); i++) {
    S.ev(`tutI = ${i}; paintTut(); ${RAZ}`);
    E['tutoriel ' + (i + 1)] = html(S.el('tut').innerHTML) + ' ' + filmer(S, `tutDraw(${PAS})`, 20);
  }
  S.ev('tutClose()');
  S.ev(`${RAZ}; log('war', 'Hégémonie Vaar déclare la guerre à Ligue d\\'Orion.', [1, 0]); seeLogs()`);
  E.alerte = filmer(S, `barFrame(${PAS}); tt -= ${PAS}`, 30);
  E.libelleAlerte = html(S.el('vname').textContent);
  /* repères permanents : guerre en cours et décision reportée avec Back */
  S.ev(`${RAZ}; G.log.forEach(l => (l._s = 1)); G.emp[0].status[1] = G.emp[1].status[0] = 'guerre';
        addDec('epave', { s: 5 }); G.log.forEach(l => (l._s = 1)); barFrame(0.1); backB(); setView(3); navT = 99`);
  E.reperes = filmer(S, `barFrame(${PAS}); tt -= ${PAS}`, 12);
  S.ev(`${RAZ}; G.dec = []; G.winner = { e: 0, k: 'Porte stellaire', t: G.tick }`);
  E.finVictoire = html(S.ev('endHTML()'));
  E.barreVictoire = filmer(S, `barFrame(${PAS}); tt -= ${PAS}`, 20);
  S.ev(`${RAZ}; G.winner = { e: 2, k: 'Domination', t: G.tick }`);
  E.finDefaite = html(S.ev('endHTML()'));
  E.barreDefaite = filmer(S, `barFrame(${PAS}); tt -= ${PAS}`, 20);
  S.ev(`AWAY = { sec: 4000, n: 1800, cap: true, d: 1234, c: -1, w: 2, l: 1, lu: 3, dec: 4, bn: 5 }`);
  E.absence = html(S.ev('awayHTML()'));
  return E;
}

function empreintes() {
  const S = loadUI(),
    E = {};
  for (const [seed, cycles] of PARTIES)
    E['graine ' + seed + ' cycle ' + cycles] = empreintesPartie(S, seed, cycles);
  E.commun = empreintesCommunes(S);
  return E;
}

/* liste lisible des écarts entre deux jeux d'empreintes */
function ecarts(ref, cur) {
  const out = [];
  for (const g of new Set([...Object.keys(ref), ...Object.keys(cur)]))
    for (const k of new Set([...Object.keys(ref[g] || {}), ...Object.keys(cur[g] || {})]))
      if ((ref[g] || {})[k] !== (cur[g] || {})[k]) out.push(g + ' / ' + k);
  return out;
}

if (require.main === module) {
  const cur = empreintes();
  if (process.argv.includes('--ecrire')) {
    fs.writeFileSync(REFERENCE, JSON.stringify(cur, null, 1) + '\n');
    console.log('Référence de rendu écrite.');
  } else {
    const d = ecarts(JSON.parse(fs.readFileSync(REFERENCE, 'utf8')), cur);
    console.log(d.length ? 'Rendu modifié :\n- ' + d.join('\n- ') : 'Rendu identique à la référence.');
    if (d.length) process.exitCode = 1;
  }
}

module.exports = { empreintes, ecarts, REFERENCE };
