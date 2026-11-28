// Interface chargée avec un faux document : rendu de la barre, pages, commandes, rattrapage après absence.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { loadUI } = require('./load.js');
const { empreintes, ecarts, REFERENCE } = require('./rendu.js');

const L = 72,
  H = 16;
const partie = (seed = 11, cycles = 0) => {
  const S = loadUI();
  S.ev(`G = newGame(${seed}); AWAY = null; buildPix()`);
  for (let i = 0; i < cycles; i++) S.tick();
  return S;
};
/* le tampon reste un 72x16 RVB de valeurs finies ; renvoie le nombre de pixels allumés */
const tampon = (S, quoi) => {
  const buf = S.ev('buf');
  assert.equal(buf.length, L * H * 3, quoi + ' : taille du tampon');
  let allumes = 0;
  for (let i = 0; i < buf.length; i += 3) {
    for (let c = 0; c < 3; c++)
      assert.ok(Number.isFinite(buf[i + c]) && buf[i + c] >= 0, quoi + ' : valeur ' + buf[i + c]);
    if (buf[i] + buf[i + 1] + buf[i + 2] > 30) allumes++;
  }
  return allumes;
};
const images = (S, n, dt, quoi) => {
  let max = 0;
  for (let i = 0; i < n; i++) {
    S.ev(`barFrame(${dt})`);
    max = Math.max(max, tampon(S, quoi));
  }
  assert.ok(max > 0, quoi + ' : la barre reste éteinte');
  return max;
};
const libelle = S => S.el('vname').textContent;
const lisible = (s, quoi) => {
  const m = String(s)
    .replace(/<[^>]*>/g, ' ')
    .match(/.{0,30}\b(undefined|NaN)\b.{0,30}/);
  assert.equal(m, null, quoi + ' : « ' + (m && m[0]) + ' »');
  assert.ok(!/="[^"]*\b(undefined|NaN)\b[^"]*"/.test(s), quoi + ' : attribut invalide');
};
const PAGES = ['synth', 'ops', 'logi', 'intel', 'doct', 'stat', 'dip', 'aide', 'log'];
const NOMS_VUES = ['Carte', 'Système', 'Notifications', 'Troupes', 'Ressources'];

test('barre : chaque vue produit un tampon de 72x16 sans exception', () => {
  for (const cycles of [0, 300, 900]) {
    const S = partie(11, cycles);
    S.ev('markSeen(); G.dec = []');
    for (let v = 0; v < 5; v++) {
      S.ev(`cine = null; notifQ.length = 0; setView(${v}); navT = 60`);
      images(S, 60, 0.3, NOMS_VUES[v] + ' au cycle ' + cycles);
      assert.ok(libelle(S).startsWith('Vue : ' + NOMS_VUES[v]), libelle(S));
    }
  }
});

test('barre : framePixels livre 1 152 entiers 0xRRGGBB dans un tableau réutilisé', () => {
  const S = partie(11, 200);
  S.ev('markSeen(); G.dec = []; setView(0); barFrame(0.2)');
  const a = S.ev('framePixels()'),
    buf = S.ev('buf');
  assert.equal(a.length, L * H);
  let allumes = 0;
  for (let i = 0; i < a.length; i++) {
    assert.ok(Number.isInteger(a[i]) && a[i] >= 0 && a[i] <= 0xffffff, 'pixel ' + i + ' : ' + a[i]);
    assert.equal(a[i] >> 16, Math.min(255, Math.max(0, buf[i * 3])) | 0, 'composante rouge du pixel ' + i);
    if (a[i]) allumes++;
  }
  assert.ok(allumes > 0);
  S.ev('barFrame(0.2)');
  assert.equal(S.ev('framePixels()'), a, 'le même tableau est réécrit, aucune allocation par image');
});

test('barre : la rotation automatique enchaîne les cinq vues', () => {
  const S = partie(11, 200);
  S.ev('markSeen(); G.dec = []; setView(0)');
  const vues = new Set();
  for (let i = 0; i < 400; i++) {
    S.ev('barFrame(0.25)');
    tampon(S, 'rotation');
    vues.add(libelle(S).split(' · ')[0]);
  }
  assert.deepEqual([...vues].sort(), NOMS_VUES.map(n => 'Vue : ' + n).sort());
});

