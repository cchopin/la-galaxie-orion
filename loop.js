catchUp();
buildPix();
nav();
paintSpeed();
render();
let seenTut = null;
try {
  seenTut = localStorage.getItem('orionTut');
} catch (e) {}
if (!seenTut) tutOpen();
let last = performance.now(),
  saveT = 0,
  uiT = 0,
  ticked = false;
function frame(now) {
  /* la première image peut porter une date antérieure au chargement : le pas de temps ne recule jamais */
  const dt = clamp((now - last) / 1000, 0, 0.1);
  last = now;
  if (speed > 0) {
    acc += (dt * speed) / SECONDES_PAR_CYCLE;
    let n = 0;
    while (acc >= 1 && n < 40) {
      acc -= 1;
      tick();
      n++;
    }
    if (n) ticked = true;
  }
  uiT += dt;
  if (ticked && uiT > 0.8) {
    uiT = 0;
    ticked = false;
    render();
  }
  barFrame(dt);
  saveT += dt;
  if (saveT > 8) {
    saveT = 0;
    save();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('visibilitychange', save);
