/* ---------- légendes ---------- */
function led(rows, pal, sc = 7) {
  const h = rows.length,
    w = Math.max(...rows.map(r => r.length));
  let s =
    '<svg class="led" viewBox="0 0 ' +
    w * sc +
    ' ' +
    h * sc +
    '" width="' +
    w * sc +
    '" height="' +
    h * sc +
    '" aria-hidden="true"><rect width="100%" height="100%" fill="#050506"/>';
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const c = pal[r[x]];
      s +=
        '<rect x="' +
        (x * sc + 1) +
        '" y="' +
        (y * sc + 1) +
        '" width="' +
        (sc - 2) +
        '" height="' +
        (sc - 2) +
        '" rx="1" fill="' +
        (c || '#141518') +
        '"' +
        (c && c.blink ? ' class="blink"' : '') +
        '/>';
    }
  });
  return s + '</svg>';
}
const H_ = c => 'rgb(' + c.map(Math.round).join(',') + ')';
const B = {
  b: H_(RELC.propre),
  g: H_(RELC.amical),
  n: H_(RELC.neutre),
  r: H_(RELC.hostile),
  w: '#ffffff',
  o: '#ff9a3c',
  y: '#ffd88c',
  a: '#ff7a59',
  d: '#3b5f7d',
  e: '#2a3a48',
  s: '#5a5f72',
  l: '#6e8cff',
};
const item = (sw, t, d) =>
  '<div class="lg"><div class="lgs">' +
  sw +
  '</div><div><b>' +
  t +
  '</b>' +
  (d ? '<span>' + d + '</span>' : '') +
  '</div></div>';