test('barre : la vue système affiche chaque système connu et un écran pour un système inconnu', () => {
  const S = partie(4242, 600);
  S.ev('markSeen(); G.dec = []; setView(1); navT = 1e9');
  for (const id of S.ev('knownList()')) {
    S.ev(`zoomSys = ${id}`);
    images(S, 12, 0.7, 'système ' + id);
  }
  const inconnu = S.G.sys.find(s => !S.G.emp[0].intel[s.id]);
  if (inconnu) {
    S.ev(`zoomSys = ${inconnu.id}`);
    images(S, 3, 0.5, 'système inconnu');
  }
});

test('barre : chaque type de décision affiche ses fiches puis sa question, et se valide au clic', () => {
  const S = partie(11, 100);
  const ext = S.units(S.G.emp[0], 'ext')[0];
  const cas = {
    convoi: { u: ext.id, s: ext.loc, n: 2 },
    colonie: { a: 5, b: 9 },
    marchand: { r: 'metal', sens: 'vente' },
    sabotage: { o: 1 },
    aide: { o: 2, f: 1 },
    gisement: { s: 5, r: 'metal', amt: 800 },
    traite: { o: 2 },
    paix: { o: 1 },
    anomalie: { s: 5 },
    epave: { s: 5 },
    raid: { s: S.G.emp[0].cap, n: 3, lair: 5 },
    ultimatum: { o: 1 },
    refugies: { o: 2 },
    tempete: { s: ext.loc },
    greve: { s: S.G.emp[0].cap },
    mercenaires: {},
    percee: { a: 'prop', b: 'arme' },
    comete: {},
    transfuge: { o: 2 },
    armada: { o: 0, n: 8, s: 5 },
  };
  assert.deepEqual(Object.keys(cas).sort(), Object.keys(S.DEC).sort());
  for (const k in cas) {
    S.ev('markSeen(); G.dec = []; cine = null; notifQ.length = 0');
    S.addDec(k, cas[k]);
    S.ev('markSeen()');
    images(S, 100, 0.25, 'décision ' + k);
    assert.ok(libelle(S).startsWith('Décision : '), k + ' : ' + libelle(S));
    S.ev('wheelB(1)');
    S.ev('wheelB(1)');
    images(S, 4, 0.25, 'question ' + k);
    S.ev('cine = null; notifQ.length = 0; clickB()');
    assert.equal(S.G.dec.length, 0, k + ' validée');
  }
});

test('barre : Back reporte une décision, la suivante reprend la main', () => {
  const S = partie(11, 50);
  S.ev('markSeen(); G.dec = []; cine = null; notifQ.length = 0');
  S.addDec('epave', { s: 5 });
  S.ev('markSeen()');
  images(S, 3, 0.2, 'décision');
  S.ev('backB()');
  images(S, 3, 0.2, 'après report');
  assert.ok(libelle(S).startsWith('Vue : '), libelle(S));
  assert.equal(S.G.dec.length, 1, 'la décision attend toujours');
  images(S, 240, 0.2, 'fin du report');
  assert.ok(libelle(S).startsWith('Décision : '), 'le report dure 45 secondes');
});

test('barre : une alerte importante interrompt les vues puis rend la main', () => {
  const S = partie(11, 50);
  S.ev('markSeen(); G.dec = []; cine = null; notifQ.length = 0');
  S.ev(`log('war', "Hégémonie Vaar déclare la guerre à Ligue d'Orion.", [1, 0])`);
  images(S, 4, 0.3, 'alerte');
  assert.ok(libelle(S).startsWith('Alerte : '), libelle(S));
  images(S, 120, 0.3, 'après alerte');
  assert.ok(libelle(S).startsWith('Vue : '), libelle(S));
});

test('barre : écrans de victoire et de défaite', () => {
  for (const [e, attendu] of [
    [0, 'Victoire'],
    [2, 'Défaite'],
  ]) {
    const S = partie(11, 50);
    S.ev(`markSeen(); G.dec = []; G.winner = { e: ${e}, k: 'Porte stellaire', t: G.tick }`);
    images(S, 40, 0.3, attendu);
    assert.ok(libelle(S).startsWith(attendu), libelle(S));
  }
});

