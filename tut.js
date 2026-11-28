/* ---------- tutoriel ---------- */
const DEMO = {
  id: -1,
  k: 'traite',
  sh: 'TRAITE ?',
  q: 'TRAITE GUILDE',
  ck: [
    ['DECISION', 'TRAITE ?'],
    ['PROPOSE PAR', 'GUILDE'],
    ['RELATION', '+28'],
    ['SI SIGNE', '+0,5 CR/C'],
    ['SI REFUSE', 'REL -8'],
  ],
  so: ['SIGNER', 'REFUSER'],
  def: 0,
  ttl: 24,
  em: 2,
  title: 'Traité proposé par la Guilde de Sel',
};
const uRow = t => {
  const u = UT[t];
  return (
    '<div class="tstat"><span>Coût <b>' +
    Object.entries(u.cost)
      .map(([k, v]) => v + ' ' + RL[k].toLowerCase())
      .join(', ') +
    '</b></span><span>Résistance <b>' +
    u.hp +
    '</b></span><span>Attaque <b>' +
    (u.atk || 'aucune') +
    '</b></span><span>Vitesse <b>' +
    (u.spd >= 1.3 ? 'rapide' : u.spd >= 1 ? 'moyenne' : 'lente') +
    '</b></span></div>'
  );
};
const TUT = [
  {
    t: "Bienvenue au centre d'opérations",
    v: 'carte',
    h: "<p>Orion ne se joue pas unité par unité : la Ligue d'Orion suit des <b>consignes</b>, et la simulation tourne seule.</p><p>La <b>BUSY Bar</b> est l'écran mural : elle montre ce qui se passe et pose les questions importantes. Cette page est le poste de supervision : on y lit les chiffres et on y règle la doctrine.</p><p>Ce tutoriel présente les ressources, les cinq types d'unités, puis chaque écran de la barre. La partie est en pause pendant la visite.</p>",
  },
  {
    t: 'Les quatre ressources',
    v: 'res',
    h: '<p><b>Métal</b> pour construire, <b>énergie</b> pour entretenir les unités, <b>cristaux</b> pour la recherche, <b>crédits</b> pour fonder des colonies et négocier.</p><p>Elles viennent surtout des <b>gisements</b> (astéroïdes, géantes gazeuses, champs de cristaux) que les extracteurs vont vider, et un peu des colonies. Sur la barre, chaque ressource défile avec son stock, sa limite et son solde par cycle.</p>',
  },
  {
    t: 'Les explorateurs',
    v: 'u:exp',
    h: '<p>Ils partent découvrir la galaxie. Leur particularité : hors de la zone surveillée par la Ligue, ils <b>gardent leurs observations à bord</b> et ne les transmettent qu\'en rentrant. Ce que la Ligue sait d\'un système date donc du dernier passage.</p><p>Trois équipements : <b>cartographe</b> (rapide, voit les systèmes voisins), <b>diplomate</b> (améliore la relation au premier contact), <b>scientifique</b> (analyse les anomalies).</p><p class="tq">Réglages : nombre de découvertes avant de rentrer, attitude en zone hostile, portée maximale.</p>',
    u: 'exp',
  },
  {
    t: 'Les extracteurs',
    v: 'u:ext',
    h: '<p>Le cœur de l\'économie : ils vont sur un gisement connu, remplissent leur soute puis rentrent livrer à une colonie.</p><p>Un convoi plein est <b>plus lent</b> et <b>attire les pillards</b>. Viser 100 % rapporte plus par voyage mais expose davantage.</p><p class="tq">Réglages : remplissage avant retour, ressource visée, distance maximale, réaction à une menace, vente au marché.</p>',
    u: 'ext',
  },
  {
    t: 'Les gardes',
    v: 'u:gar',
    h: '<p>Unités défensives et résistantes. Une partie <b>escorte</b> les convois ou les explorateurs, le reste <b>patrouille</b> autour des colonies.</p><p class="tq">Réglages : part affectée aux escortes, qui escorter, rayon de patrouille, seuil de repli.</p>',
    u: 'gar',
  },
  {
    t: "L'assaut",
    v: 'u:ass',
    h: '<p>La force de frappe. Les unités attendent d\'être assez nombreuses puis partent en groupe sur une cible <b>observée récemment</b> : sans explorateurs, pas de cible.</p><p>Une unité d\'assaut ou un garde qui survit à trois engagements devient <b>vétéran</b> : plus résistant, plus dangereux, et la Ligue lui donne un nom.</p><p>En temps de paix, elles chassent les pirates et leurs repaires.</p><p class="tq">Réglages : cible prioritaire, taille minimale du groupe, seuil de repli.</p>',
    u: 'ass',
  },
  {
    t: 'Les constructeurs',
    v: 'u:bld',
    h: "<p>Ils bâtissent : <b>balises</b> (qui étendent la zone vue en direct, même hors du territoire), <b>stations minières</b>, <b>tourelles</b>, <b>chantiers navals</b> et <b>nouvelles colonies</b>. Ils réparent aussi les systèmes abîmés.</p><p>Quand le métal abonde, ils équipent les colonies d'<b>entrepôts</b> (stocks plus grands), d'<b>habitats</b> (population) et de <b>laboratoires</b> (recherche). Trois infrastructures font monter la colonie d'un niveau.</p><p class=\"tq\">Réglages : réparer ou construire d'abord, bâtiment privilégié, fondation de colonies.</p>",
    u: 'bld',
  },
  {
    t: 'Écran 1 : la carte',
    v: 'carte',
    h: '<p>La galaxie connue, vue de dessus. <b>Bleu</b> la Ligue, <b>vert</b> les alliés, <b>gris</b> les neutres, <b>rouge</b> les hostiles. Le halo autour d\'un point est sa zone d\'influence.</p><p>Un point vif est observé en ce moment ; un point terne ou un halo en damier signale une information ancienne. Les points blancs ou dorés qui bougent sont des unités de la Ligue.</p><p class="tq">Molette : sélectionner un système. Clic : zoomer dessus.</p>',
  },
  {
    t: 'Écran 2 : le système',
    v: 'systeme',
    h: "<p>Le zoom sur un système. L'écran affiche son nom et l'âge de l'information (<b>LIVE</b> s'il est observé en ce moment, sinon <b>42C</b> pour une observation vieille de 42 cycles), puis passe en revue chaque élément en l'encadrant : la colonie, sa défense et son niveau (un à trois points au-dessus du disque), les gisements et leur réserve, un marché, une épave, les unités présentes.</p><p class=\"tq\">Molette : système suivant. Back : retour à la carte.</p>",
  },
  {
    t: 'Information en direct ou ancienne',
    v: 'carte',
    h: "<p>Une information est <b>LIVE</b> (en direct) quand une colonie, une balise ou une unité observe le système. Partout ailleurs, la Ligue ne voit que le dernier rapport, qui vieillit.</p><p>Une zone que personne n'a vue depuis longtemps peut cacher une flotte ennemie ou un gisement épuisé. Les explorateurs et les balises servent à garder cette carte à jour.</p>",
  },
  {
    t: 'Écran 3 : les notifications',
    v: 'notif',
    h: '<p>Les derniers événements, un par écran. En haut la catégorie (COMBAT, COLONIES, SCIENCE, DIPLO, RAPPORT…) et le cycle, en dessous le message en grand qui défile.</p><p>Les événements importants interrompent la rotation des vues quelques secondes.</p><p class="tq">Molette : remonter l\'historique.</p>',
  },
  {
    t: 'Écran 4 : les troupes',
    v: 'troupes',
    h: "<p>Une colonne par type d'unité : l'icône, l'effectif (en orange s'il est sous la cible) et une jauge d'état : <b>bleu</b> en mission, <b>orange</b> sur le retour, <b>rouge</b> au combat, <b>rose</b> en repli, <b>gris</b> au repos.</p>",
  },
  {
    t: 'Les décisions',
    v: 'dec',
    h: "<p>Certaines questions remontent sur la barre : convoi menacé, raid pirate en route, ultimatum d'un rival, choix de la prochaine colonie, gisement riche, marchand de passage, allié qui demande de l'aide, traités, paix, épaves, anomalies. Quand tout est calme depuis longtemps, une situation sans urgence se présente : réfugiés, tempête ionique, mercenaires, comète, transfuge. La barre montre d'abord le contexte en fiches (qui propose, la relation, ce que coûte chaque option), puis la question.</p><p class=\"tq\">Molette : changer d'option. Clic ou Start : valider. Back : reporter. Sans réponse, le choix par défaut s'applique.</p>",
  },
  {
    t: 'Où tout se règle',
    v: 'carte',
    h: "<p>Pour un bureau calme, le <b>mode discret</b>, sous les commandes de la barre, n'allume l'écran que pour les alertes importantes et les décisions.</p><p>L'onglet <b>Doctrine</b> fixe les effectifs cibles de chaque type et le comportement de chaque type d'unité. <b>Aide</b> explique chaque terme du jeu (traité, guerre, intégrité). <b>Statistiques</b> mesure le volume rapporté, le rythme de construction et le succès des combats. <b>Économie et logistique</b> montre d'où viennent les ressources et ce qu'elles coûtent. <b>Renseignement</b> dit ce que la Ligue sait, et depuis quand.</p><p>Le <b>centre d'alertes</b> de la Synthèse signale ce qui bloque, avec un bouton qui applique la correction conseillée. En fin de partie, une <b>armada du Vide</b> s\'en prend à l\'empire le plus proche de la victoire : la barre prévient et demande comment réagir. Les <b>objectifs</b> donnent des récompenses, et trois victoires sont possibles : domination, ascension ou <b>porte stellaire</b>, un grand projet financé par les excédents. Bonne partie.</p>",
    end: 1,
  },
];
let tutOn = false,
  tutI = 0,
  tutSpeed = 1,
  tutLegend = false,
  tutT = 0;