const LEG = {
  carte: {
    t: 'Vue Carte',
    d: 'Toute la galaxie connue, vue de dessus. Seuls les systèmes déjà observés apparaissent.',
    it: [
      [
        led(['.....', '..b..', '.....'], B),
        'Système contrôlé par la Ligue',
        'Un point bleu. La capitale a un pixel de plus à droite et en dessous.',
      ],
      [led(['.....', '..g..', '.....'], B), 'Système allié', 'Empire lié par un traité.'],
      [led(['.....', '..n..', '.....'], B), 'Système neutre', 'Libre, ou tenu par un empire en paix.'],
      [
        led(['.....', '..r..', '.....'], B),
        'Système hostile',
        'Ennemi en guerre, pirates ou repaire. Il clignote quand la menace est vue en direct.',
      ],
      [
        led(['ddddd', 'ddbdd', 'ddddd'], B),
        'Halo de couleur',
        "Zone d'influence du système, dans la couleur de son statut.",
      ],
      [
        led(['d.d.d', '.dbd.', 'd.d.d'], B),
        'Halo en damier',
        'Information de plus de 40 cycles : la situation a pu changer.',
      ],
      [
        led(['.....', '..s..', '.....'], B),
        'Point pâle',
        'Plus un point est terne, plus son information est ancienne.',
      ],
      [
        led(['.....', '.w...', '.....'], { w: '#dcf0ff' }),
        'Point blanc en mouvement',
        'Unité de la Ligue en transit sur une route.',
      ],
      [led(['.....', '...y.', '.....'], B), 'Point doré en mouvement', 'Extracteur qui rentre chargé.'],
      [
        led(['..b..', '.r.r.', '.....'], B),
        'Points rouges sous un système',
        'Unités hostiles vues en ce moment.',
      ],
      [led(['..r..', '..n..', '.....'], B), 'Pixel rouge au-dessus', 'Repaire pirate connu.'],
      [led(['.....', '.yoy.', '.....'], B), 'Éclat orange', 'Combat en cours, vu en direct.'],
      [
        led(['..w..', '.w.w.', 'w.b.w', '.w.w.', '..w..'], B),
        'Croix blanche',
        "Système sélectionné avec la molette. Son nom s'affiche en haut ; en bas, LIVE s'il est observé en ce moment, sinon VU IL Y A 42C (il y a 42 cycles). Clic pour zoomer dessus.",
      ],
    ],
  },
  systeme: {
    t: 'Vue Système',
    d: "Zoom sur un système. L'écran commence par le nom du système, puis passe en revue chaque élément : il est encadré, les autres s'estompent, et son nom s'affiche en haut (COLONIE DEF 9, METAL 650, MARCHE, 3 ORION 2 VAAR…).",
    it: [
      [led(['yy.', 'yyy', 'yy.'], B), 'Étoile à gauche', "Sa couleur donne le type d'étoile."],
      [
        led(['gggggg'], B),
        'LIVE (vert)',
        "Le système est observé en ce moment par une colonie, une balise ou une unité : ce qui s'affiche est la situation réelle.",
      ],
      [
        led(['nnnn', 'oooo', 'rrrr'], { n: '#c8d2e6', o: '#ffbe50', r: '#ff6450' }),
        'Âge en cycles',
        "42C = observé il y a 42 cycles. Blanc puis orange puis rouge quand l'information vieillit.",
      ],
      [
        led(['.bbb.', 'bbbbb', '.bbb.', '.....', '.bbb.'], B),
        'Disque coloré',
        'Colonie, dans la couleur de son propriétaire. Les barres dessous indiquent sa défense.',
      ],
      [
        led(['w.w.w', '.....', '.bbb.', 'bbbbb', '.bbb.'], B),
        'Points au-dessus du disque',
        'Niveau de la colonie : un point pour un avant-poste, deux pour une colonie, trois pour une métropole.',
      ],
      [led(['..w..', '..s..', '..s..', '.s.s.'], B), 'Antenne clignotante', 'Balise de détection.'],
      [led(['s.s..', '..s.s', '.s..s'], { s: '#aaaab4' }), 'Astéroïdes', 'Gisement de métal.'],
      [led(['.oo.', 'oooo', '.oo.'], { o: '#ffaa50' }), 'Géante gazeuse', "Gisement d'énergie."],
      [
        led(['..c..', '.c.c.', 'c.c.c', '.c.c.', '..c..'], { c: '#78dcff' }),
        'Champ de cristaux',
        'Alimente la recherche.',
      ],
      [
        led(['yyyyy', 'y...y', 'y.w.y', 'y...y', 'yyyyy'], { y: '#ffd25a', w: '#fff' }),
        'Carré doré',
        'Marché libre : les extracteurs peuvent y vendre leur cargaison.',
      ],
      [
        led(['.vvv.', '...v.', '..v..', '.....', '..v..'], { v: '#c882ff' }),
        "Point d'interrogation violet",
        'Anomalie à étudier.',
      ],
      [led(['wwwss'], { w: '#c8d2e6', s: '#32374a' }), 'Jauge sous un gisement', 'Réserve restante.'],
      [
        led(['b.b.b...r.r'], B),
        'Points en bas',
        'Unités présentes : bleu pour la Ligue, rouge pour les hostiles, vert pour les alliés, gris pour les neutres.',
      ],
      [
        led(['k...', '..k.', '.k..', '...k'], { k: '#000' }).replace('#050506', '#2a2f3a'),
        'Hachures qui défilent',
        'Information périmée (plus de 40 cycles).',
      ],
    ],
  },
  notif: {
    t: 'Vue Notifications',
    d: "Les derniers événements, un par écran. La molette remonte l'historique.",
    it: [
      [
        led(['r', 'r', 'r'], B),
        'Barre de couleur à gauche',
        "Catégorie : rouge combat, bleu colonies, bleu clair recherche, or diplomatie, vert d'eau renseignement.",
      ],
      [
        led(['.r.r.', '..r..', '.r.r.'], B),
        'Icône ou blason',
        'Le blason apparaît quand un autre empire est concerné.',
      ],
      [
        led(['nnnn'], B),
        'Ligne du haut',
        "Catégorie (COMBAT, COLONIES, SCIENCE, DIPLO, RAPPORT…) et cycle de l'événement (C47).",
      ],
      [
        led(['wwwww....', '.......ww'], B),
        'Texte en grand qui défile',
        "Le message s'affiche en grands caractères et défile vers la gauche s'il est long.",
      ],
      [led(['s'], B), 'Chiffre en bas à gauche', "Position dans l'historique (1 = le plus récent)."],
    ],
  },
  troupes: {
    t: 'Vue Troupes',
    d: "Une colonne par type d'unité.",
    it: [
      [led(['..w..', '.w.w.', 'w.w.w', '.w.w.', '..w..'], B), 'Explorateurs', 'Icône en losange.'],
      [led(['w....', 'www..', 'wwwww', 'www..', 'w....'], B), 'Assaut', 'Icône en flèche.'],
      [led(['wwwww', 'w...w', 'w...w', '.w.w.', '..w..'], B), 'Gardes', 'Icône en bouclier.'],
      [led(['wwwww', '..w..', '..w..', '..w..', '.www.'], B), 'Constructeurs', 'Icône en marteau.'],
      [led(['w...w', 'wwwww', 'wwwww', 'wwwww', '.w.w.'], B), 'Extracteurs', 'Icône en conteneur.'],
      [led(['yyy', '..y', '.y.'], B), 'Nombre en orange', 'Effectif sous la cible fixée dans Doctrine.'],
      [led(['o'], B), 'Point orange en haut à droite', 'Une unité de ce type est en construction.'],
      [led(['y'], B), 'Point doré en haut à gauche', 'Au moins un vétéran sert dans ce type.'],
      [
        led(['rlloosss'], { r: '#ff5046', l: '#ff78aa', o: '#ffbe50', s: '#6e7387' }).replace(
          /fill="#6e7387"/,
          'fill="#6e7387"',
        ),
        'Jauge du bas',
        'Répartition des états : rouge combat, rose repli, orange retour, bleu mission, gris repos.',
      ],
    ],
  },
  res: {
    t: 'Vue Ressources',
    d: 'Une ressource à la fois, toutes les 2,6 secondes : métal, énergie, cristaux, crédits.',
    it: [
      [
        led(['cc', 'cc', 'cc'], { c: '#c8cede' }),
        'Bande de couleur à gauche',
        'Couleur de la ressource : gris métal, orange énergie, bleu clair cristaux, vert crédits.',
      ],
      [
        led(['wwww....ggg'], { w: '#c8cede', g: '#6ee68c' }),
        'Ligne du haut',
        "Nom de la ressource, et à droite le solde par cycle (vert si le stock monte, rouge s'il baisse).",
      ],
      [
        led(['wwwwwwwwssss'], { w: '#c8cede', s: '#282c38' }),
        'Jauge fine',
        'Remplissage du stock par rapport à sa limite.',
      ],
      [
        led(['www.', 'w.w.', 'www.'], B),
        'Grand nombre et /limite',
        'Stock actuel, suivi de la capacité maximale. Orange clignotant et « PLEIN » quand le stock est saturé.',
      ],
      [led(['w.s.s.s'], B), 'Points du bas', 'Ressource affichée parmi les quatre.'],
    ],
  },
  dec: {
    t: 'Écran de décision',
    d: "Une question qui attend une réponse. Molette pour changer d'option, clic ou Start pour valider, Back pour reporter de 45 secondes.",
    it: [
      [led(['a', 'a', 'a'], B), 'Barre orange à gauche', 'Signale une décision.'],
      [
        led(['aaaa....', '........', 'wwwwwwww'], B),
        'Contexte qui défile',
        "D'abord une série de fiches : en petit l'intitulé (PROPOSE PAR, RELATION, SI SIGNE…), en grand la valeur. Les points en bas indiquent la fiche affichée.",
      ],
      [
        led(['wwww....', '........', 'a.www.a'], B),
        "Puis la question et l'option",
        "La question en haut (TRAITE LUMEN ?), l'option sélectionnée en grand entre deux chevrons. Tourner la molette affiche directement cet écran.",
      ],
      [led(['aaa'], B), 'Chiffre en haut à droite', 'Cycles restants avant le choix par défaut.'],
      [led(['w.s.s'], B), 'Points du bas', "Nombre d'options, la sélectionnée en blanc."],
      [led(['aaaa..'], B), 'Jauge orange du bas', "Temps restant avant que le choix par défaut s'applique."],
      [led(['.a.', 'aaa', '.a.'], B), "Chiffre sous l'icône", 'Nombre de décisions en attente.'],
    ],
  },
  veille: {
    t: 'Mode discret',
    d: 'La barre reste sombre et ne s’allume que pour les alertes importantes, les décisions et la fin de partie. Un cran de molette ou un clic affiche les vues pendant quelques secondes.',
    it: [
      [led(['.....', '.....', 'b....'], B), 'Point bleu qui respire', 'La partie tourne, rien à signaler.'],
      [led(['.....', '.....', 'r....'], B), 'Point rouge qui respire', 'La Ligue est en guerre.'],
    ],
  },
  alerte: {
    t: 'Alerte',
    d: 'Un événement important interrompt la rotation des vues quelques secondes. Clic ou Back pour la fermer.',
    it: [],
  },
  commun: {
    t: 'Repères permanents',
    it: [
      [led(['rrrrrr'], B), 'Ligne rouge en haut', 'La Ligue est en guerre.'],
      [led(['aa', 'aa'], B), 'Carré orange clignotant en bas à droite', 'Une décision attend sur la barre.'],
    ],
  },
};
function embRow() {
  return (
    '<div class="lgemb">' +
    G.emp.map(e => item(led(EMB[e.p] || EMB.joueur, { a: H_(e.col) }, 6), esc(e.n), PERSO[e.p])).join('') +
    '</div>'
  );
}
let legKey = null,
  legOpen = true;
