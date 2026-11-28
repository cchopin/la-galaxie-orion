/*
 * Batterie de simulation : graines x profils de joueur, sans interface.
 * Usage : node tests/batterie.js [--graines 12] [--cycles 3000] [--workers 8] [--json chemin]
 * Écrit un résumé Markdown sur la sortie standard et le détail dans tests/sortie/.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { loadSim } = require('./load.js');

const PROFILS = ['defaut', 'agressif', 'passif', 'actif'];
const NOMS_DEC = {
  convoi: 'Convoi menacé',
  colonie: 'Site de colonie',
  marchand: 'Marchand itinérant',
  aide: 'Aide à un allié',
  gisement: 'Gisement riche',
  sabotage: 'Sabotage de porte',
  traite: 'Traité',
  paix: 'Paix',
  anomalie: 'Anomalie',
  epave: 'Épave',
  raid: 'Raid pirate',
  ultimatum: 'Ultimatum',
  refugies: 'Réfugiés',
  tempete: 'Tempête ionique',
  greve: 'Grève au chantier',
  mercenaires: 'Mercenaires',
  percee: 'Percée scientifique',
  comete: 'Comète',
  transfuge: 'Transfuge',
  armada: 'Armada du Vide',
};
const NOMS_TYPES = {
  exp: 'Explorateurs',
  ext: 'Extracteurs',
  gar: 'Gardes',
  ass: 'Assaut',
  bld: 'Constructeurs',
};
const NOMS_PROFILS = { defaut: 'Défaut', agressif: 'Agressif', passif: 'Passif', actif: 'Actif' };
const DELAI_REPONSE = 3; // cycles avant qu'un joueur actif réponde (environ 6 s à vitesse x1)
const SECONDES_PAR_CYCLE = 2; // vitesse x1 : un cycle toutes les 2 secondes

/* sonde : compte les blocages signalés au joueur (rep non abouti), sans changer le comportement */
const SONDES = `
var __sonde = { rep: null };
const __repOrig = rep;
rep = function (e, cat, ok, m) {
  if (__sonde.rep) __sonde.rep(e, cat, ok, m);
  return __repOrig(e, cat, ok, m);
};
this.__sonde = __sonde;
`;

/* réglages de doctrine appliqués en début de partie selon le profil */
function appliquerProfil(S, profil) {
  const p = S.G.emp[0];
  if (profil === 'agressif') {
    Object.assign(p.dip, { war: 'opportuniste', peace: 'jamais', temper: 'audacieuse' });
    Object.assign(p.quotas, { ass: 6, gar: 3 });
    p.prof.ass.groupe = 3;
    p.prof.ass.cible = 'colonies';
  } else if (profil === 'passif') {
    Object.assign(p.dip, { war: 'jamais', peace: 'toujours', treaty: 'toujours', temper: 'prudente' });
    Object.assign(p.quotas, { ass: 1, gar: 5 });
    p.prof.ass.cible = 'pirates';
  }
}