test('barre : un pas de temps négatif à la première image ne casse aucun écran', () => {
  for (const etat of ['', 'G.winner = { e: 0, k: "Ascension", t: 5 }', 'addDec("epave", { s: 5 })']) {
    const S = partie(11, 30);
    S.ev('markSeen(); G.dec = []; ' + etat);
    S.ev('barFrame(-0.02)');
    tampon(S, 'première image');
    for (let v = 0; v < 5; v++) {
      S.ev(`tt = 0; viewT = 0; setView(${v}); barFrame(-0.01)`);
      tampon(S, 'vue ' + v);
    }
  }
});

test('frise : l’écran de fin de la barre fait défiler les dates clés après le carton de victoire', () => {
  const S = partie(4242, 900);
  assert.ok(S.G.jalons.length >= 4, S.G.jalons.length + ' jalons après 900 cycles');
  S.ev(`markSeen(); G.dec = []; G.winner = { e: 0, k: 'Ascension', t: G.tick }`);
  const allumes = [];
  for (let i = 0; i < 400; i++) {
    S.ev('barFrame(0.25)');
    allumes.push(tampon(S, 'fin image ' + i));
    assert.ok(libelle(S).startsWith('Victoire'));
  }
  assert.ok(Math.min(...allumes) > 0, 'jamais éteinte');
  const h = S.ev('friseHTML()');
  lisible(h, 'frise');
  assert.ok(h.includes('<svg') && (h.match(/<li>/g) || []).length >= 4);
  assert.equal(S.ev('sampleMilestones(3)').length, 3);
  assert.equal(S.ev('sampleMilestones(3)')[0].s, 'DEPART');
});

test('barre : les commandes ne lèvent aucune exception, quelle que soit la vue', () => {
  const S = partie(11, 300);
  S.ev('markSeen(); G.dec = []');
  for (let v = 0; v < 5; v++)
    for (const cmd of [
      'wheelB(1)',
      'wheelB(-1)',
      'clickB()',
      'startB()',
      'backB()',
      'wheelB(1)',
      'clickB()',
    ]) {
      S.ev(`cine = null; setView(${v})`);
      S.ev(cmd);
      images(S, 2, 0.2, cmd + ' en vue ' + v);
    }
});

test('barre : elle lit l’état de jeu sans jamais y écrire', () => {
  const S = partie(11, 150);
  S.ev('setView(0)');
  const avant = JSON.stringify(S.G);
  for (let i = 0; i < 300; i++) S.ev('barFrame(0.2)');
  assert.equal(JSON.stringify(S.G), avant);
});

test('barre : seules les lignes de journal arrivées depuis la dernière image sont annoncées', () => {
  const S = partie(11, 30);
  S.ev('markSeen(); notifQ.length = 0; cine = null; G.dec = []');
  S.ev('barFrame(0.1)');
  assert.equal(S.ev('notifQ.length'), 0);
  S.ev(
    `log('war', "Hégémonie Vaar déclare la guerre à Ligue d'Orion.", [1, 0]); log('sci', 'Percée : Capteurs niveau 2.', [0])`,
  );
  S.ev('seeLogs()');
  assert.equal(S.ev('notifQ.length'), 2);
  assert.equal(S.ev('notifQ[0].big'), true, 'la plus ancienne des deux passe en premier');
  S.ev('seeLogs()');
  assert.equal(S.ev('notifQ.length'), 2, 'pas annoncées deux fois');
});

test('barre : l’affichage ne modifie pas la simulation', () => {
  const { hash } = require('./load.js');
  const jouer = afficher => {
    const S = partie(123, 0);
    for (let i = 0; i < 400; i++) {
      S.tick();
      if (afficher) for (let j = 0; j < 12; j++) S.ev('barFrame(0.17)');
    }
    return [S.G.rng, hash(S.G)];
  };
  assert.deepEqual(jouer(true), jouer(false));
});

