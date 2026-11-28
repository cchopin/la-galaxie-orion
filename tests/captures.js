/*
 * Captures d'écran du README, prises sur index.html avec une partie fixée.
 * Usage : node tests/captures.js    écrit les images dans docs/images/
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RACINE = path.join(__dirname, '..');
const SORTIE = path.join(RACINE, 'docs', 'images');
const GRAINE = 1000,
  CYCLES = 700;
const pause = ms => new Promise(r => setTimeout(r, ms));

async function lancer() {
  try {
    return await chromium.launch({ channel: 'chrome', headless: true });
  } catch (e) {
    return chromium.launch({ headless: true });
  }
}

/* la page ne rend globales que ses fonctions : l'état se lit par la sauvegarde, le reste passe par les boutons */
const etat = page =>
  page.evaluate(() => {
    save();
    return JSON.parse(localStorage.getItem('orion3'));
  });
const clic = async (page, id, attente = 350) => {
  await page.locator('#' + id).click();
  await pause(attente);
};
/* prépare une partie reproductible, en pause, sans tutoriel, sans décision ni alerte en attente */
async function preparer(page) {
  await page.addInitScript(() => {
    localStorage.setItem('orionTut', '1');
    localStorage.setItem('orionVit', '0');
  });
  await page.goto('file://' + path.join(RACINE, 'index.html'));
  await page.evaluate(
    ([graine, cycles]) => {
      newGame(graine);
      for (let i = 0; i < cycles; i++) tick();
    },
    [GRAINE, CYCLES],
  );
  const G = await etat(page);
  await page.evaluate(
    ids => {
      ids.forEach(id => decide(id, 0));
      buildPix();
    },
    G.dec.map(d => d.id),
  );
  await page.locator('#nav [data-pg="synth"]').click();
  await pause(300);
  return G;
}
const barre = (page, nom) => page.locator('#bar').screenshot({ path: path.join(SORTIE, nom) });
const ecran = (page, nom) => page.screenshot({ path: path.join(SORTIE, nom) });

async function principal() {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await lancer();
  const contexte = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await contexte.newPage();
  const G = await preparer(page);

  /* la légende de la barre est masquée pour laisser voir le contenu des pages */
  await clic(page, 'legBtn', 150);
  /* molette : un système est sélectionné sur la carte ; clic : zoom ; Start : vues suivantes */
  await clic(page, 'vR');
  await clic(page, 'vR');
  await ecran(page, 'tableau-de-bord.png');
  await barre(page, 'barre-carte.png');
  await clic(page, 'bOK', 500);
  await barre(page, 'barre-systeme.png');
  await clic(page, 'bStart');
  await clic(page, 'bStart');
  await barre(page, 'barre-troupes.png');
  await clic(page, 'bStart');
  await barre(page, 'barre-ressources.png');

  /* décision : un cran de molette affiche la question et l'option sélectionnée */
  await page.evaluate(cap => addDec('raid', { s: cap, n: 4, lair: 5 }), G.emp[0].cap);
  await pause(400);
  await clic(page, 'vR');
  await barre(page, 'barre-decision.png');
  await clic(page, 'bOK');

  for (const [pg, nom] of [
    ['stat', 'statistiques.png'],
    ['doct', 'doctrine.png'],
    ['logi', 'economie.png'],
  ]) {
    await page.locator('#nav [data-pg="' + pg + '"]').click();
    await pause(300);
    await ecran(page, nom);
  }

  /* alerte importante : le carton s'affiche pendant les deux premières secondes */
  await page.evaluate(() => {
    buildPix();
    log('war', "Hégémonie Vaar déclare la guerre à Ligue d'Orion.", [1, 0]);
  });
  await pause(1500);
  await barre(page, 'barre-alerte.png');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#nav [data-pg="synth"]').click();
  await pause(400);
  await ecran(page, 'mobile.png');
  await nav.close();
  for (const f of fs.readdirSync(SORTIE))
    console.log(f.padEnd(26), Math.round(fs.statSync(path.join(SORTIE, f)).size / 1024) + ' Kio');
}

principal().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
