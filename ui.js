/* ---------- tableau de bord ---------- */
const $ = id => document.getElementById(id);
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const rgb = (c, a = 1) => 'rgba(' + c.map(Math.round).join(',') + ',' + a + ')';
const KC = {
  war: [240, 106, 93],
  col: [80, 190, 255],
  sci: [110, 170, 255],
  dip: [232, 180, 80],
  evt: [160, 168, 190],
  dec: [255, 140, 100],
  int: [120, 210, 190],
};
const KN = {
  war: 'Combat',
  col: 'Colonies',
  sci: 'Recherche',
  dip: 'Diplomatie',
  evt: 'Événement',
  dec: 'Décision',
  int: 'Renseignement',
};
const CATN = { prod: 'Production', ext: 'Logistique', ass: 'Assaut', bld: 'Construction', dip: 'Diplomatie' };
const RELN = {
  propre: 'Contrôlé',
  amical: 'Allié',
  neutre: 'Neutre',
  hostile: 'Hostile',
  inconnu: 'Inconnu',
};
const RELH = {
  propre: '#50beff',
  amical: '#5ae182',
  neutre: '#9aa0b0',
  hostile: '#ff4e42',
  inconnu: '#3a4052',
};
const fmt = n => Math.round(n).toLocaleString('fr-FR');
const dec1 = n =>
  (Math.round(n * 10) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pct = n => Math.round(n * 100) + ' %';
const sg = n => (n >= 0 ? '+' : '−') + (Math.abs(n) < 10 ? dec1(Math.abs(n)) : fmt(Math.abs(n)));
function load() {
  try {
    const s = localStorage.getItem('orion3');
    if (s) {
      const g = JSON.parse(s);
      if (g && g.v === 3) return g;
    }
  } catch (e) {}
  return null;
}
function save() {
  try {
    G.saved = Date.now();
    localStorage.setItem('orion3', JSON.stringify(G));
  } catch (e) {}
}
let META = { lvl: 0, wins: 0, games: 0, leg: 0 };
try {
  const s = localStorage.getItem('orionMeta');
  if (s) META = Object.assign(META, JSON.parse(s));
} catch (e) {}
function saveMeta() {
  try {
    localStorage.setItem('orionMeta', JSON.stringify(META));
  } catch (e) {}
}
function endCheck() {
  if (!G.winner || G.rec) return;
  G.rec = 1;
  META.games++;
  if (G.winner.e === 0) {
    META.wins++;
    META.lvl++;
    META.leg++;
  }
  saveMeta();
  G.dec = [];
  save();
  dirty = true;
}
function nextGalaxy() {
  G = newGame(Math.floor(Math.random() * 1e9), META.lvl, META.leg);
  AWAY = null;
  buildPix();
  save();
  dirty = true;
  render();
}
let AWAY = null;
function catchUp() {
  if (!G.saved || G.winner) return;
  const sec = (Date.now() - G.saved) / 1000;
  if (sec < 90) return;
  const n = Math.min(1800, Math.floor(sec / 2));
  const p = G.emp[0],
    X = sx(p),
    tot = () => RES.reduce((a, k) => a + p.stats.deliv[k], 0),
    b = {
      t: G.tick,
      d: tot(),
      c: own(p).length,
      w: X.won,
      l: X.lostB,
      lu: p.stats.lostU,
      dec: X.decAuto,
      bn: Object.values(X.bld).reduce((a, v) => a + v, 0),
    };
  for (let i = 0; i < n && !G.winner; i++) tick();
  for (const l of G.log) l._s = 1;
  AWAY = {
    sec,
    n: G.tick - b.t,
    cap: sec / 2 > 1800,
    d: tot() - b.d,
    c: own(p).length - b.c,
    w: X.won - b.w,
    l: X.lostB - b.l,
    lu: p.stats.lostU - b.lu,
    dec: X.decAuto - b.dec,
    bn: Object.values(X.bld).reduce((a, v) => a + v, 0) - b.bn,
  };
}
const durTxt = s =>
  s >= 7200
    ? Math.round(s / 3600) + ' heures'
    : s >= 3600
      ? '1 heure'
      : Math.max(1, Math.round(s / 60)) + ' minutes';
function awayHTML() {
  if (!AWAY) return '';
  const A = AWAY,
    it = [
      [fmt(A.n), 'cycles écoulés'],
      [fmtK(A.d), 'ressources rapportées'],
      [A.bn, 'bâtiments construits'],
      [(A.c >= 0 ? '+' : '−') + Math.abs(A.c), 'colonies'],
      [A.w + ' / ' + A.l, 'combats gagnés / perdus'],
      [A.lu, 'unités perdues'],
      [A.dec, 'décisions prises par défaut'],
    ];
  return (
    '<section class="card away"><header class="ch"><h3>Rapport d\'absence</h3><span class="mut sm">' +
    durTxt(A.sec) +
    ' hors ligne' +
    (A.cap ? ', simulation limitée à 1 800 cycles' : '') +
    '</span></header><div class="hb3">' +
    it.map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') +
    '</div><button class="fixb" data-away="1">Compris</button></section>'
  );
}
function endHTML() {
  if (!G.winner) return '';
  const w = G.winner,
    p = P(),
    X = sx(p),
    me = w.e === 0,
    e = G.emp[w.e];
  const it = [
    [fmt(w.t), 'cycles'],
    [own(p).length, 'colonies'],
    [fmtK(RES.reduce((a, k) => a + p.stats.deliv[k], 0)), 'ressources rapportées'],
    [Object.values(X.bld).reduce((a, v) => a + v, 0), 'bâtiments'],
    [X.won + ' / ' + X.lostB, 'combats gagnés / perdus'],
    [p.gate.ph + ' / ' + GATE.length, 'phases de la porte'],
    [TECH.reduce((a, t) => a + p.tech[t.k], 0), 'niveaux de recherche'],
    [META.wins + ' / ' + META.games, 'victoires en campagne'],
  ];
  return (
    '<section class="card end ' +
    (me ? 'win' : 'lose') +
    '"><header class="ch"><h3>' +
    (me ? 'Victoire' : 'Défaite') +
    ' : ' +
    esc(w.k.toLowerCase()) +
    (me ? '' : ' de ' + esc(e.n)) +
    '</h3><span class="mut sm">Galaxie ' +
    META.games +
    ' terminée au cycle ' +
    w.t +
    '</span></header><p class="sm">' +
    (me
      ? "La Ligue d'Orion l'emporte. La prochaine galaxie sera plus disputée (niveau " +
        META.lvl +
        ') et la Ligue y démarre avec un héritage de ressources.'
      : 'La simulation est arrêtée. Le niveau de campagne reste à ' +
        META.lvl +
        ' : la prochaine galaxie repart sur les mêmes bases.') +
    '</p><div class="hb3">' +
    it.map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') +
    '</div><button class="fixb" data-next="1">Galaxie suivante</button> <span class="mut sm">ou un clic sur la barre</span></section>'
  );
}
G = load() || newGame(Math.floor(Math.random() * 1e9));
let page = 'synth',
  speed = 1,
  acc = 0,
  dirty = true,
  logF = 'tout',
  uF = 'tous',
  sortK = 't',
  siteF = 'tous',
  intF = 'tous';
const SPEEDS = [
  [0, 'Pause'],
  [1, '×1'],
  [5, '×5'],
  [20, '×20'],
];
const PAGES = [
  ['synth', 'Synthèse', 'M3 3h6v6H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 11h6v6H3z'],
  ['ops', 'Opérations', 'M10 2l7 4v8l-7 4-7-4V6z'],
  ['logi', 'Économie et logistique', 'M2 13h3l3-8 4 10 3-6h3'],
  ['intel', 'Renseignement', 'M10 4c5 0 8 6 8 6s-3 6-8 6-8-6-8-6 3-6 8-6zm0 3a3 3 0 100 6 3 3 0 000-6z'],
  ['doct', 'Doctrine', 'M4 4h12M4 10h12M4 16h7'],
  ['stat', 'Statistiques', 'M3 17V9h3v8zM8.5 17V3h3v14zM14 17v-5h3v5z'],
  ['dip', 'Diplomatie', 'M3 10l4-4 3 3 3-3 4 4-7 7z'],
  ['aide', 'Aide', 'M10 2a8 8 0 100 16 8 8 0 000-16zM8 8a2 2 0 113 1.7c-.6.4-1 .8-1 1.6M10 14v.5'],
  ['log', 'Journal', 'M5 3h10v14H5zM8 7h4M8 10h4M8 13h4'],
];
const P = () => G.emp[0];
function nav() {
  $('nav').innerHTML = PAGES.map(
    ([k, l, d]) =>
      '<button data-pg="' +
      k +
      '" class="' +
      (k === page ? 'on' : '') +
      '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="' +
      d +
      '"/></svg><span>' +
      l +
      '</span>' +
      (k === 'intel' ? '<em id="nbStale"></em>' : '') +
      '</button>',
  ).join('');
}
$('nav').onclick = e => {
  const b = e.target.closest('[data-pg]');
  if (b) {
    page = b.dataset.pg;
    dirty = true;
    nav();
    render();
    window.scrollTo && window.scrollTo({ top: 0 });
  }
};
$('speed').innerHTML = SPEEDS.map(([v, l]) => '<button data-sp="' + v + '">' + l + '</button>').join('');
$('speed').onclick = e => {
  const b = e.target.closest('[data-sp]');
  if (b) {
    speed = +b.dataset.sp;
    paintSpeed();
  }
};
function paintSpeed() {
  for (const b of $('speed').children) b.classList.toggle('on', +b.dataset.sp === speed);
}
let ngT = 0;
$('newg').onclick = () => {
  if (performance.now() - ngT < 3000) {
    nextGalaxy();
    $('newg').textContent = 'Nouvelle partie';
  } else {
    ngT = performance.now();
    $('newg').textContent = 'Confirmer';
    setTimeout(() => ($('newg').textContent = 'Nouvelle partie'), 3000);
  }
};
const chip = (t, c) => '<span class="chip" style="--c:' + c + '">' + esc(t) + '</span>';
const meter = (v, c) =>
  '<span class="meter"><i style="width:' + clamp(v, 0, 1) * 100 + '%;background:' + c + '"></i></span>';
const ecol = e => rgb(e.col);

/* ---------- assistants HTML ---------- */
/* en-tête de colonne : 'Titre', '>Titre aligné à droite', ou une balise <th> complète */
const th = h =>
  h[0] === '<' ? h : h[0] === '>' ? '<th class="r">' + h.slice(1) + '</th>' : '<th>' + h + '</th>';
/* tableau défilant, empilé en fiches sous 600 px ; rows est une liste de lignes déjà construites */
const table = (heads, rows) =>
  '<div class="scroll"><table class="stack"><thead><tr>' +
  heads.map(th).join('') +
  '</tr></thead><tbody>' +
  rows.join('') +
  '</tbody></table></div>';
/* ligne de tableau : chaque cellule est un contenu, ou [contenu, classe] ; attrs s'ajoute à la balise <tr> */
const tr = (cells, attrs = '') =>
  '<tr' +
  attrs +
  '>' +
  cells
    .map(c => (Array.isArray(c) ? '<td class="' + c[1] + '">' + c[0] + '</td>' : '<td>' + c + '</td>'))
    .join('') +
  '</tr>';
/* tuiles chiffrées : liste de [libellé, valeur] */
const mini = pairs =>
  '<div class="mini">' +
  pairs.map(([label, value]) => '<div><span>' + label + '</span><b>' + value + '</b></div>').join('') +
  '</div>';
/* boutons segmentés : options [valeur, libellé], attribut data-<attr>, valeur active */
const segments = (attr, options, current, cls = 'seg sm2', tag = 'div') =>
  '<' +
  tag +
  ' class="' +
  cls +
  '">' +
  options
    .map(
      ([value, label]) =>
        '<button data-' +
        attr +
        '="' +
        value +
        '" class="' +
        (String(current) === String(value) ? 'on' : '') +
        '">' +
        label +
        '</button>',
    )
    .join('') +
  '</' +
  tag +
  '>';
/* compteur à deux boutons : attributs du bouton moins, du bouton plus, valeur affichée */
const stepper = (minus, plus, value) =>
  '<span class="stp"><button ' +
  minus +
  ' aria-label="Moins">−</button><output>' +
  value +
  '</output><button ' +
  plus +
  ' aria-label="Plus">+</button></span>';
/* coût lisible : « 40 métal, 10 énergie » */
const costText = cost =>
  Object.entries(cost)
    .map(([k, v]) => v + ' ' + RL[k].toLowerCase())
    .join(', ');

/* séries */
const ST = () => G.stat;
function win(n) {
  const s = ST();
  return [s[Math.max(0, s.length - 1 - n)], s[s.length - 1]];
}
function rateSeries(k, step = 12) {
  const s = ST(),
    out = [];
  for (let i = step; i < s.length; i += 1) {
    const a = s[i - step],
      b = s[i];
    out.push(
      k === 'lost'
        ? (b.lost - a.lost) / (b.t - a.t)
        : RES.reduce((x, r) => x + (k === 'all' || k === r ? b.deliv[r] - a.deliv[r] : 0), 0) / (b.t - a.t),
    );
  }
  return out;
}
function spark(vals, col, w = 110, h = 28) {
  if (vals.length < 2) return '<svg class="spk" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
  const mn = Math.min(...vals),
    mx = Math.max(...vals),
    r = mx - mn || 1;
  const pts = vals.map(
    (v, i) => ((i / (vals.length - 1)) * w).toFixed(1) + ',' + (h - 2 - ((v - mn) / r) * (h - 4)).toFixed(1),
  );
  return (
    '<svg class="spk" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" preserveAspectRatio="none"><polyline points="' +
    pts.join(' ') +
    '" fill="none" stroke="' +
    col +
    '" stroke-width="1.5" vector-effect="non-scaling-stroke"/><polygon points="0,' +
    h +
    ' ' +
    pts.join(' ') +
    ' ' +
    w +
    ',' +
    h +
    '" fill="' +
    col +
    '" opacity=".12"/></svg>'
  );
}
function lineChart(series, h = 200, unit = '') {
  const all = series.flatMap(s => s.v).filter(v => v != null);
  if (all.length < 4) return '<p class="mut sm">Les courbes apparaissent après quelques cycles.</p>';
  const W_ = 640,
    mx = Math.max(1e-6, ...all),
    n = Math.max(...series.map(s => s.v.length));
  let g = '';
  for (let i = 0; i <= 4; i++) {
    const y = 6 + ((h - 16) * i) / 4;
    g +=
      '<line x1="0" x2="' +
      W_ +
      '" y1="' +
      y +
      '" y2="' +
      y +
      '" stroke="#202534" vector-effect="non-scaling-stroke"/>';
  }
  const lines = series
    .map(s => {
      const pts = s.v
        .map((v, i) => (v == null ? null : [(i / (n - 1)) * W_, 6 + (h - 16) * (1 - v / mx)]))
        .filter(Boolean);
      return pts.length < 2
        ? ''
        : '<polyline fill="none" stroke="' +
            s.c +
            '" stroke-width="' +
            (s.w || 1.6) +
            '" vector-effect="non-scaling-stroke" points="' +
            pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') +
            '"/>';
    })
    .join('');
  const s = ST();
  return (
    '<div class="chartw"><div class="yax"><span>' +
    fmtK(mx) +
    unit +
    '</span><span>' +
    fmtK(mx / 2) +
    unit +
    '</span><span>0</span></div><svg class="chart" viewBox="0 0 ' +
    W_ +
    ' ' +
    h +
    '" preserveAspectRatio="none" style="height:' +
    h +
    'px">' +
    g +
    lines +
    '</svg></div><div class="xax"><span>C' +
    (s[0] ? s[0].t : 0) +
    '</span><span>C' +
    (s.length ? s[s.length - 1].t : 0) +
    '</span></div><div class="legend">' +
    series.map(x => '<span><i style="background:' + x.c + '"></i>' + esc(x.n) + '</span>').join('') +
    '</div>'
  );
}
const fmtK = n => (n >= 1000 ? dec1(n / 1000) + ' k' : n >= 10 ? fmt(n) : dec1(n));

/* indicateurs clés */
/* contexte commun aux indicateurs : fenêtre de 50 cycles et séries */
function kpiContext() {
  const p = P(),
    [a, b] = win(25),
    span = a && b && b.t > a.t ? b.t - a.t : 0;
  return {
    p,
    series: ST(),
    last: b,
    delivered: span ? RES.reduce((x, r) => x + b.deliv[r] - a.deliv[r], 0) / span : 0,
    lost: span ? (b.lost - a.lost) / span : 0,
  };
}
function kpiEconomy({ p, series, delivered, lost }) {
  const N = G.sys.length,
    fills = p.stats.fills || [];
  return [
    {
      l: 'Systèmes contrôlés',
      v: own(p).length + ' / ' + N,
      s: 'Domination à ' + Math.ceil(N * PART_DOMINATION),
      sp: series.map(x => x.score[0] || 0),
      c: '#50beff',
      d: null,
    },
    {
      l: 'Livraisons',
      v: dec1(delivered) + ' /cycle',
      s: 'Moyenne sur 50 cycles',
      sp: rateSeries('all'),
      c: '#7fd1a0',
    },
    {
      l: 'Remplissage des convois',
      v: fills.length ? pct(fills.reduce((x, y) => x + y, 0) / fills.length) : '-',
      s: 'Consigne ' + p.prof.ext.fill + ' %',
      sp: fills,
      c: '#e8b450',
    },
    {
      l: 'Pertes logistiques',
      v: dec1(lost) + ' /cycle',
      s: p.stats.lostU + ' unités perdues au total',
      sp: rateSeries('lost'),
      c: '#f06a5d',
      bad: lost > 0.5,
    },
  ];
}
function kpiForces({ p, series, last }) {
  const ranking = majors().sort((x, y) => score(y) - score(x));
  return [
    {
      l: 'Disponibilité de la flotte',
      v: last ? pct(last.avail) : '-',
      s: 'Unités armées opérationnelles',
      sp: series.map(x => x.avail),
      c: '#5b8def',
      bad: last && last.avail < 0.6,
    },
    {
      l: "Fraîcheur de l'information",
      v: last ? fmt(last.fresh) + ' cycles' : '-',
      s: (last ? last.known : 0) + ' systèmes connus',
      sp: series.map(x => x.fresh),
      c: '#78d2be',
      bad: last && last.fresh > 45,
    },
    {
      l: 'Effectif',
      v: units(p).length + ' / ' + maxUnits(p),
      s: p.build.length + ' en chantier',
      sp: series.map(x => x.units),
      c: '#9aa0b0',
    },
    {
      l: 'Classement',
      v: '#' + (ranking.indexOf(p) + 1) + ' sur ' + ranking.length,
      s: 'Score ' + fmt(score(p)),
      sp: series.map(x => x.score[0] || 0),
      c: '#c08aff',
    },
  ];
}
function kpiData() {
  const ctx = kpiContext();
  return [...kpiEconomy(ctx), ...kpiForces(ctx)];
}
function kpis() {
  return (
    '<div class="kpis">' +
    kpiData()
      .map(
        k =>
          '<div class="kpi' +
          (k.bad ? ' bad' : '') +
          '"><div class="kh"><span>' +
          esc(k.l) +
          '</span></div><div class="kv">' +
          esc(k.v) +
          '</div><div class="kf"><span>' +
          esc(k.s) +
          '</span>' +
          spark(k.sp.slice(-60), k.c) +
          '</div></div>',
      )
      .join('') +
    '</div>'
  );
}

/* alertes */
let FIX = [];
function fix(label, fn) {
  FIX.push(fn);
  return { l: label, i: FIX.length - 1 };
}
/* chaque règle ajoute à A une alerte [gravité, titre, détail, correction proposée ou null] */
const powerCollapsed = (old, cur) => old && cur && old.pow > 15 && cur.pow < old.pow * 0.6;
function alertCollapse(p, A, old, cur) {
  if (!powerCollapsed(old, cur)) return;
  A.push([
    'ko',
    'Effondrement militaire',
    'La puissance armée a chuté de ' +
      Math.round((1 - cur.pow / old.pow) * 100) +
      ' % en 50 cycles. Chercher la paix et renforcer la défense.',
    fix('Proposer la paix et passer les tourelles en priorité', () => {
      p.dip.peace = 'toujours';
      p.prof.bld.focus = 'tourelle';
    }),
  ]);
}
/* un rival connu approche d'une victoire : porte stellaire d'abord, sinon domination */
function alertRivals(p, A) {
  const N = G.sys.length;
  for (const o of majors()) {
    if (o.id === 0 || !p.contact[o.id]) continue;
    const n = own(o).length;
    if (o.gate.ph >= 3)
      A.push([
        'ko',
        o.n + ' approche de la victoire',
        'Sa porte stellaire en est à la phase ' +
          o.gate.ph +
          ' sur ' +
          GATE.length +
          '. Il faut la devancer ou lui faire la guerre.',
        p.surplus !== 'porte'
          ? fix('Consacrer tous les excédents à la porte stellaire', () => {
              p.surplus = 'porte';
            })
          : null,
      ]);
    else if (n >= Math.ceil(N * 0.45))
      A.push([
        'ko',
        o.n + ' approche de la domination',
        n + ' systèmes sur les ' + Math.ceil(N * PART_DOMINATION) + ' nécessaires.',
        null,
      ]);
  }
}
/* première colonie au contact d'une présence hostile */
function alertThreat(p, A) {
  const threatened = own(p).find(
    s => G.adj[s.id].some(a => threatAt(p, a) > 0 && age(p, a) < 5) || threatAt(p, s.id) > 0,
  );
  if (!threatened) return;
  A.push([
    'ko',
    'Menace sur ' + threatened.n,
    'Présence hostile au contact de la colonie.',
    p.quotas.gar < 10
      ? fix("Ajouter 2 gardes à l'effectif cible", () => {
          p.quotas.gar += 2;
        })
      : null,
  ]);
}
/* blocages du journal des ordres : [motif du message, explication, correction selon l'état] */
const BLOCKERS = [
  [
    /gisement/,
    'Les extracteurs ne trouvent pas de gisement assez sûr.',
    (p, F) =>
      F.ext.dist < 8
        ? fix('Porter la distance des extracteurs à ' + Math.min(8, F.ext.dist + 2) + ' sauts', () => {
            F.ext.dist = Math.min(8, F.ext.dist + 2);
          })
        : F.ext.menace === 'fuir'
          ? fix('Laisser les extracteurs travailler malgré la menace', () => {
              F.ext.menace = 'continuer';
            })
          : null,
  ],
  [
    /convoi rappelé/,
    "Les convois rentrent dès qu'une menace apparaît.",
    (p, F) =>
      F.gar.escorte < 80
        ? fix('Affecter 70 % des gardes aux escortes', () => {
            F.gar.escorte = 70;
            F.gar.escorter = 'ext';
          })
        : null,
  ],
  [
    /métal/,
    'Le métal manque pour suivre les effectifs et les constructions.',
    p =>
      fix("Ajouter 2 extracteurs à l'effectif cible", () => {
        p.quotas.ext += 2;
      }),
  ],
  [
    /énergie/,
    'Viser les géantes gazeuses.',
    (p, F) =>
      fix("Orienter les extracteurs vers l'énergie", () => {
        F.ext.res = 'energie';
      }),
  ],
  [
    /effectif/,
    'Le plafond augmente avec les colonies et la Logistique.',
    p =>
      fix('Orienter la recherche vers la Logistique', () => {
        p.focus = 'logi';
      }),
  ],
  [
    /cible/,
    'Aucune cible observée récemment.',
    (p, F) =>
      fix("Envoyer les explorateurs observer l'ennemi", () => {
        F.exp.hostile = 'engager';
      }),
  ],
];
function alertBlockers(p, A) {
  const seen = new Set();
  for (const r of p.rep) {
    if (r.ok || G.tick - r.t > 10 || seen.has(r.cat + r.m)) continue;
    seen.add(r.cat + r.m);
    const rule = BLOCKERS.find(([motif]) => motif.test(r.m)),
      title = CATN[r.cat] + ' : ' + r.m.charAt(0).toUpperCase() + r.m.slice(1);
    A.push(['warn', title, rule ? rule[1] : hint(r), rule ? rule[2](p, p.prof) : null]);
    if (A.length > 7) break;
  }
}
function alertStocks(p, A) {
  const F = p.prof;
  if ((p.inc.energie || 0) < -0.05)
    A.push([
      'ko',
      'Énergie en baisse',
      "Chaque unité consomme de l'énergie.",
      F.ext.res !== 'energie'
        ? fix("Orienter les extracteurs vers l'énergie", () => {
            F.ext.res = 'energie';
          })
        : null,
    ]);
  const full = RES.filter(k => p.res[k] >= stockCap(p, k) - 1);
  if (full.length)
    A.push([
      'info',
      full.map(k => RL[k]).join(', ') + ' au plafond',
      'La production en trop est perdue. Les excédents peuvent financer des améliorations ou la porte stellaire.',
      p.surplus !== 'equilibre'
        ? fix('Utiliser les excédents pour les deux', () => {
            p.surplus = 'equilibre';
          })
        : fix("Augmenter l'effectif cible des extracteurs et des gardes", () => {
            p.quotas.gar += 1;
            p.quotas.ass += 1;
          }),
    ]);
}
function alertStaleIntel(p, A) {
  const F = p.prof,
    stale = Object.keys(p.intel).filter(id => age(p, +id) > 60).length;
  if (stale <= 3) return;
  A.push([
    'info',
    stale + " systèmes à l'information périmée",
    'Plus de 60 cycles sans observation.',
    F.exp.retour > 2
      ? fix('Faire rentrer les explorateurs toutes les 2 découvertes', () => {
          F.exp.retour = 2;
        })
      : fix('Privilégier les balises de détection', () => {
          F.bld.focus = 'balise';
        }),
  ]);
}
function alerts() {
  const p = P(),
    A = [];
  FIX = [];
  const old = G.stat[G.stat.length - 26],
    cur = G.stat[G.stat.length - 1];
  alertCollapse(p, A, old, cur);
  alertRivals(p, A);
  if (old && cur && cur.cols < old.cols)
    A.push([
      'ko',
      'Colonie perdue',
      'La Ligue est passée de ' + old.cols + ' à ' + cur.cols + ' systèmes.',
      null,
    ]);
  alertThreat(p, A);
  alertBlockers(p, A);
  alertStocks(p, A);
  alertStaleIntel(p, A);
  return A;
}
function hint(r) {
  const m = r.m;
  if (/cristaux/.test(m)) return 'Champs de cristaux nécessaires.';
  if (/crédits/.test(m)) return 'Les marchés et les colonies rapportent des crédits.';
  return '';
}
const alertHTML = () => {
  const A = alerts();
  return A.length
    ? '<ul class="att">' +
        A.map(
          ([k, t, d, f]) =>
            '<li class="' +
            k +
            '"><b>' +
            esc(t) +
            '</b>' +
            (d ? '<span>' + esc(d) + '</span>' : '') +
            (f ? '<button class="fixb" data-fix="' + f.i + '">' + esc(f.l) + '</button>' : '') +
            '</li>',
        ).join('') +
        '</ul>'
    : '<p class="mut sm">Aucune alerte. Les opérations suivent la doctrine.</p>';
};
function objHTML() {
  const p = P(),
    act = objActive(p),
    N = G.sys.length,
    tl = TECH.reduce((a, t) => a + p.tech[t.k], 0),
    fmtR_ = o =>
      Object.entries(o.r)
        .map(([k, v]) => '+' + v + ' ' + RL[k].toLowerCase())
        .join(', ');
  const rows = act
    .map(i => {
      const o = OBJ[i],
        v = Math.min(o.f(p), o.v);
      return (
        '<li><div><b>' +
        esc(o.n) +
        '</b><span class="mut sm">Récompense : ' +
        fmtR_(o) +
        '</span></div><span class="ov">' +
        meter(v / o.v, '#5b8def') +
        '<em>' +
        fmt(v) +
        ' / ' +
        fmt(o.v) +
        '</em></span></li>'
      );
    })
    .join('');
  const V = [
    ['Domination', own(p).length, Math.ceil(N * 0.6), 'systèmes'],
    ['Ascension', tl, TMAX * TECH.length, 'niveaux de recherche'],
    ['Porte stellaire', p.gate.ph, GATE.length, 'phases'],
  ];
  return (
    '<ul class="obj">' +
    rows +
    '</ul><p class="mut sm">' +
    (p.od || []).length +
    ' objectifs atteints sur ' +
    OBJ.length +
    '.</p><h4 class="lgt">Conditions de victoire (une seule suffit)</h4><div class="vic">' +
    V.map(
      ([n, v, m, u]) =>
        '<div><b>' +
        n +
        '</b><span class="mut sm">' +
        v +
        ' / ' +
        m +
        ' ' +
        u +
        '</span>' +
        meter(v / m, '#e8b450') +
        '</div>',
    ).join('') +
    '</div>'
  );
}
const card = (t, body, aside = '') =>
  '<section class="card"><header class="ch"><h3>' +
  t +
  '</h3>' +
  (aside ? '<span class="mut sm">' + aside + '</span>' : '') +
  '</header>' +
  body +
  '</section>';

/* carte */
const circle = (x, y, r, attrs) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + attrs + '/>';
const MAP_DEFS =
  '<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#8a91a3" stroke-width="1" opacity=".35"/></pattern></defs>';
/* halo de statut autour de chaque système connu, hachuré quand l'information a plus de 40 cycles */
function mapHalosSVG(p) {
  let s = '';
  for (const sy of G.sys) {
    const obs = p.intel[sy.id];
    if (!obs) continue;
    const rel = relOf(p, sy.id),
      a = age(p, sy.id),
      opacity = a <= 2 ? 0.2 : Math.max(0.05, 0.18 * (1 - a / 120));
    if (rel !== 'neutre' || obs.owner !== null)
      s += circle(sy.x, sy.y, 28, ' fill="' + RELH[rel] + '" opacity="' + opacity + '"');
    if (a > 40) s += circle(sy.x, sy.y, 16, ' fill="url(#hatch)"');
  }
  return s;
}
/* voies : trait plein entre deux systèmes connus, pointillé vers un système inconnu */
function mapLanesSVG(I) {
  let s = '';
  for (const [a, b] of G.lanes) {
    if (!I[a] && !I[b]) continue;
    const A = G.sys[a],
      B = G.sys[b],
      both = I[a] && I[b];
    s +=
      '<line x1="' +
      A.x +
      '" y1="' +
      A.y +
      '" x2="' +
      B.x +
      '" y2="' +
      B.y +
      '" stroke="' +
      (both ? '#2a3142' : '#1a1f2c') +
      '"' +
      (both ? '' : ' stroke-dasharray="3 3"') +
      '/>';
  }
  return s;
}
/* cercles d'un système : combat, sélection, zone de clic, puis le point lui-même */
function sysDiscsSVG(p, sy, obs, a) {
  const capital = sy.id === p.cap,
    fighting = G.battle[sy.id] > G.tick - 3 && a <= 2,
    radius = capital ? 5.5 : obs.owner !== null ? 4 : 2.8;
  return (
    (fighting ? circle(sy.x, sy.y, 11, ' fill="none" stroke="#ff4e42" stroke-width="1.5"') : '') +
    (G.sel === sy.id ? circle(sy.x, sy.y, 9.5, ' fill="none" stroke="#e6e8ee"') : '') +
    circle(sy.x, sy.y, 14, ' fill="transparent"') +
    circle(
      sy.x,
      sy.y,
      radius,
      ' fill="' +
        RELH[relOf(p, sy.id)] +
        '" opacity="' +
        (a <= 2 ? 1 : Math.max(0.35, 1 - a / 120)) +
        '"' +
        (capital ? ' stroke="#0b0d12" stroke-width="2"' : ''),
    )
  );
}
const ageColor = a => (a > 60 ? '#ff7a6a' : a > 30 ? '#e8b450' : '#8a91a3');
/* balise, repaire, nom et, en mode âge, ancienneté de l'information */
function sysMarksSVG(sy, obs, a, mode) {
  return (
    (obs.bal
      ? '<rect x="' + (sy.x - 1) + '" y="' + (sy.y - 10) + '" width="2" height="4" fill="#e6e8ee"/>'
      : '') +
    (obs.rep ? '<path d="M' + (sy.x + 5) + ' ' + (sy.y - 9) + 'l3 5h-6z" fill="#ff4e42"/>' : '') +
    '<text x="' +
    sy.x +
    '" y="' +
    (sy.y + 15) +
    '" font-size="9" text-anchor="middle" fill="' +
    (obs.owner === 0 ? '#c9d6ea' : '#7d8497') +
    '">' +
    esc(sy.n) +
    '</text>' +
    (mode === 'age' && a > 2
      ? '<text x="' +
        (sy.x + 7) +
        '" y="' +
        (sy.y - 4) +
        '" font-size="8" fill="' +
        ageColor(a) +
        '">' +
        a +
        '</text>'
      : '')
  );
}
const UNIT_DOT = u =>
  u.t === 'ext' ? '#e8b450' : u.t === 'exp' ? '#78d2be' : UT[u.t].atk ? '#50beff' : '#c9d6ea';
function mapUnitsSVG(p) {
  let s = '';
  for (const u of units(p)) {
    const A = G.sys[u.loc],
      B = u.path.length ? G.sys[u.path[0]] : A,
      x = A.x + (B.x - A.x) * u.prog,
      y = A.y + (B.y - A.y) * u.prog;
    s += circle(x.toFixed(1), (y - 6).toFixed(1), 1.8, ' fill="' + UNIT_DOT(u) + '"');
  }
  return s;
}
function mapSVG(mode) {
  const p = P();
  let s =
    '<svg viewBox="0 0 900 220" role="img" aria-label="Carte de renseignement">' +
    MAP_DEFS +
    mapHalosSVG(p) +
    mapLanesSVG(p.intel);
  for (const sy of G.sys) {
    const obs = p.intel[sy.id];
    if (!obs) continue;
    const a = age(p, sy.id);
    s +=
      '<g data-sys="' +
      sy.id +
      '" class="sys">' +
      sysDiscsSVG(p, sy, obs, a) +
      sysMarksSVG(sy, obs, a, mode) +
      '</g>';
  }
  return s + mapUnitsSVG(p) + '</svg>';
}
const mapLegend =
  '<div class="legend">' +
  ['propre', 'amical', 'neutre', 'hostile']
    .map(k => '<span><i style="background:' + RELH[k] + '"></i>' + RELN[k] + '</span>')
    .join('') +
  '<span><i class="hatch"></i>Information de plus de 40 cycles</span><span><i style="background:#e8b450;border-radius:50%"></i>Extracteur</span><span><i style="background:#78d2be;border-radius:50%"></i>Explorateur</span><span><i style="background:#50beff;border-radius:50%"></i>Unité armée</span></div>';
function sysCard() {
  const id = G.sel,
    p = P();
  if (id == null || !p.intel[id])
    return '<p class="mut sm">Sélectionner un système pour afficher sa fiche de renseignement.</p>';
  const s = G.sys[id],
    I = p.intel[id],
    a = age(p, id);
  const rows = [
    ['Statut', RELN[relOf(p, id)]],
    ['Contrôle', I.owner !== null ? G.emp[I.owner].n : 'Libre'],
    ['Observation', a <= 2 ? 'En direct' : 'Il y a ' + a + ' cycles'],
    ['Habitabilité', Math.round(s.hab * 100) + ' %'],
    [
      'Sites',
      I.sites.map(x => SITES[x.t].n + (SITES[x.t].r ? ' (' + fmt(x.amt) + ')' : '')).join(', ') || 'Aucun',
    ],
    [
      'Présence',
      Object.entries(I.u)
        .map(([k, n]) => n + ' ' + G.emp[k].sh.toLowerCase())
        .join(', ') || 'Aucune',
    ],
    [
      'Installations',
      [I.bal ? 'balise' : '', I.owner !== null ? 'défense ' + I.def : ''].filter(Boolean).join(', ') ||
        'Aucune',
    ],
  ];
  if (I.rep) rows.push(['Signal', 'Repaire pirate']);
  return (
    '<h4>' +
    esc(s.n) +
    '</h4><dl class="dl">' +
    rows.map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('') +
    '</dl>'
  );
}

/* pages */
function pgSynth() {
  const sc = G.emp.filter(e => e.p !== 'pirate');
  const dser = ['metal', 'energie', 'cristaux'].map(r => ({ n: RL[r], c: rgb(RC[r]), v: rateSeries(r) }));
  return (
    kpis() +
    '<div class="g2"><div class="col">' +
    card('Livraisons par ressource', lineChart(dser, 180, ''), 'Unités livrées par cycle') +
    card(
      'Puissance relative',
      lineChart(
        sc.map((e, i) => ({ n: e.n, c: ecol(e), w: i === 0 ? 2.4 : 1.4, v: ST().map(x => x.score[i]) })),
        180,
      ),
      'Score des empires',
    ) +
    '</div>' +
    '<div class="col">' +
    card("Centre d'alertes", alertHTML(), 'Un bouton applique la correction conseillée') +
    card('Objectifs', objHTML()) +
    card(
      'Activité récente',
      '<ul class="feed">' +
        G.log
          .filter(l => l.e.includes(0) || l.k === 'evt')
          .slice(0, 8)
          .map(
            l =>
              '<li><span class="t">C' +
              l.t +
              '</span>' +
              chip(KN[l.k], rgb(KC[l.k])) +
              '<span>' +
              esc(l.m) +
              '</span></li>',
          )
          .join('') +
        '</ul>',
    ) +
    '</div></div>'
  );
}
/* libellé d'une mission selon son type ; sysName donne le nom d'un système */
const MISSIONS = {
  explore: (m, sysName) => 'Exploration de ' + sysName(m.to),
  retour: m =>
    'Retour ' + (m.why === 'rapport' ? 'pour rapport' : m.why === 'menace' ? '(menace)' : 'au dépôt'),
  mine: (m, sysName) => 'Extraction à ' + sysName(m.to),
  vente: () => 'Vente au marché',
  escorte: m => {
    const target = G.units.find(x => x.id === m.esc);
    return target ? 'Escorte de ' + UT[target.t].n.toLowerCase() + ' #' + target.id : 'Escorte';
  },
  patrouille: () => 'Patrouille',
  repli: () => 'Repli et réparation',
  attaque: (m, sysName) => 'Assaut sur ' + sysName(m.to),
};
function mission(u) {
  const m = u.m,
    sysName = id => esc(G.sys[id].n);
  if (!m) return u.path.length ? 'Transit vers ' + sysName(u.path[u.path.length - 1]) : 'En attente';
  if (MISSIONS[m.k]) return MISSIONS[m.k](m, sysName);
  if (!m.b) return 'Mission';
  return (
    (m.b === 'reparer' ? 'Réparations à ' : BLD[m.b].n + ' à ') +
    sysName(m.to) +
    (m.w != null && m.paid ? ' (' + m.w + ' c.)' : '')
  );
}
const STN = { idle: 'Au repos', mission: 'En mission', retour: 'Retour', combat: 'Combat', repli: 'Repli' },
  STH = { idle: '#8a91a3', mission: '#5b8def', retour: '#e8b450', combat: '#ff4e42', repli: '#ff78aa' };
const UNIT_SORTS = {
  t: (a, b) => a.t.localeCompare(b.t) || a.id - b.id,
  hp: (a, b) => a.hp / a.max - b.hp / b.max,
  age: (a, b) => b.age - a.age,
  st: (a, b) => uState(a).localeCompare(uState(b)),
};
const STATE_ORDER = ['combat', 'repli', 'retour', 'mission', 'idle'];
/* tuile d'un type d'unité : effectif, cible et répartition des états ; sert aussi de filtre */
function unitTile(p, type) {
  const list = units(p, type),
    states = {};
  for (const u of list) {
    const k = uState(u);
    states[k] = (states[k] || 0) + 1;
  }
  return (
    '<button class="tile' +
    (uF === type ? ' on' : '') +
    '" data-uf="' +
    type +
    '"><span class="tl">' +
    UT[type].np +
    '</span><span class="tv">' +
    list.length +
    '<small> / ' +
    (p.quotas[type] || 0) +
    '</small></span><span class="stb">' +
    STATE_ORDER.map(k =>
      states[k]
        ? '<i style="flex:' + states[k] + ';background:' + STH[k] + '" title="' + STN[k] + '"></i>'
        : '',
    ).join('') +
    '</span></button>'
  );
}
function opsTiles(p) {
  return (
    '<div class="tiles">' +
    TYPES.map(type => unitTile(p, type)).join('') +
    '<button class="tile' +
    (uF === 'tous' ? ' on' : '') +
    '" data-uf="tous"><span class="tl">Toutes</span><span class="tv">' +
    units(p).length +
    '<small> / ' +
    maxUnits(p) +
    '</small></span><span class="stb"></span></button></div>'
  );
}
const sortHead = (key, label, cls = '') =>
  '<th class="' +
  cls +
  '"><button class="srt' +
  (sortK === key ? ' on' : '') +
  '" data-sort="' +
  key +
  '">' +
  label +
  '</button></th>';
function unitRow(u) {
  const state = uState(u),
    load =
      u.t === 'ext'
        ? fmt(u.cargo) + (u.cr ? ' ' + RL[u.cr].toLowerCase() : '')
        : u.pend.length
          ? u.pend.length + ' rapports'
          : '-';
  return tr([
    '<b>' +
      UT[u.t].n +
      '</b> <span class="mut mono">#' +
      u.id +
      '</span>' +
      (u.eq ? ' ' + chip(EQ[u.eq], '#78d2be') : ''),
    esc(G.sys[u.loc].n),
    mission(u),
    chip(STN[state], STH[state]),
    meter(u.hp / u.max, u.hp < u.max * 0.4 ? '#ff4e42' : '#7fd1a0'),
    [load, 'r'],
    [u.age + ' c.', 'r'],
  ]);
}
function unitTable(list) {
  return table(
    [
      sortHead('t', 'Unité'),
      'Position',
      'Mission',
      sortHead('st', 'État'),
      sortHead('hp', 'Intégrité'),
      '>Cargaison',
      sortHead('age', 'Service', 'r'),
    ],
    list.map(unitRow),
  );
}
function yardTable(p) {
  return table(
    ['Type', 'Chantier', '>Livraison'],
    p.build.length
      ? p.build.map(order => tr([UT[order.t].n, esc(G.sys[order.loc].n), [order.w + ' cycles', 'r']]))
      : ['<tr><td colspan="3" class="mut">Aucune construction en cours</td></tr>'],
  );
}
function pgOps() {
  const p = P();
  let list = units(p);
  if (uF !== 'tous') list = list.filter(u => u.t === uF);
  list.sort(UNIT_SORTS[sortK] || (() => 0));
  return (
    opsTiles(p) +
    '<div class="g2"><div class="col">' +
    card('Registre des unités', unitTable(list), list.length + ' unités') +
    '</div><div class="col">' +
    card('Chantiers navals', yardTable(p), own(p).filter(s => s.bld.chantier).length + ' chantier(s)') +
    card('Journal des ordres', repHTML(12)) +
    '</div></div>'
  );
}
function repHTML(n) {
  const R = P().rep.slice(0, n);
  return R.length
    ? '<ul class="feed">' +
        R.map(
          r =>
            '<li><span class="t">C' +
            r.t +
            '</span><span class="dot ' +
            (r.ok ? 'ok' : 'ko') +
            '"></span><span><b>' +
            CATN[r.cat] +
            '</b> · ' +
            esc(r.ok ? r.m : 'en attente : ' + r.m) +
            (r.n > 1 ? ' <span class="mut">×' + r.n + '</span>' : '') +
            '</span></li>',
        ).join('') +
        '</ul>'
    : '<p class="mut sm">Aucun ordre récent.</p>';
}
const SRCN = {
  colonies: 'Colonies',
  mines: 'Stations minières',
  extraction: 'Livraisons des extracteurs',
  marche: 'Ventes au marché',
  traites: 'Traités commerciaux',
  evenements: 'Événements',
  unites: "Construction d'unités",
  batiments: 'Construction de bâtiments',
  entretien: 'Entretien des unités',
  recherche: 'Recherche',
  diplomatie: 'Diplomatie',
  pillage: 'Pillage pirate',
  plafond: 'Perdu, stock plein',
  ameliorations: "Améliorations d'unités",
  porte: 'Porte stellaire',
  objectifs: "Récompenses d'objectifs",
};
const HOW = {
  metal:
    'Astéroïdes exploités par les extracteurs, stations minières posées sur les gisements des colonies, et une petite production de chaque colonie. Sert à construire unités et bâtiments.',
  energie:
    'Géantes gazeuses (extracteurs et stations minières) et colonies. Chaque unité en consomme 0,12 par cycle pour son entretien.',
  cristaux: 'Champs de cristaux et population des colonies. La recherche les consomme en continu.',
  credits:
    'Impôts des colonies, qui augmentent avec la population, ventes au marché (cargaison payée 1,3 fois), traités (0,5 par cycle et par traité), épaves et repaires pirates détruits. Servent à fonder des colonies et à la diplomatie.',
};
const netFl = r => {
  const F = (P().fl || {})[r] || {};
  return Object.values(F).reduce((a, b) => a + b, 0);
};
function bilan() {
  const p = P(),
    fl = p.fl || {};
  return (
    '<div class="bil">' +
    RES.map(r => {
      const F = fl[r] || {},
        pos = Object.entries(F)
          .filter(([k, v]) => v > 0.005)
          .sort((x, y) => y[1] - x[1]),
        neg = Object.entries(F)
          .filter(([k, v]) => v < -0.005)
          .sort((x, y) => x[1] - y[1]);
      const tp = pos.reduce((a, x) => a + x[1], 0),
        tn = -neg.reduce((a, x) => a + x[1], 0),
        mx = Math.max(tp, tn, 0.01),
        net = tp - tn,
        col = rgb(RC[r]);
      const row = ([k, v]) =>
        '<li><span>' +
        SRCN[k] +
        '</span><span class="bv">' +
        meter(Math.abs(v) / mx, v > 0 ? col : '#ff6a5a') +
        '<b>' +
        (v > 0 ? '+' : '−') +
        dec1(Math.abs(v)) +
        '</b></span></li>';
      return (
        '<div class="bc"><div class="bch"><span class="sw" style="background:' +
        col +
        '"></span><b>' +
        RL[r] +
        '</b><span class="bnet ' +
        (net < 0 ? 'neg' : 'pos') +
        '">' +
        sg(net) +
        ' /cycle</span></div>' +
        '<div class="bst"><span>' +
        fmt(p.res[r]) +
        ' / ' +
        fmt(stockCap(p, r)) +
        '</span>' +
        meter(p.res[r] / stockCap(p, r), col) +
        '</div>' +
        '<h5>Production</h5><ul>' +
        (pos.length ? pos.map(row).join('') : '<li class="mut">Aucune</li>') +
        '</ul><h5>Consommation</h5><ul>' +
        (neg.length ? neg.map(row).join('') : '<li class="mut">Aucune</li>') +
        '</ul><p class="how">' +
        HOW[r] +
        '</p></div>'
      );
    }).join('') +
    '</div><p class="mut sm">Moyenne par cycle sur les 20 derniers cycles. Les dépenses ponctuelles (une frégate, une colonie) apparaissent lissées.</p>'
  );
}
function couts() {
  const p = P(),
    c = o =>
      Object.entries(o)
        .map(([k, v]) => v + ' ' + RL[k].toLowerCase())
        .join(', ');
  const ut =
    '<table class="stack"><thead><tr><th>Unité</th><th>Coût</th><th class="r">Délai</th><th class="r">Entretien</th></tr></thead><tbody>' +
    TYPES.map(
      t =>
        '<tr><td>' +
        UT[t].n +
        '</td><td>' +
        c(UT[t].cost) +
        '</td><td class="r">' +
        Math.round(UT[t].cost.metal / 8) +
        ' cycles</td><td class="r">0,12 énergie/cycle</td></tr>',
    ).join('') +
    '</tbody></table>';
  const bt =
    '<table class="stack"><thead><tr><th>Bâtiment</th><th>Coût</th><th class="r">Chantier</th><th>Effet</th></tr></thead><tbody>' +
    Object.entries(BLD)
      .map(
        ([k, b]) =>
          '<tr><td>' +
          b.n +
          '</td><td>' +
          c(b.c) +
          '</td><td class="r">' +
          b.w +
          ' cycles</td><td class="mut">' +
          {
            balise: 'Information en direct sur ' + (1 + Math.floor(p.tech.capt / 2)) + ' saut(s) autour',
            mine: '+' + dec1(1.5 * (1 + 0.2 * p.tech.extr)) + ' par gisement et par cycle',
            tourelle: '+3 de défense, +4 au plafond de défense',
            chantier: 'Construit des unités',
            colonie: 'Nouveau système, impôts et production',
          }[k] +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>';
  const ex =
    '<div class="mini">' +
    [
      ["Cadence d'un extracteur", dec1(5 * (1 + 0.2 * p.tech.extr)) + ' /cycle'],
      ["Soute d'un extracteur", UT.ext.cap + 10 * p.tech.extr + ' unités'],
      ['Prochain niveau de recherche', p.cur ? tcost(p.tech[p.cur]) + ' cristaux' : '-'],
      ['Guerre / traité', '40 / 20 crédits'],
    ]
      .map(([l, v]) => '<div><span>' + l + '</span><b>' + v + '</b></div>')
      .join('') +
    '</div>';
  return (
    ex + '<div class="scroll">' + ut + '</div><div class="scroll" style="margin-top:12px">' + bt + '</div>'
  );
}
function excHTML() {
  const p = P(),
    g = p.gate,
    need = GATE[Math.min(g.ph, GATE.length - 1)];
  const mode =
    '<div class="seg sm2">' +
    [
      ['equilibre', 'Les deux'],
      ['ameliorations', 'Améliorations'],
      ['porte', 'Porte stellaire'],
    ]
      .map(
        ([k, l]) =>
          '<button data-sur="' + k + '" class="' + (p.surplus === k ? 'on' : '') + '">' + l + '</button>',
      )
      .join('') +
    '</div>';
  const up =
    '<div class="scroll"><table class="stack"><thead><tr><th>Type</th><th>Niveau</th><th>Coût du suivant</th><th>Effet par niveau</th><th></th></tr></thead><tbody>' +
    TYPES.map(t => {
      const l = upk(p, t),
        c = upCost(l);
      return (
        '<tr><td><b>' +
        UT[t].np +
        '</b>' +
        (p.upPrio === t ? ' ' + chip('prioritaire', '#5b8def') : '') +
        '</td><td>' +
        meter(l / UPMAX, '#7fd1a0') +
        ' <span class="mut sm">' +
        l +
        ' / ' +
        UPMAX +
        '</span></td><td>' +
        (l >= UPMAX
          ? '<span class="mut">Maximum</span>'
          : Object.entries(c)
              .map(([k, v]) => v + ' ' + RL[k].toLowerCase())
              .join(', ')) +
        '</td><td class="mut">' +
        (t === 'ext'
          ? '+15 % résistance, +10 de soute, +5 % vitesse'
          : UT[t].atk
            ? '+15 % résistance et dégâts, +5 % vitesse'
            : '+15 % résistance, +5 % vitesse') +
        '</td><td class="r">' +
        (l < UPMAX ? '<button class="ghost sm2b" data-buy="' + t + '">Acheter</button>' : '') +
        (p.upPrio !== t ? ' <button class="ghost sm2b" data-upp="' + t + '">Prioriser</button>' : '') +
        '</td></tr>'
      );
    }).join('') +
    '</tbody></table></div>';
  const gate =
    g.ph >= GATE.length
      ? '<p><b>Porte stellaire achevée.</b></p>'
      : '<p class="sm">Phase ' +
        (g.ph + 1) +
        ' sur ' +
        GATE.length +
        '. Chaque phase est financée par les ressources au-dessus de la réserve protégée.</p><p class="sm">Réserve protégée : <span class="stp"><button data-keep="-5" aria-label="Moins">−</button><output>' +
        Math.round(keepOf(p) * 100) +
        ' %</output><button data-keep="5" aria-label="Plus">+</button></span> <span class="mut">du stock reste disponible pour les unités, bâtiments et colonies.</span></p><div class="gate">' +
        RES.map(
          r =>
            '<div><span>' +
            RL[r] +
            '</span>' +
            meter(g.pts[r] / need[r], rgb(RC[r])) +
            '<em>' +
            fmt(g.pts[r]) +
            ' / ' +
            fmt(need[r]) +
            '</em></div>',
        ).join('') +
        '</div>';
  return (
    '<p class="mut sm">Quand un stock dépasse une partie de sa capacité, le surplus est investi au lieu d\'être perdu. Les améliorations sont achetées automatiquement en commençant par le type prioritaire.</p>' +
    mode +
    '<h4 class="lgt">Améliorations des unités</h4>' +
    up +
    '<h4 class="lgt">Porte stellaire (condition de victoire)</h4>' +
    gate
  );
}
function pgLogi() {
  const p = P(),
    [a, b] = win(25),
    dt = a && b && b.t > a.t ? b.t - a.t : 1;
  const rt =
    '<div class="scroll"><table class="stack"><thead><tr><th>Ressource</th><th class="r">Stock</th><th>Remplissage</th><th class="r">Net /cycle</th><th class="r">Livré /cycle</th><th class="r">Livré total</th></tr></thead><tbody>' +
    RES.map(
      k =>
        '<tr><td><span class="sw" style="background:' +
        rgb(RC[k]) +
        '"></span>' +
        RL[k] +
        '</td><td class="r">' +
        fmt(p.res[k]) +
        ' / ' +
        fmt(stockCap(p, k)) +
        '</td><td>' +
        meter(p.res[k] / stockCap(p, k), rgb(RC[k])) +
        '</td><td class="r ' +
        (netFl(k) < 0 ? 'neg' : 'pos') +
        '">' +
        sg(netFl(k)) +
        '</td><td class="r">' +
        (a && b ? dec1((b.deliv[k] - a.deliv[k]) / dt) : '-') +
        '</td><td class="r">' +
        fmt(p.stats.deliv[k]) +
        '</td></tr>',
    ).join('') +
    '</tbody></table></div>';
  const td = terrD(p),
    ext = units(p, 'ext');
  let sites = [];
  for (const id in p.intel) {
    const I = p.intel[id];
    for (const st of I.sites) {
      if (!SITES[st.t].r && st.t !== 'mar') continue;
      sites.push({
        id: +id,
        st,
        d: td[id],
        a: age(p, +id),
        rel: relOf(p, +id),
        n: ext.filter(u => u.m && u.m.to === +id && u.cr === SITES[st.t].r).length,
      });
    }
  }
  if (siteF !== 'tous') sites = sites.filter(x => x.st.t === siteF);
  sites.sort((x, y) => x.d - y.d || y.st.amt - x.st.amt);
  const ft =
    '<div class="seg sm2">' +
    [
      ['tous', 'Tous'],
      ['ast', 'Astéroïdes'],
      ['gaz', 'Gaz'],
      ['cri', 'Cristaux'],
      ['mar', 'Marchés'],
    ]
      .map(
        ([k, l]) =>
          '<button data-sf="' + k + '" class="' + (siteF === k ? 'on' : '') + '">' + l + '</button>',
      )
      .join('') +
    '</div>';
  const stt =
    '<div class="scroll"><table class="stack"><thead><tr><th>Système</th><th>Site</th><th>Réserve</th><th class="r">Distance</th><th>Accès</th><th class="r">Extracteurs</th></tr></thead><tbody>' +
    sites
      .slice(0, 20)
      .map(x => {
        const m = G.sys[x.id].sites.find(q => q.t === x.st.t);
        return (
          '<tr><td>' +
          esc(G.sys[x.id].n) +
          '</td><td>' +
          SITES[x.st.t].n +
          '</td><td>' +
          (SITES[x.st.t].r
            ? meter(x.st.amt / ((m && m.max) || x.st.amt || 1), rgb(RC[SITES[x.st.t].r])) +
              ' <span class="mut sm">' +
              fmt(x.st.amt) +
              '</span>'
            : '<span class="mut">-</span>') +
          '</td><td class="r">' +
          (x.d >= 99 ? '-' : x.d === 0 ? 'Sur place' : x.d + ' saut' + (x.d > 1 ? 's' : '')) +
          '</td><td>' +
          chip(RELN[x.rel], RELH[x.rel]) +
          '</td><td class="r">' +
          x.n +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table></div>';
  const fills = p.stats.fills || [];
  const cv =
    '<div class="mini">' +
    [
      ['Convois actifs', ext.filter(u => u.m).length + ' / ' + ext.length],
      [
        'Remplissage moyen au retour',
        fills.length ? pct(fills.reduce((x, y) => x + y, 0) / fills.length) : '-',
      ],
      ['Cargaisons perdues', fmt(p.stats.lost)],
      ['Escortes affectées', units(p, 'gar').filter(u => u.m && u.m.k === 'escorte').length],
    ]
      .map(([l, v]) => '<div><span>' + l + '</span><b>' + v + '</b></div>')
      .join('') +
    '</div>';
  return (
    card('Bilan des ressources', bilan(), "D'où viennent les ressources et où elles partent") +
    card('Excédents et grands projets', excHTML()) +
    '<div class="g2"><div class="col">' +
    card('Stocks et flux', rt) +
    card(
      'Gisements exploitables',
      stt +
        '<p class="mut sm">Vue économique : réserve, distance et extracteurs affectés. La fraîcheur des observations et les menaces sont dans Renseignement.</p>',
      ft,
    ) +
    '</div><div class="col">' +
    card('Coûts de production', couts()) +
    card(
      'Convois',
      cv +
        lineChart(
          [
            { n: 'Livraisons', c: '#7fd1a0', v: rateSeries('all') },
            { n: 'Pertes', c: '#f06a5d', v: rateSeries('lost') },
          ],
          150,
        ),
    ) +
    '</div></div>'
  );
}
const ageChip = a =>
  a <= 2
    ? chip('En direct', '#5ae182')
    : chip('Il y a ' + a + ' c.', a > 60 ? '#ff6a5a' : a > 30 ? '#e8b450' : '#9aa0b0');
function pgIntel() {
  const p = P();
  let L = Object.keys(p.intel).map(Number);
  if (intF === 'perime') L = L.filter(id => age(p, id) > 40);
  else if (intF === 'hostile') L = L.filter(id => relOf(p, id) === 'hostile');
  L.sort((a, b) => age(p, b) - age(p, a));
  const f =
    '<div class="seg sm2">' +
    [
      ['tous', 'Tous'],
      ['perime', 'Périmés'],
      ['hostile', 'Hostiles'],
    ]
      .map(
        ([k, l]) => '<button data-if="' + k + '" class="' + (intF === k ? 'on' : '') + '">' + l + '</button>',
      )
      .join('') +
    '</div>';
  const tbl =
    '<div class="scroll"><table class="stack"><thead><tr><th>Système</th><th>Statut</th><th>Contrôle</th><th>Observation</th><th>Sites</th><th class="r">Menace</th></tr></thead><tbody>' +
    L.map(id => {
      const I = p.intel[id];
      return (
        '<tr data-sys="' +
        id +
        '" class="clk"><td>' +
        esc(G.sys[id].n) +
        '</td><td>' +
        chip(RELN[relOf(p, id)], RELH[relOf(p, id)]) +
        '</td><td>' +
        (I.owner !== null ? esc(G.emp[I.owner].n) : '<span class="mut">Libre</span>') +
        '</td><td>' +
        ageChip(age(p, id)) +
        '</td><td class="mut">' +
        I.sites.map(x => SITES[x.t].n).join(', ') +
        '</td><td class="r">' +
        (threatAt(p, id) ? dec1(threatAt(p, id)) : '-') +
        '</td></tr>'
      );
    }).join('') +
    '</tbody></table></div>';
  const net = network(p).size,
    kn = Object.keys(p.intel).length,
    ex = units(p, 'exp');
  const mini =
    '<div class="mini">' +
    [
      ['Systèmes connus', kn + ' / ' + G.sys.length],
      ['Couverture en direct', net + ' systèmes'],
      ['Balises actives', G.sys.filter(s => s.bld.balise === 1).length],
      ['Rapports en transit', ex.reduce((a, u) => a + u.pend.length, 0)],
    ]
      .map(([l, v]) => '<div><span>' + l + '</span><b>' + v + '</b></div>')
      .join('') +
    '</div>';
  return (
    card(
      'Carte de renseignement',
      '<div class="mapbox">' + mapSVG('age') + '</div><div class="syscard">' + sysCard() + '</div>',
      'Ce que la Ligue sait, et depuis quand',
    ) +
    card('Légende de la carte', mapLegendFull()) +
    '<div class="g2"><div class="col">' +
    card('Registre des systèmes', tbl, f) +
    '</div><div class="col">' +
    card('Couverture', mini) +
    card(
      'Rapports récents',
      '<ul class="feed">' +
        G.log
          .filter(l => l.k === 'int')
          .slice(0, 8)
          .map(l => '<li><span class="t">C' + l.t + '</span><span>' + esc(l.m) + '</span></li>')
          .join('') +
        '</ul>',
    ) +
    '</div></div>'
  );
}
const sel = (id, v, opts) =>
  '<select id="' +
  id +
  '">' +
  opts
    .map(
      ([k, l]) =>
        '<option value="' +
        k +
        '"' +
        (String(v) === String(k) ? ' selected' : '') +
        '>' +
        esc(l) +
        '</option>',
    )
    .join('') +
  '</select>';
const rng = (id, v, mn, mx, st, suf) =>
  '<span class="rg"><input type="range" id="' +
  id +
  '" min="' +
  mn +
  '" max="' +
  mx +
  '" step="' +
  st +
  '" value="' +
  v +
  '"><output id="o_' +
  id +
  '">' +
  v +
  suf +
  '</output></span>';
function snapRates(t0, t1) {
  const s = G.stat.filter(x => x.t >= t0 && x.t <= t1);
  if (s.length < 2) return null;
  const a = s[0],
    b = s[s.length - 1],
    dt = b.t - a.t || 1;
  return {
    d: RES.reduce((x, r) => x + b.deliv[r] - a.deliv[r], 0) / dt,
    l: (b.lost - a.lost) / dt,
    u: ((b.lostU - a.lostU) / dt) * 100,
    av: s.reduce((x, y) => x + y.avail, 0) / s.length,
  };
}
function markChange(msg) {
  if (!G.chg || G.tick - G.chg.t > 5) G.chg = { t: G.tick, before: snapRates(G.tick - 40, G.tick) };
  if (msg) note(msg);
}
function chgHTML() {
  const c = G.chg;
  if (!c || !c.before)
    return '<p class="mut sm">Modifier un réglage ici : cette carte comparera ensuite les 40 cycles d\'avant aux cycles qui suivent.</p>';
  const n = G.tick - c.t;
  if (n < 10)
    return (
      '<p class="mut sm">Changement enregistré au cycle ' +
      c.t +
      ". La comparaison s'affiche après 10 cycles (encore " +
      (10 - n) +
      ').</p>'
    );
  const a = c.before,
    b = snapRates(c.t, G.tick);
  if (!b) return '';
  const row = (l, x, y, good, f) => {
    const d = y - x,
      better = good ? d >= 0 : d <= 0;
    return (
      '<tr><td>' +
      l +
      '</td><td class="r">' +
      f(x) +
      '</td><td class="r">' +
      f(y) +
      '</td><td class="r ' +
      (Math.abs(d) < 1e-3 ? '' : better ? 'pos' : 'neg') +
      '">' +
      (d >= 0 ? '+' : '−') +
      f(Math.abs(d)) +
      '</td></tr>'
    );
  };
  return (
    '<p class="mut sm">Depuis le changement du cycle ' +
    c.t +
    ' (' +
    n +
    ' cycles).</p><table><thead><tr><th>Indicateur</th><th class="r">Avant</th><th class="r">Après</th><th class="r">Écart</th></tr></thead><tbody>' +
    row('Livraisons par cycle', a.d, b.d, true, dec1) +
    row('Cargaisons perdues par cycle', a.l, b.l, false, dec1) +
    row('Unités perdues pour 100 cycles', a.u, b.u, false, dec1) +
    row('Disponibilité de la flotte', a.av, b.av, true, x => Math.round(x * 100) + ' %') +
    '</tbody></table>'
  );
}
function pgDoct() {
  const p = P(),
    Q = p.quotas,
    F = p.prof,
    D = p.dip,
    tot = TYPES.reduce((a, t) => a + (Q[t] || 0), 0);
  const q =
    '<div class="scroll"><table class="stack"><thead><tr><th>Type</th><th>Rôle</th><th class="r">Coût</th><th class="r">Actuel</th><th>Effectif cible</th></tr></thead><tbody>' +
    TYPES.map(
      t =>
        '<tr><td><b>' +
        UT[t].np +
        '</b></td><td class="mut">' +
        {
          exp: "Découvre et rapporte l'information",
          ass: 'Frappe les cibles observées',
          gar: 'Escorte et patrouille',
          bld: 'Balises, mines, colonies, réparations',
          ext: 'Récolte et livre les ressources',
        }[t] +
        '</td><td class="r">' +
        Object.entries(UT[t].cost)
          .map(([k, v]) => v + ' ' + RL[k].toLowerCase().slice(0, 3) + '.')
          .join(' ') +
        '</td><td class="r">' +
        units(p, t).length +
        '</td><td><span class="stp"><button data-q="' +
        t +
        '" data-d="-1" aria-label="Moins">−</button><output>' +
        (Q[t] || 0) +
        '</output><button data-q="' +
        t +
        '" data-d="1" aria-label="Plus">+</button></span></td></tr>',
    ).join('') +
    '</tbody></table></div><p class="sm ' +
    (tot > maxUnits(p) ? 'warnt' : 'mut') +
    '">Total visé : ' +
    tot +
    ' · plafond actuel : ' +
    maxUnits(p) +
    (tot > maxUnits(p) ? ' · le plafond sera atteint avant les cibles' : '') +
    '</p><p class="sm">Croissance automatique : <span class="seg"><button data-autoq="1" class="' +
    (p.autoQ !== false ? 'on' : '') +
    '">Oui</button><button data-autoq="0" class="' +
    (p.autoQ === false ? 'on' : '') +
    '">Non</button></span> <span class="mut">quand le plafond monte (colonies, logistique), les cibles sont relevées en gardant l\'équilibre entre types.</span></p>';
  const pf = (t, h) => '<div class="pcard"><h4>' + UT[t].np + '</h4><div class="form">' + h + '</div></div>';
  const prof =
    '<div class="pgrid">' +
    pf(
      'exp',
      '<label>Retour au réseau après ' +
        rng('x_ret', F.exp.retour, 1, 8, 1, ' découvertes') +
        '</label><label>Terrain hostile' +
        sel('x_hos', F.exp.hostile, [
          ['eviter', 'Contourner les zones hostiles'],
          ['traverser', "Traverser sans s'y attarder"],
          ['engager', "Aller observer l'ennemi"],
        ]) +
        '</label><label>Portée maximale ' +
        rng('x_por', F.exp.portee, 2, 14, 1, ' sauts') +
        '</label><label>Équipement des nouveaux explorateurs</label>' +
        ['carto', 'diplo', 'sci']
          .map(
            k => '<label class="inl">' + EQ[k] + rng('x_eq_' + k, F.exp.eq[k], 0, 100, 5, ' %') + '</label>',
          )
          .join(''),
    ) +
    pf(
      'ext',
      '<label>Remplissage avant retour ' +
        rng('x_fill', F.ext.fill, 20, 100, 5, ' %') +
        '</label><p class="mut sm">Plus la soute est pleine, plus le convoi est lent et attire les pillards.</p><label>Ressource' +
        sel('x_res', F.ext.res, [
          ['auto', 'Selon les besoins'],
          ['metal', 'Métal'],
          ['energie', 'Énergie'],
          ['cristaux', 'Cristaux'],
        ]) +
        '</label><label>Distance maximale ' +
        rng('x_dist', F.ext.dist, 1, 8, 1, ' sauts') +
        '</label><label>En cas de menace' +
        sel('x_men', F.ext.menace, [
          ['fuir', 'Rentrer immédiatement'],
          ['continuer', "Continuer l'extraction"],
        ]) +
        '</label><label class="chk"><input type="checkbox" id="x_vente"' +
        (F.ext.vente ? ' checked' : '') +
        "> Vendre au marché s'il est plus proche que le dépôt</label>",
    ) +
    pf(
      'gar',
      '<label>Part affectée aux escortes ' +
        rng('x_esc', F.gar.escorte, 0, 100, 10, ' %') +
        '</label><label>Escorter' +
        sel('x_escw', F.gar.escorter, [
          ['ext', 'Les extracteurs'],
          ['exp', 'Les explorateurs'],
          ['tous', 'Les deux'],
        ]) +
        '</label><label>Rayon de patrouille ' +
        rng('x_ray', F.gar.rayon, 0, 4, 1, ' sauts') +
        '</label><label>Repli sous ' +
        rng('x_grep', F.gar.repli, 10, 90, 5, ' %') +
        '</label>',
    ) +
    pf(
      'ass',
      '<label>Cible prioritaire' +
        sel('x_cib', F.ass.cible, [
          ['colonies', 'Colonies ennemies les moins défendues'],
          ['flottes', 'Unités ennemies observées'],
          ['pirates', 'Pirates et repaires'],
        ]) +
        '</label><label>Taille minimale du groupe ' +
        rng('x_grp', F.ass.groupe, 1, 10, 1, '') +
        '</label><label>Repli sous ' +
        rng('x_arep', F.ass.repli, 10, 90, 5, ' %') +
        '</label><p class="mut sm">En paix, les unités d\'assaut chassent les pirates.</p>',
    ) +
    pf(
      'bld',
      '<label>Priorité' +
        sel('x_pri', F.bld.prio, [
          ['reparer', "Réparer d'abord"],
          ['equilibre', 'Équilibré'],
          ['construire', "Construire d'abord"],
        ]) +
        '</label><label>Bâtiment privilégié' +
        sel('x_foc', F.bld.focus, [
          ['auto', 'Selon la situation'],
          ['balise', 'Balises de détection'],
          ['mine', 'Stations minières'],
          ['tourelle', 'Tourelles'],
          ['chantier', 'Chantiers navals'],
          ['colonie', 'Colonies'],
        ]) +
        '</label><label class="chk"><input type="checkbox" id="x_col"' +
        (F.bld.colonie ? ' checked' : '') +
        '> Fonder des colonies sur les mondes voisins</label>',
    ) +
    '</div>';
  const dip =
    '<div class="form two"><label>Guerre offensive' +
    sel('d_war', D.war, [
      ['jamais', 'Jamais'],
      ['ecrasant', "Si l'empire est nettement plus fort"],
      ['opportuniste', "Dès qu'un voisin est plus faible"],
    ]) +
    '</label><label>Paix' +
    sel('d_peace', D.peace, [
      ['toujours', 'La proposer après 25 cycles'],
      ['perte', "Seulement si l'ennemi est plus fort"],
      ['jamais', 'Jamais'],
    ]) +
    '</label><label>Traités' +
    sel('d_treaty', D.treaty, [
      ['toujours', 'Avec tous les voisins'],
      ['amis', 'Avec les voisins amicaux'],
      ['jamais', 'Aucun'],
    ]) +
    '</label><label>Décision sans réponse sur la barre' +
    sel('d_temp', D.temper, [
      ['prudente', 'Choix prudent'],
      ['audacieuse', 'Choix audacieux'],
    ]) +
    '</label><label>Recherche' +
    sel('d_rech', p.focus, [['auto', 'Automatique'], ...TECH.map(t => [t.k, t.n])]) +
    '</label></div>';
  return (
    card('Effet du dernier changement', chgHTML(), 'Avant et après les réglages') +
    card('Effectifs cibles', q, 'Les chantiers construisent le type le plus en retard sur sa cible') +
    card('Profils de comportement', prof, "S'appliquent à toutes les unités du type") +
    card('Diplomatie et recherche', dip)
  );
}
/* page statistiques : une fonction par carte */
function hbar(rows, unit) {
  const mx = Math.max(1e-6, ...rows.map(r => r.v));
  return (
    '<div class="hb">' +
    rows
      .map(
        r =>
          '<div><span>' +
          esc(r.l) +
          '</span><i><b style="width:' +
          ((r.v / mx) * 100).toFixed(1) +
          '%;background:' +
          r.c +
          '"></b></i><em>' +
          (r.t || fmt(r.v) + (unit || '')) +
          '</em></div>',
      )
      .join('') +
    '</div>'
  );
}
const sumO = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
const tiles3 = items =>
  '<div class="hb3">' +
  items
    .map(
      x =>
        '<div><b' +
        (x[2] ? ' class="' + x[2] + '"' : '') +
        '>' +
        x[0] +
        '</b><span>' +
        x[1] +
        '</span></div>',
    )
    .join('') +
  '</div>';
function cumRate(f, n) {
  const s = ST(),
    o = [];
  for (let i = 0; i < s.length; i++) {
    const j = Math.max(0, i - n);
    o.push(i > j ? ((f(s[i]) - f(s[j])) / Math.max(1, s[i].t - s[j].t)) * 100 : 0);
  }
  return o;
}
const STAT_BLD = {
  balise: 'Balise de détection',
  mine: 'Station minière',
  tourelle: 'Tourelle',
  chantier: 'Chantier naval',
  colonie: 'Colonie',
};
const STAT_KILL = {
  pir: 'Pirates',
  exp: 'Explorateurs',
  ass: 'Assauts',
  gar: 'Gardes',
  bld: 'Constructeurs',
  ext: 'Extracteurs',
};
const STAT_DEC = {
  convoi: 'Convoi menacé',
  colonie: 'Site de colonie',
  marchand: 'Marchand itinérant',
  aide: 'Aide à un allié',
  gisement: 'Gisement découvert',
  sabotage: 'Sabotage de porte',
  traite: 'Traité',
  paix: 'Paix',
  guerre: 'Guerre',
  anomalie: 'Anomalie',
  epave: 'Épave',
  alliance: 'Alliance',
};
const totalDeliv = e => RES.reduce((a, k) => a + e.stats.deliv[k], 0);
function statKpis(p, X) {
  const T = Math.max(1, G.tick),
    D = p.stats.deliv,
    tot = totalDeliv(p),
    nb = sumO(X.bld),
    nk = sumO(X.kill),
    nl = sumO(X.loss),
    eng = X.won + X.lostB + X.draw;
  const tile = (l, v, s) =>
    '<div class="kpi"><div class="kh"><span>' +
    l +
    '</span></div><div class="kv">' +
    v +
    '</div><div class="kf"><span>' +
    s +
    '</span></div></div>';
  const cargo = X.trips
    ? 'Cargaison moyenne ' + fmt((tot - D.credits) / X.trips) + ', record ' + fmt(X.best)
    : 'Aucune livraison';
  const delay = nb
    ? 'Délai moyen ' + dec1(sumO(X.bldT) / nb) + ' cycles, ' + dec1((nb / T) * 100) + ' pour 100 cycles'
    : 'Aucun chantier terminé';
  return (
    '<div class="kpis">' +
    tile('Volume rapporté', fmtK(tot), dec1(tot / T) + ' par cycle depuis le début') +
    tile("Voyages d'extracteurs", fmt(X.trips), cargo) +
    tile('Bâtiments construits', fmt(nb), delay) +
    tile('Unités produites', fmt(sumO(X.un)), nl + ' perdues, ' + units(p).length + ' en service') +
    tile(
      'Combats gagnés',
      X.won + X.lostB ? pct(X.won / (X.won + X.lostB)) : '-',
      eng + ' engagements, ' + X.draw + ' sans vainqueur',
    ) +
    tile(
      'Destructions / pertes',
      nl ? dec1(nk / nl) : nk ? fmt(nk) + ' / 0' : '-',
      nk + ' ennemis détruits, ' + nl + ' unités perdues',
    ) +
    tile('Systèmes découverts', fmt(X.disc), X.reports + " rapports d'exploration") +
    tile('Décisions prises', fmt(sumO(X.dec)), X.decAuto + ' laissées au choix par défaut') +
    '</div>'
  );
}
function statVolume(p) {
  const T = Math.max(1, G.tick),
    D = p.stats.deliv,
    tot = totalDeliv(p),
    [a, b] = win(25),
    dt = a && b && b.t > a.t ? b.t - a.t : 1;
  const rows = RES.map(
    r =>
      '<tr><td><span class="sw" style="background:' +
      rgb(RC[r]) +
      '"></span>' +
      RL[r] +
      '</td><td class="r">' +
      fmt(D[r]) +
      '</td><td>' +
      meter(tot ? D[r] / tot : 0, rgb(RC[r])) +
      '</td><td class="r">' +
      dec1(D[r] / T) +
      '</td><td class="r">' +
      (a && b ? dec1((b.deliv[r] - a.deliv[r]) / dt) : '-') +
      '</td></tr>',
  );
  return (
    lineChart(
      RES.map(r => ({
        n: RL[r],
        c: rgb(RC[r]),
        v: ST().map(x => x.deliv[r]),
      })),
      180,
    ) +
    table(['Ressource', '>Total rapporté', 'Part', '>Moyenne /cycle', '>50 derniers cycles'], rows) +
    '<p class="mut sm">Extracteurs et ventes au marché uniquement. Cargaisons perdues en route : ' +
    fmt(p.stats.lost) +
    ' unités.</p>'
  );
}
function statBuild(X) {
  const rows = Object.keys(STAT_BLD).map(
    b =>
      '<tr><td>' +
      STAT_BLD[b] +
      '</td><td class="r">' +
      (X.bld[b] || 0) +
      '</td><td class="r">' +
      (X.bld[b] ? dec1(X.bldT[b] / X.bld[b]) + ' cycles' : '-') +
      '</td><td class="r mut">' +
      BLD[b].w +
      ' cycles</td></tr>',
  );
  return (
    lineChart(
      [
        {
          n: 'Bâtiments pour 100 cycles',
          c: '#6aa9ff',
          v: cumRate(x => x.bn || 0, 25),
        },
      ],
      130,
    ) +
    table(['Bâtiment', '>Construits', '>Délai moyen', '>Chantier seul'], rows) +
    '<p class="mut sm">Le délai va de l\'ordre donné au constructeur à la mise en service : trajet, attente des ressources et chantier. Réparations terminées : ' +
    X.rep +
    '.</p>'
  );
}
function statUnits(p, X) {
  return table(
    ['Type', '>Produites', '>Perdues', '>En service', 'Survie'],
    TYPES.map(t => {
      const lo = X.loss[t] || 0,
        n = units(p, t).length,
        base = n + lo;
      return (
        '<tr><td>' +
        UT[t].np +
        '</td><td class="r">' +
        (X.un[t] || 0) +
        '</td><td class="r ' +
        (lo ? 'neg' : '') +
        '">' +
        lo +
        '</td><td class="r">' +
        n +
        '</td><td>' +
        meter(base ? n / base : 1, '#7fd1a0') +
        '</td></tr>'
      );
    }),
  );
}
function statCombat(p, X) {
  const res = tiles3([
    [X.won, 'Victoires', 'pos'],
    [X.lostB, 'Défaites', 'neg'],
    [X.draw, 'Sans vainqueur'],
    [fmt(X.dmgO), 'Dégâts infligés'],
    [fmt(X.dmgI), 'Dégâts subis'],
    [X.capt + ' / ' + X.captL, 'Systèmes pris / perdus'],
    [p.stats.lairs, 'Repaires détruits'],
    [X.sab, 'Sabotages réussis'],
  ]);
  const kl = Object.keys(STAT_KILL)
    .filter(t => X.kill[t])
    .map(t => ({ l: STAT_KILL[t], v: X.kill[t], c: '#7fd1a0' }));
  const cz = [
    ['pir', 'Pirates'],
    ['emp', 'Empires rivaux'],
    ['def', 'Défenses de colonie'],
  ].map(([c, l]) => ({ l, v: X.cause[c], c: '#f06a5d' }));
  return (
    res +
    '<h4 class="sub">Ennemis détruits par type</h4>' +
    (kl.length ? hbar(kl) : '<p class="mut sm">Aucune destruction.</p>') +
    '<h4 class="sub">Unités perdues par cause</h4>' +
    hbar(cz) +
    lineChart(
      [
        { n: 'Destructions', c: '#7fd1a0', v: ST().map(x => x.kills || 0) },
        { n: 'Pertes', c: '#f06a5d', v: ST().map(x => x.lostU) },
      ],
      130,
    )
  );
}
function statHistory(X) {
  if (!X.hist.length) return '<p class="mut sm">Aucun engagement terminé pour le moment.</p>';
  const issue = r =>
    r === 'v'
      ? chip('Victoire', '#7fd1a0')
      : r === 'd'
        ? chip('Défaite', '#f06a5d')
        : chip('Sans vainqueur', '#9aa0b0');
  return table(
    ['Cycle', 'Système', 'Issue', '>Détruits', '>Perdus', '>Durée'],
    X.hist.map(
      h =>
        '<tr><td class="mono">C' +
        h.t +
        '</td><td>' +
        esc(G.sys[h.s].n) +
        '</td><td>' +
        issue(h.r) +
        '</td><td class="r">' +
        h.k +
        '</td><td class="r">' +
        h.l +
        '</td><td class="r">' +
        h.d +
        ' c.</td></tr>',
    ),
  );
}
function statDecisions(X) {
  const dl = Object.keys(X.dec)
    .sort((u, v) => X.dec[v] - X.dec[u])
    .map(d => ({ l: STAT_DEC[d] || d, v: X.dec[d], c: '#6aa9ff' }));
  return dl.length ? hbar(dl) : '<p class="mut sm">Aucune décision prise.</p>';
}
function statCompare(p) {
  const rows = majors()
    .filter(o => o.id === 0 || p.contact[o.id])
    .map(o => {
      const Y = sx(o);
      return (
        '<tr><td><span class="sw" style="background:' +
        ecol(o) +
        '"></span>' +
        (o.id === 0 ? '<b>' + esc(o.n) + '</b>' : esc(o.n)) +
        '</td><td class="r">' +
        fmtK(totalDeliv(o)) +
        '</td><td class="r">' +
        sumO(Y.bld) +
        '</td><td class="r">' +
        sumO(Y.un) +
        '</td><td class="r">' +
        sumO(Y.kill) +
        '</td><td class="r">' +
        sumO(Y.loss) +
        '</td><td class="r">' +
        Y.capt +
        '</td></tr>'
      );
    });
  return (
    table(
      [
        'Empire',
        '>Volume rapporté',
        '>Bâtiments',
        '>Unités produites',
        '>Destructions',
        '>Pertes',
        '>Systèmes pris',
      ],
      rows,
    ) + '<p class="mut sm">Seuls les empires déjà rencontrés apparaissent.</p>'
  );
}
function pgStat() {
  const p = P(),
    X = sx(p);
  return (
    statKpis(p, X) +
    '<div class="g2"><div class="col">' +
    card('Volume rapporté', statVolume(p), 'Cumul par ressource') +
    card('Construction', statBuild(X), 'Rythme et délais') +
    card('Derniers engagements', statHistory(X)) +
    '</div><div class="col">' +
    card('Combats', statCombat(p, X), 'Un engagement se clôt après 8 cycles sans tir') +
    card('Unités', statUnits(p, X)) +
    card('Décisions par type', statDecisions(X)) +
    '</div></div>' +
    card('Comparaison avec les empires connus', statCompare(p))
  );
}
/* page aide */
const AIDE = [
  [
    'Diplomatie',
    [
      [
        'Contact',
        "Un empire est « rencontré » dès qu'un de ses systèmes est observé. Avant le contact, il n'apparaît ni dans Diplomatie ni dans Statistiques et aucun accord n'est possible.",
      ],
      [
        'Relation',
        'Note de −100 à +100 entre deux empires. Elle baisse lentement quand les territoires se touchent ou pendant une guerre, et monte sous traité. Elle bouge aussi avec les décisions : aider un allié +12, refuser −6, refuser un traité −8, saboter une porte −30.',
      ],
      [
        'Paix',
        "État par défaut. Les flottes se croisent sans tirer et les colonies ne sont pas attaquées. Aucun revenu partagé. Un empire en paix peut quand même déclarer la guerre s'il se sent nettement plus fort et s'il a une frontière commune.",
      ],
      [
        'Traité',
        "Accord commercial. Chaque signataire touche +0,5 crédit par cycle, la relation monte en continu et aucun des deux ne peut déclarer la guerre à l'autre. Les gisements de l'allié sont marqués « Allié » sur la carte. Le traité est rompu si la relation tombe sous −30. Un allié en guerre peut demander de l'aide (80 métal et 40 crédits).",
      ],
      [
        'Guerre',
        "Les unités armées des deux camps se tirent dessus dès qu'elles sont dans le même système, les assauts visent les colonies ennemies et les convois peuvent être détruits avec leur cargaison. La Ligue ne la déclare que selon le réglage « Guerre offensive » de Doctrine, pour 40 crédits. Après 25 cycles, un camp peut demander la paix : la demande arrive sur la barre.",
      ],
      [
        'Pirates',
        "Toujours hostiles, sans diplomatie possible. Ils sortent de leurs repaires, visent d'abord les extracteurs chargés et pillent les crédits des colonies sans défenseur. Détruire un repaire rapporte 150 crédits.",
      ],
      [
        'Sabotage',
        'Proposé sur la barre quand un rival atteint la phase 3 de sa porte stellaire. Coût 150 crédits et −30 de relation. Trois chances sur quatre de lui faire perdre une phase.',
      ],
    ],
  ],
  [
    'Territoire et colonies',
    [
      [
        'Colonie',
        "Système possédé. Elle produit un peu de métal, d'énergie, de cristaux et de crédits selon sa population, relève les plafonds de stock (+90 par ressource, +60 crédits) et le plafond d'effectif (+3 unités).",
      ],
      [
        'Intégrité',
        "État de la colonie de 0 à 100. La production est proportionnelle à l'intégrité. Elle baisse sous attaque, remonte seule au calme et plus vite avec un constructeur en réparation.",
      ],
      [
        'Défense',
        'Points de défense de la colonie, augmentés par les tourelles (+3 chacune). Les ennemis présents subissent des dégâts à chaque cycle. Si la défense tombe à zéro sans unité armée pour la protéger, la colonie est capturée et perd 40 % de sa population.',
      ],
      [
        'Capitale',
        "Colonie d'origine, avec le premier chantier naval. Si elle tombe, la plus peuplée la remplace. Un empire sans colonie est anéanti.",
      ],
      [
        'Réseau',
        "Zone où l'information remonte en direct : les colonies, leurs voisins immédiats et la portée des balises. Hors réseau, une unité garde ses observations jusqu'à son retour.",
      ],
    ],
  ],
  [
    'Information',
    [
      ['LIVE', "Le système est dans le réseau : ce qui est affiché est vrai à l'instant."],
      [
        "Âge d'une information",
        "Nombre de cycles depuis la dernière observation (« 12C »). Au-delà de 60 cycles, l'information est considérée périmée et les explorateurs retournent voir.",
      ],
      [
        'Rapport',
        "Un explorateur hors réseau accumule ses découvertes et les livre en rentrant. La doctrine fixe au bout de combien de découvertes il rentre : plus tôt donne une carte plus fraîche, plus tard couvre plus de terrain mais tout est perdu s'il est détruit.",
      ],
      [
        'Menace',
        "Force armée hostile vue dans un système. Selon la doctrine, les extracteurs l'évitent, les explorateurs la contournent et les gardes s'y portent.",
      ],
    ],
  ],
  [
    'Économie',
    [
      [
        'Métal, énergie, cristaux, crédits',
        "Le métal construit unités et bâtiments. L'énergie paie l'entretien (0,12 par unité et par cycle) et une partie des constructions. Les cristaux alimentent la recherche. Les crédits financent colonies, diplomatie et améliorations.",
      ],
      [
        'Gisement',
        "Astéroïdes (métal), géante gazeuse (énergie) ou champ de cristaux. La réserve baisse quand on l'exploite et se régénère seule. Plus elle est basse, plus l'extraction est lente.",
      ],
      [
        'Livraison',
        'Un extracteur remplit sa soute, rentre à une colonie et décharge. La doctrine fixe le taux de remplissage avant retour. Une cargaison vendue à un marché libre rapporte 1,3 crédit par unité.',
      ],
      [
        'Plafond de stock',
        'Au-delà du plafond, la production est perdue. Les excédents évitent ce gaspillage.',
      ],
      [
        'Excédents et réserve protégée',
        "Tout ce qui dépasse la réserve protégée part vers les améliorations d'unités et la porte stellaire. Monter la réserve garde plus de stock pour les colonies et les unités, la baisser accélère les grands projets.",
      ],
      [
        'Recherche',
        'Consomme des cristaux en continu. Six domaines de six niveaux : propulsion, armement, blindage, extraction, capteurs, logistique.',
      ],
    ],
  ],
  [
    'Unités',
    [
      [
        'Effectif cible',
        "Nombre voulu par type d'unité. Les chantiers navals produisent le type le plus en retard sur sa cible. Avec la croissance automatique, les cibles montent quand le plafond monte.",
      ],
      ["Plafond d'effectif", '8 unités, plus 3 par colonie, plus 4 tous les deux niveaux de logistique.'],
      [
        'Amélioration',
        'Cinq niveaux par type. Chaque niveau donne +15 % de résistance, +5 % de vitesse, +15 % de dégâts pour les unités armées et +10 de soute pour les extracteurs.',
      ],
      [
        'Engagement',
        "Série de tirs dans un même système. Il est clos après 8 cycles sans tir : victoire si plus d'ennemis détruits que d'unités perdues, défaite dans le cas inverse.",
      ],
    ],
  ],
  [
    'Victoire et décisions',
    [
      ['Domination', 'Posséder 60 % des systèmes de la galaxie.'],
      ['Ascension', 'Atteindre le niveau 6 dans les six domaines de recherche.'],
      [
        'Porte stellaire',
        'Terminer les cinq phases du grand projet, financé par les excédents. Les rivaux en construisent une aussi : leur avancement est visible dans Diplomatie.',
      ],
      [
        'Décision',
        "Question posée sur la barre, avec ses cartes de contexte. Sans réponse après 30 cycles, le choix par défaut s'applique, selon le tempérament réglé dans Doctrine. Trois décisions au plus attendent en même temps.",
      ],
      [
        'Campagne',
        "Une partie se joue dans une galaxie. Quand un empire remporte une victoire, la simulation s'arrête et un bilan s'affiche, sur la page comme sur la barre. Après une victoire de la Ligue, le niveau monte : les rivaux ont un plafond d'effectif plus haut et une porte stellaire moins chère, et la Ligue démarre avec un héritage (+40 métal, +25 énergie, +20 crédits par victoire, huit au plus).",
      ],
      [
        "Rapport d'absence",
        "Quand la page est rouverte, le temps écoulé est rejoué au rythme ×1, dans la limite de 1 800 cycles, et un résumé indique ce qui s'est passé. Les décisions en attente ont reçu leur choix par défaut.",
      ],
      [
        'Objectif',
        'Étape récompensée par des ressources. Quatre objectifs sont actifs à la fois, sans ordre imposé.',
      ],
    ],
  ],
];
let aideQ = '';
function pgAide() {
  const q = aideQ.trim().toLowerCase();
  const secs = AIDE.map(([t, L]) => [
    t,
    L.filter(([k, v]) => !q || (k + ' ' + v).toLowerCase().includes(q)),
  ]).filter(x => x[1].length);
  return (
    '<section class="card"><input id="aideq" class="aq" type="search" placeholder="Chercher un terme : traité, guerre, intégrité…" value="' +
    esc(aideQ) +
    '" aria-label="Chercher dans l\'aide"></section>' +
    (secs.length
      ? secs
          .map(([t, L]) =>
            card(
              t,
              '<dl class="gl">' +
                L.map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') +
                '</dl>',
            ),
          )
          .join('')
      : '<section class="card"><p class="mut">Aucun terme ne correspond.</p></section>')
  );
}
function pgDip() {
  const p = P();
  return card(
    'Empires',
    '<div class="scroll"><table class="stack"><thead><tr><th>Empire</th><th>Personnalité</th><th>Statut</th><th>Relation</th><th class="r">Puissance</th><th class="r">Systèmes</th><th class="r">Effectif</th><th class="r">Porte stellaire</th></tr></thead><tbody>' +
      G.emp
        .filter(o => o.id !== 0)
        .map(o => {
          if (o.p !== 'pirate' && !p.contact[o.id])
            return '<tr><td class="mut">Empire inconnu</td><td class="mut">-</td><td class="mut">Aucun contact</td><td></td><td></td><td></td><td></td><td></td></tr>';
          const st = !o.alive ? 'mort' : p.status[o.id],
            r = Math.round(p.rel[o.id] || 0);
          return (
            '<tr><td><span class="sw" style="background:' +
            ecol(o) +
            '"></span><b>' +
            esc(o.n) +
            '</b></td><td>' +
            PERSO[o.p] +
            '</td><td>' +
            chip(
              { paix: 'Paix', traite: 'Traité', guerre: 'Guerre', mort: 'Anéanti' }[st],
              st === 'guerre' ? '#ff4e42' : st === 'traite' ? '#e8b450' : '#9aa0b0',
            ) +
            '</td><td>' +
            (o.p === 'pirate'
              ? '<span class="mut">-</span>'
              : '<span class="rel">' +
                meter((r + 100) / 200, r < -20 ? '#ff4e42' : r > 20 ? '#5ae182' : '#9aa0b0') +
                '<span>' +
                (r > 0 ? '+' : '') +
                r +
                '</span></span>') +
            '</td><td class="r">×' +
            (combatPow(o) / Math.max(1, combatPow(p))).toFixed(2).replace('.', ',') +
            '</td><td class="r">' +
            own(o).length +
            '</td><td class="r">' +
            units(o).length +
            '</td><td class="r">' +
            (o.gate ? o.gate.ph + ' / ' + GATE.length : '-') +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>',
    'Puissance relative à celle de la Ligue',
  );
}
function pgLog() {
  const L = G.log
    .filter(l => l.e.includes(0) || l.k === 'evt' || l.k === 'int')
    .filter(l => logF === 'tout' || l.k === logF);
  return card(
    'Journal',
    '<div class="scroll"><table class="stack"><thead><tr><th class="r">Cycle</th><th>Catégorie</th><th>Événement</th></tr></thead><tbody>' +
      L.slice(0, 160)
        .map(
          l =>
            '<tr><td class="r mono">' +
            l.t +
            '</td><td>' +
            chip(KN[l.k], rgb(KC[l.k])) +
            '</td><td>' +
            esc(l.m) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div>',
    '<span class="seg sm2">' +
      [['tout', 'Tout'], ...Object.entries(KN)]
        .map(
          ([k, l]) =>
            '<button data-lf="' + k + '" class="' + (logF === k ? 'on' : '') + '">' + l + '</button>',
        )
        .join('') +
      '</span>',
  );
}

function header() {
  const p = P(),
    w = majors().filter(o => hostile(0, o.id));
  $('ptitle').textContent = PAGES.find(x => x[0] === page)[1];
  $('cyc').innerHTML =
    'Galaxie ' +
    (META.games + (G.winner ? 0 : 1)) +
    (G.lvl ? ' · niveau ' + G.lvl : '') +
    ' · Cycle <b>' +
    G.tick +
    '</b>';
  $('stat').innerHTML =
    (w.length ? chip('En guerre : ' + w.map(o => o.sh).join(', '), '#ff4e42') : chip('Paix', '#5ae182')) +
    (G.winner ? chip('Victoire ' + G.winner.k.toLowerCase() + ' : ' + G.emp[G.winner.e].sh, '#e8b450') : '');
  const st = Object.keys(p.intel).filter(id => age(p, +id) > 60).length,
    nb = $('nbStale');
  if (nb) nb.textContent = st ? st : '';
}
let hoverBtn = false;
function render() {
  header();
  const pn = $('panel');
  if (page === 'doct' && !dirty) return;
  if (hoverBtn && !dirty) return;
  const ae = document.activeElement;
  if (ae && pn.contains(ae) && /SELECT|INPUT/.test(ae.tagName)) return;
  endCheck();
  pn.innerHTML =
    endHTML() +
    awayHTML() +
    {
      synth: pgSynth,
      ops: pgOps,
      logi: pgLogi,
      intel: pgIntel,
      doct: pgDoct,
      stat: pgStat,
      dip: pgDip,
      log: pgLog,
      aide: pgAide,
    }[page]();
  dirty = false;
}
const pn = $('panel');
pn.addEventListener('input', e => {
  if (e.target.id !== 'aideq') return;
  aideQ = e.target.value;
  const pos = e.target.selectionStart;
  pn.innerHTML = pgAide();
  const i = $('aideq');
  i.focus();
  i.setSelectionRange(pos, pos);
});
pn.addEventListener('pointerover', e => {
  hoverBtn = !!(e.target.closest && e.target.closest('button,select,input,[data-sys]'));
});
pn.addEventListener('pointerleave', () => {
  hoverBtn = false;
});
pn.addEventListener('click', e => {
  const b = e.target.closest(
    '[data-uf],[data-sort],[data-sf],[data-if],[data-lf],[data-sys],[data-q],[data-fix],[data-sur],[data-buy],[data-upp],[data-keep],[data-autoq],[data-away],[data-next]',
  );
  if (!b) return;
  const d = b.dataset,
    p = P();
  if (d.fix != null) {
    const f = FIX[+d.fix];
    if (f) {
      f();
      markChange('Correction appliquée');
    }
    dirty = true;
    render();
    return;
  }
  if (d.away) {
    AWAY = null;
    dirty = true;
    render();
    return;
  }
  if (d.next) {
    nextGalaxy();
    return;
  }
  if (d.keep) {
    p.keep = clamp(Math.round((keepOf(p) + +d.keep / 100) * 100) / 100, 0.2, 0.95);
    note('Réserve protégée : ' + Math.round(p.keep * 100) + ' %');
  } else if (d.autoq) {
    p.autoQ = d.autoq === '1';
    markChange();
    note('Croissance automatique ' + (p.autoQ ? 'activée' : 'désactivée'));
  } else if (d.sur) {
    p.surplus = d.sur;
    p.keep = null;
    note('Excédents : ' + b.textContent);
  } else if (d.buy) {
    const r = buyUp(p, d.buy, true);
    note(r ? 'Impossible : ' + r : 'Amélioration achetée');
  } else if (d.upp) {
    p.upPrio = d.upp;
    note('Type prioritaire : ' + UT[d.upp].np.toLowerCase());
  } else if (d.uf) {
    uF = d.uf;
  } else if (d.sort) {
    sortK = d.sort;
  } else if (d.sf) {
    siteF = d.sf;
  } else if (d.if) {
    intF = d.if;
  } else if (d.lf) {
    logF = d.lf;
  } else if (d.sys != null) {
    G.sel = +d.sys;
  } else if (d.q) {
    p.quotas[d.q] = clamp((p.quotas[d.q] || 0) + +d.d, 0, 20);
    markChange();
    note('Effectif cible : ' + UT[d.q].np.toLowerCase() + ' ' + p.quotas[d.q]);
  }
  dirty = true;
  render();
});
const PM = {
  x_ret: ['exp', 'retour'],
  x_por: ['exp', 'portee'],
  x_fill: ['ext', 'fill'],
  x_dist: ['ext', 'dist'],
  x_esc: ['gar', 'escorte'],
  x_ray: ['gar', 'rayon'],
  x_grep: ['gar', 'repli'],
  x_grp: ['ass', 'groupe'],
  x_arep: ['ass', 'repli'],
  x_hos: ['exp', 'hostile'],
  x_res: ['ext', 'res'],
  x_men: ['ext', 'menace'],
  x_escw: ['gar', 'escorter'],
  x_cib: ['ass', 'cible'],
  x_pri: ['bld', 'prio'],
  x_foc: ['bld', 'focus'],
};
pn.addEventListener('input', e => {
  const t = e.target,
    p = P();
  if (PM[t.id]) {
    const [a, k] = PM[t.id];
    p.prof[a][k] = t.type === 'range' ? +t.value : t.value;
    const o = $('o_' + t.id);
    if (o) o.textContent = t.value + o.textContent.replace(/^[\d]+/, '');
  }
  if (t.id && t.id.startsWith('x_eq_')) {
    p.prof.exp.eq[t.id.slice(5)] = +t.value;
    $('o_' + t.id).textContent = t.value + ' %';
  }
});
pn.addEventListener('change', e => {
  const t = e.target,
    p = P();
  if (t.id === 'aideq') return;
  markChange();
  if (t.id === 'x_vente') p.prof.ext.vente = t.checked;
  else if (t.id === 'x_col') p.prof.bld.colonie = t.checked;
  else if (t.id === 'd_rech') p.focus = t.value;
  else if (/^d_/.test(t.id))
    p.dip[{ d_war: 'war', d_peace: 'peace', d_treaty: 'treaty', d_temp: 'temper' }[t.id]] = t.value;
  note('Doctrine mise à jour');
});
function note(t) {
  const el = $('toast');
  el.textContent = t;
  el.classList.add('show');
  clearTimeout(note.h);
  note.h = setTimeout(() => el.classList.remove('show'), 1800);
}
