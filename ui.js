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
      if (g && g.v === 3) return migrateState(g);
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
/* rythme de la vitesse x1, vitesse « bureau » (un cycle toutes les 10 secondes) et durée maximale rejouée après une absence */
const SECONDES_PAR_CYCLE = 2,
  VITESSE_BUREAU = 0.2,
  RATTRAPAGE_MAX_S = 3600;
/* vitesse choisie, conservée d'une visite à l'autre ; « bureau » à la première */
function loadSpeed() {
  try {
    const v = parseFloat(localStorage.getItem('orionVit'));
    if ([0, VITESSE_BUREAU, 1, 5, 20].includes(v)) return v;
  } catch (e) {}
  return VITESSE_BUREAU;
}
function saveSpeed() {
  try {
    localStorage.setItem('orionVit', String(speed));
  } catch (e) {}
}
let AWAY = null;
function catchUp() {
  if (!G.saved || G.winner) return;
  const sec = (Date.now() - G.saved) / 1000;
  /* rejoué au rythme choisi, sans dépasser x1 : les vitesses accélérées ne valent que page ouverte ; rien en pause */
  const pace = Math.min(speed, 1);
  if (sec < 90 || !pace) return;
  const n = Math.floor((Math.min(sec, RATTRAPAGE_MAX_S) * pace) / SECONDES_PAR_CYCLE);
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
    cap: sec > RATTRAPAGE_MAX_S,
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
    (A.cap ? ', simulation limitée à une heure de jeu' : '') +
    '</span></header><div class="hb3">' +
    it.map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') +
    '</div><button class="fixb" data-away="1">Compris</button></section>'
  );
}
/* jalons retenus pour l'affichage : n au plus, répartis sur toute la partie, le premier et le dernier compris */
function sampleMilestones(n) {
  const all = G.jalons || [];
  if (all.length <= n) return all;
  return Array.from({ length: n }, (_, i) => all[Math.round((i * (all.length - 1)) / (n - 1))]);
}
/* frise de la partie : un trait par jalon sur l'axe des cycles, puis les faits marquants dans l'ordre */
function friseHTML(n = 12) {
  const all = G.jalons || [];
  if (!all.length) return '<p class="mut sm">Les faits marquants de la partie apparaîtront ici.</p>';
  const end = Math.max(1, G.tick),
    x = t => (10 + (t / end) * 620).toFixed(1);
  const ticks = all
    .map(
      j =>
        '<line x1="' +
        x(j.t) +
        '" x2="' +
        x(j.t) +
        '" y1="6" y2="26" stroke="' +
        rgb(KC[j.c] || KC.evt) +
        '" stroke-width="2"/>',
    )
    .join('');
  return (
    '<div class="frise"><svg viewBox="0 0 640 40" preserveAspectRatio="none" role="img" aria-label="Frise de la partie">' +
    '<line x1="10" x2="630" y1="16" y2="16" stroke="#2d3445"/>' +
    ticks +
    '</svg><div class="xax" style="padding-left:0"><span>C0</span><span>C' +
    G.tick +
    '</span></div><ul class="feed">' +
    sampleMilestones(n)
      .map(
        j =>
          '<li><span class="t">C' +
          j.t +
          '</span>' +
          chip(KN[j.c] || KN.evt, rgb(KC[j.c] || KC.evt)) +
          '<span>' +
          esc(j.m) +
          '</span></li>',
      )
      .join('') +
    '</ul><p class="mut sm">' +
    all.length +
    ' faits marquants retenus.</p></div>'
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
    '</div><h4 class="lgt">Frise de la partie</h4>' +
    friseHTML() +
    '<button class="fixb" data-next="1">Galaxie suivante</button> <span class="mut sm">ou un clic sur la barre</span></section>'
  );
}
G = load() || newGame(Math.floor(Math.random() * 1e9));
let page = 'synth',
  speed = loadSpeed(),
  acc = 0,
  dirty = true,
  logF = 'tout',
  uF = 'tous',
  sortK = 't',
  siteF = 'tous',
  intF = 'tous';
