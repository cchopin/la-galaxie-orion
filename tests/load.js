// Charge la simulation seule, ou la simulation et l'interface avec un faux document, pour les tests.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RACINE = path.join(__dirname, '..');
/* sim.js est aussi un module ES : son bloc d'export est retiré pour le charger comme un script */
const lire = f =>
  fs
    .readFileSync(path.join(RACINE, f), 'utf8')
    .replace(/\/\*EXPORTS-START[\s\S]*?\/\*EXPORTS-END\*\/\n?/, '');

const EXPORTS =
  'newGame,tick,own,units,majors,UT,TYPES,RES,BLD,TECH,GATE,OBJ,DEC,SITES,maxUnits,stockCap,extCap,upCost,buyUp,' +
  'sx,decide,addDec,hostile,ally,combatPow,gateNeed,keepOf,setRel,spawn,kill,capture,surplus,gain,pay,score';
/* ev évalue une expression dans la portée de la simulation : accès aux fonctions internes sans allonger la liste */
const PIED = `\nthis.S={${EXPORTS},ev:__s=>eval(__s),get G(){return G},set G(v){G=v}};`;

/* réglages d'essai : ORION_REGLAGES='{"PART_DOMINATION":0.5}' remplace la valeur de constantes d'équilibrage
   au chargement, pour comparer des variantes avec la batterie sans modifier sim.js */
function regler(src) {
  const reglages = JSON.parse(process.env.ORION_REGLAGES || '{}');
  for (const [nom, valeur] of Object.entries(reglages)) {
    const motif = new RegExp('\\b' + nom + ' = [^\\n]*?(?=[,;]( //[^\\n]*)?\\n)');
    if (!motif.test(src)) throw new Error('constante introuvable : ' + nom);
    src = src.replace(motif, nom + ' = ' + JSON.stringify(valeur));
  }
  return src;
}
/* sondes : code facultatif exécuté après sim.js, dans le même contexte (instrumentation des outils de mesure) */
function loadSim(sondes = '') {
  const ctx = { console, Math };
  vm.createContext(ctx);
  vm.runInContext(regler(lire('sim.js')) + '\n' + sondes + PIED, ctx);
  ctx.S.ctx = ctx;
  return ctx.S;
}

/* ---------- faux document : juste ce que l'interface touche au chargement et au rendu ---------- */
function fauxElement(id) {
  const ctx2d = { fillRect() {}, save() {}, restore() {}, drawImage() {} };
  return {
    id,
    innerHTML: '',
    textContent: '',
    hidden: false,
    value: '',
    width: 0,
    height: 0,
    dataset: {},
    children: [],
    style: {},
    onclick: null,
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener() {},
    setAttribute() {},
    contains: () => false,
    closest: () => null,
    focus() {},
    setSelectionRange() {},
    getContext: () => ctx2d,
  };
}
function fauxNavigateur() {
  const elements = {},
    stock = new Map();
  return {
    console,
    document: { getElementById: id => elements[id] || (elements[id] = fauxElement(id)), activeElement: null },
    localStorage: {
      getItem: k => (stock.has(k) ? stock.get(k) : null),
      setItem: (k, v) => stock.set(k, String(v)),
      removeItem: k => stock.delete(k),
    },
    performance: { now: () => 0 },
    window: { scrollTo() {} },
    addEventListener() {},
    setTimeout: () => 0,
    clearTimeout() {},
    elements,
  };
}
/* aléa du navigateur figé : la première galaxie et le fond étoilé sont alors reproductibles */
const ALEA_FIGE = `{let a=20261128;Math.random=()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);
t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}\n`;
const FICHIERS_UI = ['sim.js', 'ui.js', 'bar_base.js', 'bar.js', 'legend.js', 'tut.js'];

/* interface complète sans loop.js : aucune boucle d'animation, les tests appellent barFrame et render eux-mêmes */
function loadUI() {
  const ctx = fauxNavigateur();
  vm.createContext(ctx);
  vm.runInContext(ALEA_FIGE + FICHIERS_UI.map(lire).join('\n') + PIED, ctx);
  ctx.S.ctx = ctx;
  ctx.S.el = id => ctx.document.getElementById(id);
  return ctx.S;
}

function fnv(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
function hash(G) {
  return fnv(
    JSON.stringify({
      t: G.tick,
      u: G.units.map(u => [u.id, u.t, u.loc, Math.round(u.hp * 100)]),
      e: G.emp.map(e => [e.alive, Object.values(e.res).map(v => Math.round(v * 100)), e.gate.ph]),
      s: G.sys.map(s => [s.owner, Math.round((s.pop || 0) * 1000)]),
      w: G.winner,
    }),
  );
}

module.exports = { loadSim, loadUI, hash, fnv };
