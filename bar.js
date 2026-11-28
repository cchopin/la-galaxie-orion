/* ---------- vues V2 de la barre ---------- */
const RELC = {
  propre: [80, 190, 255],
  amical: [90, 225, 130],
  neutre: [185, 188, 200],
  hostile: [255, 78, 66],
};
const UICO = {
  exp: ['..a..', '.a.a.', 'a.a.a', '.a.a.', '..a..'],
  ass: ['a....', 'aaa..', 'aaaaa', 'aaa..', 'a....'],
  gar: ['aaaaa', 'a...a', 'a...a', '.a.a.', '..a..'],
  bld: ['aaaaa', '..a..', '..a..', '..a..', '.aaa.'],
  ext: ['a...a', 'aaaaa', 'aaaaa', 'aaaaa', '.a.a.'],
};
const shortN = e => e.sh || norm(e.n).split(' ').pop();
const fresh = a => (a <= 2 ? 1 : clamp(1 - a / 90, 0.12, 1));
const ageTag = a => (a <= 2 ? 'LIVE' : a >= 999 ? '?' : a + 'C');
const ageLong = a => (a <= 2 ? 'LIVE' : a >= 999 ? 'INCONNU' : 'VU IL Y A ' + a + 'C');
const ageCol = a =>
  a <= 2 ? [110, 230, 140] : a < 30 ? [200, 210, 230] : a < 70 ? [255, 190, 80] : [255, 100, 80];
let PIX = [];
function buildPix() {
  PIX = [];
  const m = G.sys.map(s => [(s.x / 900) * (W - 1), (s.y / 220) * (H - 1)]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let b = -1,
        bd = 99;
      m.forEach(([sx, sy], i) => {
        const d = Math.hypot((sx - x) * 0.8, (sy - y) * 1.6);
        if (d < bd) {
          bd = d;
          b = i;
        }
      });
      PIX.push([b, bd]);
    }
  markSeen();
  notifQ.length = 0;
  cine = null;
}
const mp = s => [Math.round((s.x / 900) * (W - 1)), Math.round((s.y / 220) * (H - 1))];

/* état de navigation */
const VIEWS = ['Carte', 'Système', 'Notifications', 'Troupes', 'Ressources'],
  VDUR = [14, 13, 16, 9, 10.4];
let view = 0,
  viewT = 0,
  navT = 0,
  tt = 0,
  selSys = null,
  zoomSys = null,
  notifI = 0,
  notifT = 0,
  cine = null,
  decSel = 0,
  decId = null,
  snooze = 0;
const notifQ = [];
const knownList = () => {
  const p = P();
  return G.sys
    .filter(s => p.intel[s.id])
    .sort((a, b) => a.x - b.x)
    .map(s => s.id);
};
function setView(v) {
  view = (v + VIEWS.length) % VIEWS.length;
  viewT = 0;
  notifT = 0;
}