function barKey() {
  if (cine) return 'alerte';
  if (decActive()) return 'dec';
  if (standby() && !G.winner) return 'veille';
  return ['carte', 'systeme', 'notif', 'troupes', 'res'][view];
}
function paintLegend(force) {
  const k = barKey();
  if (!legOpen || (!force && k === legKey)) return;
  legKey = k;
  const L = LEG[k];
  $('legend').innerHTML =
    '<div class="lgh"><div><h3>' +
    L.t +
    '</h3><p class="mut sm">' +
    L.d +
    '</p></div><span class="mut sm">La légende suit l\'écran affiché</span></div><div class="lgg">' +
    L.it.map(x => item(...x)).join('') +
    '</div>' +
    (k === 'notif' || k === 'dec' || k === 'alerte'
      ? '<h4 class="lgt">Blasons des empires</h4>' + embRow()
      : '') +
    '<h4 class="lgt">' +
    LEG.commun.t +
    '</h4><div class="lgg">' +
    LEG.commun.it.map(x => item(...x)).join('') +
    '</div>';
}
$('legBtn').onclick = () => {
  legOpen = !legOpen;
  $('legend').hidden = !legOpen;
  $('legBtn').textContent = legOpen ? 'Masquer la légende' : "Légende de l'écran";
  $('legBtn').setAttribute('aria-expanded', legOpen);
  paintLegend(true);
};
/* légende de la carte web */
const sv = inner => '<svg class="lgsvg" viewBox="0 0 40 28" aria-hidden="true">' + inner + '</svg>';
const MAP_LEGEND = [
  [
    sv(
      '<circle cx="20" cy="14" r="12" fill="#50beff" opacity=".2"/><circle cx="20" cy="14" r="5.5" fill="#50beff" stroke="#0b0d12" stroke-width="2"/>',
    ),
    'Capitale',
    'Point cerclé, dans la couleur du statut.',
  ],
  [
    sv(
      '<circle cx="20" cy="14" r="12" fill="#5ae182" opacity=".2"/><circle cx="20" cy="14" r="4" fill="#5ae182"/>',
    ),
    'Colonie',
    "Taille moyenne. Le halo montre la zone d'influence.",
  ],
  [sv('<circle cx="20" cy="14" r="2.8" fill="#9aa0b0"/>'), 'Système sans colonie', 'Petit point.'],
  [
    sv(
      '<circle cx="10" cy="14" r="4" fill="#50beff"/><circle cx="22" cy="14" r="4" fill="#5ae182"/><circle cx="34" cy="14" r="4" fill="#ff4e42"/>',
    ),
    'Couleurs de statut',
    'Bleu contrôlé, vert allié, gris neutre, rouge hostile.',
  ],
  [
    sv(
      '<circle cx="20" cy="14" r="4" fill="#9aa0b0" opacity=".4"/><text x="28" y="9" font-size="8" fill="#ff7a6a">96</text>',
    ),
    'Point pâle et chiffre',
    "Le chiffre donne l'âge de l'information en cycles : gris, orange après 30, rouge après 60.",
  ],
  [
    sv(
      '<defs><pattern id="h2" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#8a91a3" opacity=".5"/></pattern></defs><circle cx="20" cy="14" r="12" fill="url(#h2)"/>',
    ),
    'Hachures',
    'Information de plus de 40 cycles.',
  ],
  [
    sv(
      '<line x1="2" y1="9" x2="38" y2="9" stroke="#4a5368" stroke-width="1.5"/><line x1="2" y1="19" x2="38" y2="19" stroke="#2c3346" stroke-width="1.5" stroke-dasharray="3 3"/>',
    ),
    'Routes',
    'Trait plein entre deux systèmes connus, pointillé vers un système inconnu.',
  ],
  [
    sv(
      '<rect x="19" y="4" width="2" height="5" fill="#e6e8ee"/><circle cx="20" cy="15" r="4" fill="#9aa0b0"/>',
    ),
    'Trait blanc au-dessus',
    'Balise de détection.',
  ],
  [
    sv('<path d="M24 5l4 6h-8z" fill="#ff4e42"/><circle cx="18" cy="16" r="3" fill="#ff4e42"/>'),
    'Triangle rouge',
    'Repaire pirate.',
  ],
  [
    sv(
      '<circle cx="20" cy="14" r="10" fill="none" stroke="#ff4e42" stroke-width="1.5"/><circle cx="20" cy="14" r="4" fill="#50beff"/>',
    ),
    'Cercle rouge',
    'Combat en cours.',
  ],
  [
    sv(
      '<circle cx="20" cy="14" r="9" fill="none" stroke="#e6e8ee"/><circle cx="20" cy="14" r="4" fill="#9aa0b0"/>',
    ),
    'Cercle blanc',
    "Système sélectionné, sa fiche s'affiche sous la carte.",
  ],
  [
    sv(
      '<circle cx="8" cy="14" r="2.4" fill="#e8b450"/><circle cx="17" cy="14" r="2.4" fill="#78d2be"/><circle cx="26" cy="14" r="2.4" fill="#50beff"/><circle cx="35" cy="14" r="2.4" fill="#c9d6ea"/>',
    ),
    'Petits points',
    "Unités de la Ligue : or extracteur, vert d'eau explorateur, bleu unité armée, blanc constructeur.",
  ],
];
function mapLegendFull() {
  return '<div class="lgg map">' + MAP_LEGEND.map(x => item(...x)).join('') + '</div>';
}