function tutOpen() {
  tutOn = true;
  tutI = 0;
  tutSpeed = speed;
  speed = 0;
  paintSpeed();
  tutLegend = legOpen;
  if (legOpen) $('legBtn').onclick();
  paintTut();
  window.scrollTo && window.scrollTo({ top: 0 });
}
function tutClose() {
  tutOn = false;
  $('tut').hidden = true;
  speed = tutSpeed || VITESSE_BUREAU;
  paintSpeed();
  if (tutLegend && !legOpen) $('legBtn').onclick();
  try {
    localStorage.setItem('orionTut', '1');
  } catch (e) {}
}
function paintTut() {
  const s = TUT[tutI],
    el = $('tut');
  el.hidden = false;
  tutT = 0;
  if (s.v === 'systeme') zoomSys = P().cap;
  el.innerHTML =
    '<div class="tuth"><div class="tl2"><span class="mut sm">Tutoriel · étape ' +
    (tutI + 1) +
    ' sur ' +
    TUT.length +
    '</span><div class="tdots">' +
    TUT.map((x, i) => '<i class="' + (i === tutI ? 'on' : i < tutI ? 'done' : '') + '"></i>').join('') +
    '</div></div>' +
    '<div class="tnav"><button class="ghost tb" data-tut="p"' +
    (tutI ? '' : ' disabled') +
    '>Précédent</button><button class="pri tb" data-tut="' +
    (s.end ? 'x' : 'n') +
    '">' +
    (s.end ? 'Terminer' : 'Suivant') +
    '</button><button class="ghost" data-tut="x">Quitter</button></div></div>' +
    '<div class="tutb">' +
    (s.u
      ? '<div class="tutu">' +
        led(UICO[s.u], { a: '#dce6f5' }, 12) +
        '<span>' +
        units(P(), s.u).length +
        ' en service</span></div>'
      : '') +
    '<div><h3>' +
    s.t +
    '</h3>' +
    s.h +
    (s.u ? uRow(s.u) : '') +
    '</div></div>';
}
$('tut').addEventListener('click', e => {
  const b = e.target.closest('[data-tut]');
  if (!b) return;
  const k = b.dataset.tut;
  if (k === 'x') tutClose();
  else {
    tutI = clamp(tutI + (k === 'n' ? 1 : -1), 0, TUT.length - 1);
    paintTut();
  }
});
$('tutBtn').onclick = () => tutOpen();
function tutDraw(dt) {
  const s = TUT[tutI];
  tutT += dt;
  const v = s.v;
  if (v === 'carte') {
    if (tutI === 7 || tutI === 9) {
      selSys = P().cap;
      navT = 1;
    }
    vMap(dt);
  } else if (v === 'systeme') vSys(dt);
  else if (v === 'notif') {
    navT = 0;
    viewT += 0;
    vNotif(dt);
  } else if (v === 'troupes') vTroops();
  else if (v === 'res') {
    viewT += dt;
    vRes();
  } else if (v === 'dec') {
    decSel = Math.floor(tutT / 6) % 2 === 1 ? 0 : decSel;
    vDec(DEMO, dt);
  } else if (v.startsWith('u:')) {
    const t = v.slice(2);
    stars(3, 0.6, dt);
    spr(2, 3, UICO[t], { a: [220, 230, 245] }, 1, 2);
    const nm = norm(UT[t].np),
      w = bigW(nm),
      off = w <= 57 ? 0 : Math.min(w - 55, Math.max(0, (tutT - 1) * 12) % (w - 40));
    CL = 14;
    big(14 - Math.round(off), 1, nm, [255, 255, 255]);
    CL = 0;
    txt(14, 10, units(P(), t).length + ' EN SERVICE', [150, 200, 255]);
  }
  return 'Tutoriel : ' + s.t;
}