/* 1. carte globale */
/* halo d'influence autour de chaque système connu, en damier quand l'information est ancienne */
function mapHalos(p) {
  const I = p.intel;
  for (let i = 0; i < W * H; i++) {
    const [sysId, dist] = PIX[i];
    if (dist > 4.3 || !I[sysId]) continue;
    const x = i % W,
      y = (i / W) | 0,
      rel = relOf(p, sysId);
    if (rel === 'hostile' && I[sysId].owner === null) continue;
    const a = age(p, sysId);
    if (a > 40 && (x + y) & 1) continue;
    px(x, y, RELC[rel], 0.17 * (1 - dist / 5) * (0.35 + 0.65 * fresh(a)));
  }
}
function mapLanes(I) {
  for (const [a, b] of G.lanes) {
    if (!I[a] || !I[b]) continue;
    const [x1, y1] = mp(G.sys[a]),
      [x2, y2] = mp(G.sys[b]),
      n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let j = 1; j < n; j++)
      px(x1 + ((x2 - x1) * j) / n + 0.5, y1 + ((y2 - y1) * j) / n + 0.5, [90, 100, 150], 0.16);
  }
}
/* un système : éclat orange s'il s'y déroule un combat vu en direct, sinon point de la couleur de son statut */
function mapSystem(p, s) {
  const obs = p.intel[s.id],
    [x, y] = mp(s),
    a = age(p, s.id),
    rel = relOf(p, s.id);
  if (G.battle[s.id] > G.tick - 3 && a <= 2) {
    const k = 0.5 + 0.5 * Math.sin(tt * 14);
    px(x, y, [255, 150, 60], k);
    px(x + 1, y, [255, 200, 120], k * 0.6);
    px(x - 1, y, [255, 200, 120], k * 0.6);
    return;
  }
  const c = RELC[rel],
    pulse = rel === 'hostile' && a <= 2 ? 0.6 + 0.4 * Math.sin(tt * 6) : 1;
  px(x, y, c, (0.5 + 0.5 * fresh(a)) * pulse);
  if (s.id === p.cap) {
    px(x + 1, y, c, 0.5);
    px(x, y + 1, c, 0.5);
  }
  if (obs.rep) px(x, y - 1, [255, 60, 60], 0.5 + 0.5 * Math.sin(tt * 5));
}
/* unités de la Ligue en transit, puis unités hostiles vues en direct */
function mapUnits(p) {
  for (const u of units(p)) {
    if (!u.path.length) continue;
    const A = G.sys[u.loc],
      B = G.sys[u.path[0]];
    const x = ((A.x + (B.x - A.x) * u.prog) / 900) * (W - 1),
      y = ((A.y + (B.y - A.y) * u.prog) / 220) * (H - 1);
    px(
      x,
      y,
      u.t === 'ext' && u.cargo > 5 ? [255, 220, 140] : [220, 240, 255],
      0.55 + 0.35 * Math.sin(tt * 6 + u.id),
    );
  }
  for (const u of G.units) {
    if (u.emp === 0 || !hostile(0, u.emp) || !network(p).has(u.loc)) continue;
    const [x, y] = mp(G.sys[u.loc]);
    px(x + ((u.id % 3) - 1), y + 1 + (u.id % 2), [255, 70, 60], 0.7);
  }
}
/* petit texte sur fond sombre, calé à gauche ou à droite de la barre */
function plate(text, left, yBox, yText, col) {
  const x0 = left ? 1 : W - smW(text) - 1;
  for (let yy = yBox; yy < yBox + 6; yy++)
    for (let xx = x0 - 1; xx < x0 + smW(text) + 1; xx++) px(xx, yy, [0, 0, 0], 0.75);
  txt(x0, yText, text, col);
}
const CROSS = [
  [-2, 0],
  [2, 0],
  [0, -2],
  [0, 2],
  [-1, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
];
/* croix blanche sur le système sélectionné, son nom en haut et l'âge de l'information en bas */
function mapSelection(p) {
  const [x, y] = mp(G.sys[selSys]),
    k = 0.5 + 0.5 * Math.sin(tt * 8);
  for (const [dx, dy] of CROSS) px(x + dx, y + dy, [255, 255, 255], k * 0.9);
  const a = age(p, selSys),
    left = x > 36;
  plate(norm(G.sys[selSys].n), left, 0, 0, [255, 255, 255]);
  plate(ageLong(a), left, 10, 11, ageCol(a));
}
function vMap() {
  const p = P();
  mapHalos(p);
  mapLanes(p.intel);
  for (const s of G.sys) if (p.intel[s.id]) mapSystem(p, s);
  mapUnits(p);
  if (navT > 0 && selSys != null) mapSelection(p);
}

/* 2. zoom système */
const dots = (x, y, list, col, a) => {
  for (const [dx, dy] of list) px(x + dx, y + dy, col, typeof a === 'function' ? a(dx) : a);
};
/* icône 5x5 de chaque type de site ; g est l'intensité */
const SITE_DRAW = {
  ast(x, y, g) {
    dots(
      x,
      y,
      [
        [0, 1],
        [2, 0],
        [1, 3],
        [3, 2],
        [4, 4],
        [0, 4],
        [3, 0],
      ],
      [170, 170, 180],
      g,
    );
  },
  gaz(x, y, g) {
    disc(x + 2, y + 2, 2.2, [255, 170, 80], g);
    for (let i = 0; i < 5; i++) px(x + i, y + 2, [255, 210, 140], 0.5 * g);
  },
  cri(x, y, g) {
    const twinkle = dx => g * (0.7 + 0.3 * Math.sin(tt * 3 + dx));
    dots(
      x,
      y,
      [
        [2, 0],
        [1, 1],
        [3, 1],
        [0, 2],
        [4, 2],
        [1, 3],
        [3, 3],
        [2, 4],
        [2, 2],
      ],
      [120, 220, 255],
      twinkle,
    );
  },
  mar(x, y, g) {
    for (let i = 0; i < 5; i++) {
      px(x + i, y, [255, 210, 90], g);
      px(x + i, y + 4, [255, 210, 90], g);
      px(x, y + i, [255, 210, 90], g);
      px(x + 4, y + i, [255, 210, 90], g);
    }
    px(x + 2, y + 2, [255, 255, 255], g);
  },
  epa(x, y, g) {
    dots(
      x,
      y,
      [
        [0, 3],
        [1, 2],
        [2, 3],
        [3, 1],
        [4, 2],
        [2, 0],
      ],
      [150, 140, 130],
      g,
    );
  },
  ano(x, y, g) {
    dots(
      x,
      y,
      [
        [1, 0],
        [2, 0],
        [3, 0],
        [3, 1],
        [2, 2],
        [2, 4],
      ],
      [200, 130, 255],
      g * (0.6 + 0.4 * Math.sin(tt * 4)),
    );
  },
};
function siteIco(type, x, y, g, amt, max) {
  if (SITE_DRAW[type]) SITE_DRAW[type](x, y, g);
  if (!max) return;
  const filled = Math.round(clamp(amt / max, 0, 1) * 5);
  for (let i = 0; i < 5; i++) px(x + i, y + 6, i < filled ? [200, 210, 230] : [50, 55, 70], g);
}
let sysT = 0,
  sysLast = null;
function sysItems(p, id) {
  const I = p.intel[id],
    it = [];
  let x = 10;
  if (I.owner !== null) {
    const o = G.emp[I.owner];
    it.push({ k: 'col', x, w: 7, lab: (I.owner === 0 ? 'COLONIE ' : o.sh + ' ') + 'DEF ' + I.def });
    it.push({ k: 'niv', x, w: 7, lab: 'NIVEAU ' + (I.lvl || 1) + ' SUR ' + NIVEAU_COLONIE_MAX });
    x += 10;
  }
  if (I.bal) {
    it.push({ k: 'bal', x, w: 5, lab: 'BALISE ' + (I.bal === 1 ? 'LIGUE' : '') });
    x += 7;
  }
  for (const st of I.sites) {
    if (x > W - 6) break;
    const d = SITES[st.t];
    it.push({
      k: 'site',
      t: st.t,
      st,
      x,
      w: 5,
      lab:
        { ast: 'METAL', gaz: 'ENERGIE', cri: 'CRISTAUX', mar: 'MARCHE', epa: 'EPAVE', ano: 'ANOMALIE' }[
          st.t
        ] + (d.r ? ' ' + fmtS(st.amt) : ''),
    });
    x += 8;
  }
  const us = Object.entries(I.u);
  if (us.length) it.push({ k: 'u', x: 10, w: 50, lab: us.map(([k, n]) => n + ' ' + G.emp[k].sh).join(' ') });
  if (I.rep) it.push({ k: 'rep', x: W - 7, w: 5, lab: 'REPAIRE PIRATE' });
  return it;
}
/* tracé de chaque élément de la vue système ; c porte le contexte, al l'atténuation hors sélection */
const SYS_DRAW = {
  col(it, c, al) {
    const owner = G.emp[c.I.owner],
      rel = relOf(c.p, c.id);
    disc(it.x + 3, 9, 3, owner.col, 1, (0.4 + 0.6 * c.f) * al);
    for (let i = 0; i < Math.min(5, Math.round(c.I.def / 3)); i++) px(it.x + i + 1, 14, RELC[rel], c.f * al);
  },
  /* niveau de la colonie : un à trois points au-dessus du disque, plus vifs quand ils sont passés en revue */
  niv(it, c, al) {
    for (let i = 0; i < (c.I.lvl || 1); i++)
      px(it.x + 1 + i * 2, 5, [255, 255, 255], (0.35 + 0.65 * c.f) * al);
  },
  bal(it, c, al) {
    const blink = (0.5 + 0.5 * Math.sin(tt * 6)) * al,
      mast = [160, 170, 190];
    px(it.x + 2, 6, [255, 255, 255], blink);
    px(it.x + 2, 7, mast, al);
    px(it.x + 2, 8, mast, al);
    px(it.x + 1, 9, mast, al);
    px(it.x + 3, 9, mast, al);
  },
  site(it, c, al) {
    const mined = SITES[it.t].r,
      real = c.s.sites.find(q => q.t === it.t);
    siteIco(
      it.t,
      it.x,
      7,
      (0.35 + 0.65 * c.f) * al,
      mined ? it.st.amt : 0,
      mined ? (real ? real.max : it.st.amt) : 0,
    );
  },
  rep(it, c, al) {
    for (let i = 0; i < 5; i++) px(it.x + i, 8 + (i % 2), [255, 60, 60], (0.6 + 0.4 * Math.sin(tt * 5)) * al);
  },
  u(it, c, al) {
    let x = 10;
    for (const k in c.I.u) {
      const col =
        +k === 0 ? RELC.propre : hostile(0, +k) ? RELC.hostile : ally(0, +k) ? RELC.amical : RELC.neutre;
      for (let i = 0; i < Math.min(c.I.u[k], 8); i++) {
        px(x, 15, col, (0.4 + 0.6 * c.f) * al);
        x += 2;
      }
      x += 2;
    }
  },
};
/* étoile à gauche ; en haut le nom et l'âge de l'information, ou le libellé de l'élément passé en revue */
function sysHeader(s, a, cur) {
  const starCol = STARS[s.star].c;
  disc(1, 7, 6, starCol, 1.1, 0.95);
  for (let r = 0; r < 3; r++) ring(1, 7, 8 + r * 0.6, starCol, 0.08);
  if (cur) {
    txt(10, 0, norm(cur.lab).slice(0, 15), [255, 215, 140]);
    return;
  }
  const tag = ageTag(a),
    room = Math.floor((W - 12 - smW(tag) - 3) / 4);
  txt(W - smW(tag) - 1, 0, tag, ageCol(a));
  txt(10, 0, norm(s.n).slice(0, room), [255, 255, 255]);
}
/* quatre coins blancs autour de l'élément passé en revue */
function sysBrackets(it) {
  const k = 0.6 + 0.4 * Math.sin(tt * 6);
  px(it.x - 1, 6, [255, 255, 255], k);
  px(it.x + it.w, 6, [255, 255, 255], k);
  px(it.x - 1, 13, [255, 255, 255], k);
  px(it.x + it.w, 13, [255, 255, 255], k);
}
/* hachures qui défilent sur une information de plus de 40 cycles */
function staleHatch() {
  for (let y = 0; y < H; y++)
    for (let x = 9; x < W; x++) if (((x + y + Math.floor(tt * 2)) & 3) === 0) px(x, y, [0, 0, 0], 0.6);
}
function vSys(dt) {
  const p = P(),
    id = zoomSys != null ? zoomSys : p.cap,
    s = G.sys[id],
    I = p.intel[id];
  if (id !== sysLast) {
    sysLast = id;
    sysT = 0;
  }
  sysT += dt;
  if (!I) {
    big(4, 4, 'INCONNU', [90, 95, 110]);
    return;
  }
  const a = age(p, id),
    items = sysItems(p, id),
    step = Math.floor(sysT / 2.6) % (items.length + 1),
    cur = step ? items[step - 1] : null,
    ctx = { p, id, s, I, f: fresh(a) };
  sysHeader(s, a, cur);
  for (const it of items) {
    SYS_DRAW[it.k](it, ctx, cur && cur !== it ? 0.3 : 1);
    if (cur === it && it.k !== 'u') sysBrackets(it);
  }
  if (a > 40) staleHatch();
}
/* 3. notifications */
const NK = {
  war: ['epee', [255, 90, 70]],
  col: ['planete', [80, 190, 255]],
  sci: ['science', [110, 170, 255]],
  dip: ['couronne', [232, 185, 80]],
  evt: ['alerte', [230, 170, 80]],
  int: ['oeil', [150, 220, 200]],
  dec: ['alerte', [255, 140, 100]],
};
const NKN = {
  war: 'COMBAT',
  col: 'COLONIES',
  sci: 'RECHERCHE',
  dip: 'DIPLOMATIE',
  evt: 'EVENEMENT',
  int: 'RENSEIGNEMENT',
  dec: 'DECISION',
};
const notifs = () => G.log.filter(l => l.e.includes(0) || l.k === 'evt' || l.k === 'int');
function wrapX(s, n) {
  const out = [];
  let line = '';
  for (const w of norm(s).replace(/\.$/, '').split(' ')) {
    if ((line + ' ' + w).trim().length > n) {
      if (line) out.push(line);
      line = w.length > n ? w.slice(0, n) : w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}
const NKS = {
  war: 'COMBAT',
  col: 'COLONIES',
  sci: 'SCIENCE',
  dip: 'DIPLO',
  evt: 'EVENEMENT',
  int: 'RAPPORT',
  dec: 'DECISION',
};
const notifText = l => norm(l.m.replace(/Ligue d'Orion/g, 'la Ligue').replace(/\s*\.$/, ''));
const notifDur = l => {
  const w = bigW(notifText(l));
  return w <= 61 ? 4.5 : 1.2 + (w - 57) / 16 + 1.6;
};
function drawNotif(l, t, idx) {
  const [ic, c] = NK[l.k] || NK.evt,
    em = l.e.find(x => x !== 0 && G.emp[x]);
  const k = clamp(t / 0.25, 0, 1);
  for (let y = 0; y < H; y++) px(0, y, c, 0.9 * k);
  if (em != null && (l.k === 'dip' || l.k === 'war')) emb(G.emp[em], 2, 1);
  else icon(ic, 1, 0, c);
  if (idx != null) txt(3, 10, '' + Math.min(9, idx + 1), [110, 115, 135]);
  txt(10, 0, NKS[l.k] || '', c, k);
  const ct = 'C' + l.t;
  txt(W - smW(ct) - 1, 0, ct, [110, 115, 135], k);
  for (let x = 10; x < W; x++) px(x, 6, c, 0.18);
  const s = notifText(l),
    w = bigW(s),
    off = w <= 61 ? 0 : Math.min(w - 57, Math.max(0, (t - 1.2) * 16));
  CL = 10;
  big(10 - Math.round(off), 8, s, [242, 244, 252], k);
  CL = 0;
}
function vNotif(dt) {
  const L = notifs();
  if (!L.length) {
    txt(10, 6, 'AUCUNE NOTIFICATION', [120, 125, 145]);
    return;
  }
  notifT += dt;
  const i = Math.min(notifI, L.length - 1);
  if (navT <= 0 && notifT > notifDur(L[i])) {
    notifT = 0;
    notifI = (notifI + 1) % Math.min(8, L.length);
  }
  drawNotif(L[Math.min(notifI, L.length - 1)], notifT, Math.min(notifI, L.length - 1));
}

/* 4. troupes */
const STC = {
  idle: [110, 115, 135],
  mission: [80, 160, 255],
  retour: [255, 190, 80],
  combat: [255, 80, 70],
  repli: [255, 120, 170],
};
function uState(u) {
  if (G.battle[u.loc] > G.tick - 3) return 'combat';
  if (u.m && u.m.k === 'repli') return 'repli';
  if (u.state === 'retour') return 'retour';
  return u.m ? 'mission' : 'idle';
}
function vTroops() {
  const p = P();
  TYPES.forEach((t, i) => {
    const x0 = 1 + i * 14,
      us = units(p, t),
      q = p.quotas[t] || 0,
      bl = p.build.some(b => b.t === t);
    spr(x0 + 4, 0, UICO[t], { a: [200, 210, 230] });
    if (bl) px(x0 + 11, 0, [255, 190, 80], 0.5 + 0.5 * Math.sin(tt * 6));
    if (us.some(u => u.vet)) px(x0, 0, [255, 215, 90]);
    const n = '' + us.length;
    big(x0 + Math.round((12 - bigW(n)) / 2), 6, n, us.length < q ? [255, 200, 120] : [255, 255, 255]);
    const st = {};
    for (const u of us) {
      const k = uState(u);
      st[k] = (st[k] || 0) + 1;
    }
    let x = x0;
    const tot = Math.max(us.length, 1);
    for (const k of ['combat', 'repli', 'retour', 'mission', 'idle']) {
      const w = Math.round(((st[k] || 0) / tot) * 12);
      for (let j = 0; j < w && x < x0 + 12; j++, x++) {
        px(x, 14, STC[k]);
        px(x, 15, STC[k], 0.7);
      }
    }
    for (; x < x0 + 12; x++) px(x, 15, [40, 44, 58]);
  });
}

/* 5. ressources */
const RNM = { metal: 'METAL', energie: 'ENERGIE', cristaux: 'CRISTAUX', credits: 'CREDITS' };
/* solde par cycle : texte et couleur */
function flowTag(net) {
  const abs = Math.abs(net);
  if (abs < 0.05) return ['0/C', [150, 155, 170]];
  const value = abs < 10 ? (Math.round(abs * 10) / 10).toString().replace('.', ',') : Math.round(abs);
  return [(net >= 0 ? '+' : '-') + value + '/C', net >= 0 ? [110, 230, 140] : [255, 100, 80]];
}
function vRes() {
  const p = P(),
    r = RES[Math.floor(viewT / 2.6) % 4],
    c = RC[r],
    flows = (p.fl || {})[r] || {},
    net = Object.values(flows).reduce((a, b) => a + b, 0),
    cap = stockCap(p, r),
    full = p.res[r] >= cap - 1;
  for (let y = 0; y < H; y++) {
    px(0, y, c);
    px(1, y, c, 0.5);
  }
  txt(4, 0, RNM[r], c);
  const [tag, tagCol] = flowTag(net);
  txt(W - smW(tag) - 1, 0, tag, tagCol);
  const xe = big(
    4,
    8,
    fmtS(p.res[r]),
    full ? [255, 190, 80] : [245, 246, 252],
    full ? 0.7 + 0.3 * Math.sin(tt * 4) : 1,
  );
  txt(xe + 1, 10, '/' + fmtS(cap), [120, 125, 145]);
  if (full) txt(W - smW('PLEIN') - 1, 10, 'PLEIN', [255, 190, 80]);
  const filled = Math.round(clamp(p.res[r] / cap, 0, 1) * (W - 5));
  for (let x = 4; x < W - 1; x++) {
    const on = x - 4 < filled;
    px(x, 6, on ? c : [40, 44, 56], on ? 0.8 : 1);
  }
  const index = RES.indexOf(r);
  for (let j = 0; j < 4; j++) px(4 + j * 3, 15, j === index ? [255, 255, 255] : [60, 64, 80]);
}
/* décisions */
function decActive() {
  const d = G.dec[0];
  if (!d) return null;
  if (d.id !== decId) {
    decId = d.id;
    decSel = d.def;
    snooze = 0;
  }
  return snooze > tt ? null : d;
}
let decTouch = 0,
  decT = 0,
  decShown = null;
const DEC_AMBER = [255, 122, 89];
/* cadre commun : barre orange, blason ou icône, nombre de décisions en attente, cycles restants.
   Renvoie le nombre de caractères disponibles sur la ligne du haut */
function decFrame(d, pulse) {
  for (let y = 0; y < H; y++) px(0, y, DEC_AMBER, pulse);
  for (let x = 1; x < 9; x++) for (let y = 0; y < H; y++) px(x, y, [40, 14, 8], 0.9);
  if (d.em != null && G.emp[d.em]) emb(G.emp[d.em], 2, 2, 1);
  else icon(d.ic || 'alerte', 1, 1, [255, 150, 110]);
  if (G.dec.length > 1) txt(3, 10, '' + Math.min(9, G.dec.length), [255, 150, 110]);
  const tag = d.ttl + 'C';
  txt(W - smW(tag) - 1, 0, tag, [255, 150, 110]);
  for (let x = 10; x < W; x++) px(x, 6, DEC_AMBER, 0.2);
  return Math.floor((W - 12 - smW(tag) - 3) / 4);
}
/* durée d'affichage d'une fiche : plus longue quand la valeur doit défiler */
const cardDuration = card => {
  const w = bigW(norm(card[1]));
  return w <= 61 ? 2.3 : 1 + (w - 57) / 14 + 1.2;
};
/* fiches de contexte, l'une après l'autre : intitulé en petit, valeur en grand */
function decContext(cards, durations, elapsed, room) {
  let t = elapsed,
    i = 0;
  while (i < durations.length - 1 && t > durations[i]) {
    t -= durations[i];
    i++;
  }
  const [label, raw] = cards[i],
    value = norm(raw),
    w = bigW(value),
    fits = w <= 61;
  txt(10, 0, norm(label).slice(0, room), i === 0 ? DEC_AMBER : [255, 190, 160]);
  const scroll = fits ? 0 : Math.min(w - 57, Math.max(0, (t - 1) * 14));
  CL = 10;
  big(
    (fits ? 10 + Math.floor((61 - w) / 2) : 10) - Math.round(scroll),
    8,
    value,
    i === 0 ? [255, 255, 255] : [255, 236, 220],
    clamp(t / 0.2, 0, 1),
  );
  CL = 0;
  for (let j = 0; j < cards.length; j++) px(10 + j * 2, 15, j === i ? DEC_AMBER : [90, 45, 35]);
}
/* question et option sélectionnée entre deux chevrons, points des options, temps restant */
function decQuestion(d, room, pulse) {
  txt(10, 0, norm(d.q || d.sh).slice(0, room), [255, 255, 255]);
  const option = norm(d.so[decSel] || ''),
    w = bigW(option),
    x0 = 10 + Math.round((61 - w) / 2);
  big(x0, 8, option, [255, 255, 255]);
  if (d.so.length > 1) {
    big(x0 - 8, 8, '<', DEC_AMBER, pulse);
    big(x0 + w + 3, 8, '>', DEC_AMBER, pulse);
  }
  const n = d.so.length,
    dotsX = 10 + Math.round((61 - (n * 3 - 1)) / 2);
  for (let i = 0; i < n; i++) {
    const col = i === decSel ? [255, 255, 255] : [110, 60, 50];
    px(dotsX + i * 3, 15, col);
    px(dotsX + i * 3 + 1, 15, col);
  }
  const left = clamp(d.ttl / 30, 0, 1);
  for (let x = 10; x < 10 + Math.round(12 * left); x++) px(x, 15, DEC_AMBER, 0.5);
}
function vDec(d, dt) {
  const pulse = 0.55 + 0.45 * Math.sin(tt * 5);
  if (decShown !== d.id) {
    decShown = d.id;
    decT = 0;
  }
  decT += dt;
  const room = decFrame(d, pulse),
    cards = d.ck || [['DECISION', d.sh]],
    durations = cards.map(cardDuration),
    contextTime = durations.reduce((a, b) => a + b, 0),
    elapsed = decT % (contextTime + 5);
  if (decTouch > tt || elapsed >= contextTime) decQuestion(d, room, pulse);
  else decContext(cards, durations, elapsed, room);
}

/* alertes en direct : nouvelle notification importante */
/* lignes du journal que la barre a déjà traitées : un simple compteur, rien n'est écrit dans l'état de jeu */
let seenN = 0;
function markSeen() {
  seenN = G.logN || 0;
}
function seeLogs() {
  const fresh = Math.min((G.logN || 0) - seenN, G.log.length),
    nw = fresh > 0 ? G.log.slice(0, fresh) : [];
  markSeen();
  for (const l of nw.reverse()) {
    if (!(l.e.includes(0) || l.k === 'evt')) continue;
    if (l.k === 'dec') continue;
    const big_ =
      (/déclare la guerre|s'empare|anéanti|Victoire|fonde une colonie|repaire pirate|piège|Objectif atteint|Alerte :|Porte stellaire/.test(
        l.m,
      ) &&
        l.e.includes(0)) ||
      /Victoire|domine la galaxie|armada du Vide/.test(l.m);
    const imp = big_ || l.k === 'war' || (l.k === 'int' && /découverte/.test(l.m)) || /Percée/.test(l.m);
    if (!imp) continue;
    notifQ.push({ l, big: big_ });
    if (notifQ.length > 5) notifQ.shift();
  }
}
let gap = 0;
/* titre du carton d'une alerte importante : premier motif reconnu dans le message */
const ALERT_TITLES = [
  [/armada du Vide/, 'ARMADA'],
  [/domine/, 'DOMINATION'],
  [/Objectif/, 'OBJECTIF'],
  [/Alerte :/, 'ALERTE'],
  [/Porte stellaire/, 'PORTE'],
  [/guerre/, 'GUERRE'],
  [/s'empare/, 'CONQUETE'],
  [/colonie/, 'COLONIE'],
  [/Victoire/, 'VICTOIRE'],
  [/repaire/, 'REPAIRE'],
  [/anéanti/, 'CHUTE'],
];
const alertTitle = m => (ALERT_TITLES.find(([re]) => re.test(m)) || [null, 'ALERTE'])[1];
function vAlert(c, dt) {
  c.t += dt;
  if (!c.big || c.t >= 2) {
    drawNotif(c.l, c.big ? c.t - 2 : c.t, null);
    return;
  }
  const k = c.t / 2,
    col = (NK[c.l.k] || NK.evt)[1];
  stars(4, 1, dt);
  const w = Math.round(W * Math.min(1, k * 1.6));
  for (let x = 0; x < w; x++) {
    px(x, 7, col, 0.8);
    px(x, 8, col, 0.5);
  }
  const title = alertTitle(c.l.m);
  if (k > 0.35)
    big(Math.round((W - bigW(title)) / 2), 4, title, [255, 255, 255], clamp((k - 0.35) * 3, 0, 1));
}

/* alerte en cours : elle se ferme seule, puis laisse 4 secondes aux vues */
function cineScene(dt) {
  vAlert(cine, dt);
  if (cine.t > (cine.big ? 2 : 0) + notifDur(cine.l)) {
    cine = null;
    gap = 4;
  }
  return 'Alerte : ' + (cine ? cine.l.m : '');
}
/* écran de fin : le carton de victoire ou de défaite pendant 9 secondes, puis les dates clés de la partie
   l'une après l'autre, en grand texte défilant, et ainsi de suite */
const END_CARD = 9;
let endT = 0,
  endKey = null;
function endScene(dt) {
  const key = G.winner.t + ':' + G.winner.e;
  if (key !== endKey) {
    endKey = key;
    endT = 0;
  }
  endT += dt;
  const marks = sampleMilestones(6).map(j => ({ k: j.c, m: j.m, t: j.t, e: [] })),
    total = END_CARD + marks.reduce((sum, l) => sum + notifDur(l), 0);
  let t = endT % total;
  if (t >= END_CARD) {
    t -= END_CARD;
    let i = 0;
    while (i < marks.length - 1 && t > notifDur(marks[i])) {
      t -= notifDur(marks[i]);
      i++;
    }
    drawNotif(marks[i], t, null);
  } else endCard(dt);
  return (
    (G.winner.e === 0 ? 'Victoire' : 'Défaite') +
    ' : ' +
    G.winner.k.toLowerCase() +
    '. Clic pour la galaxie suivante.'
  );
}
function endCard(dt) {
  const won = G.winner.e === 0;
  stars(won ? 5 : 1.5, 1, dt);
  const title = won ? 'VICTOIRE' : 'DEFAITE';
  big(
    Math.floor((W - title.length * 6) / 2),
    1,
    title,
    won ? [90, 225, 130] : [255, 90, 80],
    0.75 + 0.25 * Math.sin(tt * 3),
  );
  /* trois lignes en alternance, chacune tient en entier sur la barre */
  const lines = [norm(G.winner.k), 'CYCLE ' + G.winner.t, 'CLIC : SUIVANTE'],
    sub = lines[Math.floor(Math.max(0, tt) / 3) % lines.length];
  txt(Math.floor((W - sub.length * 4) / 2), 10, sub, [200, 215, 255], 0.9);
}
/* repères permanents : ligne rouge en guerre, carré orange quand une décision attend */
function viewMarkers() {
  if (majors().some(o => hostile(0, o.id)))
    for (let x = 0; x < W; x++) px(x, 0, [255, 60, 50], 0.14 + 0.1 * Math.sin(tt * 3 + x * 0.15));
  if (G.dec.length && Math.sin(tt * 6) > 0)
    for (const [dx, dy] of [
      [2, 2],
      [1, 2],
      [2, 1],
      [1, 1],
    ])
      px(W - dx, H - dy, DEC_AMBER);
}
/* rotation des cinq vues, suspendue pendant la navigation */
function viewScene(dt) {
  viewT += dt;
  [vMap, vSys, vNotif, vTroops, vRes][view](dt);
  if (navT <= 0 && viewT > VDUR[view]) {
    if (view === 1) zoomSys = pickZoom();
    setView(view + 1);
    if (view === 1) zoomSys = pickZoom();
  }
  const navigating = navT > 0,
    label =
      'Vue : ' +
      VIEWS[view] +
      (view === 1 ? ' · ' + G.sys[zoomSys != null ? zoomSys : P().cap].n : '') +
      (navigating && view === 0 && selSys != null ? ' · sélection ' + G.sys[selSys].n : '') +
      (navigating ? ' (navigation)' : '');
  viewMarkers();
  return label;
}
/* mode discret : la barre reste en veille et ne s'allume que pour les alertes importantes, les décisions et la
   fin de partie. Un cran de molette ou un clic réveille les vues le temps de la navigation */
let quiet = false;
try {
  quiet = localStorage.getItem('orionDiscret') === '1';
} catch (e) {}
const standby = () => quiet && navT <= 0 && !tutOn;
function paintQuiet() {
  const b = $('discBtn');
  b.textContent = quiet ? 'Mode discret : activé' : 'Mode discret';
  b.setAttribute('aria-pressed', quiet);
}
function setQuiet(on) {
  quiet = on;
  try {
    localStorage.setItem('orionDiscret', quiet ? '1' : '0');
  } catch (e) {}
  paintQuiet();
}
$('discBtn').onclick = () => setQuiet(!quiet);
paintQuiet();
/* veille : un seul point qui respire en bas à gauche, rouge quand la Ligue est en guerre */
function standbyScene() {
  const atWar = majors().some(o => hostile(0, o.id));
  px(0, H - 1, atWar ? [255, 60, 50] : [80, 190, 255], 0.2 + 0.15 * Math.sin(tt * 1.5));
  return 'Mode discret : en veille. Molette ou clic pour afficher les vues.';
}
/* choisit et dessine l'écran du moment ; renvoie son libellé pour la page */
function barScene(dt) {
  const decision = decActive();
  if (tutOn) return tutDraw(dt);
  if (cine) return cineScene(dt);
  if (G.winner) return endScene(dt);
  if (decision) {
    vDec(decision, dt);
    return 'Décision : ' + decision.title;
  }
  return standby() ? standbyScene() : viewScene(dt);
}
/* image courante au format d'un écran à pixels : W x H entiers 0xRRGGBB, ligne par ligne depuis le coin haut gauche.
   C'est le format de busy.display.drawPixels du firmware VeryBUSY. Le tableau est alloué une seule fois et
   réécrit à chaque image : sur l'appareil, en créer un par image épuise le tas */
const FRAME = new Array(W * H).fill(0);
function framePixels() {
  for (let i = 0; i < W * H; i++) {
    const r = clamp(buf[i * 3], 0, 255) | 0,
      g = clamp(buf[i * 3 + 1], 0, 255) | 0,
      b = clamp(buf[i * 3 + 2], 0, 255) | 0;
    FRAME[i] = (r << 16) | (g << 8) | b;
  }
  return FRAME;
}
/* recopie l'image sur le canevas : un carré par LED, puis un léger halo */
function blit() {
  const frame = framePixels();
  bc.fillStyle = '#050506';
  bc.fillRect(0, 0, bar.width, bar.height);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = frame[y * W + x];
      bc.fillStyle = 'rgb(' + (c >> 16) + ',' + ((c >> 8) & 255) + ',' + (c & 255) + ')';
      bc.fillRect(x * S + 1, y * S + 1, S - 2, S - 2);
    }
  try {
    bc.save();
    bc.globalCompositeOperation = 'lighter';
    bc.globalAlpha = 0.35;
    bc.filter = 'blur(7px)';
    bc.drawImage(bar, 0, 0);
    bc.restore();
  } catch (e) {}
}
function barStatus(label) {
  if ($('vname').textContent !== label) $('vname').textContent = label;
  paintLegend();
  const n = G.dec.length,
    pill = n ? n + ' décision' + (n > 1 ? 's' : '') + ' en attente sur la barre' : '';
  if ($('decPill').textContent !== pill) {
    $('decPill').textContent = pill;
    $('decPill').hidden = !pill;
  }
}
function barFrame(elapsed) {
  const dt = Math.max(0, elapsed); // les écrans supposent un temps qui ne recule jamais
  tt += dt;
  buf.fill(0);
  seeLogs();
  if (navT > 0) navT -= dt;
  if (gap > 0) gap -= dt;
  /* en mode discret, seules les alertes importantes interrompent la veille */
  while (quiet && !tutOn && notifQ.length && !notifQ[0].big) notifQ.shift();
  if (!cine && notifQ.length && gap <= 0) cine = { ...notifQ.shift(), t: 0 };
  const label = barScene(dt);
  blit();
  barStatus(label);
}
function pickZoom() {
  const p = P();
  const hot = Object.keys(G.battle)
    .map(Number)
    .filter(id => G.battle[id] > G.tick - 6 && p.intel[id] && age(p, id) <= 2);
  if (hot.length) return barPick(hot);
  const ext = units(p, 'ext')
    .filter(u => u.m && u.m.k === 'mine' && !u.path.length)
    .map(u => u.loc);
  if (ext.length && barRnd() < 0.6) return barPick(ext);
  return barPick(own(p)).id;
}
/* commandes */
function wheelB(d) {
  const D = decActive();
  if (cine) {
    cine = null;
    return;
  }
  if (D) {
    if (decTouch > tt) decSel = (decSel + d + D.so.length) % D.so.length;
    decTouch = tt + 8;
    return;
  }
  navT = 25;
  if (view === 0) {
    const L = knownList();
    const i = L.indexOf(selSys);
    selSys = L[(i < 0 ? 0 : i + d + L.length) % L.length];
  } else if (view === 1) {
    const L = knownList();
    const i = L.indexOf(zoomSys);
    zoomSys = L[(i < 0 ? 0 : i + d + L.length) % L.length];
  } else if (view === 2) {
    const n = Math.min(40, notifs().length);
    notifI = clamp(notifI + d, 0, Math.max(0, n - 1));
    notifT = 0;
  } else setView(view + d);
}
function clickB() {
  const D = decActive();
  if (cine) {
    cine = null;
    return;
  }
  if (G.winner) {
    nextGalaxy();
    return;
  }
  if (D) {
    decide(D.id, decSel);
    render();
    return;
  }
  if (view === 0 && selSys != null) {
    zoomSys = selSys;
    setView(1);
    navT = 25;
  } else if (view === 1) {
    setView(0);
    selSys = zoomSys;
    navT = 25;
  } else {
    setView(view + 1);
    navT = 15;
  }
}
function startB() {
  if (G.winner && !cine) {
    nextGalaxy();
    return;
  }
  const D = decActive();
  if (D) {
    decide(D.id, decSel);
    render();
    return;
  }
  if (cine) {
    cine = null;
    return;
  }
  setView(view + 1);
  navT = 15;
  if (view === 1) zoomSys = selSys != null ? selSys : pickZoom();
}
function backB() {
  if (cine) {
    cine = null;
    return;
  }
  const D = decActive();
  if (D) {
    snooze = tt + 45;
    return;
  }
  if (view === 1) {
    setView(0);
    navT = 20;
    return;
  }
  navT = 0;
  viewT = 99;
}
$('vL').onclick = () => wheelB(-1);
$('vR').onclick = () => wheelB(1);
$('bOK').onclick = clickB;
$('bStart').onclick = startB;
$('bBack').onclick = backB;
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  const k = e.key;
  if (k === 'ArrowLeft') wheelB(-1);
  else if (k === 'ArrowRight') wheelB(1);
  else if (k === 'Enter') clickB();
  else if (k === ' ') {
    e.preventDefault();
    startB();
  } else if (k === 'Escape' || k === 'Backspace') backB();
});