/* choix d'un joueur attentif : option raisonnable selon l'état */
function choixActif(S, d) {
  /* ORION_ACTIF_SANS=type1,type2 : laisse le choix par défaut pour ces décisions (mesure de l'apport de chacune) */
  if ((process.env.ORION_ACTIF_SANS || '').split(',').includes(d.k)) return d.def;
  const p = S.G.emp[0];
  const o = d.o != null ? S.G.emp[d.o] : null;
  switch (d.k) {
    case 'convoi':
      return S.units(p, 'gar').length ? 1 : 0;
    case 'raid':
      /* défendre si les gardes sont au moins aussi nombreux que les pillards, sinon payer si possible */
      return S.units(p, 'gar').length >= d.n ? 0 : p.res.credits >= S.ev('raidTribute()') ? 1 : 0;
    case 'refugies':
      return p.res.energie >= 80 ? 0 : 1;
    case 'greve':
      return p.res.credits >= 100 ? 0 : 1;
    case 'mercenaires':
      return p.res.credits >= 220 ? 0 : 1;
    case 'transfuge':
      return 1;
    case 'tempete':
    case 'percee':
    case 'comete':
      return 0;
    case 'armada':
      /* visée, la Ligue fortifie si elle a le métal, sinon mobilise ; spectatrice, elle attend */
      if (d.o !== 0) return 2;
      return p.res.metal >= 150 ? 0 : p.res.credits >= 150 ? 1 : 2;
    case 'ultimatum':
      /* payer face à plus fort que soi, refuser sinon */
      return S.combatPow(p) < S.combatPow(o) * 0.9 && p.res.credits >= S.ev('ultimatumTribute()') ? 0 : 1;
    case 'marchand':
      return (d.sens === 'vente' ? p.res[d.r] >= d.q_ : p.res.credits >= d.pr) ? 0 : 1;
    case 'sabotage':
      return p.res.credits >= 150 ? 0 : 1;
    case 'aide':
      return p.res.metal >= 80 && p.res.credits >= 40 ? 0 : 1;
    case 'paix':
      return S.combatPow(p) < S.combatPow(o) * 1.3 ? 0 : 1;
    case 'colonie':
    case 'gisement':
    case 'traite':
    case 'anomalie':
    case 'epave':
      return 0;
    default:
      return d.def;
  }
}

/* invariants : renvoie la liste des écarts constatés */
function invariants(S) {
  const G = S.G,
    ecarts = [];
  for (const e of S.majors())
    for (const k of S.RES) {
      const v = e.res[k];
      if (!Number.isFinite(v)) ecarts.push(e.sh + ' ' + k + ' non fini');
      else if (v < -1e-6) ecarts.push(e.sh + ' ' + k + ' négatif (' + v.toFixed(2) + ')');
      else if (v > S.stockCap(e, k) + 1e-6) ecarts.push(e.sh + ' ' + k + ' au-dessus du plafond');
    }
  for (const u of G.units) {
    if (!(u.hp > 0) || !Number.isFinite(u.hp)) ecarts.push('unité ' + u.id + ' points de vie invalides');
    else if (u.hp > u.max + 1e-6) ecarts.push('unité ' + u.id + ' points de vie au-dessus du maximum');
    if (!G.sys[u.loc]) ecarts.push('unité ' + u.id + ' position invalide');
    if (u.t === 'ext' && u.emp < 4) {
      if (!(u.cargo >= 0) || u.cargo > S.extCap(G.emp[u.emp]) + 1e-6)
        ecarts.push('extracteur ' + u.id + ' cargaison invalide (' + u.cargo + ')');
    }
  }
  for (const s of G.sys) {
    if (!(s.integ >= 0 && s.integ <= 100)) ecarts.push(s.n + ' intégrité invalide');
    for (const st of s.sites)
      if (st.max && !(st.amt >= -1e-6 && st.amt <= st.max + 1e-6)) ecarts.push(s.n + ' réserve invalide');
  }
  if (G.dec.length > 5) ecarts.push('plus de 5 décisions en attente');
  return ecarts;
}

/* rang du joueur : empires majeurs vivants classés au score, les anéantis en dernier */
function rangJoueur(S) {
  const L = S.G.emp.slice(0, 4).map(e => ({ id: e.id, v: e.alive ? S.score(e) : -1 }));
  L.sort((a, b) => b.v - a.v);
  return L.findIndex(x => x.id === 0) + 1;
}

/* avancement de l'empire le plus avancé sur chaque voie de victoire, de 0 à 1 */
function avancement(S) {
  const G = S.G,
    E = G.emp.slice(0, 4).filter(e => e.alive),
    max = f => Math.max(0, ...E.map(f));
  return {
    domination: max(e => S.own(e).length) / Math.ceil(G.sys.length * S.ev('PART_DOMINATION')),
    ascension: max(e => S.TECH.reduce((a, t) => a + e.tech[t.k], 0)) / (S.TECH.length * S.ev('TMAX')),
    porte: max(e => e.gate.ph) / S.GATE.length,
  };
}

/* message de blocage générique : chiffres et noms de systèmes remplacés */
function genericite(S, m) {
  let r = m.replace(/\d+/g, 'N');
  for (const s of S.G.sys) if (r.includes(s.n)) r = r.split(s.n).join('X');
  return r;
}