test('mode discret : veille sombre, alertes importantes et décisions seulement, la molette réveille les vues', () => {
  const S = partie(11, 60);
  S.ev('markSeen(); G.dec = []; cine = null; notifQ.length = 0; navT = 0; setQuiet(true)');
  for (let i = 0; i < 20; i++) {
    S.ev('barFrame(0.3)');
    assert.ok(tampon(S, 'veille') <= 1, 'un seul point allumé en veille');
  }
  assert.ok(libelle(S).startsWith('Mode discret'), libelle(S));
  assert.equal(S.ev("localStorage.getItem('orionDiscret')"), '1');
  /* une alerte ordinaire est ignorée, une alerte importante passe */
  S.ev(`log('sci', 'Percée : Extraction niveau 2.', [0])`);
  images(S, 3, 0.3, 'après une percée');
  assert.ok(libelle(S).startsWith('Mode discret'), 'percée ignorée : ' + libelle(S));
  S.ev(`log('war', "Hégémonie Vaar déclare la guerre à Ligue d'Orion.", [1, 0])`);
  images(S, 3, 0.3, 'alerte importante');
  assert.ok(libelle(S).startsWith('Alerte : '), libelle(S));
  S.ev('cine = null; notifQ.length = 0');
  S.addDec('epave', { s: 5 });
  S.ev('markSeen()');
  images(S, 3, 0.3, 'décision');
  assert.ok(libelle(S).startsWith('Décision : '), libelle(S));
  S.ev('G.dec = []; wheelB(1)');
  images(S, 3, 0.3, 'réveil');
  assert.ok(libelle(S).startsWith('Vue : '), libelle(S));
  S.ev('navT = 0; setQuiet(false)');
  images(S, 3, 0.3, 'mode normal');
  assert.ok(libelle(S).startsWith('Vue : '), libelle(S));
});

test('tutoriel : quatorze étapes, chacune allume la barre et produit un texte lisible', () => {
  const S = partie(11, 20);
  S.ev('tutOpen()');
  assert.equal(S.ev('TUT.length'), 14);
  assert.equal(S.ev('speed'), 0, 'la partie est en pause pendant la visite');
  for (let i = 0; i < 14; i++) {
    S.ev(`tutI = ${i}; paintTut()`);
    images(S, 30, 0.3, 'étape ' + (i + 1));
    assert.ok(libelle(S).startsWith('Tutoriel : '));
    const h = S.el('tut').innerHTML;
    lisible(h, 'étape ' + (i + 1));
    assert.ok(h.includes('étape ' + (i + 1) + ' sur 14'));
    assert.equal((h.match(/<button/g) || []).length, 3, 'trois boutons à chaque étape');
  }
  S.ev('tutClose()');
  assert.equal(S.ev('speed'), 0.2, 'la vitesse d’avant la visite est rétablie');
});

test('tutoriel : la légende masquée pendant la visite revient à la fermeture', () => {
  const S = partie(11, 5);
  assert.equal(S.ev('legOpen'), true);
  S.ev('tutOpen()');
  assert.equal(S.ev('legOpen'), false);
  S.ev('tutClose()');
  assert.equal(S.ev('legOpen'), true);
  S.ev("$('legBtn').onclick(); tutOpen(); tutClose()");
  assert.equal(S.ev('legOpen'), false, 'une légende fermée par le joueur reste fermée');
});

test('pages : chaque page se construit sans « undefined » ni « NaN », à tout moment de la partie', () => {
  for (const [seed, cycles] of [
    [11, 0],
    [11, 1],
    [4242, 500],
    [90210, 1500],
  ]) {
    const S = partie(seed, cycles);
    for (const pg of PAGES) {
      S.ev(`page = '${pg}'; dirty = true; render()`);
      const h = S.el('panel').innerHTML;
      assert.ok(h.length > 200, pg + ' : page vide');
      lisible(h, pg + ' graine ' + seed + ' cycle ' + cycles);
    }
    for (const k of ['carte', 'systeme', 'notif', 'troupes', 'res']) {
      S.ev(
        `legOpen = true; view = ${['carte', 'systeme', 'notif', 'troupes', 'res'].indexOf(k)}; paintLegend(true)`,
      );
      lisible(S.el('legend').innerHTML, 'légende ' + k);
    }
  }
});

