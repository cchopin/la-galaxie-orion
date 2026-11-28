/*
 * Parcours d'interface (Playwright) sur index.html.
 * Usage : node tests/parcours.js [--visible] [--sortie dossier]
 * Tutoriel complet, clic sur tous les boutons de chaque page, commandes de la barre, décisions,
 * rechargement, rapport d'absence, écrans de fin, puis contrôle de chaque page à 1 440, 1 024, 768 et 390 px.
 * Échec si erreur console, « undefined » ou « NaN » affiché, débordement horizontal ou bouton de tutoriel déplacé.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RACINE = path.join(__dirname, '..');
const URL = 'file://' + path.join(RACINE, 'index.html');
const LARGEURS = [1440, 1024, 768, 390];
const PAGES = ['synth', 'ops', 'logi', 'intel', 'doct', 'stat', 'dip', 'aide', 'log'];
const ETAPES_TUTO = 14;
const MAX_CLICS_PAR_PAGE = 250;
/* une partie relancée tourne déjà à vitesse x1 quand le test la contrôle : quelques cycles sont tolérés */
const CYCLES_DE_DEMARRAGE = 5;

const args = process.argv.slice(2);
const SORTIE = args.includes('--sortie')
  ? args[args.indexOf('--sortie') + 1]
  : path.join(__dirname, 'sortie', 'parcours');
const anomalies = [];
const journal = [];
let etape = 'démarrage',
  navigateur = null;
const signaler = (type, detail) => anomalies.push({ etape, type, detail: String(detail).slice(0, 600) });
const noter = m => journal.push(m);
const pause = ms => new Promise(r => setTimeout(r, ms));

async function lancerNavigateur() {
  const headless = !args.includes('--visible');
  try {
    return await chromium.launch({ channel: 'chrome', headless });
  } catch (e) {
    return chromium.launch({ headless });
  }
}

/* ---------- contrôles exécutés dans la page ---------- */
function controleTexte() {
  const t = document.body.innerText,
    m = t.match(/.{0,40}\b(undefined|NaN)\b.{0,40}/g) || [];
  const attrs = (document.body.innerHTML.match(/="[^"]*\b(undefined|NaN)\b[^"]*"/g) || []).slice(0, 5);
  return { texte: m.slice(0, 5), attributs: attrs };
}
function controleDebordement() {
  const W = document.documentElement.clientWidth,
    sorties = [];
  const rogne = el => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement)
      if (getComputedStyle(p).overflowX !== 'visible') return true;
    return false;
  };
  const nom = el =>
    el.tagName.toLowerCase() +
    (el.id ? '#' + el.id : '') +
    (el.className && typeof el.className === 'string'
      ? '.' + el.className.trim().split(/\s+/).join('.')
      : '');
  for (const el of document.querySelectorAll('body *')) {
    if (getComputedStyle(el).position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if ((r.right > W + 1 || r.left < -1) && !rogne(el))
      sorties.push(nom(el) + ' (droite ' + Math.round(r.right) + ')');
  }
  return { largeur: W, defilement: document.documentElement.scrollWidth - W, sorties: sorties.slice(0, 6) };
}
function pixelsAllumes() {
  const c = document.getElementById('bar'),
    d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4 * 7) if (d[i] + d[i + 1] + d[i + 2] > 90) n++;
  return n;
}

async function verifier(page, quoi, { debordement = false } = {}) {
  const t = await page.evaluate(controleTexte);
  for (const x of t.texte) signaler('texte', quoi + ' : « ' + x + ' »');
  for (const x of t.attributs) signaler('attribut', quoi + ' : ' + x);
  if (debordement) {
    const d = await page.evaluate(controleDebordement);
    if (d.defilement > 1) signaler('débordement', quoi + ' : la page défile de ' + d.defilement + ' px');
    for (const x of d.sorties) signaler('débordement', quoi + ' à ' + d.largeur + ' px : ' + x);
  }
}
const libelleBarre = page => page.locator('#vname').textContent();
/* une alerte passe avant tout autre écran de la barre : Back la ferme */
async function fermerAlertes(page) {
  for (let i = 0; i < 12; i++) {
    if (!(await libelleBarre(page)).startsWith('Alerte')) return;
    await page.locator('#bBack').click();
    await pause(120);
  }
}
const etat = page =>
  page.evaluate(() => {
    save();
    return JSON.parse(localStorage.getItem('orion3'));
  });
const ecrireEtat = (page, G) => page.evaluate(g => localStorage.setItem('orion3', JSON.stringify(g)), G);

