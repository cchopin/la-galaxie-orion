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
  G.log.forEach(l => (l._s = 1));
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
function vMap(dt) {
  const p = P(),
    I = p.intel;
  for (let i = 0; i < W * H; i++) {
    const [b, d] = PIX[i];
    if (d > 4.3 || !I[b]) continue;
    const x = i % W,
      y = (i / W) | 0,
      rel = relOf(p, b);
    if (rel === 'hostile' && I[b].owner === null) continue;
    const a = age(p, b),
      f = fresh(a);
    if (a > 40 && (x + y) & 1) continue;
    px(x, y, RELC[rel], 0.17 * (1 - d / 5) * (0.35 + 0.65 * f));
  }
  for (const [a, b] of G.lanes) {
    if (!I[a] || !I[b]) continue;
    const [x1, y1] = mp(G.sys[a]),
      [x2, y2] = mp(G.sys[b]),
      n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let j = 1; j < n; j++)
      px(x1 + ((x2 - x1) * j) / n + 0.5, y1 + ((y2 - y1) * j) / n + 0.5, [90, 100, 150], 0.16);
  }
  for (const s of G.sys) {
    const o = I[s.id];
    if (!o) continue;
    const [x, y] = mp(s),
      a = age(p, s.id),
      f = fresh(a),
      rel = relOf(p, s.id);
    if (G.battle[s.id] > G.tick - 3 && a <= 2) {
      const k = 0.5 + 0.5 * Math.sin(tt * 14);
      px(x, y, [255, 150, 60], k);
      px(x + 1, y, [255, 200, 120], k * 0.6);
      px(x - 1, y, [255, 200, 120], k * 0.6);
      continue;
    }
    const c = RELC[rel],
      k = (0.5 + 0.5 * f) * (rel === 'hostile' && a <= 2 ? 0.6 + 0.4 * Math.sin(tt * 6) : 1);
    px(x, y, c, k);
    if (s.id === p.cap) {
      px(x + 1, y, c, 0.5);
      px(x, y + 1, c, 0.5);
    }
    if (o.rep) {
      px(x, y - 1, [255, 60, 60], 0.5 + 0.5 * Math.sin(tt * 5));
    }
  }
  for (const u of units(p)) {
    const A = G.sys[u.loc],
      B = u.path.length ? G.sys[u.path[0]] : A;
    if (!u.path.length) continue;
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
  if (navT > 0 && selSys != null) {
    const [x, y] = mp(G.sys[selSys]),
      k = 0.5 + 0.5 * Math.sin(tt * 8);
    for (const [dx, dy] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ])
      px(x + dx, y + dy, [255, 255, 255], k * 0.9);
    const nm = norm(G.sys[selSys].n),
      a = age(p, selSys),
      tg = ageLong(a),
      lx = x > 36 ? 1 : W - smW(nm) - 1;
    for (let yy = 0; yy < 6; yy++)
      for (let xx = lx - 1; xx < lx + smW(nm) + 1; xx++) px(xx, yy, [0, 0, 0], 0.75);
    txt(lx, 0, nm, [255, 255, 255]);
    const tx = x > 36 ? 1 : W - smW(tg) - 1;
    for (let yy = 10; yy < 16; yy++)
      for (let xx = tx - 1; xx < tx + smW(tg) + 1; xx++) px(xx, yy, [0, 0, 0], 0.75);
    txt(tx, 11, tg, ageCol(a));
  }
}