function quantile(v, q) {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b),
    i = (s.length - 1) * q,
    a = Math.floor(i);
  return s[a] + (s[Math.min(a + 1, s.length - 1)] - s[a]) * (i - a);
}

function jouer(seed, profil, maxCycles, niveau = 0) {
  const S = loadSim(SONDES);
  S.newGame(seed, niveau, niveau);
  appliquerProfil(S, profil);
  const G = () => S.G,
    p = S.G.emp[0];
  const blocages = {};
  S.ctx.__sonde.rep = (e, cat, ok, m) => {
    if (e.id !== 0 || ok) return;
    const k = cat + ' : ' + genericite(S, m);
    blocages[k] = (blocages[k] || 0) + 1;
  };
  const vues = new Set(),
    creations = [],
    parType = {},
    inactif = {},
    presence = {},
    durees = [];
  let premiereColonie = null,
    sansAttente = 0,
    sansAttenteMax = 0,
    nbEcarts = 0,
    sauvegardeMax = 0;
  const exemples = [];
  for (let i = 0; i < maxCycles && !G().winner; i++) {
    const t0 = process.hrtime.bigint();
    S.tick();
    durees.push(Number(process.hrtime.bigint() - t0) / 1e6);
    const t = G().tick;
    for (const d of G().dec)
      if (!vues.has(d.id)) {
        vues.add(d.id);
        creations.push(t);
        parType[d.k] = (parType[d.k] || 0) + 1;
      }
    sansAttente = G().dec.length ? 0 : sansAttente + 1;
    sansAttenteMax = Math.max(sansAttenteMax, sansAttente);
    if (profil === 'actif')
      for (const d of [...G().dec]) if (t - d.t >= DELAI_REPONSE) S.decide(d.id, choixActif(S, d));
    if (premiereColonie == null && S.own(p).length >= 2) premiereColonie = t;
    for (const u of S.units(p)) {
      presence[u.t] = (presence[u.t] || 0) + 1;
      if (!u.m && !u.path.length) inactif[u.t] = (inactif[u.t] || 0) + 1;
    }
    if (t % 10 === 0) {
      const ec = invariants(S);
      nbEcarts += ec.length;
      for (const x of ec) if (exemples.length < 5) exemples.push('C' + t + ' ' + x);
    }
    if (t % 500 === 0) sauvegardeMax = Math.max(sauvegardeMax, JSON.stringify(G()).length);
  }
  const fin = G().tick,
    sauvegarde = JSON.stringify(G()).length;
  sauvegardeMax = Math.max(sauvegardeMax, sauvegarde);
  let creux = creations.length ? creations[0] : fin;
  for (let i = 1; i < creations.length; i++) creux = Math.max(creux, creations[i] - creations[i - 1]);
  if (creations.length) creux = Math.max(creux, fin - creations[creations.length - 1]);
  const w = G().winner;
  return {
    seed,
    profil,
    fin,
    vainqueur: w ? G().emp[w.e].sh : null,
    joueurGagne: !!w && w.e === 0,
    victoire: w ? w.k : 'Aucune',
    joueurVivant: p.alive,
    rang: rangJoueur(S),
    premiereColonie,
    colonies: S.own(p).length,
    voies: avancement(S),
    coloniesPerdues: S.sx(p).captL,
    crise: G().crise ? { cible: G().emp[G().crise.e].sh, debut: G().crise.t0, etat: G().crise.etat } : null,
    aneantis: G()
      .emp.slice(0, 4)
      .filter(e => !e.alive)
      .map(e => e.sh),
    unitesPerdues: p.stats.lostU,
    guerres: S.ev('G.log.filter(l => /déclare la guerre/.test(l.m)).length'),
    captures: G()
      .emp.slice(0, 4)
      .reduce((a, e) => a + S.sx(e).capt, 0),
    decisions: creations.length,
    decisionsPar1000: (creations.length * 1000) / Math.max(1, fin),
    parType,
    creux,
    sansAttenteMax,
    inactif: Object.fromEntries(Object.keys(presence).map(k => [k, (inactif[k] || 0) / presence[k]])),
    blocages,
    sauvegarde,
    sauvegardeMax,
    tickMoyen: durees.reduce((a, b) => a + b, 0) / Math.max(1, durees.length),
    tickP95: quantile(durees, 0.95),
    tickMax: Math.max(0, ...durees),
    ecarts: nbEcarts,
    exemples,
  };
}