/* ---------- étapes ---------- */
async function tutoriel(page, largeur) {
  etape = 'tutoriel à ' + largeur + ' px';
  await page.locator('#tut').waitFor({ state: 'visible' });
  let ref = null;
  for (let i = 0; i < ETAPES_TUTO; i++) {
    const entete = await page.locator('#tut .tuth .mut').textContent();
    if (!entete.includes('étape ' + (i + 1) + ' sur ' + ETAPES_TUTO))
      signaler('tutoriel', 'en-tête inattendu : ' + entete);
    const boites = [];
    /* Précédent, Suivant ou Terminer, Quitter : toujours trois boutons, dans cet ordre */
    const boutons = page.locator('#tut .tnav button');
    if ((await boutons.count()) !== 3) signaler('tutoriel', 'trois boutons attendus à l’étape ' + (i + 1));
    for (let k = 0; k < 3; k++) boites.push(await boutons.nth(k).boundingBox());
    const pos = boites.map(b => (b ? Math.round(b.x) + ',' + Math.round(b.y) : '-')).join(' ');
    if (ref == null) ref = pos;
    else if (pos !== ref)
      signaler('tutoriel', 'boutons déplacés à l’étape ' + (i + 1) + ' : ' + pos + ' au lieu de ' + ref);
    await pause(250);
    if ((await page.evaluate(pixelsAllumes)) < 5) signaler('barre', 'barre éteinte à l’étape ' + (i + 1));
    await verifier(page, 'tutoriel étape ' + (i + 1));
    await boutons.nth(1).click();
  }
  if (await page.locator('#tut').isVisible())
    signaler('tutoriel', 'le tutoriel reste affiché après « Terminer »');
  noter('Tutoriel parcouru à ' + largeur + ' px : ' + ETAPES_TUTO + ' étapes, boutons à ' + ref + '.');
}

async function allerPage(page, pg) {
  await page.locator('#nav [data-pg="' + pg + '"]').click();
  await page.waitForTimeout(80);
}

async function cliquerTout(page, pg) {
  etape = 'page ' + pg;
  await allerPage(page, pg);
  await verifier(page, 'page ' + pg + ' à l’ouverture');
  let clics = 0;
  for (let i = 0; clics < MAX_CLICS_PAR_PAGE; i++) {
    const boutons = page.locator('#panel button:not([data-next])');
    if (i >= (await boutons.count())) break;
    const b = boutons.nth(i);
    if (!(await b.isVisible()) || (await b.isDisabled())) continue;
    try {
      await b.click({ timeout: 2000 });
      clics++;
    } catch (e) {
      signaler('clic', 'bouton ' + i + ' : ' + e.message.split('\n')[0]);
    }
  }
  const selects = page.locator('#panel select');
  for (let i = 0; i < (await selects.count()); i++) {
    const s = selects.nth(i),
      valeurs = await s.locator('option').evaluateAll(o => o.map(x => x.value));
    for (const v of valeurs) {
      await s.selectOption(v);
      clics++;
    }
  }
  const curseurs = page.locator('#panel input[type=range]');
  for (let i = 0; i < (await curseurs.count()); i++) {
    const c = curseurs.nth(i);
    const max = await c.getAttribute('max');
    await c.fill(max);
    clics++;
  }
  const cases = page.locator('#panel input[type=checkbox]');
  for (let i = 0; i < (await cases.count()); i++) {
    await cases.nth(i).click();
    await cases.nth(i).click();
    clics += 2;
  }
  if (pg === 'aide') {
    for (const q of ['traité', 'zzzz', '']) await page.locator('#aideq').fill(q);
    clics += 3;
  }
  if (pg === 'intel') {
    const s = page.locator('#panel [data-sys]');
    for (let i = 0; i < Math.min(4, await s.count()); i++) {
      await s
        .nth(i * 3)
        .click({ force: true })
        .catch(() => {});
      clics++;
    }
  }
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await verifier(page, 'page ' + pg + ' après les clics');
  noter('Page ' + pg + ' : ' + clics + ' actions.');
}