/* 2. zoom système */
function siteIco(t, x, y, f, amt, max) {
  const g = f;
  switch (t) {
    case 'ast':
      for (const [dx, dy] of [
        [0, 1],
        [2, 0],
        [1, 3],
        [3, 2],
        [4, 4],
        [0, 4],
        [3, 0],
      ])
        px(x + dx, y + dy, [170, 170, 180], g);
      break;
    case 'gaz':
      disc(x + 2, y + 2, 2.2, [255, 170, 80], g);
      for (let i = 0; i < 5; i++) px(x + i, y + 2, [255, 210, 140], 0.5 * g);
      break;
    case 'cri':
      for (const [dx, dy] of [
        [2, 0],
        [1, 1],
        [3, 1],
        [0, 2],
        [4, 2],
        [1, 3],
        [3, 3],
        [2, 4],
        [2, 2],
      ])
        px(x + dx, y + dy, [120, 220, 255], g * (0.7 + 0.3 * Math.sin(tt * 3 + dx)));
      break;
    case 'mar':
      for (let i = 0; i < 5; i++) {
        px(x + i, y, [255, 210, 90], g);
        px(x + i, y + 4, [255, 210, 90], g);
        px(x, y + i, [255, 210, 90], g);
        px(x + 4, y + i, [255, 210, 90], g);
      }
      px(x + 2, y + 2, [255, 255, 255], g);
      break;
    case 'epa':
      for (const [dx, dy] of [
        [0, 3],
        [1, 2],
        [2, 3],
        [3, 1],
        [4, 2],
        [2, 0],
      ])
        px(x + dx, y + dy, [150, 140, 130], g);
      break;
    case 'ano':
      for (const [dx, dy] of [
        [1, 0],
        [2, 0],
        [3, 0],
        [3, 1],
        [2, 2],
        [2, 4],
      ])
        px(x + dx, y + dy, [200, 130, 255], g * (0.6 + 0.4 * Math.sin(tt * 4)));
      break;
  }
  if (max) {
    const k = clamp(amt / max, 0, 1);
    for (let i = 0; i < 5; i++) px(x + i, y + 6, i < Math.round(k * 5) ? [200, 210, 230] : [50, 55, 70], g);
  }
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
    f = fresh(a),
    sc = STARS[s.star].c,
    IT = sysItems(p, id),
    n = IT.length + 1,
    pg = Math.floor(sysT / 2.6) % n,
    cur = pg ? IT[pg - 1] : null;
  const dimA = k => (cur && cur !== k ? 0.3 : 1);
  disc(1, 7, 6, sc, 1.1, 0.95);
  for (let r = 0; r < 3; r++) ring(1, 7, 8 + r * 0.6, sc, 0.08);
  const tg = ageTag(a),
    room = Math.floor((W - 12 - smW(tg) - 3) / 4);
  if (!cur) {
    txt(W - smW(tg) - 1, 0, tg, ageCol(a));
    txt(10, 0, norm(s.n).slice(0, room), [255, 255, 255]);
  } else txt(10, 0, norm(cur.lab).slice(0, 15), [255, 215, 140]);
  for (const it of IT) {
    const al = dimA(it);
    if (it.k === 'col') {
      const o = G.emp[I.owner],
        rel = relOf(p, id);
      disc(it.x + 3, 9, 3, o.col, 1, (0.4 + 0.6 * f) * al);
      for (let i = 0; i < Math.min(5, Math.round(I.def / 3)); i++) px(it.x + i + 1, 14, RELC[rel], f * al);
    } else if (it.k === 'bal') {
      const k = (0.5 + 0.5 * Math.sin(tt * 6)) * al;
      px(it.x + 2, 6, [255, 255, 255], k);
      px(it.x + 2, 7, [160, 170, 190], al);
      px(it.x + 2, 8, [160, 170, 190], al);
      px(it.x + 1, 9, [160, 170, 190], al);
      px(it.x + 3, 9, [160, 170, 190], al);
    } else if (it.k === 'site') {
      const d = SITES[it.t],
        m = s.sites.find(q => q.t === it.t);
      siteIco(it.t, it.x, 7, (0.35 + 0.65 * f) * al, d.r ? it.st.amt : 0, d.r ? (m ? m.max : it.st.amt) : 0);
    } else if (it.k === 'rep') {
      for (let i = 0; i < 5; i++)
        px(it.x + i, 8 + (i % 2), [255, 60, 60], (0.6 + 0.4 * Math.sin(tt * 5)) * al);
    } else if (it.k === 'u') {
      let ux = 10;
      for (const k in I.u) {
        const c =
          +k === 0 ? RELC.propre : hostile(0, +k) ? RELC.hostile : ally(0, +k) ? RELC.amical : RELC.neutre;
        for (let i = 0; i < Math.min(I.u[k], 8); i++) {
          px(ux, 15, c, (0.4 + 0.6 * f) * al);
          ux += 2;
        }
        ux += 2;
      }
    }
    if (cur === it && it.k !== 'u') {
      const k = 0.6 + 0.4 * Math.sin(tt * 6);
      px(it.x - 1, 6, [255, 255, 255], k);
      px(it.x + it.w, 6, [255, 255, 255], k);
      px(it.x - 1, 13, [255, 255, 255], k);
      px(it.x + it.w, 13, [255, 255, 255], k);
    }
  }
  if (a > 40)
    for (let yy = 0; yy < H; yy++)
      for (let xx = 9; xx < W; xx++)
        if (((xx + yy + Math.floor(tt * 2)) & 3) === 0) px(xx, yy, [0, 0, 0], 0.6);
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
function vRes() {
  const p = P(),
    r = RES[Math.floor(viewT / 2.6) % 4],
    c = RC[r],
    F = (p.fl || {})[r] || {},
    net = Object.values(F).reduce((a, b) => a + b, 0),
    cap = stockCap(p, r),
    full = p.res[r] >= cap - 1;
  for (let y = 0; y < H; y++) {
    px(0, y, c);
    px(1, y, c, 0.5);
  }
  txt(4, 0, RNM[r], c);
  const z = Math.abs(net) < 0.05,
    ns = z
      ? '0/C'
      : (net >= 0 ? '+' : '-') +
        (Math.abs(net) < 10
          ? (Math.round(Math.abs(net) * 10) / 10).toString().replace('.', ',')
          : Math.round(Math.abs(net))) +
        '/C';
  txt(W - smW(ns) - 1, 0, ns, z ? [150, 155, 170] : net >= 0 ? [110, 230, 140] : [255, 100, 80]);
  const v = fmtS(p.res[r]);
  const xe = big(4, 8, v, full ? [255, 190, 80] : [245, 246, 252], full ? 0.7 + 0.3 * Math.sin(tt * 4) : 1);
  txt(xe + 1, 10, '/' + fmtS(cap), [120, 125, 145]);
  if (full) txt(W - smW('PLEIN') - 1, 10, 'PLEIN', [255, 190, 80]);
  const k = Math.round(clamp(p.res[r] / cap, 0, 1) * (W - 5));
  for (let x = 4; x < W - 1; x++) px(x, 6, x - 4 < k ? c : [40, 44, 56], x - 4 < k ? 0.8 : 1);
  const i = RES.indexOf(r);
  for (let j = 0; j < 4; j++) px(4 + j * 3, 15, j === i ? [255, 255, 255] : [60, 64, 80]);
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
function vDec(d, dt) {
  const f = 0.55 + 0.45 * Math.sin(tt * 5),
    am = [255, 122, 89];
  if (decShown !== d.id) {
    decShown = d.id;
    decT = 0;
  }
  decT += dt;
  for (let y = 0; y < H; y++) px(0, y, am, f);
  for (let x = 1; x < 9; x++) for (let y = 0; y < H; y++) px(x, y, [40, 14, 8], 0.9);
  if (d.em != null && G.emp[d.em]) emb(G.emp[d.em], 2, 2, 1);
  else icon(d.ic || 'alerte', 1, 1, [255, 150, 110]);
  if (G.dec.length > 1) txt(3, 10, '' + Math.min(9, G.dec.length), [255, 150, 110]);
  const ck = d.ck || [['DECISION', d.sh]],
    cd = ck.map(c => {
      const w = bigW(norm(c[1]));
      return w <= 61 ? 2.3 : 1 + (w - 57) / 14 + 1.2;
    }),
    ctxDur = cd.reduce((a, b) => a + b, 0),
    cyc = ctxDur + 5,
    ph = decTouch > tt ? 1 : decT % cyc < ctxDur ? 0 : 1;
  const tg = d.ttl + 'C';
  txt(W - smW(tg) - 1, 0, tg, [255, 150, 110]);
  const room = Math.floor((W - 12 - smW(tg) - 3) / 4);
  for (let x = 10; x < W; x++) px(x, 6, am, 0.2);
  if (ph === 0) {
    let pt = decT % cyc,
      i = 0;
    while (i < cd.length - 1 && pt > cd[i]) {
      pt -= cd[i];
      i++;
    }
    const [lb, vl] = ck[i],
      v = norm(vl),
      w = bigW(v),
      k = clamp(pt / 0.2, 0, 1);
    txt(10, 0, norm(lb).slice(0, room), i === 0 ? am : [255, 190, 160]);
    const off = w <= 61 ? 0 : Math.min(w - 57, Math.max(0, (pt - 1) * 14));
    CL = 10;
    big(
      (w <= 61 ? 10 + Math.floor((61 - w) / 2) : 10) - Math.round(off),
      8,
      v,
      i === 0 ? [255, 255, 255] : [255, 236, 220],
      k,
    );
    CL = 0;
    for (let j = 0; j < ck.length; j++) px(10 + j * 2, 15, j === i ? am : [90, 45, 35]);
  } else {
    txt(10, 0, norm(d.q || d.sh).slice(0, room), [255, 255, 255]);
    const o = norm(d.so[decSel] || ''),
      ow = bigW(o),
      cx = 10 + Math.round((61 - ow) / 2);
    big(cx, 8, o, [255, 255, 255]);
    if (d.so.length > 1) {
      big(cx - 8, 8, '<', am, f);
      big(cx + ow + 3, 8, '>', am, f);
    }
    const n = d.so.length,
      dx = 10 + Math.round((61 - (n * 3 - 1)) / 2);
    for (let i = 0; i < n; i++) {
      px(dx + i * 3, 15, i === decSel ? [255, 255, 255] : [110, 60, 50]);
      px(dx + i * 3 + 1, 15, i === decSel ? [255, 255, 255] : [110, 60, 50]);
    }
    const k = clamp(d.ttl / 30, 0, 1);
    for (let x = 10; x < 10 + Math.round(12 * k); x++) px(x, 15, am, 0.5);
  }
}

/* alertes en direct : nouvelle notification importante */
function seeLogs() {
  const nw = [];
  for (const l of G.log) {
    if (l._s) break;
    l._s = 1;
    nw.push(l);
  }
  for (const l of nw.reverse()) {
    if (!(l.e.includes(0) || l.k === 'evt')) continue;
    if (l.k === 'dec') continue;
    const big_ =
      (/déclare la guerre|s'empare|anéanti|Victoire|fonde une colonie|repaire pirate|piège|Objectif atteint|Alerte :|Porte stellaire/.test(
        l.m,
      ) &&
        l.e.includes(0)) ||
      /Victoire/.test(l.m);
    const imp = big_ || l.k === 'war' || (l.k === 'int' && /découverte/.test(l.m)) || /Percée/.test(l.m);
    if (!imp) continue;
    notifQ.push({ l, big: big_ });
    if (notifQ.length > 5) notifQ.shift();
  }
}
let gap = 0;
function vAlert(c, dt) {
  c.t += dt;
  if (c.big && c.t < 2) {
    const k = c.t / 2,
      col = (NK[c.l.k] || NK.evt)[1];
    stars(4, 1, dt);
    const w = Math.round(W * Math.min(1, k * 1.6));
    for (let x = 0; x < w; x++) {
      px(x, 7, col, 0.8);
      px(x, 8, col, 0.5);
    }
    const ttl = /Objectif/.test(c.l.m)
      ? 'OBJECTIF'
      : /Alerte :/.test(c.l.m)
        ? 'ALERTE'
        : /Porte stellaire/.test(c.l.m)
          ? 'PORTE'
          : /guerre/.test(c.l.m)
            ? 'GUERRE'
            : /s'empare/.test(c.l.m)
              ? 'CONQUETE'
              : /colonie/.test(c.l.m)
                ? 'COLONIE'
                : /Victoire/.test(c.l.m)
                  ? 'VICTOIRE'
                  : /repaire/.test(c.l.m)
                    ? 'REPAIRE'
                    : /anéanti/.test(c.l.m)
                      ? 'CHUTE'
                      : 'ALERTE';
    if (k > 0.35) big(Math.round((W - bigW(ttl)) / 2), 4, ttl, [255, 255, 255], clamp((k - 0.35) * 3, 0, 1));
    return;
  }
  drawNotif(c.l, c.big ? c.t - 2 : c.t, null);
}

function barFrame(dt) {
  tt += dt;
  buf.fill(0);
  seeLogs();
  if (navT > 0) navT -= dt;
  if (gap > 0) gap -= dt;
  if (!cine && notifQ.length && gap <= 0) cine = { ...notifQ.shift(), t: 0 };
  const D = decActive();
  let lab;
  if (tutOn) {
    lab = tutDraw(dt);
  } else if (cine) {
    vAlert(cine, dt);
    if (cine.t > (cine.big ? 2 : 0) + notifDur(cine.l)) {
      cine = null;
      gap = 4;
    }
    lab = 'Alerte : ' + (cine ? cine.l.m : '');
  } else if (G.winner) {
    const me = G.winner.e === 0;
    stars(me ? 5 : 1.5, 1, dt);
    const s = me ? 'VICTOIRE' : 'DEFAITE',
      col = me ? [90, 225, 130] : [255, 90, 80];
    big(Math.floor((W - s.length * 6) / 2), 1, s, col, 0.75 + 0.25 * Math.sin(tt * 3));
    const k = Math.floor(tt / 3) % 2,
      s2 = k ? 'CLIC : SUIVANTE' : norm8(G.winner.k) + ' C' + G.winner.t;
    txt(Math.floor((W - s2.length * 4) / 2), 10, s2, [200, 215, 255], 0.9);
    lab =
      (me ? 'Victoire' : 'Défaite') + ' : ' + G.winner.k.toLowerCase() + '. Clic pour la galaxie suivante.';
  } else if (D) {
    vDec(D, dt);
    lab = 'Décision : ' + D.title;
  } else {
    viewT += dt;
    [vMap, vSys, vNotif, vTroops, vRes][view](dt);
    if (navT <= 0 && viewT > VDUR[view]) {
      if (view === 1) zoomSys = pickZoom();
      setView(view + 1);
      if (view === 1) zoomSys = pickZoom();
    }
    lab =
      'Vue : ' +
      VIEWS[view] +
      (view === 1 ? ' · ' + G.sys[zoomSys != null ? zoomSys : P().cap].n : '') +
      (navT > 0 && view === 0 && selSys != null ? ' · sélection ' + G.sys[selSys].n : '') +
      (navT > 0 ? ' (navigation)' : '');
    if (majors().some(o => hostile(0, o.id))) {
      for (let x = 0; x < W; x++) px(x, 0, [255, 60, 50], 0.14 + 0.1 * Math.sin(tt * 3 + x * 0.15));
    }
    if (G.dec.length && Math.sin(tt * 6) > 0) {
      px(W - 2, H - 2, [255, 122, 89]);
      px(W - 1, H - 2, [255, 122, 89]);
      px(W - 2, H - 1, [255, 122, 89]);
      px(W - 1, H - 1, [255, 122, 89]);
    }
  }
  bc.fillStyle = '#050506';
  bc.fillRect(0, 0, bar.width, bar.height);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3,
        r = clamp(buf[i], 0, 255) | 0,
        g = clamp(buf[i + 1], 0, 255) | 0,
        b = clamp(buf[i + 2], 0, 255) | 0;
      bc.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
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
  if ($('vname').textContent !== lab) $('vname').textContent = lab;
  paintLegend();
  const pill = G.dec.length
    ? G.dec.length + ' décision' + (G.dec.length > 1 ? 's' : '') + ' en attente sur la barre'
    : '';
  if ($('decPill').textContent !== pill) {
    $('decPill').textContent = pill;
    $('decPill').hidden = !pill;
  }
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