const SPEEDS = [
  [0, 'Pause', 'La partie est figée'],
  [VITESSE_BUREAU, 'Bureau', 'Un cycle toutes les 10 secondes : une partie dure une demi-journée'],
  [1, '×1', 'Un cycle toutes les 2 secondes'],
  [5, '×5', 'Cinq fois plus vite'],
  [20, '×20', 'Vingt fois plus vite'],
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
$('speed').innerHTML = SPEEDS.map(
  ([v, l, tip]) => '<button data-sp="' + v + '" title="' + tip + '">' + l + '</button>',
).join('');
$('speed').onclick = e => {
  const b = e.target.closest('[data-sp]');
  if (b) {
    speed = +b.dataset.sp;
    saveSpeed();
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
const ST = () => histAll();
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
    if (o.domT)
      A.push([
        'ko',
        o.n + ' domine la galaxie',
        n +
          ' systèmes tenus. Victoire dans ' +
          dominationLeft(o) +
          ' cycles si elle garde ' +
          dominationNeed() +
          ' systèmes : il faut lui en reprendre ou gagner avant.',
        p.dip.war === 'jamais'
          ? fix('Autoriser la guerre contre un voisin plus faible', () => {
              p.dip.war = 'opportuniste';
            })
          : null,
      ]);
    else if (o.gate.ph >= 3)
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
    else if (n >= Math.ceil(N * PART_DOMINATION * 0.8))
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
        : fix("Ajouter un garde et une unité d'assaut à l'effectif cible", () => {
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
/* crise de fin de partie en cours : qui est visé et ce qu'il reste de l'armada */
function alertCrisis(p, A) {
  if (!G.crise || G.crise.etat !== 'en cours') return;
  const target = G.emp[G.crise.e],
    left = armada().length;
  A.push([
    'ko',
    'Armada du Vide',
    left +
      ' croiseurs sur ' +
      G.crise.n +
      ' marchent sur ' +
      (target.id === 0 ? 'la Ligue' : target.n) +
      ', colonie après colonie, capitale comprise.',
    target.id === 0 && p.prof.bld.focus !== 'tourelle'
      ? fix('Passer les tourelles en priorité', () => {
          p.prof.bld.focus = 'tourelle';
        })
      : null,
  ]);
}
function alerts() {
  const p = P(),
    A = [];
  FIX = [];
  const old = histAt(histLength() - 26),
    cur = histAt(histLength() - 1);
  alertCrisis(p, A);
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
  return (
    '<ul class="obj">' +
    rows +
    '</ul><p class="mut sm">' +
    (p.od || []).length +
    ' objectifs atteints sur ' +
    OBJ.length +
    '.</p>' +
    victoryHTML(p)
  );
}
/* avancement de la Ligue sur chacune des trois voies de victoire */
function victoryHTML(p) {
  const levels = TECH.reduce((a, t) => a + p.tech[t.k], 0);
  const V = [
    [
      'Domination',
      own(p).length,
      dominationNeed(),
      'systèmes, à tenir ' +
        DOMINATION_TENUE +
        ' cycles' +
        (p.domT ? ' (encore ' + dominationLeft(p) + ')' : ''),
    ],
    ['Ascension', levels, TMAX * TECH.length, 'niveaux de recherche'],
    ['Porte stellaire', p.gate.ph, GATE.length, 'phases'],
  ];
  return (
    '<h4 class="lgt">Conditions de victoire (une seule suffit)</h4><div class="vic">' +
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
  if (I.owner !== null) rows.splice(2, 0, ['Niveau', NIVEAUX_COLONIE[(I.lvl || 1) - 1]]);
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
      (u.eq ? ' ' + chip(EQ[u.eq], '#78d2be') : '') +
      (u.vet ? ' ' + chip('Vétéran' + (u.name ? ' ' + u.name : ''), '#e8b450') : ''),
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
/* effet de chaque bâtiment, tel qu'affiché dans la carte des coûts */
function buildingEffects(p) {
  return {
    balise: 'Information en direct sur ' + (1 + Math.floor(p.tech.capt / 2)) + ' saut(s) autour',
    mine: '+' + dec1(MINE_CADENCE * (1 + EXTRACTION_PAR_NIVEAU * p.tech.extr)) + ' par gisement et par cycle',
    tourelle: '+3 de défense, +4 au plafond de défense',
    chantier: 'Construit des unités',
    colonie: 'Nouveau système, impôts et production',
    entrepot:
      '+' + STOCK_PAR_ENTREPOT + ' au plafond de chaque stock, +' + STOCK_CREDITS_PAR_ENTREPOT + ' crédits',
    habitat: '+' + POPULATION_PAR_HABITAT + ' de population maximale',
    labo: '+' + dec1(LABO_RECHERCHE) + ' point de recherche par cycle, sans cristaux',
  };
}
const plainTable = (heads, rows) =>
  '<table class="stack"><thead><tr>' +
  heads.map(th).join('') +
  '</tr></thead><tbody>' +
  rows.join('') +
  '</tbody></table>';
function couts() {
  const p = P(),
    effects = buildingEffects(p);
  const unitCosts = plainTable(
    ['Unité', 'Coût', '>Délai', '>Entretien'],
    TYPES.map(t =>
      tr([
        UT[t].n,
        costText(UT[t].cost),
        [Math.round(UT[t].cost.metal / METAL_PAR_CYCLE_DE_CHANTIER) + ' cycles', 'r'],
        ['0,12 énergie/cycle', 'r'],
      ]),
    ),
  );
  const buildingCosts = plainTable(
    ['Bâtiment', 'Coût', '>Chantier', 'Effet'],
    Object.entries(BLD).map(([k, b]) =>
      tr([b.n, costText(b.c), [b.w + ' cycles', 'r'], [effects[k], 'mut']]),
    ),
  );
  return (
    mini([
      [
        "Cadence d'un extracteur",
        dec1(EXTRACTION_CADENCE * (1 + EXTRACTION_PAR_NIVEAU * p.tech.extr)) + ' /cycle',
      ],
      ["Soute d'un extracteur", extCap(p) + ' unités'],
      ['Prochain niveau de recherche', p.cur ? tcost(p.tech[p.cur]) + ' cristaux' : '-'],
      ['Guerre / traité', GUERRE_COUT + ' / ' + TRAITE_COUT + ' crédits'],
      ['Prochaine colonie', costText(buildCost('colonie', null, p))],
    ]) +
    '<div class="scroll">' +
    unitCosts +
    '</div><div class="scroll" style="margin-top:12px">' +
    buildingCosts +
    '</div><p class="mut sm">Entrepôt, habitat et laboratoire : le coût et la durée du chantier sont multipliés par le rang (le deuxième coûte le double, le troisième le triple). Au plus ' +
    ENTREPOTS_MAX +
    ' entrepôts, ' +
    HABITATS_MAX +
    ' habitats et ' +
    LABOS_MAX +
    ' laboratoires par colonie, lancés quand le métal dépasse ' +
    Math.round(RESERVE_METAL_INFRA * 100) +
    ' % du plafond.</p>'
  );
}
const upgradeEffect = type =>
  type === 'ext'
    ? '+15 % résistance, +10 de soute, +5 % vitesse'
    : UT[type].atk
      ? '+15 % résistance et dégâts, +5 % vitesse'
      : '+15 % résistance, +5 % vitesse';
function upgradeRow(p, type) {
  const level = upk(p, type),
    maxed = level >= UPMAX;
  return tr([
    '<b>' + UT[type].np + '</b>' + (p.upPrio === type ? ' ' + chip('prioritaire', '#5b8def') : ''),
    meter(level / UPMAX, '#7fd1a0') + ' <span class="mut sm">' + level + ' / ' + UPMAX + '</span>',
    maxed ? '<span class="mut">Maximum</span>' : costText(upCost(level)),
    [upgradeEffect(type), 'mut'],
    [
      (maxed ? '' : '<button class="ghost sm2b" data-buy="' + type + '">Acheter</button>') +
        (p.upPrio !== type ? ' <button class="ghost sm2b" data-upp="' + type + '">Prioriser</button>' : ''),
      'r',
    ],
  ]);
}
/* avancement de la phase en cours de la porte stellaire et réglage de la réserve protégée */
function gateHTML(p) {
  const gate = p.gate;
  if (gate.ph >= GATE.length) return '<p><b>Porte stellaire achevée.</b></p>';
  const need = GATE[gate.ph];
  return (
    '<p class="sm">Phase ' +
    (gate.ph + 1) +
    ' sur ' +
    GATE.length +
    '. Chaque phase est financée par les ressources au-dessus de la réserve protégée.</p><p class="sm">Réserve protégée : ' +
    stepper('data-keep="-5"', 'data-keep="5"', Math.round(keepOf(p) * 100) + ' %') +
    ' <span class="mut">du stock reste disponible pour les unités, bâtiments et colonies.</span></p><div class="gate">' +
    RES.map(
      r =>
        '<div><span>' +
        RL[r] +
        '</span>' +
        meter(gate.pts[r] / need[r], rgb(RC[r])) +
        '<em>' +
        fmt(gate.pts[r]) +
        ' / ' +
        fmt(need[r]) +
        '</em></div>',
    ).join('') +
    '</div>'
  );
}
function excHTML() {
  const p = P();
  return (
    '<p class="mut sm">Quand un stock dépasse une partie de sa capacité, le surplus est investi au lieu d\'être perdu. Les améliorations sont achetées automatiquement en commençant par le type prioritaire.</p>' +
    segments(
      'sur',
      [
        ['equilibre', 'Les deux'],
        ['ameliorations', 'Améliorations'],
        ['porte', 'Porte stellaire'],
      ],
      p.surplus,
    ) +
    '<h4 class="lgt">Améliorations des unités</h4>' +
    table(
      ['Type', 'Niveau', 'Coût du suivant', 'Effet par niveau', ''],
      TYPES.map(type => upgradeRow(p, type)),
    ) +
    '<h4 class="lgt">Porte stellaire (condition de victoire)</h4>' +
    gateHTML(p)
  );
}
const swatch = res => '<span class="sw" style="background:' + rgb(RC[res]) + '"></span>';
/* stocks, remplissage, solde et livraisons sur les 50 derniers cycles */
function stockTable(p) {
  const [a, b] = win(25),
    span = a && b && b.t > a.t ? b.t - a.t : 1;
  return table(
    ['Ressource', '>Stock', 'Remplissage', '>Net /cycle', '>Livré /cycle', '>Livré total'],
    RES.map(k =>
      tr([
        swatch(k) + RL[k],
        [fmt(p.res[k]) + ' / ' + fmt(stockCap(p, k)), 'r'],
        meter(p.res[k] / stockCap(p, k), rgb(RC[k])),
        [sg(netFl(k)), 'r ' + (netFl(k) < 0 ? 'neg' : 'pos')],
        [a && b ? dec1((b.deliv[k] - a.deliv[k]) / span) : '-', 'r'],
        [fmt(p.stats.deliv[k]), 'r'],
      ]),
    ),
  );
}
/* gisements et marchés connus, du plus proche au plus lointain, avec les extracteurs qui y travaillent */
function knownSites(p) {
  const td = terrD(p),
    extractors = units(p, 'ext');
  let sites = [];
  for (const id in p.intel)
    for (const st of p.intel[id].sites) {
      if (!SITES[st.t].r && st.t !== 'mar') continue;
      sites.push({
        id: +id,
        st,
        d: td[id],
        a: age(p, +id),
        rel: relOf(p, +id),
        n: extractors.filter(u => u.m && u.m.to === +id && u.cr === SITES[st.t].r).length,
      });
    }
  if (siteF !== 'tous') sites = sites.filter(x => x.st.t === siteF);
  return sites.sort((x, y) => x.d - y.d || y.st.amt - x.st.amt);
}
const hopsText = d => (d >= 99 ? '-' : d === 0 ? 'Sur place' : d + ' saut' + (d > 1 ? 's' : ''));
function siteRow(x) {
  const res = SITES[x.st.t].r,
    real = G.sys[x.id].sites.find(q => q.t === x.st.t);
  return tr([
    esc(G.sys[x.id].n),
    SITES[x.st.t].n,
    res
      ? meter(x.st.amt / ((real && real.max) || x.st.amt || 1), rgb(RC[res])) +
        ' <span class="mut sm">' +
        fmt(x.st.amt) +
        '</span>'
      : '<span class="mut">-</span>',
    [hopsText(x.d), 'r'],
    chip(RELN[x.rel], RELH[x.rel]),
    [x.n, 'r'],
  ]);
}
function convoyTiles(p) {
  const extractors = units(p, 'ext'),
    fills = p.stats.fills || [];
  return mini([
    ['Convois actifs', extractors.filter(u => u.m).length + ' / ' + extractors.length],
    [
      'Remplissage moyen au retour',
      fills.length ? pct(fills.reduce((x, y) => x + y, 0) / fills.length) : '-',
    ],
    ['Cargaisons perdues', fmt(p.stats.lost)],
    ['Escortes affectées', units(p, 'gar').filter(u => u.m && u.m.k === 'escorte').length],
  ]);
}
const SITE_FILTERS = [
  ['tous', 'Tous'],
  ['ast', 'Astéroïdes'],
  ['gaz', 'Gaz'],
  ['cri', 'Cristaux'],
  ['mar', 'Marchés'],
];
function pgLogi() {
  const p = P();
  const siteTable = table(
    ['Système', 'Site', 'Réserve', '>Distance', 'Accès', '>Extracteurs'],
    knownSites(p).slice(0, 20).map(siteRow),
  );
  return (
    card('Bilan des ressources', bilan(), "D'où viennent les ressources et où elles partent") +
    card('Excédents et grands projets', excHTML()) +
    '<div class="g2"><div class="col">' +
    card('Stocks et flux', stockTable(p)) +
    card(
      'Gisements exploitables',
      siteTable +
        '<p class="mut sm">Vue économique : réserve, distance et extracteurs affectés. La fraîcheur des observations et les menaces sont dans Renseignement.</p>',
      segments('sf', SITE_FILTERS, siteF),
    ) +
    '</div><div class="col">' +
    card('Coûts de production', couts()) +
    card(
      'Convois',
      convoyTiles(p) +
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
function intelRow(p, id) {
  const obs = p.intel[id],
    rel = relOf(p, id),
    threat = threatAt(p, id);
  return tr(
    [
      esc(G.sys[id].n),
      chip(RELN[rel], RELH[rel]),
      obs.owner !== null ? esc(G.emp[obs.owner].n) : '<span class="mut">Libre</span>',
      ageChip(age(p, id)),
      [obs.sites.map(x => SITES[x.t].n).join(', '), 'mut'],
      [threat ? dec1(threat) : '-', 'r'],
    ],
    ' data-sys="' + id + '" class="clk"',
  );
}
/* systèmes connus, du plus ancien au plus récent, selon le filtre choisi */
function intelList(p) {
  let ids = Object.keys(p.intel).map(Number);
  if (intF === 'perime') ids = ids.filter(id => age(p, id) > 40);
  else if (intF === 'hostile') ids = ids.filter(id => relOf(p, id) === 'hostile');
  return ids.sort((a, b) => age(p, b) - age(p, a));
}
function coverageTiles(p) {
  return mini([
    ['Systèmes connus', Object.keys(p.intel).length + ' / ' + G.sys.length],
    ['Couverture en direct', network(p).size + ' systèmes'],
    ['Balises actives', G.sys.filter(s => s.bld.balise === 1).length],
    ['Rapports en transit', units(p, 'exp').reduce((a, u) => a + u.pend.length, 0)],
  ]);
}
const INTEL_FILTERS = [
  ['tous', 'Tous'],
  ['perime', 'Périmés'],
  ['hostile', 'Hostiles'],
];
function pgIntel() {
  const p = P();
  const systems = table(
    ['Système', 'Statut', 'Contrôle', 'Observation', 'Sites', '>Menace'],
    intelList(p).map(id => intelRow(p, id)),
  );
  return (
    card(
      'Carte de renseignement',
      '<div class="mapbox">' + mapSVG('age') + '</div><div class="syscard">' + sysCard() + '</div>',
      'Ce que la Ligue sait, et depuis quand',
    ) +
    card('Légende de la carte', mapLegendFull()) +
    '<div class="g2"><div class="col">' +
    card('Registre des systèmes', systems, segments('if', INTEL_FILTERS, intF)) +
    '</div><div class="col">' +
    card('Couverture', coverageTiles(p)) +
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
  const s = ST().filter(x => x.t >= t0 && x.t <= t1);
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
const UNIT_ROLES = {
  exp: "Découvre et rapporte l'information",
  ass: 'Frappe les cibles observées',
  gar: 'Escorte et patrouille',
  bld: 'Balises, mines, colonies, réparations',
  ext: 'Récolte et livre les ressources',
};
const shortCost = cost =>
  Object.entries(cost)
    .map(([k, v]) => v + ' ' + RL[k].toLowerCase().slice(0, 3) + '.')
    .join(' ');
/* effectifs cibles par type, total visé et croissance automatique */
function quotaHTML(p) {
  const quotas = p.quotas,
    total = TYPES.reduce((a, t) => a + (quotas[t] || 0), 0),
    over = total > maxUnits(p);
  const rows = TYPES.map(t =>
    tr([
      '<b>' + UT[t].np + '</b>',
      [UNIT_ROLES[t], 'mut'],
      [shortCost(UT[t].cost), 'r'],
      [units(p, t).length, 'r'],
      stepper('data-q="' + t + '" data-d="-1"', 'data-q="' + t + '" data-d="1"', quotas[t] || 0),
    ]),
  );
  return (
    table(['Type', 'Rôle', '>Coût', '>Actuel', 'Effectif cible'], rows) +
    '<p class="sm ' +
    (over ? 'warnt' : 'mut') +
    '">Total visé : ' +
    total +
    ' · plafond actuel : ' +
    maxUnits(p) +
    (over ? ' · le plafond sera atteint avant les cibles' : '') +
    '</p><p class="sm">Croissance automatique : ' +
    segments(
      'autoq',
      [
        ['1', 'Oui'],
        ['0', 'Non'],
      ],
      p.autoQ !== false ? '1' : '0',
      'seg',
      'span',
    ) +
    ' <span class="mut">quand le plafond monte (colonies, logistique), les cibles sont relevées en gardant l\'équilibre entre types.</span></p>'
  );
}
/* formulaire de comportement de chaque type d'unité ; F est la doctrine du type */
const PROFILE_FORMS = {
  exp: F =>
    '<label>Retour au réseau après ' +
    rng('x_ret', F.retour, 1, 8, 1, ' découvertes') +
    '</label><label>Terrain hostile' +
    sel('x_hos', F.hostile, [
      ['eviter', 'Contourner les zones hostiles'],
      ['traverser', "Traverser sans s'y attarder"],
      ['engager', "Aller observer l'ennemi"],
    ]) +
    '</label><label>Portée maximale ' +
    rng('x_por', F.portee, 2, 14, 1, ' sauts') +
    '</label><label>Équipement des nouveaux explorateurs</label>' +
    ['carto', 'diplo', 'sci']
      .map(k => '<label class="inl">' + EQ[k] + rng('x_eq_' + k, F.eq[k], 0, 100, 5, ' %') + '</label>')
      .join(''),
  ext: F =>
    '<label>Remplissage avant retour ' +
    rng('x_fill', F.fill, 20, 100, 5, ' %') +
    '</label><p class="mut sm">Plus la soute est pleine, plus le convoi est lent et attire les pillards.</p><label>Ressource' +
    sel('x_res', F.res, [
      ['auto', 'Selon les besoins'],
      ['metal', 'Métal'],
      ['energie', 'Énergie'],
      ['cristaux', 'Cristaux'],
    ]) +
    '</label><label>Distance maximale ' +
    rng('x_dist', F.dist, 1, 8, 1, ' sauts') +
    '</label><label>En cas de menace' +
    sel('x_men', F.menace, [
      ['fuir', 'Rentrer immédiatement'],
      ['continuer', "Continuer l'extraction"],
    ]) +
    '</label><label class="chk"><input type="checkbox" id="x_vente"' +
    (F.vente ? ' checked' : '') +
    "> Vendre au marché s'il est plus proche que le dépôt</label>",
  gar: F =>
    '<label>Part affectée aux escortes ' +
    rng('x_esc', F.escorte, 0, 100, 10, ' %') +
    '</label><label>Escorter' +
    sel('x_escw', F.escorter, [
      ['ext', 'Les extracteurs'],
      ['exp', 'Les explorateurs'],
      ['tous', 'Les deux'],
    ]) +
    '</label><label>Rayon de patrouille ' +
    rng('x_ray', F.rayon, 0, 4, 1, ' sauts') +
    '</label><label>Repli sous ' +
    rng('x_grep', F.repli, 10, 90, 5, ' %') +
    '</label>',
  ass: F =>
    '<label>Cible prioritaire' +
    sel('x_cib', F.cible, [
      ['colonies', 'Colonies ennemies les moins défendues'],
      ['flottes', 'Unités ennemies observées'],
      ['pirates', 'Pirates et repaires'],
    ]) +
    '</label><label>Taille minimale du groupe ' +
    rng('x_grp', F.groupe, 1, 10, 1, '') +
    '</label><label>Repli sous ' +
    rng('x_arep', F.repli, 10, 90, 5, ' %') +
    '</label><p class="mut sm">En paix, les unités d\'assaut chassent les pirates.</p>',
  bld: F =>
    '<label>Priorité' +
    sel('x_pri', F.prio, [
      ['reparer', "Réparer d'abord"],
      ['equilibre', 'Équilibré'],
      ['construire', "Construire d'abord"],
    ]) +
    '</label><label>Bâtiment privilégié' +
    sel('x_foc', F.focus, [
      ['auto', 'Selon la situation'],
      ['balise', 'Balises de détection'],
      ['mine', 'Stations minières'],
      ['tourelle', 'Tourelles'],
      ['chantier', 'Chantiers navals'],
      ['colonie', 'Colonies'],
      ['entrepot', 'Entrepôts'],
      ['habitat', 'Habitats'],
      ['labo', 'Laboratoires'],
    ]) +
    '</label><label class="chk"><input type="checkbox" id="x_col"' +
    (F.colonie ? ' checked' : '') +
    '> Fonder des colonies sur les mondes voisins</label>',
};
function profilesHTML(p) {
  return (
    '<div class="pgrid">' +
    ['exp', 'ext', 'gar', 'ass', 'bld']
      .map(
        t =>
          '<div class="pcard"><h4>' +
          UT[t].np +
          '</h4><div class="form">' +
          PROFILE_FORMS[t](p.prof[t]) +
          '</div></div>',
      )
      .join('') +
    '</div>'
  );
}
function diplomacyForm(p) {
  const D = p.dip;
  return (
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
    '</label></div>'
  );
}
function pgDoct() {
  const p = P();
  return (
    card('Effet du dernier changement', chgHTML(), 'Avant et après les réglages') +
    card(
      'Effectifs cibles',
      quotaHTML(p),
      'Les chantiers construisent le type le plus en retard sur sa cible',
    ) +
    card('Profils de comportement', profilesHTML(p), "S'appliquent à toutes les unités du type") +
    card('Diplomatie et recherche', diplomacyForm(p))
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
  entrepot: 'Entrepôt',
  habitat: 'Habitat',
  labo: 'Laboratoire',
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
      ' cycles' +
      (INFRA_KEYS[b] ? ' x rang' : '') +
      '</td></tr>',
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
    [X.sacked, 'Colonies mises à sac', X.sacked ? 'neg' : ''],
    [units(p).filter(u => u.vet).length + ' / ' + X.vets, 'Vétérans en service / formés'],
    [X.vetsLost, 'Vétérans perdus', X.vetsLost ? 'neg' : ''],
    [G.crise ? 'Armada ' + G.crise.etat : 'Pas encore', 'Crise de fin de partie'],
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
/* état de chaque colonie de la Ligue : niveau, population et infrastructures bâties */
function statColonies(p) {
  const count = (s, key, max) => [(s.bld[key] || 0) + ' / ' + max, 'r'];
  const rows = own(p)
    .sort((a, b) => colonyLevel(b) - colonyLevel(a) || b.pop - a.pop)
    .map(s =>
      tr([
        esc(s.n) + (s.id === p.cap ? ' ' + chip('capitale', '#5b8def') : ''),
        NIVEAUX_COLONIE[colonyLevel(s) - 1],
        meter(s.pop / popCap(s), '#7fd1a0') +
          ' <span class="mut sm">' +
          dec1(s.pop) +
          ' / ' +
          dec1(popCap(s)) +
          '</span>',
        count(s, 'ent', ENTREPOTS_MAX),
        count(s, 'hab', HABITATS_MAX),
        count(s, 'labo', LABOS_MAX),
      ]),
    );
  const levels = own(p).map(colonyLevel);
  return (
    table(['Colonie', 'Niveau', 'Population', '>Entrepôts', '>Habitats', '>Laboratoires'], rows) +
    '<p class="mut sm">Niveau moyen ' +
    dec1(levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length)) +
    ' sur ' +
    NIVEAU_COLONIE_MAX +
    '. Chaque niveau au-dessus du premier ajoute ' +
    Math.round(BONUS_NIVEAU_COLONIE * 100) +
    ' % aux revenus de la colonie.</p>'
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
    card('Colonies', statColonies(p), 'Niveau et infrastructures') +
    card('Derniers engagements', statHistory(X)) +
    '</div><div class="col">' +
    card('Combats', statCombat(p, X), 'Un engagement se clôt après 8 cycles sans tir') +
    card('Unités', statUnits(p, X)) +
    card('Décisions par type', statDecisions(X)) +
    '</div></div>' +
    card('Frise de la partie', friseHTML(16), 'Faits marquants depuis le cycle 0') +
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
        'Raid pirate',
        'De temps à autre, une bande quitte un repaire pour assiéger la colonie la moins défendue à sa portée, jamais une capitale. Quand la Ligue est visée, la barre pose la question dès le départ de la bande : défendre (tous les gardes rejoignent la colonie pour 80 cycles), payer un tribut (la bande fait demi-tour) ou ignorer. Les rivaux défendent toujours leurs colonies.',
      ],
      [
        'Mise à sac',
        "Une colonie assiégée par des pirates sans unité armée pour la défendre perd de l'intégrité à chaque cycle. À zéro, elle est mise à sac : elle redevient un système libre et ses bâtiments sont perdus. Les tourelles et les gardes l'évitent ; la capitale n'est jamais mise à sac.",
      ],
      [
        'Ultimatum',
        "La Ligue n'est jamais attaquée par surprise. Un rival qui s'estime assez fort exige d'abord un tribut sur la barre : payer achète une trêve de 200 cycles, refuser déclenche la guerre. Un traité signé avec ce rival l'empêche de poser un ultimatum.",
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
        "Système possédé. Elle produit un peu de métal, d'énergie, de cristaux et de crédits selon sa population, relève les plafonds de stock (+90 par ressource, +60 crédits) et le plafond d'effectif (+3 unités). Les trois premières colonies sont au prix de base ; chaque colonie déjà possédée au-delà renchérit la suivante de 50 %.",
      ],
      [
        'Niveau de colonie',
        'Avant-poste, colonie, puis métropole. Une colonie gagne un niveau toutes les trois infrastructures bâties (entrepôts, habitats, laboratoires). Chaque niveau au-dessus du premier ajoute 10 % à ses revenus. Sur la barre, un à trois points au-dessus du disque de la colonie indiquent son niveau.',
      ],
      [
        'Entrepôt',
        'Infrastructure de colonie : +50 au plafond de chaque stock et +30 crédits. Trois au plus par colonie.',
      ],
      [
        'Habitat',
        'Infrastructure de colonie : +1 de population maximale, donc plus de revenus et de défense à terme. Trois au plus par colonie.',
      ],
      [
        'Laboratoire',
        'Infrastructure de colonie : +0,25 point de recherche par cycle, sans consommer de cristaux. Deux au plus par colonie. Les laboratoires rendent la victoire par ascension accessible.',
      ],
      [
        'Grands travaux',
        "Les constructeurs lancent une infrastructure seulement quand le métal dépasse 45 % de son plafond, pour ne pas priver les chantiers navals. Le coût et la durée sont multipliés par le rang : le deuxième entrepôt d'une colonie coûte le double du premier, le troisième le triple. La doctrine des constructeurs permet d'en privilégier un type.",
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
        'Au-delà du plafond, la production est perdue. Les excédents évitent ce gaspillage et les entrepôts relèvent le plafond.',
      ],
      [
        'Excédents et réserve protégée',
        "Tout ce qui dépasse la réserve protégée part vers les améliorations d'unités et la porte stellaire. Monter la réserve garde plus de stock pour les colonies et les unités, la baisser accélère les grands projets.",
      ],
      [
        'Recherche',
        'Consomme des cristaux en continu. Six domaines de six niveaux : propulsion, armement, blindage, extraction, capteurs, logistique. Les laboratoires ajoutent des points de recherche sans cristaux.',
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
        'Vétéran',
        "Une unité d'assaut ou un garde qui survit à trois engagements devient vétéran : +15 % de dégâts et +10 % de résistance. Les vétérans de la Ligue reçoivent un nom, visible dans Opérations ; leur promotion et leur perte sont annoncées sur la barre. Sur la vue Troupes, un point doré en haut à gauche d'une colonne signale qu'au moins un vétéran sert dans ce type.",
      ],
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
      [
        'Domination',
        "Posséder la moitié des systèmes de la galaxie et les garder 200 cycles de suite. Le compte à rebours est annoncé sur la barre et repart de zéro si l'empire repasse sous le seuil : reprendre une colonie au meneur suffit à l'interrompre.",
      ],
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
        'Crise de fin de partie',
        "À partir du cycle 900, dès qu'un empire a parcouru 70 % du chemin vers une victoire (au plus tard au cycle 1 500), une armada du Vide surgit et marche sur ses colonies, la plus proche d'abord, la capitale en dernier. Ses croiseurs sont bien plus résistants que des pillards et peuvent mettre à sac une capitale : un empire sans colonie est anéanti. Tous les empires sont prévenus. La Ligue reçoit une décision : fortifier (150 métal, +4 de défense par colonie), mobiliser (150 crédits, trois gardes) ou attendre. L'armada disparaît quand elle est détruite, ou se disperse après 450 cycles. Elle grossit avec le niveau de campagne.",
      ],
      [
        "Situations d'ambiance",
        "Quand la barre est restée 120 cycles sans nouvelle décision, une situation sans urgence se présente, toujours celle qui n'a pas été vue depuis le plus longtemps. Réfugiés : les accueillir coûte 40 énergie et augmente la population de la capitale. Tempête ionique : rappeler les extracteurs arrête le site 30 cycles, continuer expose chaque unité présente à une avarie une fois sur deux. Grève au chantier : payer 50 crédits ou subir 15 cycles de retard. Mercenaires : deux gardes pour 120 crédits. Percée scientifique : un demi-niveau dans l'un de deux domaines. Comète : l'exploiter rapporte 120 métal et 60 cristaux au risque d'attirer des pillards, l'observer fait avancer la recherche. Transfuge : l'accueillir livre les cartes du rival et de la recherche pour −10 de relation, le livrer vaut +8.",
      ],
      [
        'Campagne',
        "Une partie se joue dans une galaxie. Quand un empire remporte une victoire, la simulation s'arrête et un bilan s'affiche, sur la page comme sur la barre. Après une victoire de la Ligue, le niveau monte et la galaxie suivante est plus disputée : repaires et raids pirates plus nombreux, bandes plus grosses qui visent davantage la Ligue, rivaux plus productifs (+9 % par niveau), mieux armés au départ, plus prompts à la guerre, avec un plafond d'effectif plus haut et une porte stellaire moins chère. En échange, la Ligue démarre avec un héritage (+40 métal, +25 énergie, +20 crédits par victoire, huit au plus). Le niveau reste le même après une défaite.",
      ],
      [
        "Rapport d'absence",
        "Quand la page est rouverte, le temps écoulé est rejoué au rythme choisi (×1 au plus), dans la limite d'une heure, et un résumé indique ce qui s'est passé. Les décisions en attente ont reçu leur choix par défaut. En pause, rien n'est rejoué.",
      ],
      [
        'Mode discret',
        "Bouton placé sous les commandes de la barre. La barre reste en veille, avec un seul point qui respire (bleu, ou rouge en guerre), et ne s'allume que pour les alertes importantes, les décisions et la fin de partie. Un cran de molette ou un clic affiche les vues pendant la navigation. Le choix est conservé d'une visite à l'autre.",
      ],
      [
        'Vitesse',
        "Réglée dans la barre latérale et conservée d'une visite à l'autre. « Bureau » avance d'un cycle toutes les 10 secondes : une partie dure une demi-journée et se suit du coin de l'œil. ×1 joue un cycle toutes les 2 secondes ; ×5 et ×20 servent à passer un moment calme.",
      ],
      [
        'Frise de la partie',
        "Les faits marquants sont retenus au fil de la partie : colonies qui font date, premiers contacts, guerres, paix et traités, colonies prises, perdues ou mises à sac, phases de la porte stellaire, domination annoncée, percées de niveau 6. La frise s'affiche dans Statistiques et à l'écran de fin ; sur la barre, ces dates défilent après l'annonce de la victoire ou de la défaite.",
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
/* clics du tableau de bord : une action par attribut data-* du bouton (d est son dataset, b le bouton) */
const CLICKS = {
  keep(d, p) {
    p.keep = clamp(Math.round((keepOf(p) + +d.keep / 100) * 100) / 100, 0.2, 0.95);
    note('Réserve protégée : ' + Math.round(p.keep * 100) + ' %');
  },
  autoq(d, p) {
    p.autoQ = d.autoq === '1';
    markChange();
    note('Croissance automatique ' + (p.autoQ ? 'activée' : 'désactivée'));
  },
  sur(d, p, b) {
    p.surplus = d.sur;
    p.keep = null;
    note('Excédents : ' + b.textContent);
  },
  buy(d, p) {
    const refusal = buyUp(p, d.buy, true);
    note(refusal ? 'Impossible : ' + refusal : 'Amélioration achetée');
  },
  upp(d, p) {
    p.upPrio = d.upp;
    note('Type prioritaire : ' + UT[d.upp].np.toLowerCase());
  },
  uf(d) {
    uF = d.uf;
  },
  sort(d) {
    sortK = d.sort;
  },
  sf(d) {
    siteF = d.sf;
  },
  if(d) {
    intF = d.if;
  },
  lf(d) {
    logF = d.lf;
  },
  sys(d) {
    G.sel = +d.sys;
  },
  q(d, p) {
    p.quotas[d.q] = clamp((p.quotas[d.q] || 0) + +d.d, 0, 20);
    markChange();
    note('Effectif cible : ' + UT[d.q].np.toLowerCase() + ' ' + p.quotas[d.q]);
  },
};
/* correction d'une alerte, fermeture du rapport d'absence, galaxie suivante : renvoie vrai si le clic est traité */
function clickSpecial(d) {
  if (d.next) {
    nextGalaxy();
    return true;
  }
  if (d.fix == null && !d.away) return false;
  if (d.away) AWAY = null;
  else if (FIX[+d.fix]) {
    FIX[+d.fix]();
    markChange('Correction appliquée');
  }
  dirty = true;
  render();
  return true;
}
pn.addEventListener('click', e => {
  const b = e.target.closest(
    '[data-uf],[data-sort],[data-sf],[data-if],[data-lf],[data-sys],[data-q],[data-fix],[data-sur],[data-buy],[data-upp],[data-keep],[data-autoq],[data-away],[data-next]',
  );
  if (!b || clickSpecial(b.dataset)) return;
  const action = Object.keys(CLICKS).find(k => b.dataset[k] != null);
  if (action) CLICKS[action](b.dataset, P(), b);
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