async function commandesBarre(page) {
  etape = 'commandes de la barre';
  await page.locator('#speed [data-sp="0"]').click();
  await fermerAlertes(page);
  const ids = [
    'vL',
    'vR',
    'vR',
    'bOK',
    'vR',
    'bOK',
    'bBack',
    'bStart',
    'bStart',
    'bStart',
    'bStart',
    'bStart',
    'bBack',
  ];
  const vues = new Set();
  for (const id of ids) {
    await page.locator('#' + id).click();
    await pause(150);
    vues.add((await libelleBarre(page)).split(' · ')[0]);
  }
  for (const k of ['ArrowRight', 'ArrowLeft', 'Enter', 'Escape', ' ']) {
    await page.keyboard.press(k);
    await pause(100);
  }
  await verifier(page, 'barre');
  noter(
    'Commandes de la barre : ' +
      ids.length +
      ' clics et 5 touches, écrans vus : ' +
      [...vues].join(', ') +
      '.',
  );
}

async function decisionsBarre(page) {
  etape = 'décisions sur la barre';
  await page.locator('#speed [data-sp="0"]').click();
  let G = await etat(page);
  await page.evaluate(
    ids => ids.forEach(id => decide(id, 0)),
    G.dec.map(d => d.id),
  );
  G = await etat(page);
  const ext = G.units.find(u => u.emp === 0 && u.t === 'ext'),
    libres = G.sys.filter(s => s.owner === null).map(s => s.id),
    autre = G.sys[libres[0]].id;
  const cas = [
    ['convoi', { u: ext.id, s: ext.loc, n: 2 }],
    ['colonie', { a: libres[0], b: libres[1] }],
    ['marchand', { r: 'metal', sens: 'vente' }],
    ['marchand', { r: 'cristaux', sens: 'achat' }],
    ['sabotage', { o: 1 }],
    ['aide', { o: 2, f: 1 }],
    ['gisement', { s: autre, r: 'metal', amt: 800 }],
    ['traite', { o: 2 }],
    ['paix', { o: 1 }],
    ['anomalie', { s: autre }],
    ['epave', { s: autre }],
    ['raid', { s: G.emp[0].cap, n: 3, lair: autre }],
    ['ultimatum', { o: 1 }],
    ['refugies', { o: 2 }],
    ['tempete', { s: ext.loc }],
    ['greve', { s: G.emp[0].cap }],
    ['mercenaires', {}],
    ['percee', { a: 'prop', b: 'arme' }],
    ['comete', {}],
    ['transfuge', { o: 2 }],
    ['armada', { o: 0, n: 8, s: autre }],
  ];
  let ok = 0;
  for (const [k, p] of cas) {
    await page.evaluate(([k, p]) => addDec(k, p), [k, p]);
    let lab = '';
    for (let n = 0; n < 20; n++) {
      lab = await libelleBarre(page);
      if (lab.startsWith('Décision')) break;
      if (lab.startsWith('Alerte')) await page.locator('#bOK').click();
      await pause(120);
    }
    if (!lab.startsWith('Décision')) {
      signaler('décision', k + ' : la barre affiche « ' + lab + ' »');
      continue;
    }
    await pause(400);
    await page.locator('#vR').click();
    await pause(150);
    await page.locator('#vR').click();
    await pause(150);
    if ((await page.evaluate(pixelsAllumes)) < 5) signaler('barre', 'barre éteinte sur la décision ' + k);
    await verifier(page, 'décision ' + k);
    await page.locator('#bOK').click();
    await pause(150);
    const reste = await page.evaluate(() => (save(), JSON.parse(localStorage.getItem('orion3')).dec.length));
    if (reste) signaler('décision', k + ' : toujours en attente après validation');
    else ok++;
  }
  /* report avec Back */
  await page.evaluate(() => addDec('epave', { s: 0 }));
  await pause(400);
  /* une alerte née des décisions précédentes (guerre déclarée) passerait devant et absorberait Back */
  await fermerAlertes(page);
  await pause(200);
  await page.locator('#bBack').click();
  await pause(200);
  const apres = await libelleBarre(page);
  if (apres.startsWith('Décision')) signaler('décision', 'Back ne reporte pas la décision');
  G = await etat(page);
  await page.evaluate(
    ids => ids.forEach(id => decide(id, 0)),
    G.dec.map(d => d.id),
  );
  noter(
    'Décisions : ' +
      ok +
      ' sur ' +
      cas.length +
      ' affichées puis validées depuis la barre, report par Back vérifié.',
  );
}