/* ---------- agrégation et rendu ---------- */
const f1 = n => (n == null ? '-' : (Math.round(n * 10) / 10).toLocaleString('fr-FR'));
const f0 = n => (n == null ? '-' : Math.round(n).toLocaleString('fr-FR'));
const pc = n => (n == null ? '-' : Math.round(n * 100) + ' %');
const med = v =>
  quantile(
    v.filter(x => x != null),
    0.5,
  );
const compter = (L, f) => L.reduce((o, x) => ((o[f(x)] = (o[f(x)] || 0) + 1), o), {});
const liste = o =>
  Object.entries(o)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => k + ' ' + v)
    .join(', ');

function ligneProfil(nom, L) {
  const fins = L.filter(r => r.victoire !== 'Aucune').map(r => r.fin);
  return (
    '| ' +
    [
      nom,
      L.length,
      L.filter(r => r.joueurGagne).length,
      L.filter(r => !r.joueurVivant).length,
      fins.length ? f0(med(fins)) + ' (' + f0(Math.min(...fins)) + ' à ' + f0(Math.max(...fins)) + ')' : '-',
      fins.length ? f0((med(fins) * SECONDES_PAR_CYCLE) / 60) + ' min' : '-',
      f1(med(L.map(r => r.rang))),
      f0(med(L.map(r => r.premiereColonie))),
      f1(med(L.map(r => r.decisionsPar1000))),
      f0(med(L.map(r => r.creux))),
      f0(med(L.map(r => r.sansAttenteMax))),
    ].join(' | ') +
    ' |'
  );
}

