// Charge la simulation seule (sans interface) pour les tests.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const EXPORTS =
  'newGame,tick,own,units,majors,UT,TYPES,RES,BLD,TECH,GATE,OBJ,DEC,maxUnits,stockCap,extCap,upCost,buyUp,' +
  'sx,decide,addDec,hostile,ally,combatPow,gateNeed,keepOf,setRel,spawn,kill,capture,surplus,gain,pay,score';

/* sondes : code facultatif exécuté après sim.js, dans le même contexte (instrumentation des outils de mesure) */
function loadSim(sondes = '') {
  const src = fs.readFileSync(path.join(__dirname, '..', 'sim.js'), 'utf8');
  const ctx = { console, Math };
  vm.createContext(ctx);
  vm.runInContext(src + '\n' + sondes + `\nthis.S={${EXPORTS},get G(){return G},set G(v){G=v}};`, ctx);
  ctx.S.ctx = ctx;
  return ctx.S;
}

function hash(G) {
  const s = JSON.stringify({
    t: G.tick,
    u: G.units.map(u => [u.id, u.t, u.loc, Math.round(u.hp * 100)]),
    e: G.emp.map(e => [e.alive, Object.values(e.res).map(v => Math.round(v * 100)), e.gate.ph]),
    s: G.sys.map(s => [s.owner, Math.round((s.pop || 0) * 1000)]),
    w: G.winner,
  });
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

module.exports = { loadSim, hash };