test('pages : la fiche de fin et le centre d’alertes restent lisibles', () => {
  const S = partie(4242, 800);
  lisible(S.ev('alertHTML()'), 'alertes');
  S.ev(`G.winner = { e: 0, k: 'Porte stellaire', t: G.tick }; page = 'synth'; dirty = true; render()`);
  const h = S.el('panel').innerHTML;
  assert.ok(h.includes('Victoire : porte stellaire'));
  lisible(h, 'fin');
  assert.equal(S.ev('META.wins'), 1, 'la victoire est comptée une seule fois');
  S.ev('dirty = true; render()');
  assert.equal(S.ev('META.wins'), 1);
});

test('absence : moins de 90 secondes ne rejoue rien', () => {
  const S = partie(11, 40);
  S.ev('G.saved = Date.now() - 60e3; catchUp()');
  assert.equal(S.G.tick, 40);
  assert.equal(S.ev('AWAY'), null);
});

test('vitesse : « bureau » par défaut, choix conservé d’une visite à l’autre', () => {
  const S = partie(11, 0);
  assert.equal(S.ev('speed'), 0.2);
  assert.equal(S.ev('SPEEDS.map(s => s[1]).join()'), 'Pause,Bureau,×1,×5,×20');
  S.ev('speed = 5; saveSpeed()');
  assert.equal(S.ev('loadSpeed()'), 5);
  S.ev("localStorage.setItem('orionVit', '3')");
  assert.equal(S.ev('loadSpeed()'), 0.2, 'une valeur inconnue ramène à la vitesse bureau');
});

test('absence : à la vitesse bureau, un cycle toutes les 10 secondes', () => {
  const S = partie(11, 40);
  S.ev('G.saved = Date.now() - 600e3; catchUp()');
  assert.equal(S.G.tick, 100);
  assert.equal(S.ev('AWAY.n'), 60);
});

test('absence : en pause, rien n’est rejoué ; les vitesses accélérées comptent pour ×1', () => {
  const S = partie(11, 40);
  S.ev('speed = 0; G.saved = Date.now() - 600e3; catchUp()');
  assert.equal(S.G.tick, 40);
  assert.equal(S.ev('AWAY'), null);
  S.ev('speed = 20; catchUp()');
  assert.equal(S.G.tick, 340);
});

test('absence : un cycle toutes les 2 secondes à ×1, avec un rapport chiffré', () => {
  const S = partie(11, 40);
  S.ev('speed = 1; G.saved = Date.now() - 600e3; catchUp()');
  assert.equal(S.G.tick, 340);
  const A = S.ev('AWAY');
  assert.equal(A.n, 300);
  assert.equal(A.cap, false);
  assert.ok(A.d > 0, 'des ressources ont été rapportées');
  lisible(S.ev('awayHTML()'), 'rapport d’absence');
});

test('absence : rattrapage plafonné à une heure de jeu', () => {
  const S = partie(11, 0);
  S.ev('speed = 1; G.saved = Date.now() - 6 * 3600e3; catchUp()');
  assert.ok(S.G.tick === 1800 || S.G.winner, 'cycle ' + S.G.tick);
  assert.equal(S.ev('AWAY.cap'), true);
  const B = partie(11, 0);
  B.ev('G.saved = Date.now() - 6 * 3600e3; catchUp()');
  assert.equal(B.G.tick, 360, 'une heure à la vitesse bureau');
});

test('absence : une partie terminée n’est pas rejouée', () => {
  const S = partie(11, 10);
  S.ev(`speed = 1; G.winner = { e: 0, k: 'Domination', t: 10 }; G.saved = Date.now() - 600e3; catchUp()`);
  assert.equal(S.G.tick, 10);
});

test('sauvegarde : écrite puis relue à l’identique', () => {
  const S = partie(11, 120);
  S.ev('save()');
  const relu = S.ev('load()');
  assert.equal(relu.tick, 120);
  assert.equal(JSON.stringify(relu), JSON.stringify(S.G));
});

test('non-régression du rendu : pages, légendes, tutoriel et tampons de la barre', () => {
  const d = ecarts(JSON.parse(fs.readFileSync(REFERENCE, 'utf8')), empreintes());
  assert.deepEqual(d, [], 'rendu modifié (node tests/rendu.js --ecrire si le changement est voulu)');
});