function resume(R, opts) {
  const out = [];
  out.push('# Batterie de simulation');
  out.push('');
  out.push(
    opts.graines +
      ' graines x ' +
      PROFILS.length +
      ' profils, ' +
      opts.cycles +
      ' cycles au plus, niveau de campagne ' +
      opts.niveau +
      (opts.niveau ? ' (rivaux renforcés, héritage de ' + opts.niveau + ' victoires)' : '') +
      '. Durées à vitesse x1 (' +
      SECONDES_PAR_CYCLE +
      ' s par cycle).',
  );
  out.push('');
  out.push('## Issue des parties');
  out.push('');
  out.push('- Types de victoire : ' + liste(compter(R, r => r.victoire)) + '.');
  out.push('- Vainqueurs : ' + liste(compter(R, r => r.vainqueur || 'aucun')) + '.');
  out.push('- Rang du joueur : ' + liste(compter(R, r => r.rang + 'e')) + '.');
  out.push('- Joueur anéanti : ' + R.filter(r => !r.joueurVivant).length + ' parties sur ' + R.length + '.');
  out.push(
    '- Pression subie par la Ligue : au moins une colonie perdue dans ' +
      R.filter(r => r.coloniesPerdues > 0).length +
      ' parties sur ' +
      R.length +
      ', ' +
      f1(med(R.map(r => r.unitesPerdues))) +
      ' unités perdues par partie en médiane.',
  );
  out.push('');
  out.push(
    '| Profil | Parties | Victoires Ligue | Ligue anéantie | Cycle de fin, médiane (min à max) | Durée x1 | Rang médian | 1re colonie | Décisions /1 000 c. | Plus long creux | Plus long temps sans décision en attente |',
  );
  out.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const pr of PROFILS)
    out.push(
      ligneProfil(
        NOMS_PROFILS[pr],
        R.filter(r => r.profil === pr),
      ),
    );
  out.push(ligneProfil('Ensemble', R));
  out.push('');
  out.push('Types de victoire par profil :');
  out.push('');
  for (const pr of PROFILS)
    out.push(
      '- ' +
        NOMS_PROFILS[pr] +
        ' : ' +
        liste(
          compter(
            R.filter(r => r.profil === pr),
            r => r.victoire,
          ),
        ) +
        '.',
    );
  const crises = R.filter(r => r.crise);
  out.push(
    '- Crise de fin de partie : ' +
      crises.length +
      ' parties sur ' +
      R.length +
      (crises.length
        ? ', début au cycle ' +
          f0(med(crises.map(r => r.crise.debut))) +
          ' en médiane. Cibles : ' +
          liste(compter(crises, r => r.crise.cible)) +
          '. Issue : ' +
          liste(compter(crises, r => r.crise.etat)) +
          '. Empires anéantis : ' +
          (liste(
            compter(
              R.flatMap(r => r.aneantis),
              x => x,
            ),
          ) || 'aucun') +
          '.'
        : '.'),
  );
  out.push('');
  out.push(
    'Avancement de l’empire le plus avancé sur chaque voie en fin de partie (médiane, puis quartiles) :',
  );
  out.push('');
  for (const [k, nom] of [
    ['domination', 'Domination'],
    ['ascension', 'Ascension'],
    ['porte', 'Porte stellaire'],
  ]) {
    const v = R.map(r => r.voies[k]);
    out.push(
      '- ' + nom + ' : ' + pc(med(v)) + ' (' + pc(quantile(v, 0.25)) + ' à ' + pc(quantile(v, 0.75)) + ').',
    );
  }
  out.push(
    '- Guerres déclarées par partie : médiane ' +
      f1(med(R.map(r => r.guerres))) +
      ' ; colonies capturées par partie : médiane ' +
      f1(med(R.map(r => r.captures))) +
      '.',
  );
  out.push('');
  out.push('## Décisions');
  out.push('');
  const types = {};
  for (const r of R) for (const k in r.parType) types[k] = (types[k] || 0) + r.parType[k];
  const cyclesTot = R.reduce((a, r) => a + r.fin, 0);
  const decisionsTot = Object.values(types).reduce((a, b) => a + b, 0);
  out.push('| Type | Total | Pour 1 000 cycles | Part |');
  out.push('|---|---|---|---|');
  for (const [k, v] of Object.entries(types).sort((a, b) => b[1] - a[1]))
    out.push(
      '| ' +
        (NOMS_DEC[k] || k) +
        ' | ' +
        v +
        ' | ' +
        f1((v * 1000) / cyclesTot) +
        ' | ' +
        pc(v / decisionsTot) +
        ' |',
    );
  out.push('');
  out.push(
    'Plus long creux sans nouvelle décision, par partie : médiane ' +
      f0(med(R.map(r => r.creux))) +
      ', quartiles ' +
      f0(
        quantile(
          R.map(r => r.creux),
          0.25,
        ),
      ) +
      ' et ' +
      f0(
        quantile(
          R.map(r => r.creux),
          0.75,
        ),
      ) +
      ', 9e décile ' +
      f0(
        quantile(
          R.map(r => r.creux),
          0.9,
        ),
      ) +
      ', maximum ' +
      f0(Math.max(...R.map(r => r.creux))) +
      ' cycles.',
  );
  out.push('');
  out.push('## Unités inactives (joueur)');
  out.push('');
  out.push('Part des cycles où une unité n’a ni mission ni trajet, médiane sur les parties.');
  out.push('');
  out.push('| Type | Défaut | Agressif | Passif | Actif | Ensemble |');
  out.push('|---|---|---|---|---|---|');
  for (const t of ['exp', 'ext', 'gar', 'ass', 'bld'])
    out.push(
      '| ' +
        NOMS_TYPES[t] +
        ' | ' +
        [...PROFILS.map(pr => R.filter(r => r.profil === pr)), R]
          .map(L => pc(med(L.map(r => r.inactif[t]))))
          .join(' | ') +
        ' |',
    );
  out.push('');
  out.push('## Blocages les plus fréquents (joueur)');
  out.push('');
  const bl = {};
  for (const r of R) for (const k in r.blocages) bl[k] = (bl[k] || 0) + r.blocages[k];
  out.push('Un blocage est compté à chaque cycle où il est signalé dans le journal des ordres.');
  out.push('');
  out.push('| Blocage | Cycles signalés | Pour 1 000 cycles |');
  out.push('|---|---|---|');
  for (const [k, v] of Object.entries(bl)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10))
    out.push('| ' + k + ' | ' + f0(v) + ' | ' + f1((v * 1000) / cyclesTot) + ' |');
  out.push('');
  out.push('## Ressources techniques');
  out.push('');
  out.push(
    '- Sauvegarde JSON en fin de partie : médiane ' +
      f0(med(R.map(r => r.sauvegarde)) / 1024) +
      ' Kio, maximum ' +
      f0(Math.max(...R.map(r => r.sauvegardeMax)) / 1024) +
      ' Kio.',
  );
  out.push(
    '- Temps par cycle : moyenne médiane ' +
      f1(med(R.map(r => r.tickMoyen))) +
      ' ms, 95e centile médian ' +
      f1(med(R.map(r => r.tickP95))) +
      ' ms, pire cycle ' +
      f1(Math.max(...R.map(r => r.tickMax))) +
      ' ms (' +
      opts.workers +
      ' processus en parallèle).',
  );
  const ec = R.reduce((a, r) => a + r.ecarts, 0);
  out.push(
    '- Invariants (contrôlés tous les 10 cycles) : ' +
      (ec
        ? ec +
          ' écarts. Exemples : ' +
          R.flatMap(r => r.exemples.map(x => 'graine ' + r.seed + ' ' + r.profil + ' ' + x))
            .slice(0, 6)
            .join(' ; ') +
          '.'
        : 'aucun écart.'),
  );
  return out.join('\n') + '\n';
}