async function barreLaterale(page) {
  etape = 'barre latérale';
  for (const v of ['5', '20', '0.2', '0', '1']) await page.locator('#speed [data-sp="' + v + '"]').click();
  if ((await page.evaluate(() => localStorage.getItem('orionVit'))) !== '1')
    signaler('vitesse', 'la vitesse choisie n’est pas conservée');
  const visible = await page.locator('#legend').isVisible();
  await page.locator('#legBtn').click();
  if ((await page.locator('#legend').isVisible()) === visible)
    signaler('légende', 'le bouton ne bascule pas la légende');
  await page.locator('#legBtn').click();
  if ((await page.locator('#legend').isVisible()) !== visible)
    signaler('légende', 'le bouton ne rétablit pas la légende');
  await page.locator('#tutBtn').click();
  await page.locator('#tut [data-tut="x"]').first().click();
  /* mode discret : la barre passe en veille, puis revient */
  await page.locator('#speed [data-sp="0"]').click();
  /* une décision en attente passe devant la veille : la file est vidée d'abord */
  const enAttente = (await etat(page)).dec.map(d => d.id);
  await page.evaluate(ids => ids.forEach(id => decide(id, 0)), enAttente);
  await fermerAlertes(page);
  await page.locator('#discBtn').click();
  for (let i = 0; i < 30 && !(await libelleBarre(page)).startsWith('Mode discret'); i++) {
    await fermerAlertes(page);
    await pause(1000);
  }
  if (!(await libelleBarre(page)).startsWith('Mode discret'))
    signaler('mode discret', 'la barre ne passe pas en veille : ' + (await libelleBarre(page)));
  await verifier(page, 'mode discret');
  await page.locator('#discBtn').click();
  await page.locator('#speed [data-sp="1"]').click();
  await verifier(page, 'barre latérale');
  noter('Barre latérale : vitesses, légende, réouverture du tutoriel.');
}

async function rechargements(page) {
  etape = 'rechargement';
  await page.locator('#speed [data-sp="0"]').click();
  const avant = (await etat(page)).tick;
  await page.reload();
  await page.waitForTimeout(400);
  const apres = (await etat(page)).tick;
  if (apres < avant) signaler('rechargement', 'cycle ' + apres + ' après rechargement au lieu de ' + avant);
  if (await page.locator('#tut').isVisible())
    signaler('rechargement', 'le tutoriel se rouvre après rechargement');
  await verifier(page, 'après rechargement');
  etape = 'rapport d’absence';
  await page.locator('#speed [data-sp="1"]').click();
  const G = await etat(page);
  G.saved = Date.now() - 10 * 60 * 1000;
  await ecrireEtat(page, G);
  await page.evaluate(() => removeEventListener('visibilitychange', save));
  await page.reload();
  await page.waitForTimeout(400);
  const absence = page.locator('.card.away');
  if (!(await absence.count())) signaler('absence', 'pas de rapport d’absence après 10 minutes');
  else {
    await verifier(page, 'rapport d’absence', { debordement: true });
    await page.locator('[data-away]').click();
    if (await page.locator('.card.away').count()) signaler('absence', 'le rapport ne se ferme pas');
  }
  const t2 = (await etat(page)).tick;
  noter(
    'Rechargement : cycle ' +
      avant +
      ' conservé (' +
      apres +
      '). Absence de 10 min rejouée jusqu’au cycle ' +
      t2 +
      '.',
  );
}

async function finDePartie(page, modif, nom, fermer) {
  etape = 'écran de fin : ' + nom;
  const G = await etat(page);
  modif(G);
  G.saved = Date.now();
  await ecrireEtat(page, G);
  await page.evaluate(() => removeEventListener('visibilitychange', save));
  await page.reload();
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    tick();
    render();
  });
  await pause(400);
  await fermerAlertes(page);
  await pause(200);
  if (!(await page.locator('.card.end').count())) signaler('fin', nom + ' : pas de carte de fin');
  const lab = await libelleBarre(page);
  if (!/^(Victoire|Défaite)/.test(lab)) signaler('fin', nom + ' : la barre affiche « ' + lab + ' »');
  await verifier(page, 'fin ' + nom, { debordement: true });
  await fs.promises.writeFile(
    path.join(SORTIE, 'fin-' + nom + '.png'),
    await page.locator('#bar').screenshot(),
  );
  if (fermer === 'barre') {
    /* une alerte encore en file peut passer devant l'écran de fin : le clic la ferme, le suivant lance la galaxie */
    for (let i = 0; i < 8 && (await page.locator('.card.end').count()); i++) {
      await page.locator('#bOK').click();
      await pause(250);
    }
  } else await page.locator('[data-next]').click();
  await pause(300);
  const t = (await etat(page)).tick;
  if (t > CYCLES_DE_DEMARRAGE || (await page.locator('.card.end').count()))
    signaler('fin', nom + ' : la galaxie suivante ne démarre pas');
  noter(
    'Fin de partie « ' +
      nom +
      ' » affichée, galaxie suivante lancée depuis ' +
      (fermer === 'barre' ? 'la barre' : 'la page') +
      '.',
  );
}