function lireOptions() {
  const a = process.argv.slice(2),
    v = (k, d) => {
      const i = a.indexOf('--' + k);
      return i >= 0 ? a[i + 1] : d;
    };
  return {
    graines: +v('graines', 12),
    cycles: +v('cycles', 3000),
    niveau: +v('niveau', 0),
    workers: +v('workers', Math.max(1, Math.min(8, os.cpus().length - 1))),
    sortie: v('sortie', path.join(__dirname, 'sortie')),
  };
}

async function principal() {
  const opts = lireOptions();
  const taches = [];
  for (let i = 0; i < opts.graines; i++)
    for (const pr of PROFILS)
      taches.push({ seed: 1000 + i * 7919, profil: pr, cycles: opts.cycles, niveau: opts.niveau });
  const R = [];
  let suivante = 0;
  const t0 = Date.now();
  await new Promise((ok, ko) => {
    let actifs = 0;
    const lancer = () => {
      if (suivante >= taches.length) {
        if (!actifs) ok();
        return;
      }
      const tache = taches[suivante++];
      actifs++;
      const w = new Worker(__filename, { workerData: tache });
      w.once('message', r => {
        R.push(r);
        process.stderr.write('\r' + R.length + ' / ' + taches.length + ' parties');
      });
      w.once('error', ko);
      w.once('exit', () => {
        actifs--;
        lancer();
      });
    };
    for (let i = 0; i < opts.workers; i++) lancer();
  });
  process.stderr.write(' en ' + Math.round((Date.now() - t0) / 1000) + ' s\n');
  R.sort((a, b) => a.seed - b.seed || PROFILS.indexOf(a.profil) - PROFILS.indexOf(b.profil));
  const md = resume(R, opts);
  fs.mkdirSync(opts.sortie, { recursive: true });
  fs.writeFileSync(path.join(opts.sortie, 'batterie.json'), JSON.stringify(R, null, 1));
  fs.writeFileSync(path.join(opts.sortie, 'batterie.md'), md);
  process.stdout.write(md);
  if (R.some(r => r.ecarts)) process.exitCode = 1;
}

if (isMainThread) principal();
else parentPort.postMessage(jouer(workerData.seed, workerData.profil, workerData.cycles, workerData.niveau));

module.exports = { jouer, invariants, choixActif };