async function largeurs(page) {
  for (const w of LARGEURS) {
    etape = 'largeur ' + w + ' px';
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(150);
    for (const pg of PAGES) {
      await allerPage(page, pg);
      await verifier(page, 'page ' + pg, { debordement: true });
      await page.screenshot({ path: path.join(SORTIE, w + '-' + pg + '.png'), fullPage: true });
    }
    noter('Largeur ' + w + ' px : ' + PAGES.length + ' pages contrôlées.');
  }
}

async function principal() {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = (navigateur = await lancerNavigateur());
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  ctx.setDefaultTimeout(5000);
  /* la page ne doit rien charger du réseau : toute requête hors du fichier local est une anomalie */
  await ctx.route(/^https?:/, r => {
    signaler('réseau', r.request().url());
    return r.abort();
  });
  const page = await ctx.newPage();
  page.on('pageerror', e =>
    signaler('erreur JavaScript', e.message + ' | ' + String(e.stack).split('\n').slice(1, 5).join(' | ')),
  );
  page.on('console', m => {
    /* le seul avertissement toléré vient de la lecture du canevas par ce script */
    if (m.type() === 'error' || (m.type() === 'warning' && !/willReadFrequently/.test(m.text())))
      signaler('console ' + m.type(), m.text());
  });
  const t0 = Date.now();
  await page.goto(URL);
  for (const f of ['tick', 'addDec', 'decide', 'save', 'render'])
    if (!(await page.evaluate(n => typeof window[n] === 'function', f)))
      throw new Error('fonction globale absente : ' + f);
  await tutoriel(page, 1440);
  etape = 'simulation';
  await page.evaluate(() => {
    for (let i = 0; i < 700; i++) tick();
    render();
  });
  noter('Simulation avancée de 700 cycles.');
  for (const pg of PAGES) await cliquerTout(page, pg);
  await barreLaterale(page);
  await commandesBarre(page);
  await decisionsBarre(page);
  await rechargements(page);
  await largeurs(page);
  etape = 'tutoriel étroit';
  await page.setViewportSize({ width: 390, height: 900 });
  await page.locator('#tutBtn').click();
  await tutoriel(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });
  await finDePartie(page, G => (G.emp[0].gate.ph = 5), 'victoire', 'barre');
  await finDePartie(page, G => (G.emp[0].alive = false), 'defaite', 'page');
  etape = 'nouvelle partie';
  await page.locator('#newg').click();
  await page.locator('#newg').click();
  await pause(200);
  if ((await etat(page)).tick > CYCLES_DE_DEMARRAGE)
    signaler('nouvelle partie', 'le bouton ne relance pas la partie');
  noter('Nouvelle partie par double clic sur le bouton.');
  await nav.close();
  const duree = Math.round((Date.now() - t0) / 1000);
  const md = rapport(duree);
  fs.writeFileSync(path.join(SORTIE, 'parcours.md'), md);
  fs.writeFileSync(path.join(SORTIE, 'parcours.json'), JSON.stringify({ anomalies, journal }, null, 1));
  process.stdout.write(md);
  if (anomalies.length) process.exitCode = 1;
}

function rapport(duree) {
  const out = [
    '# Parcours d’interface',
    '',
    'Durée : ' + duree + ' s. Captures dans ' + path.relative(RACINE, SORTIE) + '.',
    '',
  ];
  out.push('## Étapes', '', ...journal.map(x => '- ' + x), '');
  out.push('## Anomalies', '');
  if (!anomalies.length) out.push('Aucune anomalie.');
  else {
    const parType = {};
    for (const a of anomalies) (parType[a.type] = parType[a.type] || []).push(a);
    for (const [t, L] of Object.entries(parType)) {
      out.push('### ' + t + ' (' + L.length + ')', '');
      const vus = new Set();
      for (const a of L) {
        const k = a.detail;
        if (vus.has(k)) continue;
        vus.add(k);
        out.push('- ' + a.etape + ' : ' + a.detail);
        if (vus.size >= 12) break;
      }
      out.push('');
    }
  }
  return out.join('\n') + '\n';
}

principal().catch(async e => {
  console.error('Parcours interrompu à l’étape « ' + etape + ' » :', e);
  if (navigateur) await navigateur.close().catch(() => {});
  process.exitCode = 2;
});
