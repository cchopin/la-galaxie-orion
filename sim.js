/*SIM-START*/
/* ---------- équilibrage ----------
   Valeurs de règles réglables, regroupées ici. Les tables de données (unités, bâtiments, gisements, recherche)
   suivent. Les pondérations internes des choix automatiques restent dans leurs fonctions. */
/* effectif et stocks */
const EFFECTIF_BASE = 8,
  EFFECTIF_PAR_COLONIE = 3,
  EFFECTIF_PAR_PALIER_LOGI = 4, // tous les 2 niveaux de logistique
  EFFECTIF_BONUS_RIVAUX_MAX = 6, // +1 par niveau de campagne
  STOCK_BASE = 350,
  STOCK_PAR_COLONIE = 90,
  STOCK_CREDITS_BASE = 300,
  STOCK_CREDITS_PAR_COLONIE = 60,
  HERITAGE = { metal: 40, energie: 25, credits: 20 }, // ressources de départ par victoire de campagne
  HERITAGE_MAX = 8; // victoires comptées au plus
/* production d'unités */
const COLONIES_POUR_CHANTIER_BONUS = 6, // au-delà, un chantier actif de plus
  METAL_PAR_CYCLE_DE_CHANTIER = 8, // délai de construction = coût en métal / 8
  POIDS_CROISSANCE = { exp: 2, ass: 3, gar: 3, bld: 1, ext: 4 }; // croissance automatique des cibles
/* extraction, gisements et marché */
const EXTRACTION_CADENCE = 5,
  EXTRACTION_PAR_NIVEAU = 0.2, // par niveau de recherche Extraction, extracteurs et stations
  EXTRACTION_PART_FIXE = 0.3, // cadence = part fixe + part proportionnelle à la réserve
  EXTRACTION_PART_RESERVE = 0.7,
  PRIX_MARCHE = 1.3, // crédits par unité vendue au marché libre
  GISEMENT_RICHE = 750, // réserve à partir de laquelle une découverte est signalée
  DELAI_GISEMENT = 80, // cycles entre deux décisions de gisement, et durée de la priorité
  EPAVE_GAIN_RIVAL = 50, // crédits qu'un rival tire d'une épave
  SOUTE_PAR_NIVEAU = 10, // par niveau de recherche Extraction et par amélioration
  REGEN_PERIODE = 5, // cycles entre deux régénérations des gisements
  REGEN_RESERVE_BASSE = 1.6, // régénération = taux x (1,6 - part de réserve restante)
  MINE_CADENCE = 1.5, // station minière, par gisement et par cycle
  MINE_PART_FIXE = 0.35,
  MINE_PART_RESERVE = 0.65,
  MINE_USURE = 0.5; // part de la production retirée de la réserve
/* colonies, par cycle */
const REVENU_COLONIE = { credits: [0.2, 0.1], metal: [0.25, 0.05], energie: [0.45, 0.06] }, // [fixe, par population]
  CRISTAUX_PAR_POPULATION = 0.03,
  DEFENSE_BASE = 4, // plafond de défense = base + population + tourelles, doublé pour la capitale
  DEFENSE_PAR_TOURELLE = 4,
  DEFENSE_CAPITALE = 2,
  DEFENSE_REGEN = 0.08,
  POPULATION_PAR_HABITABILITE = 5, // population maximale = 1 + 5 x habitabilité
  CROISSANCE_POPULATION = 0.012,
  INTEGRITE_REGEN = 0.15,
  SOIN_CHANTIER = 1, // points de vie rendus par cycle dans une colonie avec chantier naval
  SOIN_COLONIE = 0.3,
  ENTRETIEN_PAR_UNITE = 0.12, // énergie par unité et par cycle
  FENETRE_FLUX = 20; // cycles de la moyenne des flux affichée
/* infrastructures de colonie : entrepôt, habitat, laboratoire, et niveau de colonie qui en découle */
const ENTREPOTS_MAX = 3, // par colonie
  HABITATS_MAX = 3,
  LABOS_MAX = 2,
  STOCK_PAR_ENTREPOT = 50, // plafond de stock gagné par ressource
  STOCK_CREDITS_PAR_ENTREPOT = 30,
  POPULATION_PAR_HABITAT = 1, // population maximale gagnée
  LABO_RECHERCHE = 0.25, // points de recherche par cycle et par laboratoire, sans cristaux
  RESERVE_METAL_INFRA = 0.45, // part du plafond de métal à détenir avant de lancer une infrastructure
  INFRA_PAR_NIVEAU = 3, // infrastructures à bâtir pour gagner un niveau de colonie
  NIVEAU_COLONIE_MAX = 3, // avant-poste, colonie, métropole
  BONUS_NIVEAU_COLONIE = 0.1; // revenus de la colonie en plus par niveau au-dessus du premier
/* recherche */
const RECHERCHE_BASE = 0.8, // cristaux consommés par cycle
  RECHERCHE_PAR_COLONIE = 0.25,
  COUT_RECHERCHE = 30, // coût d'un niveau = 30 x (niveau + 1) puissance 1,8
  COUT_RECHERCHE_EXPOSANT = 1.8;
/* améliorations, porte stellaire et victoire */
const COUT_AMELIORATION = { metal: 140, energie: 70, credits: 50 }, // multiplié par le niveau visé
  RESERVE_AVANT_AMELIORATION = 0.3, // part du plafond gardée lors d'un achat automatique
  PERIODE_AMELIORATIONS = 6, // cycles entre deux tentatives d'achat automatique
  PORTE_PHASES = 5,
  PORTE_PHASE_1 = { metal: 900, energie: 650, cristaux: 260, credits: 420 },
  PORTE_CROISSANCE = 1.5, // coût multiplié à chaque phase
  PORTE_PART_EXCEDENT = 0.08, // part de l'excédent versée à la porte par cycle
  PORTE_RIVAUX_DEPART = 1.3, // surcoût des rivaux au niveau 0 de campagne
  PORTE_RIVAUX_PAR_NIVEAU = 0.06,
  PORTE_RIVAUX_MIN = 0.85,
  RESERVE_PAR_DEFAUT = 0.65, // réserve protégée, en part du plafond de stock
  RESERVE_MODE_PORTE = 0.35,
  PART_DOMINATION = 0.5, // part des systèmes à posséder
  DOMINATION_TENUE = 200, // cycles pendant lesquels cette part doit être tenue sans interruption
  COLONIE_SURCOUT = 0.5, // coût d'une colonie en plus par colonie déjà possédée
  COLONIES_SANS_SURCOUT = 3; // premières colonies au prix de base
/* pirates */
const PIRATE_PERIODE_DEBUT = 34, // cycles entre deux pillards par repaire
  PIRATE_PERIODE_MIN = 18,
  PIRATE_ACCELERATION = 150, // la période baisse d'un cycle tous les 150 cycles
  PIRATES_PAR_REPAIRE = 3,
  PIRATE_RENFORT = 300, // un pillard de plus par repaire tous les 300 cycles
  PIRATE_PV_BASE = 9,
  PIRATE_CYCLES_PAR_PV = 100,
  PIRATE_RAYON = 4, // sauts autour du repaire
  REPAIRE_REAPPARITION = 80;
/* unités et combat */
const SEUIL_RETOUR_AU_COMBAT = 0.9, // part des points de vie à retrouver avant de quitter le repli
  ENGAGEMENT_PAUSE = 8, // cycles sans tir qui closent un engagement
  VETERAN_ENGAGEMENTS = 3, // engagements auxquels une unité armée doit survivre pour devenir vétéran
  VETERAN_DEGATS = 0.15, // dégâts en plus d'un vétéran
  VETERAN_PV = 0.1, // points de vie en plus d'un vétéran
  BONUS_TECH_COMBAT = 0.15, // par niveau d'Armement (dégâts) ou de Blindage (résistance)
  BONUS_AMELIORATION = 0.15, // résistance et dégâts par niveau d'amélioration
  VITESSE_BASE = 0.4,
  VITESSE_PAR_PROPULSION = 0.1,
  VITESSE_PAR_AMELIORATION = 0.05,
  MALUS_SOUTE_PLEINE = 0.45, // vitesse perdue par un extracteur plein
  BONUS_CARTOGRAPHE = 1.2,
  DEGATS_MIN = 0.3, // dégâts d'un tir = attaque x 0,6 - blindage x 0,4, jamais moins de 0,3
  PART_ATTAQUE = 0.6,
  PART_BLINDAGE = 0.4,
  TIR_COLONIE = 0.3, // part de la défense répartie en dégâts sur les assaillants
  TIR_COLONIE_MIN = 0.2,
  SIEGE_INTEGRITE = 2, // intégrité perdue par assaillant et par cycle
  SIEGE_DEFENSE = 0.035, // défense perdue par point d'attaque et par cycle
  PILLAGE_PAR_CYCLE = 4, // crédits pris par des pirates à une colonie sans défenseur
  CAPTURE_POPULATION = 0.6, // part de la population conservée
  CAPTURE_POPULATION_MIN = 0.5,
  CAPTURE_DEFENSE = 2,
  CAPTURE_INTEGRITE = 50,
  REPAIRE_PV = 40,
  REPAIRE_USURE = 0.3, // points retirés par point d'attaque et par cycle
  REPAIRE_PRIME = 150;
/* construction et colonies */
const HABITABILITE_MIN = 0.25, // habitabilité minimale d'un site de colonie
  HABITABILITE_PAR_NIVEAU = 0.03, // tolérance gagnée par niveau de recherche Extraction
  TOURELLES_MAX = 4,
  DEFENSE_IMMEDIATE_TOURELLE = 3,
  REPARATION_PAR_CYCLE = 8, // intégrité rendue par un constructeur
  SOIN_REPARATION = 2, // points de vie rendus aux unités présentes pendant une réparation
  ATTENTE_MAX_CHANTIER = 15, // cycles d'attente des ressources avant abandon
  DELAI_CHOIX_COLONIE = 90; // cycles entre deux décisions de site de colonie
/* pression : ce qui durcit la partie avec le niveau de campagne G.lvl, compté jusqu'à 8 */
const NIVEAU_PRESSION_MAX = 8,
  REPAIRES_DEPART = 2, // plus un repaire tous les 3 niveaux
  PIRATE_PV_PAR_NIVEAU = 0.6,
  RAID_DEBUT = 200, // pas de raid avant ce cycle
  RAID_PERIODE = 240, // cycles entre deux raids
  RAID_PERIODE_PAR_NIVEAU = 40, // en moins par niveau
  RAID_PERIODE_MIN = 110,
  RAID_ATTRAIT_LIGUE = 1, // préférence des pillards pour les colonies de la Ligue, par niveau
  RAID_TAILLE = 3, // pillards d'un raid, plus un tous les 2 niveaux
  RAID_PV = 1.3, // les pillards d'un raid sont plus résistants que les autres
  RAID_PORTEE = 6, // sauts au plus entre le repaire et la colonie visée
  RAID_TRIBUT = 60, // crédits pour acheter le départ d'un raid, plus 15 par niveau
  DEFENSE_RAID_DUREE = 80, // cycles pendant lesquels les gardes tiennent la colonie menacée
  GUERRE_RATIO_PAR_NIVEAU = 0.06, // supériorité exigée en moins par niveau, pour les rivaux
  GUERRE_RATIO_MIN = 1.05,
  NIVEAU_RIVAUX_BELLIQUEUX = 2, // à partir de ce niveau, même les rivaux pacifiques attaquent un voisin écrasé
  REVENU_RIVAUX_DEPART = 1, // revenus des colonies rivales au niveau 0, par rapport à ceux de la Ligue
  BONUS_RIVAUX_PAR_NIVEAU = 0.09, // puis en plus par niveau
  ASSAUTS_RIVAUX_PAR_NIVEAU = 0.7, // unités d'assaut de départ en plus pour chaque rival
  ULTIMATUM_TRIBUT = 60, // crédits exigés par un rival avant de déclarer la guerre, plus 20 par niveau
  ULTIMATUM_TREVE = 200, // cycles de paix achetés par le tribut
  ULTIMATUM_RELATION = 5;
/* crise de fin de partie : une armada du Vide marche sur le meneur */
const CRISE_DEBUT = 900, // pas de crise avant ce cycle
  CRISE_AVANCE = 0.7, // avancement d'un empire vers une victoire qui déclenche la crise
  CRISE_AU_PLUS_TARD = 1500, // cycle où elle se déclenche quoi qu'il arrive
  CRISE_DUREE = 450, // cycles après lesquels l'armada se disperse
  ARMADA_TAILLE = 8, // croiseurs au niveau 0
  ARMADA_PAR_NIVEAU = 1.5, // croiseurs en plus par niveau de campagne
  ARMADA_NIVEAU_MAX = 4, // au-delà, l'armada ne grossit plus
  ARMADA_PV = 5, // résistance d'un croiseur par rapport à un pillard
  ARMADA_DEGATS = 2.2,
  ARMADA_FORTIFIER = { metal: 150, defense: 4 }, // option de la Ligue : défense gagnée par chaque colonie
  ARMADA_MOBILISER = { credits: 150, gardes: 3 };
/* diplomatie */
const BONUS_DIPLOMATE = 15,
  DERIVE_FRONTIERE = 0.06, // relation perdue par cycle quand les territoires se touchent
  DERIVE_TRAITE = 0.12,
  DERIVE_GUERRE = 0.04,
  DERIVE_XENOPHOBE = 0.05,
  DERIVE_MARCHAND = 0.08, // bonus d'un traité avec la Guilde
  REVENU_TRAITE = 0.5, // crédits par cycle et par signataire
  RUPTURE_TRAITE = -30, // relation sous laquelle un traité est rompu
  PAIX_FORCEE_ENTRE_RIVAUX = 160, // cycles de guerre entre deux rivaux avant une paix d'office
  GUERRE_COUT = 40, // crédits pour déclarer une guerre
  GUERRE_RELATION = 30, // relation perdue à la déclaration
  GUERRE_RATIO_OPPORTUNISTE = 1.35, // supériorité de puissance exigée
  GUERRE_RATIO_ECRASANT = 1.6,
  PAIX_RELATION = 10,
  PAIX_APRES = 25, // cycles de guerre avant de pouvoir demander la paix
  TRAITE_COUT = 20,
  TRAITE_RELATION_MIN = 20, // relation exigée, sauf pour un empire qui signe avec tous
  TRAITE_DELAI = 40, // cycles entre deux propositions
  TRAITE_RIVAUX_RELATION = 8, // relation gagnée entre deux rivaux qui signent
  TRAITE_SIGNE_RELATION = 10, // relation gagnée quand la Ligue signe
  TRAITE_REFUS_RELATION = 8;
/* décisions : durée, file d'attente et effets des options */
const DUREE_DECISION = 30, // cycles avant le choix par défaut
  DECISIONS_EN_ATTENTE_MAX = 3, // paix et traités passent malgré la limite
  MARCHAND_VENTE = { quantite: 200, prix: 130 },
  MARCHAND_ACHAT = { quantite: 150, prix: 110 },
  SABOTAGE_COUT = 150,
  SABOTAGE_RELATION = 30,
  SABOTAGE_REUSSITE = 0.75,
  AIDE_METAL = 80,
  AIDE_CREDITS = 40,
  AIDE_RELATION = 12,
  AIDE_REFUS_RELATION = 6,
  ANOMALIE_RECHERCHE = 0.6, // part du niveau en cours gagnée en étudiant
  ANOMALIE_REUSSITE = 0.65,
  ANOMALIE_CRISTAUX = 80,
  ANOMALIE_PILLARDS = 2,
  EPAVE_REUSSITE = 0.75,
  EPAVE_GAIN = [60, 140],
  EPAVE_REPUTATION = 2;
/* frise de la partie */
const JALONS_MAX = 60, // jalons gardés en mémoire
  JALONS_COLONIES = [2, 5, 10, 15]; // tailles de l'empire qui font date
/* situations d'ambiance : posées quand aucune décision n'est apparue depuis CALME_MAX cycles */
const CALME_MAX = 120,
  REFUGIES = { energie: 40, population: 0.8, relation: 3, refus: 4 },
  TEMPETE = { arret: 30, risque: 0.5, degats: 0.4 }, // cycles d'arrêt du site, risque et part des points de vie perdus
  GREVE = { credits: 50, retard: 15 },
  MERCENAIRES = { credits: 120, gardes: 2 },
  PERCEE_PART = 0.5, // part d'un niveau de recherche gagnée
  COMETE = { metal: 120, cristaux: 60, risque: 0.3, recherche: 40 },
  TRANSFUGE = { recherche: 0.3, relation: 10, livrer: 8 };
/* situations soumises au joueur : probabilité par cycle et délai de garde en cycles */
const PROBA_MARCHAND = 0.006,
  PROBA_AIDE = 0.02,
  PHASE_SABOTAGE = 3, // phase de la porte d'un rival à partir de laquelle le sabotage est proposé
  DELAI_CONVOI = 45,
  DELAI_MARCHAND = 240,
  DELAI_SABOTAGE = 60,
  DELAI_AIDE = 140;
const RES = ['metal', 'energie', 'cristaux', 'credits'];
const RL = { metal: 'Métal', energie: 'Énergie', cristaux: 'Cristaux', credits: 'Crédits' };
const RC = {
  metal: [200, 206, 222],
  energie: [255, 190, 70],
  cristaux: [110, 200, 255],
  credits: [120, 220, 150],
};
const SITES = {
  ast: { n: 'Astéroïdes', r: 'metal', min: 350, max: 900, regen: 0.9 },
  gaz: { n: 'Géante gazeuse', r: 'energie', min: 400, max: 1000, regen: 1.2 },
  cri: { n: 'Champ de cristaux', r: 'cristaux', min: 150, max: 450, regen: 0.45 },
  mar: { n: 'Marché libre' },
  epa: { n: 'Épave' },
  ano: { n: 'Anomalie' },
};
const UT = {
  exp: {
    n: 'Explorateur',
    np: 'Explorateurs',
    hp: 6,
    atk: 0,
    arm: 0,
    spd: 1.5,
    cost: { metal: 30, energie: 10 },
  },
  ass: { n: 'Assaut', np: 'Assaut', hp: 14, atk: 4, arm: 1, spd: 1, cost: { metal: 50, energie: 20 } },
  gar: { n: 'Garde', np: 'Gardes', hp: 18, atk: 2.5, arm: 2, spd: 1.05, cost: { metal: 40, energie: 15 } },
  bld: {
    n: 'Constructeur',
    np: 'Constructeurs',
    hp: 9,
    atk: 0,
    arm: 1,
    spd: 0.85,
    cost: { metal: 40, energie: 10 },
  },
  ext: {
    n: 'Extracteur',
    np: 'Extracteurs',
    hp: 8,
    atk: 0,
    arm: 0,
    spd: 1.15,
    cap: 50,
    cost: { metal: 30, energie: 5 },
  },
  pir: { n: 'Pillard', np: 'Pillards', hp: 10, atk: 3, arm: 1, spd: 1 },
};
const TYPES = ['exp', 'ass', 'gar', 'bld', 'ext'];
const EQ = { carto: 'Cartographe', diplo: 'Diplomate', sci: 'Scientifique' };
const BLD = {
  balise: { n: 'Balise de détection', c: { metal: 40, cristaux: 15 }, w: 6 },
  mine: { n: 'Station minière', c: { metal: 60, energie: 10 }, w: 8 },
  tourelle: { n: 'Tourelle', c: { metal: 45 }, w: 5 },
  chantier: { n: 'Chantier naval', c: { metal: 90, energie: 20 }, w: 12 },
  colonie: { n: 'Colonie', c: { metal: 80, energie: 20, credits: 30 }, w: 10 },
  entrepot: { n: 'Entrepôt', c: { metal: 110 }, w: 16 },
  habitat: { n: 'Habitat', c: { metal: 90, energie: 30 }, w: 18 },
  labo: { n: 'Laboratoire', c: { metal: 130, cristaux: 40 }, w: 22 },
};
const NIVEAUX_COLONIE = ['Avant-poste', 'Colonie', 'Métropole'];
const TECH = [
  { k: 'prop', n: 'Propulsion', d: '+10 % de vitesse par niveau' },
  { k: 'arme', n: 'Armement', d: '+15 % de dégâts' },
  { k: 'blin', n: 'Blindage', d: '+15 % de résistance' },
  { k: 'extr', n: 'Extraction', d: '+20 % de cadence et +10 de soute' },
  { k: 'capt', n: 'Capteurs', d: 'Balises et vigies voient plus loin' },
  { k: 'logi', n: 'Logistique', d: "+1 chantier actif et +4 d'effectif tous les 2 niveaux" },
];
const TN = Object.fromEntries(TECH.map(t => [t.k, t.n]));
const TMAX = 6;
const STARS = [
  { n: 'Naine jaune', c: [255, 226, 140] },
  { n: 'Naine rouge', c: [255, 120, 90] },
  { n: 'Géante bleue', c: [140, 180, 255] },
  { n: 'Étoile blanche', c: [240, 240, 255] },
  { n: 'Pulsar', c: [200, 130, 255] },
];
const PERSO = {
  joueur: 'Joueur',
  xeno: 'Xénophobe',
  marchand: 'Marchande',
  mystique: 'Mystique',
  pirate: 'Hors-la-loi',
};
const DEFQ = {
  joueur: { exp: 3, ass: 3, gar: 4, bld: 2, ext: 6 },
  xeno: { exp: 2, ass: 6, gar: 3, bld: 2, ext: 6 },
  marchand: { exp: 3, ass: 2, gar: 4, bld: 3, ext: 7 },
  mystique: { exp: 3, ass: 2, gar: 6, bld: 4, ext: 5 },
};
const defProf = () => ({
  exp: { retour: 3, hostile: 'eviter', portee: 8, eq: { carto: 50, diplo: 25, sci: 25 } },
  ext: { fill: 70, res: 'auto', dist: 5, menace: 'fuir', vente: false },
  ass: { cible: 'colonies', groupe: 4, repli: 40 },
  gar: { escorte: 50, escorter: 'ext', rayon: 1, repli: 35 },
  bld: { prio: 'equilibre', focus: 'auto', colonie: true },
});
const defDip = p =>
  p === 'xeno'
    ? { war: 'opportuniste', peace: 'perte', treaty: 'jamais', temper: 'audacieuse' }
    : p === 'marchand'
      ? { war: 'jamais', peace: 'toujours', treaty: 'toujours', temper: 'prudente' }
      : p === 'mystique'
        ? { war: 'jamais', peace: 'toujours', treaty: 'amis', temper: 'prudente' }
        : { war: 'jamais', peace: 'perte', treaty: 'amis', temper: 'prudente' };
const EMPDEF = [
  { n: "Ligue d'Orion", sh: 'ORION', col: [80, 190, 255], p: 'joueur' },
  { n: 'Hégémonie Vaar', sh: 'VAAR', col: [255, 90, 72], p: 'xeno' },
  { n: 'Guilde de Sel', sh: 'GUILDE', col: [255, 196, 60], p: 'marchand' },
  { n: 'Chœur Lumen', sh: 'LUMEN', col: [190, 120, 255], p: 'mystique' },
];
const SYL1 = [
    'Ka',
    'Ve',
    'Lyr',
    'Tho',
    'Ze',
    'Ari',
    'No',
    'Cae',
    'Ul',
    'Dra',
    'Mi',
    'Or',
    'Xe',
    'So',
    'Ta',
    'Be',
    'Qua',
    'Ny',
    'Ith',
    'Ro',
  ],
  SYL2 = [
    'ra',
    'nis',
    'dor',
    'lia',
    'tos',
    'phe',
    'gan',
    'rix',
    'mos',
    'thea',
    'lune',
    'dis',
    'ven',
    'kar',
    'sol',
    'mir',
  ],
  SUF = ['', ' Prime', ' II', ' IV', ' Majoris', '', ' Nova', '', ''];
/* aléa déterministe : l'état vit dans la partie, une graine rejoue donc la même histoire */
const rnd = () => {
    G.rng = ((G.rng | 0) + 0x6d2b79f5) | 0;
    let t = G.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
  pick = a => a[Math.floor(rnd() * a.length)],
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let G = null;

/* génération de la galaxie : systèmes, voies, capitales, empires */
function genSystems(R) {
  const used = new Set(),
    sys = [];
  const pickSyl = L => L[Math.floor(R() * L.length)];
  const name = () => {
    let n;
    do n = pickSyl(SYL1) + pickSyl(SYL2) + pickSyl(SUF);
    while (used.has(n));
    used.add(n);
    return n;
  };
  const mkSite = t => {
    const d = SITES[t];
    if (!d.r) return { t };
    const a = Math.round(d.min + R() * (d.max - d.min));
    return { t, amt: a, max: a };
  };
  const mkSites = star => {
    const sites = [];
    if (R() < 0.6) sites.push(mkSite('ast'));
    if (R() < 0.4) sites.push(mkSite('gaz'));
    if (R() < 0.25 || star === 4) sites.push(mkSite('cri'));
    if (R() < 0.1) sites.push(mkSite('mar'));
    if (R() < 0.12) sites.push(mkSite('epa'));
    if (R() < 0.14) sites.push(mkSite('ano'));
    if (!sites.length) sites.push(mkSite('ast'));
    return sites;
  };
  for (let tries = 0; sys.length < 38 && tries < 9000; tries++) {
    const x = 30 + R() * 840,
      y = 18 + R() * 184;
    if (!sys.every(s => (s.x - x) ** 2 + ((s.y - y) * 1.7) ** 2 > 58 * 58)) continue;
    const star = Math.floor(R() * STARS.length),
      sites = mkSites(star);
    sys.push({
      id: sys.length,
      x: Math.round(x),
      y: Math.round(y),
      n: name(),
      star,
      hab: Math.round(Math.pow(R(), 1.1) * 100) / 100,
      sites,
      owner: null,
      pop: 0,
      def: 0,
      integ: 100,
      bld: {},
      repaire: false,
    });
  }
  return sys;
}
/* arbre couvrant minimal, puis quelques voies de traverse */
function genLanes(sys, R, dist) {
  const n = sys.length,
    inTree = sys.map((s, i) => i === 0),
    lanes = [];
  for (let k = 1; k < n; k++) {
    let best = null;
    for (let i = 0; i < n; i++) {
      if (!inTree[i]) continue;
      for (let j = 0; j < n; j++) {
        if (inTree[j]) continue;
        const dd = dist(i, j);
        if (!best || dd < best[2]) best = [i, j, dd];
      }
    }
    inTree[best[1]] = true;
    lanes.push([best[0], best[1]]);
  }
  const has = (i, j) => lanes.some(l => (l[0] === i && l[1] === j) || (l[0] === j && l[1] === i));
  for (let i = 0; i < n; i++) {
    const c = [...Array(n).keys()]
      .filter(j => j !== i && !has(i, j))
      .sort((a, b) => dist(i, a) - dist(i, b))[0];
    if (c !== undefined && dist(i, c) < 150 && R() < 0.6) lanes.push([i, c]);
  }
  return lanes;
}
/* capitales : la plus à gauche pour la Ligue, puis les plus éloignées les unes des autres */
function pickCapitals(sys, dist) {
  const caps = [sys.reduce((a, s) => (s.x < a.x ? s : a)).id];
  while (caps.length < 4) {
    let best = -1,
      bd = -1;
    for (const s of sys) {
      if (caps.includes(s.id)) continue;
      const md = Math.min(...caps.map(c => dist(c, s.id)));
      if (md > bd) {
        bd = md;
        best = s.id;
      }
    }
    caps.push(best);
  }
  return caps;
}
const START_FLEET = [
  ['exp', 2],
  ['ext', 2],
  ['gar', 1],
  ['bld', 1],
  ['ass', 1],
];
function settleEmpire(def, i, capId) {
  const e = mkEmp(i, def),
    s = G.sys[capId];
  e.cap = capId;
  G.emp.push(e);
  Object.assign(s, { owner: i, pop: 3, def: 4, hab: 0.85, bld: { chantier: 1 } });
  s.sites = s.sites.filter(x => SITES[x.t].r);
  if (!s.sites.some(x => x.t === 'ast')) s.sites.push({ t: 'ast', amt: 700, max: 700 });
  if (!s.sites.some(x => x.t === 'gaz')) s.sites.push({ t: 'gaz', amt: 700, max: 700 });
  for (const a of G.adj[s.id]) {
    const t = G.sys[a];
    if (!t.sites.some(x => SITES[x.t].r)) t.sites.push({ t: 'ast', amt: 500, max: 500 });
  }
  observe(e, s.id, true);
  for (const a of G.adj[s.id]) observe(e, a, true);
  for (const [t, k] of START_FLEET) for (let j = 0; j < k; j++) spawn(e, t, s.id);
  if (i) for (let j = 0; j < Math.floor(ASSAUTS_RIVAUX_PAR_NIVEAU * pressure()); j++) spawn(e, 'ass', s.id);
}
function startRelation(a, b) {
  const any = p => a.p === p || b.p === p;
  return any('pirate') ? -100 : any('xeno') ? -20 : any('marchand') ? 10 : 0;
}
function initRelations() {
  for (const a of G.emp)
    for (const b of G.emp) {
      if (a === b) continue;
      a.status[b.id] = a.p === 'pirate' || b.p === 'pirate' ? 'guerre' : 'paix';
      a.rel[b.id] = startRelation(a, b);
    }
}
function applyLegacy() {
  if (!G.leg) return;
  const p = G.emp[0],
    wins = Math.min(HERITAGE_MAX, G.leg);
  for (const res in HERITAGE) p.res[res] += HERITAGE[res] * wins;
}
function newGame(seed, lvl, leg) {
  const R = mulberry(seed),
    sys = genSystems(R);
  const dist = (a, b) => Math.hypot(sys[a].x - sys[b].x, (sys[a].y - sys[b].y) * 1.3);
  const lanes = genLanes(sys, R, dist),
    adj = sys.map(() => []);
  for (const [a, b] of lanes) {
    adj[a].push(b);
    adj[b].push(a);
  }
  G = {
    v: 3,
    seed,
    rng: seed | 0,
    lvl: lvl || 0,
    leg: leg || 0,
    tick: 0,
    sys,
    lanes,
    adj,
    emp: [],
    units: [],
    dec: [],
    log: [],
    nid: 1,
    winner: null,
    hist: [],
    battle: {},
    sel: null,
    stat: newHistory(),
    jalons: [],
  };
  const caps = pickCapitals(sys, dist);
  EMPDEF.forEach((def, i) => settleEmpire(def, i, caps[i]));
  const pir = mkEmp(4, { n: 'Pirates du Vide', sh: 'PIRATES', col: [200, 70, 110], p: 'pirate' });
  pir.cap = -1;
  G.emp.push(pir);
  initRelations();
  for (let k = 0; k < REPAIRES_DEPART + Math.floor(pressure() / 3); k++) newLair();
  applyLegacy();
  log('int', "La Ligue d'Orion prend le commandement depuis " + sys[caps[0]].n + '.', [0]);
  return G;
}
function mkEmp(i, def) {
  const e = {
    id: i,
    n: def.n,
    sh: def.sh,
    col: def.col,
    p: def.p,
    res: { metal: 150, energie: 80, cristaux: 20, credits: 60 },
    inc: { metal: 0, energie: 0, cristaux: 0, credits: 0 },
    tech: {},
    rp: {},
    focus: 'auto',
    quotas: { ...(DEFQ[def.p] || {}) },
    prof: defProf(),
    dip: defDip(def.p),
    rel: {},
    status: {},
    wt: {},
    cap: 0,
    alive: true,
    intel: {},
    rep: [],
    tcd: {},
    build: [],
    stats: {
      deliv: { metal: 0, energie: 0, cristaux: 0, credits: 0 },
      lost: 0,
      lostU: 0,
      kills: 0,
      lairs: 0,
    },
    contact: {},
    up: { exp: 0, ass: 0, gar: 0, bld: 0, ext: 0 },
    upPrio: 'ext',
    surplus: 'equilibre',
    gate: { ph: 0, pts: { metal: 0, energie: 0, cristaux: 0, credits: 0 } },
    obj: 0,
    cd: {},
  };
  TECH.forEach(t => {
    e.tech[t.k] = 0;
    e.rp[t.k] = 0;
  });
  if (def.p === 'xeno') e.prof.ass.groupe = 3;
  if (def.p === 'mystique') {
    e.prof.gar.escorte = 30;
    e.prof.bld.focus = 'tourelle';
    e.surplus = 'porte';
  }
  if (def.p === 'xeno') e.upPrio = 'ass';
  if (def.p === 'marchand') e.upPrio = 'ext';
  return e;
}
function newLair() {
  const caps = G.emp.filter(e => e.p !== 'pirate' && e.alive).map(e => e.cap);
  let best = null,
    bd = -1;
  for (const s of G.sys) {
    if (s.owner !== null || s.repaire) continue;
    const md = Math.min(...caps.map(c => hops(c, s.id))) + rnd() * 1.5;
    if (md > bd) {
      bd = md;
      best = s;
    }
  }
  if (best) {
    best.repaire = true;
    best.lairHp = REPAIRE_PV;
  }
}
const upk = (e, t) => (e.up && e.up[t]) || 0;
/* niveau de campagne retenu pour durcir la partie */
const pressure = () => Math.min(NIVEAU_PRESSION_MAX, G.lvl || 0);
const raidTribute = () => RAID_TRIBUT + 15 * pressure();
const ultimatumTribute = () => ULTIMATUM_TRIBUT + 20 * pressure();
function sx(e) {
  const d = {
    trips: 0,
    best: 0,
    bld: {},
    bldT: {},
    rep: 0,
    un: {},
    kill: {},
    loss: {},
    cause: { pir: 0, emp: 0, def: 0 },
    dmgO: 0,
    dmgI: 0,
    eng: {},
    won: 0,
    lostB: 0,
    draw: 0,
    hist: [],
    capt: 0,
    captL: 0,
    reports: 0,
    disc: 0,
    dec: {},
    decAuto: 0,
    sab: 0,
    sacked: 0,
    vets: 0,
    vetsLost: 0,
  };
  if (!e.sx) e.sx = d;
  else for (const k in d) if (e.sx[k] == null) e.sx[k] = d[k];
  return e.sx;
}
const gateNeed = (e, r) =>
  GATE[Math.min(e.gate.ph, GATE.length - 1)][r] *
  (e.id ? Math.max(PORTE_RIVAUX_MIN, PORTE_RIVAUX_DEPART - PORTE_RIVAUX_PAR_NIVEAU * (G.lvl || 0)) : 1);
const keepOf = e =>
  e.keep != null ? e.keep : e.surplus === 'porte' ? RESERVE_MODE_PORTE : RESERVE_PAR_DEFAUT;
function spawn(e, t, loc) {
  const d = UT[t],
    hm = d.hp * (1 + BONUS_TECH_COMBAT * (e.tech.blin || 0)) * (1 + BONUS_AMELIORATION * upk(e, t)),
    u = {
      id: G.nid++,
      emp: e.id,
      t,
      loc,
      path: [],
      prog: 0,
      hp: hm,
      max: hm,
      cargo: 0,
      cr: null,
      state: 'idle',
      m: null,
      pend: [],
      found: 0,
      age: 0,
    };
  if (t === 'exp') {
    const q = e.prof.exp.eq,
      r = rnd() * (q.carto + q.diplo + q.sci || 1);
    u.eq = r < q.carto ? 'carto' : r < q.carto + q.diplo ? 'diplo' : 'sci';
  }
  G.units.push(u);
  return u;
}
function log(k, m, e) {
  G.log.unshift({ t: G.tick, k, m, e: e || [] });
  G.logN = (G.logN || 0) + 1; // nombre de lignes écrites depuis le début : la barre s'en sert pour repérer les nouvelles
  if (G.log.length > limit('log')) G.log.pop();
  milestone(k, m, e || []);
}
/* ---------- jalons : faits marquants gardés pour la frise de la partie ----------
   Reconnus au moment où le journal les reçoit : [motif, condition (message, empires concernés, capture), libellé court] */
const involvesPlayer = (m, e) => e.includes(0);
const shOf = m => (G.emp.find(o => o.id !== 0 && m.includes(o.n)) || { sh: '' }).sh;
const JALONS = [
  [/prend le commandement/, () => true, () => 'DEPART'],
  [
    /^Ligue d'Orion fonde une colonie/,
    () => JALONS_COLONIES.includes(own(G.emp[0]).length),
    () => own(G.emp[0]).length + ' SYSTEMES',
  ],
  [/^Premier contact/, () => true, m => 'CONTACT ' + shOf(m)],
  [/déclare la guerre/, involvesPlayer, m => 'GUERRE ' + shOf(m)],
  [/^Paix signée/, involvesPlayer, m => 'PAIX ' + shOf(m)],
  [/^Traité signé/, involvesPlayer, m => 'TRAITE ' + shOf(m)],
  [/^Ligue d'Orion s'empare/, () => true, () => 'CONQUETE'],
  [/s'empare de .*\(Ligue d'Orion\)/, () => true, () => 'COLONIE PERDUE'],
  [/mise à sac/, involvesPlayer, () => 'MISE A SAC'],
  [/^Une armada du Vide surgit/, () => true, () => 'ARMADA'],
  [
    /^L'armada du Vide (est détruite|se disperse)/,
    () => true,
    m => (/détruite/.test(m) ? 'ARMADA DETRUITE' : 'ARMADA PARTIE'),
  ],
  [/devient vétéran/, () => sx(G.emp[0]).vets === 1, () => 'PREMIER VETERAN'],
  [/ vétéran .* détruit/, () => true, () => 'VETERAN PERDU'],
  [/est anéanti/, () => true, m => 'CHUTE ' + shOf(m)],
  [/^Porte stellaire : phase/, () => true, m => 'PORTE PHASE ' + m.match(/phase (\d)/)[1]],
  [/^Porte stellaire de .* : phase [45]/, () => true, m => 'PORTE ' + shOf(m)],
  [/domine la galaxie/, () => true, m => 'DOMINATION ' + (shOf(m) || 'LIGUE')],
  [/détruit le repaire/, (m, e) => e.includes(0) && G.emp[0].stats.lairs === 1, () => 'REPAIRE DETRUIT'],
  [
    /devient métropole/,
    () => own(G.emp[0]).filter(s => colonyLevel(s) === NIVEAU_COLONIE_MAX).length === 1,
    () => 'METROPOLE',
  ],
  [/^Percée : .* niveau 6/, () => true, () => 'NIVEAU 6'],
  [/^Victoire par|^Défaite :/, () => true, m => (/^Défaite/.test(m) ? 'DEFAITE' : 'FIN')],
];
function milestone(k, m, e) {
  const rule = JALONS.find(([motif, when]) => motif.test(m) && when(m, e));
  if (!rule) return;
  G.jalons = G.jalons || [];
  G.jalons.push({ t: G.tick, c: k, s: rule[2](m), m });
  if (G.jalons.length > limit('jalons')) G.jalons.splice(1, 1); // le départ reste, le plus ancien des autres part
}
const own = e => G.sys.filter(s => s.owner === e.id);
const units = (e, t) => G.units.filter(u => !u.dead && u.emp === e.id && (!t || u.t === t));
const alive = () => G.emp.filter(e => e.alive);
const majors = () => G.emp.filter(e => e.alive && e.p !== 'pirate');
function bfs(from, to) {
  if (from === to) return [];
  const prev = new Array(G.sys.length).fill(-1);
  prev[from] = from;
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c === to) break;
    for (const n of G.adj[c])
      if (prev[n] < 0) {
        prev[n] = c;
        q.push(n);
      }
  }
  if (prev[to] < 0) return null;
  const p = [];
  let c = to;
  while (c !== from) {
    p.unshift(c);
    c = prev[c];
  }
  return p;
}
function distFrom(srcs) {
  const d = new Array(G.sys.length).fill(99),
    q = [];
  for (const s of srcs) {
    d[s] = 0;
    q.push(s);
  }
  while (q.length) {
    const c = q.shift();
    for (const n of G.adj[c])
      if (d[n] > d[c] + 1) {
        d[n] = d[c] + 1;
        q.push(n);
      }
  }
  return d;
}
const hops = (a, b) => {
  const p = bfs(a, b);
  return p ? p.length : 99;
};
const C_ = {};
function cache(k, f) {
  if (C_[k] && C_[k].t === G.tick) return C_[k].v;
  const v = f();
  C_[k] = { t: G.tick, v };
  return v;
}
const terrD = e => cache('td' + e.id, () => distFrom(own(e).map(s => s.id)));
const hostile = (a, b) => a !== b && G.emp[a] && G.emp[a].status[b] === 'guerre';
const ally = (a, b) => a !== b && G.emp[a].status[b] === 'traite';
/* réseau de renseignement : colonies + balises (rayon selon capteurs) */
function network(e) {
  return cache('net' + e.id, () => {
    const ow = [],
      bl = [];
    for (const s of G.sys) {
      if (s.owner === e.id) ow.push(s.id);
      if (s.bld.balise === e.id + 1) bl.push(s.id);
    }
    const d1 = distFrom(ow),
      d2 = distFrom(bl),
      r = 1 + Math.floor(e.tech.capt / 2),
      net = new Set();
    for (let i = 0; i < d1.length; i++) if (d1[i] <= 1 || d2[i] <= r) net.add(i);
    return net;
  });
}
function snap(s) {
  const u = {};
  for (const x of G.units) if (!x.dead && x.loc === s.id) u[x.emp] = (u[x.emp] || 0) + 1;
  return {
    owner: s.owner,
    u,
    sites: s.sites.map(x => ({ t: x.t, amt: x.amt })),
    def: Math.round(s.def),
    rep: s.repaire,
    bal: s.bld.balise || 0,
    lvl: colonyLevel(s),
  };
}
function observe(e, id, live) {
  const s = G.sys[id],
    o = { ...snap(s), seen: G.tick };
  e.intel[id] = o;
  if (s.owner !== null && s.owner !== e.id && !e.contact[s.owner]) {
    e.contact[s.owner] = 1;
    if (e.id === 0 && G.emp[s.owner].p !== 'pirate')
      log('dip', 'Premier contact avec ' + G.emp[s.owner].n + '.', [0, s.owner]);
  }
  return o;
}
const known = (e, id) => !!e.intel[id];
const age = (e, id) => (e.intel[id] ? G.tick - e.intel[id].seen : 999);
function threatRecent(e, id, lim = 25) {
  return age(e, id) <= lim ? threatAt(e, id) : 0;
}
function threatAt(e, id) {
  const I = e.intel[id];
  if (!I) return 0;
  let t = 0;
  for (const k in I.u) if (hostile(e.id, +k)) t += I.u[k];
  if (I.rep) t += 3;
  if (I.owner !== null && hostile(e.id, I.owner)) t += 1 + I.def / 3;
  return t;
}
const relOf = (e, id) => {
  const I = e.intel[id];
  if (!I) return 'inconnu';
  if (I.owner === e.id) return 'propre';
  if (threatAt(e, id) > 0) return 'hostile';
  if (I.owner !== null && ally(e.id, I.owner)) return 'amical';
  return 'neutre';
};
const maxUnits = e =>
  EFFECTIF_BASE +
  EFFECTIF_PAR_COLONIE * own(e).length +
  EFFECTIF_PAR_PALIER_LOGI * Math.floor(e.tech.logi / 2) +
  (e.id ? Math.min(EFFECTIF_BONUS_RIVAUX_MAX, G.lvl || 0) : 0);
/* rang du prochain exemplaire d'un bâtiment dans une colonie : 1 pour le premier. Le coût et la durée du
   chantier d'une infrastructure sont multipliés par ce rang ; les autres bâtiments gardent leur prix */
const INFRA_KEYS = { entrepot: 'ent', habitat: 'hab', labo: 'labo' };
const buildRank = (building, s) => (INFRA_KEYS[building] ? (s.bld[INFRA_KEYS[building]] || 0) + 1 : 1);
/* une colonie coûte plus cher à mesure que l'empire s'étend, au-delà des premières */
const colonyFactor = e => 1 + COLONIE_SURCOUT * Math.max(0, own(e).length - COLONIES_SANS_SURCOUT);
function buildCost(building, s, e) {
  const factor = building === 'colonie' && e ? colonyFactor(e) : buildRank(building, s),
    cost = {};
  for (const res in BLD[building].c) cost[res] = Math.round(BLD[building].c[res] * factor);
  return cost;
}
/* infrastructures d'une colonie et niveau qui en découle (1 à 3) */
const infraCount = s => (s.bld.ent || 0) + (s.bld.hab || 0) + (s.bld.labo || 0);
const colonyLevel = s => Math.min(NIVEAU_COLONIE_MAX, 1 + Math.floor(infraCount(s) / INFRA_PAR_NIVEAU));
const popCap = s => 1 + s.hab * POPULATION_PAR_HABITABILITE + POPULATION_PAR_HABITAT * (s.bld.hab || 0);
function stockCap(e, k) {
  const colonies = own(e),
    depots = colonies.reduce((sum, s) => sum + (s.bld.ent || 0), 0);
  return k === 'credits'
    ? STOCK_CREDITS_BASE + STOCK_CREDITS_PAR_COLONIE * colonies.length + STOCK_CREDITS_PAR_ENTREPOT * depots
    : STOCK_BASE + STOCK_PAR_COLONIE * colonies.length + STOCK_PAR_ENTREPOT * depots;
}
const combatPow = e =>
  units(e).reduce((a, u) => a + ((UT[u.t].atk + UT[u.t].arm) * u.hp) / 10, 0) *
    (1 + BONUS_TECH_COMBAT * e.tech.arme) +
  own(e).reduce((a, s) => a + s.def, 0);
const score = e =>
  Math.round(
    own(e).length * 10 +
      own(e).reduce((a, s) => a + s.pop, 0) * 2 +
      TECH.reduce((a, t) => a + e.tech[t.k], 0) * 5 +
      combatPow(e) * 0.3,
  );
/* comptabilité des flux par origine : tenue pour la Ligue seule, c'est son tableau de bord qui la lit */
function flow(e, r, src, a) {
  if (e.id !== 0) return;
  if (!e.fa) e.fa = {};
  const f = (e.fa[r] = e.fa[r] || {});
  f[src] = (f[src] || 0) + a;
}
function gain(e, r, src, a) {
  e.res[r] = (e.res[r] || 0) + a;
  flow(e, r, src, a);
}
function pay(e, c, tag = 'unites') {
  for (const k in c) if ((e.res[k] || 0) < c[k]) return 'manque de ' + RL[k].toLowerCase();
  for (const k in c) {
    e.res[k] -= c[k];
    flow(e, k, tag, -c[k]);
  }
  return null;
}
function rep(e, cat, ok, m) {
  if (e.id !== 0) return;
  const d = e.rep.find((x, j) => j < 8 && x.cat === cat && x.m === m && x.ok === ok);
  if (d) {
    d.t = G.tick;
    d.n = (d.n || 1) + 1;
    return;
  }
  e.rep.unshift({ t: G.tick, cat, ok, m });
  if (e.rep.length > limit('rep')) e.rep.length = limit('rep');
}
function sendTo(u, to) {
  if (u.loc === to) {
    u.path = [];
    return true;
  }
  const p = bfs(u.loc, to);
  if (!p) return false;
  u.path = p;
  u.prog = 0;
  return true;
}
function nearest(from, ids) {
  let b = null,
    bh = 99;
  for (const i of ids) {
    const h = hops(from, i);
    if (h < bh) {
      bh = h;
      b = i;
    }
  }
  return b;
}
const depots = e => own(e).map(s => s.id);

/* production */
function finishBuilds(e) {
  e.build = e.build.filter(order => {
    order.w--;
    if (order.w > 0) return true;
    const sys = G.sys[order.loc];
    if (sys && sys.owner === e.id) {
      spawn(e, order.t, order.loc);
      const stat = sx(e);
      stat.un[order.t] = (stat.un[order.t] || 0) + 1;
    }
    return false;
  });
}
const quotaTotal = e => TYPES.reduce((sum, type) => sum + (e.quotas[type] || 0), 0);
/* croissance automatique de la Ligue : toutes les cibles atteintes sous le plafond, le type le plus en retrait monte */
function growQuotas(e, count) {
  if (e.id !== 0 || e.autoQ === false) return;
  const total = quotaTotal(e);
  if (count < total || total >= maxUnits(e)) return;
  let chosen = null,
    lowest = 1e9;
  for (const type of TYPES) {
    if (!e.quotas[type]) continue;
    const weighted = e.quotas[type] / POIDS_CROISSANCE[type];
    if (weighted < lowest) {
      lowest = weighted;
      chosen = type;
    }
  }
  if (!chosen) return;
  e.quotas[chosen]++;
  log(
    'col',
    'Effectif cible relevé : ' +
      UT[chosen].np.toLowerCase() +
      ' ' +
      e.quotas[chosen] +
      ' (croissance automatique).',
    [0],
  );
}
/* type le plus en retard sur sa cible, chantiers en cours compris */
function nextUnitType(e) {
  let chosen = null,
    lowest = 1e9;
  for (const type of TYPES) {
    const quota = e.quotas[type] || 0;
    if (!quota) continue;
    const count = units(e, type).length + e.build.filter(order => order.t === type).length;
    if (count >= quota) continue;
    const ratio = count / quota;
    if (ratio < lowest) {
      lowest = ratio;
      chosen = type;
    }
  }
  return chosen;
}
const yardSlots = (e, yards) =>
  Math.min(
    yards.length,
    1 + Math.floor(e.tech.logi / 2) + (own(e).length > COLONIES_POUR_CHANTIER_BONUS ? 1 : 0),
  );
function production(e) {
  if (e.p === 'pirate') return;
  const yards = own(e).filter(s => s.bld.chantier),
    slots = yardSlots(e, yards);
  finishBuilds(e);
  if (e.build.length >= slots) return;
  const count = units(e).length + e.build.length;
  growQuotas(e, count);
  if (count >= maxUnits(e)) {
    if (quotaTotal(e) > maxUnits(e)) rep(e, 'prod', false, 'effectif maximum atteint (' + maxUnits(e) + ')');
    return;
  }
  const type = nextUnitType(e);
  if (!type) return;
  const lack = pay(e, UT[type].cost);
  if (lack) {
    rep(e, 'prod', false, UT[type].n + ' en attente : ' + lack);
    return;
  }
  const yard = yards[e.build.length % yards.length];
  e.build.push({ t: type, loc: yard.id, w: Math.round(UT[type].cost.metal / METAL_PAR_CYCLE_DE_CHANTIER) });
  rep(e, 'prod', true, UT[type].n + ' mis en chantier à ' + yard.n);
}

/* comportements */
function goHome(u, e, why) {
  const tgt = nearest(u.loc, u.t === 'exp' ? [...network(e)] : depots(e));
  if (tgt == null) return;
  sendTo(u, tgt);
  u.state = 'retour';
  u.m = { k: 'retour', why };
}
/* verse les observations embarquées dans le renseignement de l'empire ; renvoie le nombre de systèmes mis à jour */
function mergeReports(u, e) {
  let updated = 0;
  for (const obs of u.pend) {
    const current = e.intel[obs.id];
    if (!current || current.seen < obs.seen) {
      e.intel[obs.id] = obs;
      updated++;
    }
  }
  return updated;
}
function logReport(u, updated, discoveries) {
  log(
    'int',
    "Rapport d'un explorateur " +
      EQ[u.eq].toLowerCase() +
      ' : ' +
      updated +
      ' système' +
      (updated > 1 ? 's' : '') +
      ' mis à jour' +
      (discoveries ? ', dont ' + discoveries + ' découverte' + (discoveries > 1 ? 's' : '') : '') +
      '.',
    [0],
  );
}
const isRichSite = site => SITES[site.t].r && site.amt >= GISEMENT_RICHE;
function richSiteDecision(u, e) {
  if ((e.cd.gis || 0) > G.tick) return;
  const rich = u.pend.find(obs => obs.disc && obs.sites.some(isRichSite));
  if (!rich) return;
  const site = rich.sites.find(isRichSite);
  addDec('gisement', { s: rich.id, r: SITES[site.t].r, amt: site.amt });
  e.cd.gis = G.tick + DELAI_GISEMENT;
}
function upload(u, e) {
  if (!u.pend.length) return;
  const updated = mergeReports(u, e),
    discoveries = u.pend.filter(obs => obs.disc).length,
    player = e.id === 0;
  if (updated) {
    const stat = sx(e);
    stat.reports++;
    stat.disc += discoveries;
  }
  if (player && (discoveries || updated > 2)) logReport(u, updated, discoveries);
  if (player) richSiteDecision(u, e);
  for (const obs of u.pend) {
    if (obs.epa && player) addDec('epave', { s: obs.id });
    if (obs.ano && player) addDec('anomalie', { s: obs.id });
    if (obs.epa && !player) gain(e, 'credits', 'evenements', EPAVE_GAIN_RIVAL);
  }
  u.pend = [];
  u.found = 0;
}
/* épave à fouiller, anomalie à étudier (scientifique seulement) : notées une seule fois par système */
function markFinds(u, s, obs) {
  if (u.eq === 'sci' && s.sites.some(x => x.t === 'ano') && !s.studied) {
    s.studied = true;
    obs.ano = 1;
  }
  if (s.sites.some(x => x.t === 'epa') && !s.looted) {
    s.looted = true;
    obs.epa = 1;
  }
}
const foreignOwner = (e, s) => s.owner !== null && s.owner !== e.id && G.emp[s.owner].p !== 'pirate';
/* premier passage d'un diplomate chez un empire : la relation monte */
function diplomatContact(e, s) {
  if (!foreignOwner(e, s) || (e.dcont || {})[s.owner]) return;
  e.dcont = e.dcont || {};
  e.dcont[s.owner] = 1;
  const other = G.emp[s.owner];
  other.rel[e.id] = e.rel[other.id] = clamp(e.rel[other.id] + BONUS_DIPLOMATE, -100, 100);
  if (e.id === 0)
    log(
      'dip',
      'Un diplomate établit des relations cordiales avec ' +
        other.n +
        ' (relation +' +
        BONUS_DIPLOMATE +
        ').',
      [0, other.id],
    );
}
/* le cartographe relève aussi les systèmes voisins encore inconnus */
function cartographerScan(u, e, inNet) {
  for (const a of G.adj[u.loc]) {
    if (known(e, a) || u.pend.some(x => x.id === a)) continue;
    const obs = { ...snap(G.sys[a]), seen: G.tick, id: a, disc: true };
    if (inNet) e.intel[a] = obs;
    else {
      u.pend.push(obs);
      u.found++;
    }
  }
}
const armedEnemyHere = (u, e) =>
  G.units.some(x => !x.dead && x.loc === u.loc && UT[x.t].atk > 0 && hostile(e.id, x.emp));
function exploreAt(u, e) {
  const s = G.sys[u.loc],
    inNet = network(e).has(u.loc),
    was = known(e, u.loc);
  const obs = { ...snap(s), seen: G.tick, id: s.id, disc: !was };
  markFinds(u, s, obs);
  if (u.eq === 'diplo') diplomatContact(e, s);
  if (inNet) {
    e.intel[s.id] = { ...obs };
    upload(u, e);
  } else {
    u.pend = u.pend.filter(x => x.id !== s.id);
    u.pend.push(obs);
    if (!was) u.found++;
  }
  if (e.prof.exp.hostile !== 'engager' && armedEnemyHere(u, e))
    u.found = Math.max(u.found, e.prof.exp.retour);
  if (u.eq === 'carto') cartographerScan(u, e, inNet);
}
/* explorateur : trois recherches de cible successives, de la plus utile à la moins utile */
function bestSystem(scoreOf) {
  let best = null,
    bs = -1e9;
  for (const s of G.sys) {
    const sc = scoreOf(s);
    if (sc != null && sc > bs) {
      bs = sc;
      best = s.id;
    }
  }
  return best;
}
const expBusy = (u, s) => s.id === u.loc || u.pend.some(x => x.id === s.id);
function expTargetInRange(u, e) {
  const P = e.prof.exp,
    td = terrD(e);
  return bestSystem(s => {
    if (td[s.id] > P.portee || expBusy(u, s)) return null;
    const k = known(e, s.id),
      a = k ? age(e, s.id) : 999;
    if (k && a < 60) return null;
    if (P.hostile !== 'engager' && k && threatRecent(e, s.id, 30) > 0) return null;
    const h = hops(u.loc, s.id);
    return h > 12 ? null : (k ? a / 60 : 3) - h * 0.8 + rnd() * 0.5;
  });
}
function expTargetFar(u, e) {
  if (e.prof.exp.hostile === 'fuir') return null;
  const best = bestSystem(s => {
    if (known(e, s.id) || expBusy(u, s)) return null;
    const h = hops(u.loc, s.id);
    return h > 20 ? null : -h + rnd();
  });
  if (best != null && e.id === 0 && (e.cd.loin || 0) <= G.tick) {
    e.cd.loin = G.tick + 150;
    log('int', 'Plus rien à découvrir à portée : les explorateurs partent en exploration lointaine.', [0]);
  }
  return best;
}
function expTargetRefresh(u, e) {
  const P = e.prof.exp,
    net = network(e);
  return bestSystem(s => {
    if (net.has(s.id) || !known(e, s.id) || expBusy(u, s)) return null;
    const a = age(e, s.id);
    if (a < 20) return null;
    if (P.hostile !== 'engager' && threatRecent(e, s.id, 30) > 0) return null;
    const h = hops(u.loc, s.id);
    return h > 12 ? null : a / 20 - h * 0.8 + rnd() * 0.5;
  });
}
function aiExp(u, e) {
  if (u.m && u.m.k === 'retour') {
    if (!network(e).has(u.loc)) {
      if (!u.path.length) goHome(u, e, 'rapport');
      return;
    }
    upload(u, e);
    u.m = null;
    u.state = 'idle';
  }
  if (u.m && u.m.k === 'explore' && u.path.length) return;
  if (u.found >= e.prof.exp.retour) {
    goHome(u, e, 'rapport');
    return;
  }
  let best = expTargetInRange(u, e);
  if (best == null) best = expTargetFar(u, e);
  if (best == null) best = expTargetRefresh(u, e);
  if (best == null) {
    if (u.pend.length) goHome(u, e, 'rapport');
    else {
      u.state = 'idle';
      u.m = null;
    }
    return;
  }
  sendTo(u, best);
  u.state = 'mission';
  u.m = { k: 'explore', to: best };
}
function siteScore(e, P, id, s, res, from) {
  const I = e.intel[id];
  if (!I) return null;
  const sit = I.sites.find(x => SITES[x.t].r === res);
  if (!sit || sit.amt < 15) return null;
  if (e.storm && e.storm.id === id && e.storm.until > G.tick) return null; // tempête ionique : site évacué
  const th = threatRecent(e, id);
  if (P.menace === 'fuir' && th >= 3) return null;
  const fs = e.focusSite && e.focusSite.id === id && e.focusSite.until > G.tick ? 2.5 : 0;
  return sit.amt / 80 - hops(from, id) * 1.2 - th * (P.menace === 'fuir' ? 2 : 0.5) + fs;
}
const RWT = { metal: 1, energie: 0.75, cristaux: 0.55 };
function wantRes(e) {
  return ['metal', 'energie', 'cristaux'].sort(
    (a, b) => e.res[a] / stockCap(e, a) / RWT[a] - e.res[b] / stockCap(e, b) / RWT[b],
  );
}
/* arrivée d'un convoi : vente au marché ou livraison au dépôt */
function extUnload(u, e) {
  const s = G.sys[u.loc];
  if (u.m.k === 'vente' && s.sites.some(x => x.t === 'mar')) {
    const price = Math.round(u.cargo * PRIX_MARCHE);
    gain(e, 'credits', 'marche', price);
    e.stats.deliv.credits += price;
    u.cargo = 0;
  } else if (s.owner === e.id) {
    gain(e, u.cr, 'extraction', u.cargo);
    e.stats.deliv[u.cr] += u.cargo;
    const stat = sx(e);
    stat.trips++;
    if (u.cargo > stat.best) stat.best = u.cargo;
    if (e.id === 0) {
      /* taux de remplissage des derniers convois, pour le tableau de bord de la Ligue */
      (e.stats.fills = e.stats.fills || []).push(Math.round((u.cargo / extCap(e)) * 100) / 100);
      if (e.stats.fills.length > 40) e.stats.fills.shift();
    }
    u.cargo = 0;
  }
  u.m = null;
  u.state = 'idle';
}
/* part vendre au marché libre s'il est connu, sûr et plus proche que le dépôt */
function extSellAtMarket(u, e) {
  const markets = G.sys
      .filter(s => known(e, s.id) && e.intel[s.id].sites.some(x => x.t === 'mar') && threatAt(e, s.id) === 0)
      .map(s => s.id),
    market = nearest(u.loc, markets),
    depot = nearest(u.loc, depots(e));
  if (market == null || hops(u.loc, market) >= hops(u.loc, depot)) return false;
  sendTo(u, market);
  u.m = { k: 'vente' };
  u.state = 'retour';
  return true;
}
const extRate = (e, site) =>
  EXTRACTION_CADENCE *
  (1 + EXTRACTION_PAR_NIVEAU * e.tech.extr) *
  (site ? EXTRACTION_PART_FIXE + (EXTRACTION_PART_RESERVE * site.amt) / site.max : 1);
/* un cycle sur le gisement : fuite, extraction, puis départ quand la soute est assez pleine */
function extMine(u, e, P) {
  const here = G.sys[u.loc],
    cap = extCap(e);
  if (P.menace === 'fuir' && enemiesHere(u)) {
    goHome(u, e, 'menace');
    if (e.id === 0) rep(e, 'ext', false, 'convoi rappelé, menace à ' + here.n);
    return;
  }
  const site = here.sites.find(x => SITES[x.t].r === u.cr);
  const rate = extRate(e, site);
  if (site && site.amt > 0) {
    const taken = Math.min(rate, site.amt, cap - u.cargo);
    site.amt -= taken;
    u.cargo += taken;
  }
  if (u.cargo < (cap * P.fill) / 100 && site && site.amt >= 1) return;
  if (P.vente && u.cr !== 'credits' && extSellAtMarket(u, e)) return;
  goHome(u, e, 'plein');
}
/* meilleur gisement connu d'une ressource, dans le rayon fixé par la doctrine */
function bestSite(u, e, P, res) {
  const td = terrD(e);
  let best = null,
    bestScore = -1e9;
  for (const id in e.intel) {
    if (td[id] > P.dist) continue;
    const sc = siteScore(e, P, +id, null, res, u.loc);
    if (sc != null && sc > bestScore) {
      bestScore = sc;
      best = +id;
    }
  }
  return best;
}
function extAssign(u, e, P) {
  const order = P.res === 'auto' ? wantRes(e) : [P.res];
  let target = null,
    res = order[0];
  for (const r of order) {
    target = bestSite(u, e, P, r);
    if (target != null) {
      res = r;
      break;
    }
  }
  if (target == null) {
    if (e.id === 0)
      rep(
        e,
        'ext',
        false,
        'aucun gisement ' +
          (P.res === 'auto' ? '' : 'de ' + RL[res].toLowerCase() + ' ') +
          'sûr à ' +
          P.dist +
          ' sauts',
      );
    return;
  }
  u.cr = res;
  sendTo(u, target);
  u.m = { k: 'mine', to: target };
  u.state = 'mission';
}
function aiExt(u, e) {
  const P = e.prof.ext;
  if (u.m && (u.m.k === 'retour' || u.m.k === 'vente')) {
    if (u.path.length) return;
    extUnload(u, e);
  }
  if (u.m && u.m.k === 'mine') {
    if (!u.path.length) extMine(u, e, P);
    return;
  }
  extAssign(u, e, P);
}
function enemiesHere(u) {
  return G.units.some(x => !x.dead && x.loc === u.loc && UT[x.t].atk > 0 && hostile(u.emp, x.emp));
}
const escortable = (P, unit) =>
  P.escorter === 'tous' ? unit.t === 'ext' || unit.t === 'exp' : unit.t === P.escorter;
/* garde d'escorte : garde sa cible tant qu'elle est valide, sinon prend l'unité en mission la plus chargée */
function garEscort(u, e, P) {
  let target = G.units.find(x => x.id === (u.m && u.m.esc));
  if (!target || target.dead || !(P.escorter === 'tous' || P.escorter === target.t)) {
    const taken = new Set(
      G.units.filter(x => x.emp === e.id && x.t === 'gar' && x.m && x.m.esc).map(x => x.m.esc),
    );
    target = G.units
      .filter(x => !x.dead && x.emp === e.id && escortable(P, x) && !taken.has(x.id) && x.state !== 'idle')
      .sort((a, b) => b.cargo - a.cargo)[0];
  }
  if (!target) return false;
  u.m = { k: 'escorte', esc: target.id };
  u.state = 'mission';
  const to = target.path.length ? target.path[0] : target.loc;
  if (u.loc !== to && (!u.path.length || u.path[u.path.length - 1] !== to)) sendTo(u, to);
  return true;
}
/* patrouille : une fois sur deux vers le système le plus menacé du rayon, sinon au hasard */
function garPatrol(u, e, P) {
  const td = terrD(e),
    candidates = G.sys.filter(s => td[s.id] <= P.rayon && known(e, s.id));
  if (!candidates.length) return;
  const ranked = candidates
    .map(s => [s.id, threatAt(e, s.id) * 3 + (s.owner === e.id ? 1 : 0) + rnd() * 2])
    .sort((a, b) => b[1] - a[1]);
  const target = rnd() < 0.5 ? ranked[0][0] : pick(candidates).id;
  sendTo(u, target);
  u.m = { k: 'patrouille' };
  u.state = 'mission';
}
function aiGar(u, e, rank, count) {
  const P = e.prof.gar;
  if (u.hp < (u.max * P.repli) / 100 && G.sys[u.loc].owner !== e.id) {
    goHome(u, e, 'réparation');
    u.m = { k: 'repli' };
    return;
  }
  if (u.m && u.m.k === 'repli') {
    if (u.hp < u.max * SEUIL_RETOUR_AU_COMBAT) return;
    u.m = null;
  }
  if (u.m && u.m.k === 'defense') {
    /* colonie menacée par un raid : le garde s'y rend et la tient jusqu'à la fin de l'alerte */
    if (G.tick <= u.m.until && G.sys[u.m.to].owner === e.id) {
      if (u.loc !== u.m.to && !u.path.length) sendTo(u, u.m.to);
      return;
    }
    u.m = null;
  }
  if (rank < Math.round((count * P.escorte) / 100) && garEscort(u, e, P)) return;
  if (u.path.length) return;
  garPatrol(u, e, P);
}
function assFallBack(u, e) {
  const yards = own(e)
    .filter(s => s.bld.chantier)
    .map(s => s.id);
  sendTo(u, nearest(u.loc, yards.length ? yards : depots(e)));
  u.m = { k: 'repli' };
  u.state = 'retour';
}
/* la cible d'un assaut reste valable tant qu'elle est tenue par l'ennemi ou qu'il reste des hostiles sur place */
function assTargetStands(u, e, P) {
  const s = G.sys[u.m.to];
  if (enemiesHere(u)) return true;
  return P.cible === 'pirates' ? s.repaire : s.owner !== null && hostile(e.id, s.owner);
}
function aiAss(u, e) {
  const P = e.prof.ass,
    retreating = u.m && u.m.k === 'repli';
  if (u.hp < (u.max * P.repli) / 100 && !retreating) {
    assFallBack(u, e);
    return;
  }
  if (retreating) {
    if (!u.path.length && u.hp >= u.max * SEUIL_RETOUR_AU_COMBAT) {
      u.m = null;
      u.state = 'idle';
    }
    return;
  }
  if (u.m && u.m.k === 'attaque') {
    if (u.path.length || assTargetStands(u, e, P)) return;
    u.m = null;
    u.state = 'idle';
  }
  if (u.m) return;
  if (u.loc !== e.cap && !G.sys[u.loc].bld.chantier && !u.path.length) {
    sendTo(u, e.cap);
    u.state = 'retour';
  }
}
/* intérêt d'un système comme cible, avant la pénalité de distance ; null s'il n'y a rien à y attaquer */
function assaultScore(e, P, I, obsAge, atWar) {
  if (P.cible === 'pirates' || !atWar) {
    if (I.rep) return 5;
    const raiders = I.u[4] || 0;
    return raiders ? raiders * 1.5 : null;
  }
  if (P.cible === 'colonies') {
    const enemyColony = I.owner !== null && hostile(e.id, I.owner) && G.emp[I.owner].p !== 'pirate';
    return enemyColony ? 10 - I.def : null;
  }
  let enemies = 0;
  for (const k in I.u) if (hostile(e.id, +k)) enemies += I.u[k];
  return enemies ? enemies * 2 - obsAge / 20 : null;
}
function assaultTarget(e, P, atWar) {
  let target = null,
    bestScore = -1e9;
  for (const id in e.intel) {
    const sysId = +id,
      obsAge = age(e, sysId);
    if (obsAge > 80) continue;
    let sc = assaultScore(e, P, e.intel[id], obsAge, atWar);
    if (sc == null) continue;
    sc -= hops(e.cap, sysId) * 0.7;
    if (sc > bestScore) {
      bestScore = sc;
      target = sysId;
    }
  }
  return target;
}
function groupAssault(e) {
  const P = e.prof.ass,
    idle = units(e, 'ass').filter(u => !u.m && !u.path.length && u.hp >= u.max * 0.8);
  if (idle.length < P.groupe) return;
  const atWar = majors().some(o => hostile(e.id, o.id)),
    target = assaultTarget(e, P, atWar);
  if (target == null) {
    if (atWar && e.id === 0) rep(e, 'ass', false, "aucune cible récente pour le groupe d'assaut");
    return;
  }
  const group = idle.slice(0, Math.max(P.groupe, idle.length));
  for (const u of group) {
    sendTo(u, target);
    u.m = { k: 'attaque', to: target };
    u.state = 'mission';
  }
  rep(e, 'ass', true, 'groupe de ' + group.length + ' en route vers ' + G.sys[target].n);
}
/* balise : système libre hors réseau, à portée du territoire et sans menace */
function wantsBeacon(e, s, ctx) {
  const d = ctx.td[s.id];
  return (
    !s.bld.balise &&
    (s.owner === null || s.owner === e.id) &&
    d >= 1 &&
    d <= 3 &&
    !ctx.net.has(s.id) &&
    threatAt(e, s.id) === 0
  );
}
/* colonie : monde libre voisin (ou à deux sauts en début de partie), assez habitable et calme */
function wantsColony(e, P, s, ctx) {
  const d = ctx.td[s.id];
  return (
    P.colonie &&
    s.owner === null &&
    !s.repaire &&
    (d === 1 || (d === 2 && ctx.colonies.length < 3 && G.tick > 40)) &&
    s.hab >= HABITABILITE_MIN - HABITABILITE_PAR_NIVEAU * e.tech.extr &&
    threatRecent(e, s.id) === 0
  );
}
const exposed = (e, s) =>
  G.adj[s.id].some(a => threatAt(e, a) > 0 || (G.sys[a].owner !== null && G.sys[a].owner !== e.id));
const yardLimit = e => 1 + Math.floor(e.tech.logi / 2);
/* bâtiments possibles dans une colonie : station minière, tourelle, chantier naval */
function ownedOptions(e, s, ctx, add) {
  if (!s.bld.mine && s.sites.some(x => SITES[x.t].r)) add(s.id, 'mine', 2);
  if ((s.bld.tour || 0) < TOURELLES_MAX) add(s.id, 'tourelle', exposed(e, s) ? 2.2 : 0.6);
  if (!s.bld.chantier && ctx.colonies.filter(x => x.bld.chantier).length < yardLimit(e))
    add(s.id, 'chantier', 1.4);
  if (ctx.infra) infraOptions(s, ctx, add);
}
/* infrastructures : lancées seulement quand le métal est abondant, pour ne pas priver les chantiers navals.
   Un entrepôt presse quand un stock déborde, un habitat quand la population plafonne */
function infraOptions(s, ctx, add) {
  const depots = s.bld.ent || 0,
    habitats = s.bld.hab || 0,
    labs = s.bld.labo || 0;
  if (depots < ENTREPOTS_MAX) add(s.id, 'entrepot', 0.9 - 0.1 * depots + (ctx.stocksFull ? 0.6 : 0));
  if (habitats < HABITATS_MAX)
    add(s.id, 'habitat', 0.8 - 0.1 * habitats + (s.pop >= popCap(s) * 0.9 ? 0.7 : 0));
  if (labs < LABOS_MAX) add(s.id, 'labo', 1.2 - 0.3 * labs);
}
/* la Ligue choisit sa prochaine colonie sur la barre quand deux sites au moins se présentent ;
   renvoie vrai si la question vient d'être posée */
function askColonyChoice(e, options) {
  const pending = () => G.dec.some(d => d.k === 'colonie');
  if (!e.colPick && (e.cd.col || 0) <= G.tick) {
    const sites = options.filter(x => x[1] === 'colonie').sort((a, b) => b[2] - a[2]);
    if (sites.length >= 2 && !pending()) {
      addDec('colonie', { a: sites[0][0], b: sites[1][0] });
      e.cd.col = G.tick + DELAI_CHOIX_COLONIE;
      return true;
    }
  }
  if (pending()) {
    const i = options.findIndex(x => x[1] === 'colonie');
    if (i >= 0) options.splice(i, 1);
  }
  return false;
}
/* applique la doctrine (bâtiment privilégié, priorité aux réparations) et renvoie le meilleur choix */
function rankBuilds(P, options, colonies) {
  const damaged = colonies.filter(s => s.integ < 80).map(s => [s.id, 'reparer', 2 + (100 - s.integ) / 20]);
  let candidates = options;
  if (P.focus !== 'auto') candidates = options.map(x => [x[0], x[1], x[2] * (x[1] === P.focus ? 4 : 1)]);
  const repairWeight = P.prio === 'reparer' ? 3 : P.prio === 'construire' ? 0.4 : 1.2;
  candidates = candidates.concat(damaged.map(x => [x[0], x[1], x[2] * repairWeight]));
  candidates.sort((a, b) => b[2] - a[2]);
  return candidates[0] || null;
}
/* prochaine tâche d'un constructeur : [système, bâtiment, score], ou null */
function bldTarget(e) {
  const P = e.prof.bld,
    ctx = {
      td: terrD(e),
      net: network(e),
      colonies: own(e),
      infra: e.res.metal >= stockCap(e, 'metal') * RESERVE_METAL_INFRA,
      stocksFull: RES.some(k => e.res[k] >= stockCap(e, k) * 0.9),
    };
  const busy = new Set(
    units(e, 'bld')
      .filter(u => u.m && u.m.to != null)
      .map(u => u.m.to + ':' + u.m.b),
  );
  const options = [];
  const add = (id, building, sc) => {
    if (!busy.has(id + ':' + building)) options.push([id, building, sc]);
  };
  for (const s of G.sys) {
    if (!known(e, s.id)) continue;
    if (wantsBeacon(e, s, ctx)) add(s.id, 'balise', 1.5 + ctx.td[s.id] * 0.5);
    if (s.owner === e.id) ownedOptions(e, s, ctx, add);
    if (wantsColony(e, P, s, ctx)) add(s.id, 'colonie', (3 + s.hab * 2) * (e.colPick === s.id ? 5 : 1));
  }
  if (e.id === 0 && askColonyChoice(e, options)) return null;
  return rankBuilds(P, options, ctx.colonies);
}
function bldRepair(u, e, s) {
  s.integ = Math.min(100, s.integ + REPARATION_PAR_CYCLE);
  for (const x of G.units)
    if (!x.dead && x.emp === e.id && x.loc === s.id) x.hp = Math.min(x.max, x.hp + SOIN_REPARATION);
  if (s.integ < 100) return;
  u.m = null;
  u.state = 'idle';
  sx(e).rep++;
  rep(e, 'bld', true, 'réparations terminées à ' + s.n);
}
/* paie le bâtiment à l'arrivée ; abandonne après 15 cycles d'attente. Renvoie vrai quand le chantier peut avancer */
function bldPay(u, e, s) {
  const rank = buildRank(u.m.b, s),
    lack = pay(e, buildCost(u.m.b, s, e), 'batiments');
  if (lack) {
    rep(e, 'bld', false, BLD[u.m.b].n + ' à ' + s.n + ' en attente : ' + lack);
    u.m.wait = (u.m.wait || 0) + 1;
    if (u.m.wait > ATTENTE_MAX_CHANTIER) {
      u.m = null;
      u.state = 'idle';
    }
    return false;
  }
  u.m.paid = 1;
  u.m.w = BLD[u.m.b].w * rank;
  return true;
}
/* effet de chaque bâtiment à la fin du chantier */
const BUILD_DONE = {
  colonie(e, s) {
    if (e.colPick === s.id) e.colPick = null;
    if (s.owner !== null) return;
    Object.assign(s, { owner: e.id, pop: 1, def: 1, integ: 100 });
    log('col', e.n + ' fonde une colonie sur ' + s.n + '.', [e.id]);
    rep(e, 'bld', true, 'colonie fondée sur ' + s.n);
  },
  balise(e, s) {
    s.bld.balise = e.id + 1;
    rep(e, 'bld', true, 'balise active à ' + s.n);
    if (e.id === 0) log('int', 'Balise de détection active à ' + s.n + '.', [0]);
  },
  mine(e, s) {
    s.bld.mine = e.id + 1;
    rep(e, 'bld', true, 'station minière à ' + s.n);
  },
  tourelle(e, s) {
    s.bld.tour = (s.bld.tour || 0) + 1;
    s.def += DEFENSE_IMMEDIATE_TOURELLE;
    rep(e, 'bld', true, 'tourelle installée à ' + s.n);
  },
  chantier(e, s) {
    s.bld.chantier = 1;
    rep(e, 'bld', true, 'chantier naval ouvert à ' + s.n);
    if (e.id === 0) log('col', 'Nouveau chantier naval à ' + s.n + '.', [0]);
  },
  entrepot(e, s) {
    addInfra(e, s, 'ent', 'entrepôt ouvert à ' + s.n);
  },
  habitat(e, s) {
    addInfra(e, s, 'hab', 'habitat ouvert à ' + s.n);
  },
  labo(e, s) {
    addInfra(e, s, 'labo', 'laboratoire ouvert à ' + s.n);
  },
};
/* une infrastructure de plus ; le journal signale à la Ligue un changement de niveau de la colonie */
function addInfra(e, s, key, message) {
  const before = colonyLevel(s);
  s.bld[key] = (s.bld[key] || 0) + 1;
  rep(e, 'bld', true, message);
  const level = colonyLevel(s);
  if (level > before && e.id === 0)
    log(
      'col',
      s.n + ' devient ' + NIVEAUX_COLONIE[level - 1].toLowerCase() + ' (niveau ' + level + ').',
      [0],
    );
}
/* constructeur arrivé sur place : réparation, ou paiement puis chantier */
function bldWork(u, e, s) {
  if (u.m.b === 'reparer') {
    bldRepair(u, e, s);
    return;
  }
  if (!u.m.paid && !bldPay(u, e, s)) return;
  if (--u.m.w > 0) return;
  const building = u.m.b,
    stat = sx(e);
  stat.bld[building] = (stat.bld[building] || 0) + 1;
  stat.bldT[building] = (stat.bldT[building] || 0) + G.tick - (u.m.t0 || G.tick);
  BUILD_DONE[building](e, s);
  u.m = null;
  u.state = 'idle';
}
function aiBld(u, e) {
  if (u.m && u.m.to != null) {
    if (!u.path.length) bldWork(u, e, G.sys[u.m.to]);
    return;
  }
  const target = bldTarget(e);
  if (!target) {
    u.state = 'idle';
    return;
  }
  sendTo(u, target[0]);
  u.m = { to: target[0], b: target[1], t0: G.tick };
  u.state = 'mission';
}

/* pirates */
/* cadence d'armement des repaires : de plus en plus rapide, effectif de plus en plus grand */
const lairPeriod = () =>
  Math.max(PIRATE_PERIODE_MIN, PIRATE_PERIODE_DEBUT - Math.floor(G.tick / PIRATE_ACCELERATION));
const lairCrew = () => PIRATES_PAR_REPAIRE + Math.floor(G.tick / PIRATE_RENFORT) + Math.floor(pressure() / 2);
const pirateHp = () => PIRATE_PV_BASE + G.tick / PIRATE_CYCLES_PAR_PV + PIRATE_PV_PAR_NIVEAU * pressure();
function lairSpawns(P) {
  for (const s of G.sys) {
    if (!s.repaire || G.tick % lairPeriod() !== 0) continue;
    if (units(P).filter(u => u.home === s.id).length >= lairCrew()) continue;
    const u = spawn(P, 'pir', s.id);
    u.home = s.id;
    u.max = u.hp = pirateHp();
  }
}
/* colonie visée par un raid : la moins défendue à portée du repaire, hors capitales */
function raidColony(lair) {
  const d = distFrom([lair.id]);
  let best = null,
    bestScore = -1e9;
  for (const s of G.sys) {
    if (s.owner === null || d[s.id] > RAID_PORTEE || G.emp[s.owner].cap === s.id) continue;
    const sc = -s.def - d[s.id] + rnd() * 2 + (s.owner === 0 ? RAID_ATTRAIT_LIGUE * pressure() : 0);
    if (sc > bestScore) {
      bestScore = sc;
      best = s;
    }
  }
  return best;
}
/* tous les gardes d'un empire rejoignent une colonie menacée et la tiennent le temps de l'alerte */
function defendColony(e, s) {
  for (const g of units(e, 'gar')) {
    g.m = { k: 'defense', to: s.id, until: G.tick + DEFENSE_RAID_DUREE };
    g.state = 'mission';
    sendTo(g, s.id);
  }
}
/* raid : une bande quitte un repaire pour une colonie précise et l'assiège jusqu'à la mettre à sac.
   La Ligue est prévenue par une décision dès le départ de la bande */
function pirateRaid(P) {
  if (G.tick < RAID_DEBUT || (G.raidT || 0) > G.tick) return;
  const lairs = G.sys.filter(s => s.repaire);
  if (!lairs.length) return;
  G.raidT = G.tick + Math.max(RAID_PERIODE_MIN, RAID_PERIODE - RAID_PERIODE_PAR_NIVEAU * pressure());
  const lair = pick(lairs),
    target = raidColony(lair);
  if (!target) return;
  const size = RAID_TAILLE + Math.floor(pressure() / 2);
  for (let i = 0; i < size; i++) {
    const u = spawn(P, 'pir', lair.id);
    u.home = lair.id;
    u.raid = target.id;
    u.max = u.hp = pirateHp() * RAID_PV;
    sendTo(u, target.id);
  }
  if (target.owner === 0) {
    addDec('raid', { s: target.id, n: size, lair: lair.id });
    return;
  }
  /* un rival défend toujours sa colonie */
  defendColony(G.emp[target.owner], target);
  if (known(G.emp[0], target.id))
    log('evt', 'Un raid pirate part vers ' + target.n + ' (' + G.emp[target.owner].n + ').', [target.owner]);
}
/* un pillard en raid rejoint sa cible et y reste tant qu'elle est tenue ; renvoie vrai s'il est occupé */
function raidDuty(u) {
  if (u.raid == null) return false;
  if (G.sys[u.raid].owner === null) {
    u.raid = null;
    return false;
  }
  if (u.loc !== u.raid && !u.path.length) sendTo(u, u.raid);
  return true;
}
/* colonie mise à sac : perdue pour son propriétaire, ses bâtiments rasés ; les pillards repartent */
function sack(s) {
  const owner = G.emp[s.owner],
    stat = sx(owner);
  stat.captL++;
  stat.sacked++;
  log('war', s.n + ' est mise à sac par les pirates (' + owner.n + ').', [owner.id]);
  Object.assign(s, { owner: null, pop: 0, def: 0, integ: 100, bld: {} });
  for (const u of G.units) if (u.raid === s.id) u.raid = null;
  if (owner.cap === s.id) loseCapital(owner);
}
/* capitale perdue : la colonie la plus peuplée la remplace ; sans colonie, l'empire est anéanti */
function loseCapital(e) {
  const heir = own(e).sort((a, b) => b.pop - a.pop)[0];
  if (heir) {
    e.cap = heir.id;
    heir.bld.chantier = 1;
    return;
  }
  e.alive = false;
  for (const u of units(e)) u.dead = 1;
  log('war', e.n + ' est anéanti.', [e.id]);
}
/* ---------- crise de fin de partie ---------- */
/* avancement d'un empire vers la victoire la plus proche, de 0 à 1 */
function victoryProgress(e) {
  const tech = TECH.reduce((sum, t) => sum + e.tech[t.k], 0) / (TECH.length * TMAX),
    gate = e.gate.ph / GATE.length;
  return Math.max(own(e).length / dominationNeed(), tech, gate);
}
const leader = () => majors().sort((a, b) => victoryProgress(b) - victoryProgress(a))[0];
const armada = () => G.units.filter(u => !u.dead && u.armada);
/* système libre d'où surgit l'armada : le plus proche de la capitale visée, à 3 sauts au moins */
function armadaOrigin(target) {
  const d = distFrom([target.cap]),
    free = G.sys.filter(s => s.owner === null && d[s.id] >= 3 && d[s.id] < 99);
  return free.sort((a, b) => d[a.id] - d[b.id])[0] || G.sys.find(s => s.owner === null) || null;
}
/* prochaine colonie visée : la plus proche du croiseur, la capitale en dernier */
function armadaTarget(u, e) {
  const colonies = own(e),
    outer = colonies.filter(s => s.id !== e.cap),
    pool = outer.length ? outer : colonies;
  return pool.length
    ? nearest(
        u.loc,
        pool.map(s => s.id),
      )
    : null;
}
function startCrisis(P) {
  const target = leader(),
    origin = target && armadaOrigin(target);
  if (!origin) return;
  const size = ARMADA_TAILLE + Math.floor(ARMADA_PAR_NIVEAU * Math.min(ARMADA_NIVEAU_MAX, pressure()));
  G.crise = { e: target.id, t0: G.tick, n: size, etat: 'en cours' };
  for (let i = 0; i < size; i++) {
    const u = spawn(P, 'pir', origin.id);
    Object.assign(u, { home: origin.id, armada: 1 });
    u.max = u.hp = pirateHp() * ARMADA_PV;
  }
  log(
    'evt',
    'Une armada du Vide surgit à ' + origin.n + ' : ' + size + ' croiseurs marchent sur ' + target.n + '.',
    [target.id, 0],
  );
  addDec('armada', { o: target.id, n: size, s: origin.id });
}
/* fin de la crise : armada détruite, dispersée après CRISE_DUREE cycles, ou cible anéantie */
function endCrisis(fleet, etat, message) {
  G.crise.etat = etat;
  for (const u of fleet) Object.assign(u, { armada: 0, raid: null });
  log('evt', message, [0, G.crise.e]);
}
function crisis(P) {
  if (!G.crise) {
    const due = G.tick >= CRISE_AU_PLUS_TARD || majors().some(e => victoryProgress(e) >= CRISE_AVANCE);
    if (G.tick >= CRISE_DEBUT && due) startCrisis(P);
    return;
  }
  if (G.crise.etat !== 'en cours') return;
  const fleet = armada(),
    target = G.emp[G.crise.e];
  if (!fleet.length) return endCrisis(fleet, 'détruite', "L'armada du Vide est détruite.");
  if (!target.alive || G.tick - G.crise.t0 > CRISE_DUREE)
    return endCrisis(fleet, 'dispersée', "L'armada du Vide se disperse.");
  for (const u of fleet) {
    if (u.raid != null && G.sys[u.raid].owner === target.id) continue;
    u.raid = armadaTarget(u, target);
    if (u.raid == null) continue;
    sendTo(u, u.raid);
    if (target.id !== 0) defendColony(target, G.sys[u.raid]);
  }
}
/* attrait d'une unité pour un pillard : convois chargés d'abord, unités armées à éviter */
function preyValue(x) {
  if (x.t === 'ext') return 1 + (2 * x.cargo) / 40;
  if (x.t === 'exp') return 1;
  return -1.5 * (UT[x.t].atk > 0);
}
/* un pillard choisit sa proie dans un rayon de 4 sauts autour de son repaire */
function raidTarget(u) {
  const d = distFrom([u.home]);
  let best = null,
    bestScore = -1e9;
  for (const s of G.sys) {
    if (d[s.id] > PIRATE_RAYON) continue;
    let sc = -d[s.id] * 0.5 + rnd();
    for (const x of G.units) if (!x.dead && x.loc === s.id && x.emp !== 4) sc += preyValue(x);
    if (s.owner !== null) sc += 0.5 - s.def * 0.3;
    if (sc > bestScore) {
      bestScore = sc;
      best = s.id;
    }
  }
  return best;
}
function pirates() {
  const P = G.emp[4];
  if (!G.sys.some(s => s.repaire) && G.tick % REPAIRE_REAPPARITION === 0) newLair();
  lairSpawns(P);
  pirateRaid(P);
  crisis(P);
  for (const u of units(P)) {
    if (raidDuty(u) || u.path.length || enemiesHereAny(u)) continue;
    const target = raidTarget(u);
    if (target != null) sendTo(u, target);
  }
}
function enemiesHereAny(u) {
  return G.units.some(x => !x.dead && x.loc === u.loc && x.emp !== u.emp && x.emp !== 4);
}

/* déplacements */
const extCap = e => UT.ext.cap + SOUTE_PAR_NIVEAU * e.tech.extr + SOUTE_PAR_NIVEAU * upk(e, 'ext');
function speedOf(u) {
  const e = G.emp[u.emp];
  let speed =
    UT[u.t].spd *
    (1 + VITESSE_PAR_PROPULSION * (e.tech.prop || 0)) *
    (1 + VITESSE_PAR_AMELIORATION * upk(e, u.t)) *
    VITESSE_BASE;
  if (u.t === 'ext') speed *= 1 - (MALUS_SOUTE_PLEINE * u.cargo) / extCap(e);
  if (u.t === 'exp' && u.eq === 'carto') speed *= BONUS_CARTOGRAPHE;
  return speed;
}
function move() {
  for (const u of G.units) {
    if (u.dead || !u.path.length) continue;
    const e = G.emp[u.emp],
      nx = u.path[0],
      a = G.sys[u.loc],
      b = G.sys[nx];
    if (
      u.t === 'exp' &&
      e.prof.exp.hostile === 'eviter' &&
      threatRecent(e, nx, 30) > 0 &&
      u.path.length > 1
    ) {
      const alt = bfsAvoid(u.loc, u.path[u.path.length - 1], e);
      if (alt) u.path = alt;
    }
    u.prog += (speedOf(u) * 110) / Math.max(40, Math.hypot(a.x - b.x, a.y - b.y));
    if (u.prog >= 1) {
      u.prog = 0;
      u.loc = nx;
      u.path.shift();
      arrive(u, e);
    }
  }
}
function bfsAvoid(from, to, e) {
  const prev = new Array(G.sys.length).fill(-1);
  prev[from] = from;
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c === to) break;
    for (const n of G.adj[c])
      if (prev[n] < 0 && (n === to || threatRecent(e, n, 30) === 0)) {
        prev[n] = c;
        q.push(n);
      }
  }
  if (prev[to] < 0) return null;
  const p = [];
  let c = to;
  while (c !== from) {
    p.unshift(c);
    c = prev[c];
  }
  return p;
}
function arrive(u, e) {
  if (e.p === 'pirate') return;
  if (u.t === 'exp') exploreAt(u, e);
  else {
    if (network(e).has(u.loc)) observe(e, u.loc, true);
    else u.pend = [{ ...snap(G.sys[u.loc]), seen: G.tick, id: u.loc }];
  }
}

/* vision live : colonies, balises, unités présentes dans le réseau */
function vision(e) {
  const net = network(e);
  for (const id of net) observe(e, id, true);
  for (const u of units(e)) {
    if (net.has(u.loc)) observe(e, u.loc, true);
    if (u.t !== 'exp' && u.pend.length && net.has(u.loc)) {
      for (const o of u.pend) if (!e.intel[o.id] || e.intel[o.id].seen < o.seen) e.intel[o.id] = o;
      u.pend = [];
    }
  }
}

/* combat */
/* combat : chaque phase traite un système et renvoie vrai s'il y a eu un tir */
function targetWeight(a, b) {
  if (a.t === 'pir') return b.t === 'ext' ? 1 + (2 * b.cargo) / 40 : b.t === 'exp' ? 0.35 : 0.6;
  if (a.t === 'gar') return b.t === 'pir' || b.t === 'ass' ? 3 : 1;
  return UT[b.t].atk > 0 ? 2.5 : 1;
}
function pickTarget(a, targets) {
  const w = targets.map(b => targetWeight(a, b));
  let r = rnd() * w.reduce((x, y) => x + y, 0),
    i = 0;
  while (i < w.length - 1 && r > w[i]) {
    r -= w[i];
    i++;
  }
  return targets[i];
}
function shotDamage(a, b) {
  const ea = G.emp[a.emp],
    eb = G.emp[b.emp];
  const atk =
    UT[a.t].atk *
    (1 + BONUS_TECH_COMBAT * (ea.tech.arme || 0)) *
    (1 + BONUS_AMELIORATION * upk(ea, a.t)) *
    (a.vet ? 1 + VETERAN_DEGATS : 1) *
    (a.armada ? ARMADA_DEGATS : 1);
  const arm = UT[b.t].arm * (1 + BONUS_TECH_COMBAT * (eb.tech.blin || 0));
  return Math.max(DEGATS_MIN, atk * PART_ATTAQUE - arm * PART_BLINDAGE);
}
/* ---------- vétérans ----------
   Une unité armée compte ses engagements : un tir après ENGAGEMENT_PAUSE cycles de calme en ouvre un nouveau.
   Elle devient vétéran une fois le troisième terminé, si elle y a survécu */
const PRENOMS = [
  'Ilya',
  'Maren',
  'Soren',
  'Anouk',
  'Teo',
  'Liv',
  'Kael',
  'Nora',
  'Emil',
  'Yuna',
  'Oskar',
  'Zia',
];
function noteFight(u) {
  if (u.lf == null || G.tick - u.lf > ENGAGEMENT_PAUSE) u.nf = (u.nf || 0) + 1;
  u.lf = G.tick;
}
const veteranFactor = u => (u.vet ? 1 + VETERAN_PV : 1);
function promote(u, e) {
  if (u.vet || (u.nf || 0) < VETERAN_ENGAGEMENTS || G.tick - u.lf <= ENGAGEMENT_PAUSE) return;
  const ratio = u.hp / u.max;
  u.vet = 1;
  u.max *= 1 + VETERAN_PV;
  u.hp = u.max * ratio;
  sx(e).vets++;
  if (e.id !== 0) return;
  /* seuls les vétérans de la Ligue portent un nom : ce sont eux que le joueur suit */
  u.name = pick(PRENOMS) + ' ' + pick(SYL1) + pick(SYL2);
  log(
    'war',
    UT[u.t].n + ' ' + u.name + ' devient vétéran après ' + VETERAN_ENGAGEMENTS + ' engagements.',
    [0],
  );
}
function unitsFire(us, loc) {
  let fought = false;
  for (const a of us) {
    if (!UT[a.t].atk || a.dead) continue;
    const tg = us.filter(b => !b.dead && hostile(a.emp, b.emp));
    if (!tg.length) continue;
    const b = pickTarget(a, tg),
      dmg = shotDamage(a, b);
    b.hp -= dmg;
    fought = true;
    noteFight(a);
    if (a.emp === 0) {
      sx(G.emp[0]).dmgO += dmg;
      engT(loc);
    }
    if (b.emp === 0) {
      sx(G.emp[0]).dmgI += dmg;
      engT(loc);
    }
    if (b.hp <= 0 && !b.dead) {
      b.dead = 1;
      kill(b, a);
    }
  }
  return fought;
}
function colonyFire(us, s) {
  if (s.owner === null || s.def <= 0) return false;
  const hs = us.filter(b => !b.dead && hostile(s.owner, b.emp));
  for (const b of hs) {
    b.hp -= (s.def * TIR_COLONIE) / hs.length + TIR_COLONIE_MIN;
    if (b.hp <= 0) {
      b.dead = 1;
      kill(b, null, s);
    }
  }
  return hs.length > 0;
}
function lairSiege(us, s) {
  if (!s.repaire) return false;
  const att = us.filter(u => !u.dead && UT[u.t].atk > 0 && u.emp !== 4);
  if (!att.length || us.some(u => !u.dead && u.emp === 4)) return false;
  s.lairHp -= att.reduce((x, u) => x + UT[u.t].atk, 0) * REPAIRE_USURE;
  if (s.lairHp <= 0) {
    s.repaire = false;
    const e = G.emp[att[0].emp];
    e.stats.lairs++;
    gain(e, 'credits', 'evenements', REPAIRE_PRIME);
    log('war', e.n + ' détruit le repaire pirate de ' + s.n + ' (+' + REPAIRE_PRIME + ' crédits).', [e.id]);
  }
  return true;
}
function colonySiege(us, s) {
  if (s.owner === null) return false;
  const att = us.filter(u => !u.dead && UT[u.t].atk > 0 && hostile(u.emp, s.owner));
  const defended = us.some(u => !u.dead && u.emp === s.owner && UT[u.t].atk > 0);
  if (!att.length || defended) return false;
  s.integ = Math.max(0, s.integ - att.length * SIEGE_INTEGRITE);
  if (att[0].emp === 4) {
    const e = G.emp[s.owner];
    gain(e, 'credits', 'pillage', -Math.min(e.res.credits, PILLAGE_PAR_CYCLE));
    /* des pillards ne prennent jamais une capitale ; une armada, si */
    if (s.integ <= 0 && (e.cap !== s.id || att.some(u => u.armada))) sack(s);
  } else {
    s.def -= att.reduce((x, u) => x + UT[u.t].atk, 0) * SIEGE_DEFENSE;
    if (s.def <= 0) capture(s, att[0].emp);
  }
  return true;
}
function combat() {
  const by = {};
  for (const u of G.units) if (!u.dead) (by[u.loc] = by[u.loc] || []).push(u);
  for (const loc in by) {
    const us = by[loc],
      s = G.sys[loc];
    const phases = [unitsFire(us, loc), colonyFire(us, s), lairSiege(us, s), colonySiege(us, s)];
    if (phases.some(Boolean)) G.battle[loc] = G.tick;
  }
  G.units = G.units.filter(u => !u.dead);
  engClose();
}
function engT(loc) {
  const X = sx(G.emp[0]);
  const g = X.eng[loc] || (X.eng[loc] = { s: +loc, t: G.tick, k: 0, l: 0 });
  g.last = G.tick;
  return g;
}
function engClose() {
  const X = sx(G.emp[0]);
  for (const loc in X.eng) {
    const g = X.eng[loc];
    if (g.last > G.tick - ENGAGEMENT_PAUSE) continue;
    delete X.eng[loc];
    const r = g.k > g.l ? 'v' : g.l > g.k ? 'd' : 'n';
    if (r === 'v') X.won++;
    else if (r === 'd') X.lostB++;
    else X.draw++;
    X.hist.unshift({ s: g.s, t: g.t, d: g.last - g.t + 1, k: g.k, l: g.l, r });
    if (X.hist.length > 10) X.hist.pop();
  }
}
/* b est détruit ; a est l'unité qui a tiré, absente si ce sont les défenses d'une colonie */
function killStats(b, a) {
  const victim = G.emp[b.emp];
  if (victim.p !== 'pirate') {
    const stat = sx(victim);
    stat.loss[b.t] = (stat.loss[b.t] || 0) + 1;
    stat.cause[!a ? 'def' : a.emp === 4 ? 'pir' : 'emp']++;
  }
  if (a && G.emp[a.emp].p !== 'pirate') {
    const stat = sx(G.emp[a.emp]);
    stat.kill[b.t] = (stat.kill[b.t] || 0) + 1;
  }
  if (a && a.emp === 0) engT(b.loc).k++;
  if (b.emp === 0) engT(b.loc).l++;
  if (a) G.emp[a.emp].stats.kills++;
  victim.stats.lostU++;
  if (b.t === 'ext' && b.cargo > 0) victim.stats.lost += b.cargo;
}
function lossMessage(b, a) {
  const kind =
      UT[b.t].n + (b.t === 'exp' ? ' ' + EQ[b.eq].toLowerCase() : '') + (b.name ? ' vétéran ' + b.name : ''),
    by = a ? ' par ' + (a.emp === 4 ? 'des pirates' : G.emp[a.emp].n) : ' par les défenses',
    lostCargo = b.t === 'ext' && b.cargo > 0;
  return (
    kind +
    ' détruit à ' +
    G.sys[b.loc].n +
    by +
    (lostCargo ? ', ' + Math.round(b.cargo) + ' ' + RL[b.cr].toLowerCase() + ' perdus' : '') +
    '.'
  );
}
function kill(b, a) {
  killStats(b, a);
  if (b.vet) sx(G.emp[b.emp]).vetsLost++;
  if (b.emp === 0) log('war', lossMessage(b, a), [0]);
  else if (a && a.emp === 0 && b.emp !== 4)
    log('war', UT[b.t].n + ' de ' + G.emp[b.emp].n + ' détruit à ' + G.sys[b.loc].n + '.', [0, b.emp]);
}
function capture(s, nw) {
  const old = G.emp[s.owner],
    ne = G.emp[nw];
  sx(ne).capt++;
  sx(old).captL++;
  s.owner = nw;
  s.pop = Math.max(CAPTURE_POPULATION_MIN, s.pop * CAPTURE_POPULATION);
  s.def = CAPTURE_DEFENSE;
  s.integ = CAPTURE_INTEGRITE;
  s.bld.chantier = 0;
  if (old.id === 0 || nw === 0 || known(G.emp[0], s.id))
    log('war', ne.n + " s'empare de " + s.n + ' (' + old.n + ').', [nw, old.id]);
  if (old.cap === s.id) loseCapital(old);
}

/* économie et recherche */
/* flux : cumul du cycle versé dans la fenêtre, moyenne publiée tous les 20 cycles pour le tableau de bord */
function rollFlows(e) {
  if (e.fa) {
    e.fr = e.fr || {};
    for (const r in e.fa) {
      const sums = (e.fr[r] = e.fr[r] || {});
      for (const src in e.fa[r]) sums[src] = (sums[src] || 0) + e.fa[r][src];
    }
    e.fa = {};
  }
  if (G.tick % FENETRE_FLUX !== 0 || !e.fr) return;
  e.fl = {};
  for (const r in e.fr) {
    e.fl[r] = {};
    for (const src in e.fr[r]) e.fl[r][src] = e.fr[r][src] / FENETRE_FLUX;
  }
  e.fr = {};
}
/* station minière : chaque gisement de la colonie produit, la réserve ne s'use qu'à moitié */
function mineOutput(e, s, integrity) {
  for (const site of s.sites) {
    const res = SITES[site.t].r;
    if (!res || site.amt <= 0) continue;
    const out = Math.min(
      MINE_CADENCE *
        (1 + EXTRACTION_PAR_NIVEAU * e.tech.extr) *
        (MINE_PART_FIXE + (MINE_PART_RESERVE * site.amt) / site.max),
      site.amt,
    );
    site.amt -= out * MINE_USURE;
    gain(e, res, 'mines', out * integrity);
  }
}
const defenseCap = (e, s) =>
  (DEFENSE_BASE + s.pop + DEFENSE_PAR_TOURELLE * (s.bld.tour || 0)) * (s.id === e.cap ? DEFENSE_CAPITALE : 1);
const besieged = s => G.units.some(u => u.loc === s.id && hostile(s.owner, u.emp));
/* les unités à quai dans une colonie se réparent, plus vite avec un chantier naval */
function healDocked(e, s) {
  const heal = s.bld.chantier ? SOIN_CHANTIER : SOIN_COLONIE;
  for (const u of G.units)
    if (!u.dead && u.emp === e.id && u.loc === s.id && !u.path.length && u.hp < u.max)
      u.hp = Math.min(u.max, u.hp + heal);
}
/* un cycle d'une colonie : revenus, défense, population, intégrité, mine, soins */
function colonyCycle(e, s) {
  const integrity = s.integ / 100,
    rivalBonus = e.id ? REVENU_RIVAUX_DEPART + BONUS_RIVAUX_PAR_NIVEAU * pressure() : 1,
    levelBonus = (1 + BONUS_NIVEAU_COLONIE * (colonyLevel(s) - 1)) * rivalBonus;
  for (const res of ['credits', 'metal', 'energie']) {
    const [fixed, perPop] = REVENU_COLONIE[res];
    gain(e, res, 'colonies', (fixed + perPop * s.pop) * integrity * levelBonus);
  }
  gain(e, 'cristaux', 'colonies', CRISTAUX_PAR_POPULATION * s.pop * integrity * levelBonus);
  const cap = defenseCap(e, s);
  if (s.def < cap) s.def = Math.min(cap, s.def + DEFENSE_REGEN);
  if (s.pop < popCap(s)) s.pop += CROISSANCE_POPULATION * (0.5 + s.hab);
  if (s.integ < 100 && !besieged(s)) s.integ = Math.min(100, s.integ + INTEGRITE_REGEN);
  if (s.bld.mine === e.id + 1) mineOutput(e, s, integrity);
  healDocked(e, s);
}
/* plafonne les stocks puis met à jour la tendance lissée de chaque ressource */
function settleStocks(e, before) {
  for (const k of RES) {
    const capped = clamp(e.res[k], 0, stockCap(e, k));
    if (capped < e.res[k]) flow(e, k, 'plafond', capped - e.res[k]);
    e.res[k] = capped;
  }
  for (const k of RES) {
    const delta = e.res[k] - before[k];
    e.inc[k] = e.inc[k] * 0.85 + delta * 0.15;
  }
}
function research(e, colonies) {
  const field = e.focus === 'auto' ? autoFocus(e) : e.focus;
  e.cur = field;
  if (!field || e.tech[field] >= TMAX) return;
  const spent = Math.min(e.res.cristaux, RECHERCHE_BASE + RECHERCHE_PAR_COLONIE * colonies.length),
    labs = colonies.reduce((sum, s) => sum + (s.bld.labo || 0), 0);
  gain(e, 'cristaux', 'recherche', -spent);
  e.rp[field] += spent + LABO_RECHERCHE * labs;
  const cost = tcost(e.tech[field]);
  if (e.rp[field] < cost) return;
  e.rp[field] -= cost;
  e.tech[field]++;
  if (e.id === 0) log('sci', 'Percée : ' + TN[field] + ' niveau ' + e.tech[field] + '.', [0]);
}
function economy(e) {
  if (e.p === 'pirate') return;
  rollFlows(e);
  const before = { ...e.res },
    colonies = own(e);
  for (const s of colonies) colonyCycle(e, s);
  gain(e, 'energie', 'entretien', -units(e).length * ENTRETIEN_PAR_UNITE);
  settleStocks(e, before);
  research(e, colonies);
}
const tcost = level => Math.round(COUT_RECHERCHE * Math.pow(level + 1, COUT_RECHERCHE_EXPOSANT));
const RW = {
  joueur: { extr: 3, capt: 2, prop: 2, logi: 2, arme: 1, blin: 1 },
  xeno: { arme: 3, blin: 2, prop: 2, logi: 1, extr: 1, capt: 1 },
  marchand: { extr: 3, logi: 3, prop: 2, capt: 1, arme: 0.5, blin: 0.5 },
  mystique: { blin: 3, capt: 2, logi: 2, extr: 2, arme: 1, prop: 1 },
};
function autoFocus(e) {
  const w = RW[e.p] || RW.joueur;
  let best = null,
    bs = -1;
  for (const t of TECH) {
    if (e.tech[t.k] >= TMAX) continue;
    const s = (w[t.k] || 1) / (1 + e.tech[t.k]);
    if (s > bs) {
      bs = s;
      best = t.k;
    }
  }
  return best;
}
/* diplomatie */
function setRel(a, b, v) {
  a.rel[b.id] = b.rel[a.id] = clamp(v, -100, 100);
}
const border = (a, b) => {
  const d = terrD(a);
  return own(b).some(s => d[s.id] <= 2);
};
function declareWar(a, b) {
  a.status[b.id] = b.status[a.id] = 'guerre';
  a.wt[b.id] = b.wt[a.id] = 0;
  setRel(a, b, a.rel[b.id] - GUERRE_RELATION);
  log('war', a.n + ' déclare la guerre à ' + b.n + '.', [a.id, b.id]);
}
function makePeace(a, b) {
  a.status[b.id] = b.status[a.id] = 'paix';
  setRel(a, b, a.rel[b.id] + PAIX_RELATION);
  for (const u of [...units(a, 'ass'), ...units(b, 'ass')])
    if (u.m && u.m.k === 'attaque') {
      u.m = null;
      u.state = 'idle';
    }
  log('dip', 'Paix signée entre ' + a.n + ' et ' + b.n + '.', [a.id, b.id]);
}
/* diplomatie : dérive des relations pour chaque paire, puis initiatives de chaque empire */
/* variation de relation par cycle selon la frontière, le statut et les personnalités */
function relationDelta(a, b, status) {
  const any = p => a.p === p || b.p === p;
  let delta = 0;
  if (border(a, b)) delta -= DERIVE_FRONTIERE;
  if (status === 'traite') delta += DERIVE_TRAITE;
  if (status === 'guerre') delta -= DERIVE_GUERRE;
  if (any('xeno')) delta -= DERIVE_XENOPHOBE;
  if (any('marchand') && status === 'traite') delta += DERIVE_MARCHAND;
  return delta;
}
function relationDrift(a, b) {
  const status = a.status[b.id],
    atWar = status === 'guerre';
  if (atWar) a.wt[b.id] = b.wt[a.id] = (a.wt[b.id] || 0) + 1;
  if (atWar && a.id && b.id && a.wt[b.id] > PAIX_FORCEE_ENTRE_RIVAUX) {
    makePeace(a, b);
    return;
  }
  setRel(a, b, a.rel[b.id] + relationDelta(a, b, status));
  if (status !== 'traite') return;
  if (a.rel[b.id] < RUPTURE_TRAITE) {
    a.status[b.id] = b.status[a.id] = 'paix';
    log('dip', 'Traité rompu entre ' + a.n + ' et ' + b.n + '.', [a.id, b.id]);
  } else for (const e of [a, b]) gain(e, 'credits', 'traites', REVENU_TRAITE);
}
/* attitude de guerre : celle de la doctrine, sauf pour un rival pacifique que le niveau de campagne rend belliqueux */
function warMode(e) {
  if (e.id && e.dip.war === 'jamais' && pressure() >= NIVEAU_RIVAUX_BELLIQUEUX) return 'ecrasant';
  return e.dip.war;
}
/* supériorité de puissance exigée pour attaquer ; les rivaux en demandent moins quand le niveau monte */
function warRatio(e, mode) {
  const base = mode === 'ecrasant' ? GUERRE_RATIO_ECRASANT : GUERRE_RATIO_OPPORTUNISTE;
  return e.id ? Math.max(GUERRE_RATIO_MIN, base - GUERRE_RATIO_PAR_NIVEAU * pressure()) : base;
}
const truceWithPlayer = e => (e.tcd.treve0 || 0) > G.tick || G.dec.some(d => d.k === 'ultimatum');
function startWar(e, t) {
  gain(e, 'credits', 'diplomatie', -GUERRE_COUT);
  declareWar(e, t);
  rep(e, 'dip', true, 'guerre déclarée à ' + t.n);
}
function considerWar(e, contacts) {
  const mode = warMode(e);
  if (mode === 'jamais' || contacts.some(o => hostile(e.id, o.id))) return;
  const ratio = warRatio(e, mode);
  const t = contacts
    .filter(o => e.status[o.id] === 'paix' && border(e, o) && combatPow(o) * ratio < combatPow(e))
    .filter(o => o.id !== 0 || !truceWithPlayer(e))
    .sort((x, y) => combatPow(x) - combatPow(y))[0];
  if (!t || e.res.credits < GUERRE_COUT) return;
  /* la Ligue n'est jamais attaquée par surprise : le rival pose d'abord un ultimatum sur la barre */
  if (t.id === 0) addDec('ultimatum', { o: e.id });
  else startWar(e, t);
}
function considerPeace(e, contacts) {
  const D = e.dip;
  for (const o of contacts.filter(o => hostile(e.id, o.id))) {
    if ((e.wt[o.id] || 0) < PAIX_APRES || (e.tcd['p' + o.id] || 0) > G.tick) continue;
    if (D.peace === 'jamais') continue;
    if (D.peace === 'perte' && combatPow(o) < combatPow(e) * 0.9) continue;
    e.tcd['p' + o.id] = G.tick + (o.id === 0 ? 150 : 30);
    if (o.id === 0) addDec('paix', { o: e.id });
    else if (o.dip.peace !== 'jamais' && (combatPow(e) > combatPow(o) * 0.8 || (o.wt[e.id] || 0) > 90))
      makePeace(e, o);
  }
}
const treatyFloor = e => (e.dip.treaty === 'toujours' ? 0 : TRAITE_RELATION_MIN);
function considerTreaty(e, contacts) {
  if (e.dip.treaty === 'jamais') return;
  const t = contacts
    .filter(o => e.status[o.id] === 'paix' && e.rel[o.id] > treatyFloor(e) && (e.tcd[o.id] || 0) <= G.tick)
    .sort((x, y) => e.rel[y.id] - e.rel[x.id])[0];
  if (!t || e.res.credits < TRAITE_COUT) return;
  e.tcd[t.id] = G.tick + TRAITE_DELAI;
  gain(e, 'credits', 'diplomatie', -TRAITE_COUT);
  if (t.id === 0) addDec('traite', { o: e.id });
  else if (t.dip.treaty !== 'jamais' && e.rel[t.id] > treatyFloor(t)) {
    e.status[t.id] = t.status[e.id] = 'traite';
    setRel(e, t, e.rel[t.id] + TRAITE_RIVAUX_RELATION);
    log('dip', 'Traité signé entre ' + e.n + ' et ' + t.n + '.', [e.id, t.id]);
    rep(e, 'dip', true, 'traité signé avec ' + t.n);
  }
}
function diplomacy() {
  const M = majors();
  for (const a of M) for (const b of M) if (a.id < b.id) relationDrift(a, b);
  for (const e of M) {
    if (G.tick % 5 !== e.id) continue;
    const contacts = M.filter(o => o !== e && e.contact[o.id]);
    considerWar(e, contacts);
    considerPeace(e, contacts);
    considerTreaty(e, contacts);
  }
}
/* décisions */
const norm8 = s =>
    String(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .slice(0, 10),
  fmtR = n => '' + Math.round(n);
/* décisions jamais écartées par la limite de la file : elles engagent la paix ou la sécurité de la Ligue */
const DECISIONS_PRIORITAIRES = ['paix', 'traite', 'ultimatum', 'raid', 'armada'];
const DEC = {
  armada: {
    mk: d => {
      const target = G.emp[d.o],
        onUs = d.o === 0,
        bold = G.emp[0].dip.temper === 'audacieuse';
      return {
        title: 'Une armada du Vide marche sur ' + target.n,
        sh: 'ARMADA !',
        q: 'ARMADA DU VIDE',
        so: ['FORTIFIER', 'MOBILISER', 'ATTENDRE'],
        ic: 'alerte',
        def: onUs ? (bold ? 1 : 0) : 2,
        ck: [
          ['ALERTE', 'ARMADA DU VIDE'],
          ['CIBLE', onUs ? 'LA LIGUE' : target.sh],
          ['FORCE', d.n + ' CROISEURS'],
          ['FORTIFIER', '-' + ARMADA_FORTIFIER.metal + ' METAL'],
          ['MOBILISER', '-' + ARMADA_MOBILISER.credits + ' CR'],
          ['ATTENDRE', 'RIEN'],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0];
      if (i === 0 && p.res.metal >= ARMADA_FORTIFIER.metal) {
        gain(p, 'metal', 'batiments', -ARMADA_FORTIFIER.metal);
        for (const s of own(p)) s.def += ARMADA_FORTIFIER.defense;
        log(
          'war',
          'Les colonies de la Ligue sont fortifiées contre l’armada (défense +' +
            ARMADA_FORTIFIER.defense +
            ').',
          [0],
        );
      } else if (i === 1 && p.res.credits >= ARMADA_MOBILISER.credits) {
        gain(p, 'credits', 'unites', -ARMADA_MOBILISER.credits);
        for (let k = 0; k < ARMADA_MOBILISER.gardes; k++) spawn(p, 'gar', p.cap);
        const stat = sx(p);
        stat.un.gar = (stat.un.gar || 0) + ARMADA_MOBILISER.gardes;
        log('war', ARMADA_MOBILISER.gardes + ' gardes sont mobilisés contre l’armada.', [0]);
      } else log('evt', 'La Ligue observe l’armada sans réagir.', [0]);
    },
  },
  raid: {
    mk: d => ({
      title: 'Raid pirate en route vers ' + G.sys[d.s].n,
      sh: 'RAID !',
      q: 'RAID PIRATE',
      so: ['DEFENDRE', 'PAYER', 'IGNORER'],
      ic: 'alerte',
      def: G.emp[0].dip.temper === 'audacieuse' ? 2 : 0,
      ck: [
        ['ALERTE', 'RAID PIRATE'],
        ['CIBLE', G.sys[d.s].n],
        ['PILLARDS', d.n + ' EN ROUTE'],
        ['DEFENDRE', 'GARDES RAPPELES'],
        ['PAYER', '-' + raidTribute() + ' CR'],
        ['IGNORER', 'RISQUE DE SAC'],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0],
        s = G.sys[d.s],
        cost = raidTribute();
      if (i === 0) {
        defendColony(p, s);
        log('war', 'Les gardes rejoignent ' + s.n + ' pour repousser le raid.', [0]);
      } else if (i === 1 && p.res.credits >= cost) {
        gain(p, 'credits', 'diplomatie', -cost);
        for (const u of G.units)
          if (u.raid === s.id) {
            u.raid = null;
            sendTo(u, u.home);
          }
        log(
          'evt',
          'Tribut versé aux pirates : le raid sur ' + s.n + ' fait demi-tour (-' + cost + ' crédits).',
          [0],
        );
      } else log('war', 'Le raid pirate poursuit sa route vers ' + s.n + '.', [0]);
    },
  },
  ultimatum: {
    mk: d => {
      const o = G.emp[d.o],
        ratio = (combatPow(G.emp[0]) / Math.max(1, combatPow(o))).toFixed(1).replace('.', ',');
      return {
        title: 'Ultimatum de ' + o.n,
        sh: 'ULTIMATUM',
        q: 'TRIBUT ' + o.sh,
        so: ['PAYER', 'REFUSER'],
        em: o.id,
        def: G.emp[0].dip.temper === 'audacieuse' ? 1 : 0,
        ck: [
          ['ULTIMATUM', o.sh],
          ['EXIGE', ultimatumTribute() + ' CR'],
          ['NOTRE FORCE', 'X' + ratio],
          ['PAYER', 'TREVE ' + ULTIMATUM_TREVE + ' C'],
          ['REFUSER', 'GUERRE'],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0],
        o = G.emp[d.o],
        cost = ultimatumTribute();
      if (!o.alive || p.status[o.id] !== 'paix') return;
      if (i === 0 && p.res.credits >= cost) {
        gain(p, 'credits', 'diplomatie', -cost);
        gain(o, 'credits', 'diplomatie', cost);
        o.tcd.treve0 = G.tick + ULTIMATUM_TREVE;
        setRel(p, o, p.rel[o.id] + ULTIMATUM_RELATION);
        log(
          'dip',
          'Tribut versé à ' + o.n + ' : trêve de ' + ULTIMATUM_TREVE + ' cycles (-' + cost + ' crédits).',
          [0, o.id],
        );
      } else {
        o.tcd.treve0 = G.tick + ULTIMATUM_TREVE;
        if (o.res.credits >= GUERRE_COUT) startWar(o, p);
        else log('dip', o.n + ' renonce à la guerre faute de moyens.', [0, o.id]);
      }
    },
  },
  convoi: {
    mk: d => {
      const s = G.sys[d.s];
      return {
        title: 'Convoi menacé à ' + s.n,
        sh: 'CONVOI !',
        q: 'CONVOI MENACE',
        so: ['RAPPELER', 'ESCORTER', 'CONTINUER'],
        ic: 'alerte',
        def: G.emp[0].dip.temper === 'audacieuse' ? 2 : 0,
        ck: [
          ['ALERTE', 'CONVOI'],
          ['POSITION', s.n],
          ['HOSTILES', d.n + ' UNITE' + (d.n > 1 ? 'S' : '')],
          ['RAPPELER', 'CARGO SAUF'],
          ['ESCORTER', 'GARDE ENVOYE'],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0],
        u = G.units.find(x => x.id === d.u && !x.dead);
      if (!u) return;
      if (i === 0) {
        goHome(u, p, 'menace');
        log('int', 'Convoi rappelé depuis ' + G.sys[u.loc].n + '.', [0]);
      } else if (i === 1) {
        const g = units(p, 'gar').sort((a, b) => hops(a.loc, u.loc) - hops(b.loc, u.loc))[0];
        if (g) {
          g.m = { k: 'escorte', esc: u.id };
          sendTo(g, u.loc);
          log('int', 'Un garde part escorter le convoi de ' + G.sys[u.loc].n + '.', [0]);
        }
      }
    },
  },
  colonie: {
    mk: d => {
      const A = G.sys[d.a],
        B = G.sys[d.b],
        ds = s =>
          s.sites
            .filter(x => SITES[x.t].r)
            .map(x => ({ ast: 'MET', gaz: 'ENE', cri: 'CRI' })[x.t])
            .join(' ') || '-';
      return {
        title: 'Choisir la prochaine colonie',
        sh: 'COLONIE ?',
        q: 'PROCHAINE COLONIE',
        so: [norm8(A.n), norm8(B.n)],
        ic: 'planete',
        def: 0,
        ck: [
          ['DECISION', 'COLONIE ?'],
          [norm8(A.n), 'HAB ' + Math.round(A.hab * 100) + '%'],
          [norm8(A.n), ds(A)],
          [norm8(B.n), 'HAB ' + Math.round(B.hab * 100) + '%'],
          [norm8(B.n), ds(B)],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0];
      p.colPick = i === 0 ? d.a : d.b;
      log('col', 'Prochaine colonie : ' + G.sys[p.colPick].n + '.', [0]);
    },
  },
  marchand: {
    mk: d => {
      const v = d.sens === 'vente',
        offre = v ? MARCHAND_VENTE : MARCHAND_ACHAT,
        q = offre.quantite,
        pr = offre.prix;
      Object.assign(d, { q_: q, pr });
      return {
        title: 'Marchand itinérant',
        sh: 'MARCHAND',
        q: v
          ? 'VENDRE ' + q + ' ' + RL[d.r].toUpperCase().slice(0, 4) + '.'
          : 'ACHETER ' + q + ' ' + RL[d.r].toUpperCase().slice(0, 4) + '.',
        so: ['ACCEPTER', 'REFUSER'],
        ic: 'metal',
        def: 0,
        ck: [
          ['OFFRE', v ? 'ACHETE' : 'VEND'],
          ['QUANTITE', q + ' ' + RL[d.r].toUpperCase().slice(0, 3)],
          ['PRIX', (v ? '+' : '-') + pr + ' CR'],
          ['VOTRE STOCK', fmtR(G.emp[0].res[v ? d.r : 'credits'])],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0];
      if (i !== 0) return;
      if (d.sens === 'vente') {
        if (p.res[d.r] < d.q_) return;
        gain(p, d.r, 'marche', -d.q_);
        gain(p, 'credits', 'marche', d.pr);
      } else {
        if (p.res.credits < d.pr) return;
        gain(p, 'credits', 'marche', -d.pr);
        gain(p, d.r, 'marche', d.q_);
      }
      log('evt', 'Marché conclu avec un marchand itinérant.', [0]);
    },
  },
  sabotage: {
    mk: d => {
      const o = G.emp[d.o];
      return {
        title: 'Porte stellaire de ' + o.n,
        sh: 'SABOTER ?',
        q: 'PORTE ' + o.sh,
        so: ['SABOTER', 'LAISSER'],
        em: o.id,
        def: 1,
        ck: [
          ['PORTE ' + o.sh, 'PHASE ' + o.gate.ph + '/' + GATE.length],
          ['SABOTER', '-' + SABOTAGE_COUT + ' CR'],
          ['SABOTER', 'PHASE -1'],
          ['SABOTER', 'REL -' + SABOTAGE_RELATION],
          ['ECHEC', '1 SUR 4'],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0],
        o = G.emp[d.o];
      if (i !== 0) return;
      if (p.res.credits < SABOTAGE_COUT) {
        log('dip', 'Sabotage annulé : crédits insuffisants.', [0]);
        return;
      }
      gain(p, 'credits', 'diplomatie', -SABOTAGE_COUT);
      setRel(p, o, p.rel[o.id] - SABOTAGE_RELATION);
      if (rnd() < SABOTAGE_REUSSITE) {
        o.gate.ph = Math.max(0, o.gate.ph - 1);
        o.gate.pts = { metal: 0, energie: 0, cristaux: 0, credits: 0 };
        sx(p).sab++;
        log(
          'dip',
          'Sabotage réussi : la porte stellaire de ' +
            o.n +
            ' recule à la phase ' +
            o.gate.ph +
            ' (relation -' +
            SABOTAGE_RELATION +
            ').',
          [0, o.id],
        );
      } else
        log('dip', 'Sabotage manqué contre ' + o.n + ' (relation -' + SABOTAGE_RELATION + ').', [0, o.id]);
    },
  },
  aide: {
    mk: d => {
      const o = G.emp[d.o],
        f = G.emp[d.f];
      return {
        title: o.n + " demande de l'aide",
        sh: 'AIDE ?',
        q: 'AIDER ' + o.sh,
        so: ['ENVOYER', 'REFUSER'],
        em: o.id,
        def: G.emp[0].dip.temper === 'audacieuse' ? 1 : 0,
        ck: [
          ['DEMANDE DE', o.sh],
          ['EN GUERRE', 'CONTRE ' + f.sh],
          ['ENVOYER', '-' + AIDE_METAL + ' MET -' + AIDE_CREDITS + ' CR'],
          ['ENVOYER', 'REL +' + AIDE_RELATION],
          ['REFUSER', 'REL -' + AIDE_REFUS_RELATION],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0],
        o = G.emp[d.o];
      if (i === 0 && p.res.metal >= AIDE_METAL && p.res.credits >= AIDE_CREDITS) {
        gain(p, 'metal', 'diplomatie', -AIDE_METAL);
        gain(p, 'credits', 'diplomatie', -AIDE_CREDITS);
        gain(o, 'metal', 'diplomatie', AIDE_METAL);
        setRel(p, o, p.rel[o.id] + AIDE_RELATION);
        log('dip', "Livraison d'armes à " + o.n + ' (relation +' + AIDE_RELATION + ').', [0, o.id]);
      } else {
        setRel(p, o, p.rel[o.id] - AIDE_REFUS_RELATION);
        log('dip', o.n + " n'a pas reçu d'aide (relation -" + AIDE_REFUS_RELATION + ').', [0, o.id]);
      }
    },
  },
  gisement: {
    mk: d => ({
      title: 'Gisement riche à ' + G.sys[d.s].n,
      sh: 'GISEMENT',
      q: 'GISEMENT RICHE',
      so: ['PRIORISER', 'IGNORER'],
      ic: d.r === 'metal' ? 'metal' : d.r === 'energie' ? 'energie' : 'science',
      def: 0,
      ck: [
        ['DECOUVERTE A', G.sys[d.s].n],
        ['RESSOURCE', RL[d.r].toUpperCase()],
        ['RESERVE', fmtR(d.amt)],
        ['PRIORISER', DELAI_GISEMENT + ' CYCLES'],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0];
      if (i === 0) {
        p.focusSite = { id: d.s, until: G.tick + DELAI_GISEMENT };
        log('int', 'Les extracteurs priorisent le gisement de ' + G.sys[d.s].n + '.', [0]);
      }
    },
  },
  traite: {
    mk: d => {
      const o = G.emp[d.o];
      const r = Math.round(G.emp[0].rel[o.id]);
      return {
        q: 'TRAITE ' + o.sh,
        ck: [
          ['DECISION', 'TRAITE ?'],
          ['PROPOSE PAR', o.sh],
          ['RELATION', (r >= 0 ? '+' : '') + r],
          ['SI SIGNE', '+0,5 CR/C'],
          ['SI SIGNE', 'PAS DE GUERRE'],
          ['SI REFUSE', 'REL -' + TRAITE_REFUS_RELATION],
        ],
        title: 'Traité proposé par ' + o.n,
        sh: 'TRAITE ?',
        so: ['SIGNER', 'REFUSER'],
        info: 'REL ' + (G.emp[0].rel[o.id] >= 0 ? '+' : '') + Math.round(G.emp[0].rel[o.id]),
        em: o.id,
        def: G.emp[0].dip.temper === 'audacieuse' ? 1 : 0,
      };
    },
    fx: (d, i) => {
      const o = G.emp[d.o],
        me = G.emp[0];
      if (!o.alive) return;
      if (i === 0 && me.status[o.id] === 'paix') {
        me.status[o.id] = o.status[0] = 'traite';
        setRel(me, o, me.rel[o.id] + TRAITE_SIGNE_RELATION);
        log('dip', 'Traité signé avec ' + o.n + '.', [0, o.id]);
      } else {
        setRel(me, o, me.rel[o.id] - TRAITE_REFUS_RELATION);
        log('dip', 'Traité refusé, ' + o.n + ' le prend mal.', [0, o.id]);
      }
    },
  },
  paix: {
    mk: d => {
      const o = G.emp[d.o];
      const rf = (combatPow(G.emp[0]) / Math.max(1, combatPow(o))).toFixed(1).replace('.', ',');
      return {
        q: 'PAIX ' + o.sh,
        ck: [
          ['DECISION', 'PAIX ?'],
          ['DEMANDE PAR', o.sh],
          ['EN GUERRE', (G.emp[0].wt[o.id] || 0) + ' CYCLES'],
          ['NOTRE FORCE', 'X' + rf],
        ],
        title: o.n + ' demande la paix',
        sh: 'PAIX ?',
        so: ['ACCEPTER', 'CONTINUER'],
        info: 'FORCE X' + (combatPow(G.emp[0]) / Math.max(1, combatPow(o))).toFixed(1).replace('.', ','),
        em: o.id,
        def: G.emp[0].dip.temper === 'audacieuse' && combatPow(G.emp[0]) > combatPow(o) * 1.3 ? 1 : 0,
      };
    },
    fx: (d, i) => {
      const o = G.emp[d.o];
      if (!o.alive) return;
      if (i === 0 && hostile(0, o.id)) makePeace(G.emp[0], o);
      else log('war', 'La guerre contre ' + o.n + ' continue.', [0, o.id]);
    },
  },
  anomalie: {
    mk: d => ({
      q: 'ANOMALIE',
      ck: [
        ['DECISION', 'ANOMALIE'],
        ['DECOUVERTE A', G.sys[d.s].n],
        ['ETUDIER', 'RECHERCHE'],
        ['EXPLOITER', '+' + ANOMALIE_CRISTAUX + ' CRISTAUX'],
        ['RISQUE', 'PIEGE'],
      ],
      title: 'Anomalie analysée à ' + G.sys[d.s].n,
      sh: 'ANOMALIE',
      so: ['ETUDIER', 'EXPLOITER', 'IGNORER'],
      info: G.sys[d.s].n,
      ic: 'science',
      def: G.emp[0].dip.temper === 'audacieuse' ? 1 : 0,
    }),
    fx: (d, i) => {
      const me = G.emp[0],
        s = G.sys[d.s];
      if (i === 0) {
        const k = me.cur || autoFocus(me);
        if (k) {
          me.rp[k] += tcost(me.tech[k]) * ANOMALIE_RECHERCHE;
          log(
            'sci',
            "Étude de l'anomalie de " + s.n + ' : la recherche en ' + TN[k] + ' progresse nettement.',
            [0],
          );
        }
      } else if (i === 1) {
        if (rnd() < ANOMALIE_REUSSITE) {
          gain(me, 'cristaux', 'evenements', ANOMALIE_CRISTAUX);
          log('evt', "Exploitation de l'anomalie de " + s.n + ' : +' + ANOMALIE_CRISTAUX + ' cristaux.', [0]);
        } else {
          const P = G.emp[4];
          for (let k = 0; k < ANOMALIE_PILLARDS; k++) {
            const u = spawn(P, 'pir', s.id);
            u.home = s.id;
          }
          log('evt', "L'anomalie de " + s.n + ' était un piège : des pillards en surgissent.', [0]);
        }
      } else log('evt', 'Anomalie de ' + s.n + ' laissée intacte.', [0]);
    },
  },
  epave: {
    mk: d => ({
      q: 'EPAVE',
      ck: [
        ['DECISION', 'EPAVE'],
        ['REPEREE A', G.sys[d.s].n],
        ['RECUPERER', 'CREDITS'],
        ['RISQUE', 'PIEGE'],
        ['SIGNALER', 'REPUTATION'],
      ],
      title: 'Épave repérée à ' + G.sys[d.s].n,
      sh: 'EPAVE',
      so: ['RECUPERER', 'SIGNALER'],
      info: G.sys[d.s].n,
      ic: 'alerte',
      def: G.emp[0].dip.temper === 'audacieuse' ? 0 : 1,
    }),
    fx: (d, i) => {
      const me = G.emp[0],
        s = G.sys[d.s];
      if (i === 0) {
        if (rnd() < EPAVE_REUSSITE) {
          const g = ri(EPAVE_GAIN[0], EPAVE_GAIN[1]);
          gain(me, 'credits', 'evenements', g);
          log('evt', 'Épave de ' + s.n + ' récupérée : +' + g + ' crédits.', [0]);
        } else {
          const P = G.emp[4];
          const u = spawn(P, 'pir', s.id);
          u.home = s.id;
          log('evt', "L'épave de " + s.n + ' cachait une balise pirate.', [0]);
        }
      } else {
        for (const o of majors()) if (o.id) setRel(me, o, me.rel[o.id] + EPAVE_REPUTATION);
        log(
          'evt',
          'Épave de ' + s.n + ' signalée aux autorités galactiques (réputation +' + EPAVE_REPUTATION + ').',
          [0],
        );
      }
    },
  },
};
function addDec(k, p) {
  if (G.dec.some(d => d.k === k && d.o === p.o && d.s === p.s)) return;
  if (G.dec.length >= DECISIONS_EN_ATTENTE_MAX && !DECISIONS_PRIORITAIRES.includes(k)) return;
  const d = { id: G.nid++, k, ...p, t: G.tick, ttl: DUREE_DECISION };
  Object.assign(d, DEC[k].mk(d));
  G.dec.push(d);
  G.lastDec = G.tick;
  log('dec', 'Décision : ' + d.title, [0]);
}
function decide(id, i, auto) {
  const d = G.dec.find(x => x.id === id);
  if (!d) return;
  G.dec = G.dec.filter(x => x !== d);
  {
    const X = sx(G.emp[0]);
    X.dec[d.k] = (X.dec[d.k] || 0) + 1;
    if (auto) X.decAuto++;
  }
  DEC[d.k].fx(d, i);
  clampStocks(); // un gain de décision ne laisse jamais un stock au-dessus de son plafond
  if (auto) log('dec', 'Décision par défaut : ' + d.so[i].toLowerCase() + '.', [0]);
}

/* ---------- situations d'ambiance ----------
   Décisions sans urgence, posées par l'ordonnanceur quand la barre est restée muette trop longtemps.
   Chacune a un coût, un gain et un choix par défaut selon le tempérament. */
const pickOr = (temper, prudent, bold) => (temper === 'audacieuse' ? bold : prudent);
const boostResearch = (e, points) => {
  const field = e.cur || autoFocus(e);
  if (field) e.rp[field] += points;
  return field;
};
Object.assign(DEC, {
  refugies: {
    mk: d => {
      const origin = d.o != null ? G.emp[d.o].sh : 'LOINTAINS';
      return {
        title: 'Des réfugiés demandent asile',
        sh: 'REFUGIES',
        q: 'REFUGIES',
        so: ['ACCUEILLIR', 'REFUSER'],
        ic: 'planete',
        em: d.o,
        def: 0,
        ck: [
          ['REFUGIES', origin],
          ['ACCUEILLIR', '+POPULATION'],
          ['ACCUEILLIR', '-' + REFUGIES.energie + ' ENERGIE'],
          ['ACCUEILLIR', 'REL +' + REFUGIES.relation],
          ['REFUSER', 'REL -' + REFUGIES.refus],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0],
        origin = d.o != null ? G.emp[d.o] : null,
        welcome = i === 0 && p.res.energie >= REFUGIES.energie;
      if (welcome) {
        gain(p, 'energie', 'evenements', -REFUGIES.energie);
        G.sys[p.cap].pop += REFUGIES.population;
        log('col', 'Des réfugiés s’installent à ' + G.sys[p.cap].n + ' : la population augmente.', [0]);
      } else log('evt', 'Les réfugiés sont refoulés.', [0]);
      if (origin && origin.alive)
        setRel(p, origin, p.rel[origin.id] + (welcome ? REFUGIES.relation : -REFUGIES.refus));
    },
  },
  tempete: {
    mk: d => ({
      title: 'Tempête ionique sur ' + G.sys[d.s].n,
      sh: 'TEMPETE',
      q: 'TEMPETE IONIQUE',
      so: ['RAPPELER', 'CONTINUER'],
      ic: 'energie',
      def: pickOr(G.emp[0].dip.temper, 0, 1),
      ck: [
        ['ALERTE', 'TEMPETE'],
        ['SUR', G.sys[d.s].n],
        ['RAPPELER', 'ARRET ' + TEMPETE.arret + ' C'],
        ['CONTINUER', 'AVARIES'],
        ['RISQUE', '1 SUR 2'],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0],
        s = G.sys[d.s],
        exposed = units(p).filter(u => u.loc === s.id || (u.m && u.m.to === s.id));
      if (i === 0) {
        p.storm = { id: s.id, until: G.tick + TEMPETE.arret };
        for (const u of exposed) if (u.t === 'ext') goHome(u, p, 'menace');
        log(
          'evt',
          'Tempête ionique : les extracteurs quittent ' + s.n + ' pour ' + TEMPETE.arret + ' cycles.',
          [0],
        );
        return;
      }
      let hit = 0;
      for (const u of exposed)
        if (u.loc === s.id && rnd() < TEMPETE.risque) {
          u.hp = Math.max(1, u.hp - u.max * TEMPETE.degats);
          hit++;
        }
      log(
        'evt',
        hit
          ? 'Tempête ionique à ' + s.n + ' : ' + hit + ' unité' + (hit > 1 ? 's' : '') + ' en avarie.'
          : 'La tempête ionique de ' + s.n + ' passe sans dégâts.',
        [0],
      );
    },
  },
  greve: {
    mk: d => ({
      title: 'Grève au chantier naval de ' + G.sys[d.s].n,
      sh: 'GREVE',
      q: 'GREVE CHANTIER',
      so: ['PAYER', 'ATTENDRE'],
      ic: 'flotte',
      def: pickOr(G.emp[0].dip.temper, 0, 1),
      ck: [
        ['GREVE', 'CHANTIER NAVAL'],
        ['A', G.sys[d.s].n],
        ['PAYER', '-' + GREVE.credits + ' CR'],
        ['ATTENDRE', 'RETARD ' + GREVE.retard + ' C'],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0];
      if (i === 0 && p.res.credits >= GREVE.credits) {
        gain(p, 'credits', 'evenements', -GREVE.credits);
        log(
          'evt',
          'Prime versée : le chantier naval reprend le travail (-' + GREVE.credits + ' crédits).',
          [0],
        );
        return;
      }
      for (const order of p.build) order.w += GREVE.retard;
      log(
        'evt',
        'Grève au chantier naval : les constructions prennent ' + GREVE.retard + ' cycles de retard.',
        [0],
      );
    },
  },
  mercenaires: {
    mk: () => ({
      title: 'Des mercenaires proposent leurs services',
      sh: 'MERCENAIRES',
      q: 'MERCENAIRES',
      so: ['ENGAGER', 'REFUSER'],
      ic: 'epee',
      def: pickOr(G.emp[0].dip.temper, 1, 0),
      ck: [
        ['OFFRE', 'MERCENAIRES'],
        ['ENGAGER', '+' + MERCENAIRES.gardes + ' GARDES'],
        ['ENGAGER', '-' + MERCENAIRES.credits + ' CR'],
        ['VOS CREDITS', fmtR(G.emp[0].res.credits)],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0];
      if (i !== 0 || p.res.credits < MERCENAIRES.credits) {
        log('evt', 'Les mercenaires repartent sans contrat.', [0]);
        return;
      }
      gain(p, 'credits', 'evenements', -MERCENAIRES.credits);
      for (let k = 0; k < MERCENAIRES.gardes; k++) spawn(p, 'gar', p.cap);
      const stat = sx(p);
      stat.un.gar = (stat.un.gar || 0) + MERCENAIRES.gardes;
      log('war', MERCENAIRES.gardes + ' gardes mercenaires rejoignent la Ligue.', [0]);
    },
  },
  percee: {
    mk: d => ({
      title: 'Percée scientifique : quel domaine pousser',
      sh: 'PERCEE',
      q: 'PERCEE : DOMAINE',
      so: [norm8(TN[d.a]), norm8(TN[d.b])],
      ic: 'science',
      def: 0,
      ck: [
        ['DECISION', 'PERCEE'],
        [norm8(TN[d.a]), 'NIVEAU ' + G.emp[0].tech[d.a]],
        [norm8(TN[d.b]), 'NIVEAU ' + G.emp[0].tech[d.b]],
        ['GAIN', 'DEMI-NIVEAU'],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0],
        field = i === 0 ? d.a : d.b;
      p.rp[field] += tcost(p.tech[field]) * PERCEE_PART;
      log('sci', 'Percée scientifique : la recherche en ' + TN[field] + ' avance d’un demi-niveau.', [0]);
    },
  },
  comete: {
    mk: () => ({
      title: 'Une comète riche traverse le territoire',
      sh: 'COMETE',
      q: 'COMETE RICHE',
      so: ['EXPLOITER', 'OBSERVER'],
      ic: 'metal',
      def: pickOr(G.emp[0].dip.temper, 1, 0),
      ck: [
        ['PASSAGE', 'COMETE'],
        ['EXPLOITER', '+' + COMETE.metal + ' METAL'],
        ['EXPLOITER', '+' + COMETE.cristaux + ' CRISTAUX'],
        ['RISQUE', 'PILLARDS'],
        ['OBSERVER', 'RECHERCHE'],
      ],
    }),
    fx: (d, i) => {
      const p = G.emp[0];
      if (i !== 0) {
        boostResearch(p, COMETE.recherche);
        log('sci', 'La comète est étudiée à distance : la recherche progresse.', [0]);
        return;
      }
      gain(p, 'metal', 'evenements', COMETE.metal);
      gain(p, 'cristaux', 'evenements', COMETE.cristaux);
      log('evt', 'Comète exploitée : +' + COMETE.metal + ' métal, +' + COMETE.cristaux + ' cristaux.', [0]);
      if (rnd() >= COMETE.risque) return;
      const where = G.adj[p.cap][0];
      for (let k = 0; k < 2; k++) spawn(G.emp[4], 'pir', where).home = where;
      log('evt', 'Le chantier de la comète attire des pillards près de ' + G.sys[p.cap].n + '.', [0]);
    },
  },
  transfuge: {
    mk: d => {
      const o = G.emp[d.o];
      return {
        title: 'Un transfuge de ' + o.n + ' demande protection',
        sh: 'TRANSFUGE',
        q: 'TRANSFUGE ' + o.sh,
        so: ['ACCUEILLIR', 'LIVRER'],
        em: o.id,
        def: pickOr(G.emp[0].dip.temper, 1, 0),
        ck: [
          ['TRANSFUGE', 'DE ' + o.sh],
          ['ACCUEILLIR', 'CARTES ' + o.sh],
          ['ACCUEILLIR', 'RECHERCHE'],
          ['ACCUEILLIR', 'REL -' + TRANSFUGE.relation],
          ['LIVRER', 'REL +' + TRANSFUGE.livrer],
        ],
      };
    },
    fx: (d, i) => {
      const p = G.emp[0],
        o = G.emp[d.o];
      if (!o.alive) return;
      if (i !== 0) {
        setRel(p, o, p.rel[o.id] + TRANSFUGE.livrer);
        log('dip', 'Le transfuge est remis à ' + o.n + ' (relation +' + TRANSFUGE.livrer + ').', [0, o.id]);
        return;
      }
      for (const s of own(o)) observe(p, s.id, true);
      const field = p.cur || autoFocus(p);
      if (field) p.rp[field] += tcost(p.tech[field]) * TRANSFUGE.recherche;
      setRel(p, o, p.rel[o.id] - TRANSFUGE.relation);
      log(
        'int',
        'Le transfuge livre les cartes de ' + o.n + ' et ses travaux (relation -' + TRANSFUGE.relation + ').',
        [0, o.id],
      );
    },
  },
});
/* conditions de chaque situation d'ambiance : renvoie les paramètres de la décision, ou null si elle n'a pas lieu d'être */
const knownRival = p => {
  const rivals = majors().filter(o => o.id !== 0 && p.contact[o.id]);
  return rivals.length ? pick(rivals) : null;
};
const AMBIANCE = {
  refugies: p => {
    const o = knownRival(p);
    return o ? { o: o.id } : {};
  },
  tempete: p => {
    const miner = units(p, 'ext').find(u => u.m && u.m.k === 'mine' && !u.path.length);
    return miner ? { s: miner.loc } : null;
  },
  greve: p => (p.build.length ? { s: p.build[0].loc } : null),
  mercenaires: p => (p.res.credits >= MERCENAIRES.credits ? {} : null),
  percee: p => {
    const open = TECH.filter(t => p.tech[t.k] < TMAX).sort((x, y) => p.tech[x.k] - p.tech[y.k]);
    return open.length >= 2 ? { a: open[0].k, b: open[1].k } : null;
  },
  comete: () => ({}),
  transfuge: p => {
    const o = knownRival(p);
    return o ? { o: o.id } : null;
  },
};
/* ordonnanceur : après CALME_MAX cycles sans nouvelle décision, pose la situation possible la moins récemment vue */
function ambientSituation(p) {
  if (G.dec.length || G.tick - (G.lastDec || 0) < CALME_MAX) return;
  p.amb = p.amb || {};
  const ready = Object.keys(AMBIANCE)
    .map(key => [key, AMBIANCE[key](p)])
    .filter(entry => entry[1]);
  if (!ready.length) return;
  const oldest = Math.min(...ready.map(([key]) => p.amb[key] || 0)),
    [key, params] = pick(ready.filter(([k]) => (p.amb[k] || 0) === oldest));
  p.amb[key] = G.tick;
  addDec(key, params);
}

/* débouchés : améliorations et porte stellaire */
const UPMAX = 5,
  upCost = level => ({
    metal: COUT_AMELIORATION.metal * (level + 1),
    energie: COUT_AMELIORATION.energie * (level + 1),
    credits: COUT_AMELIORATION.credits * (level + 1),
  });
const GATE = Array.from({ length: PORTE_PHASES }, (_, phase) => ({
  metal: Math.round(PORTE_PHASE_1.metal * Math.pow(PORTE_CROISSANCE, phase)),
  energie: Math.round(PORTE_PHASE_1.energie * Math.pow(PORTE_CROISSANCE, phase)),
  cristaux: Math.round(PORTE_PHASE_1.cristaux * Math.pow(PORTE_CROISSANCE, phase)),
  credits: Math.round(PORTE_PHASE_1.credits * Math.pow(PORTE_CROISSANCE, phase)),
}));
function buyUp(e, t, manual) {
  if (upk(e, t) >= UPMAX) return 'niveau maximum';
  const c = upCost(upk(e, t));
  for (const k in c)
    if (e.res[k] < c[k] + (manual ? 0 : stockCap(e, k) * RESERVE_AVANT_AMELIORATION))
      return 'manque de ' + RL[k].toLowerCase();
  pay(e, c, 'ameliorations');
  e.up[t]++;
  for (const u of units(e, t)) {
    const r = u.hp / u.max;
    u.max =
      UT[t].hp *
      (1 + BONUS_TECH_COMBAT * e.tech.blin) *
      (1 + BONUS_AMELIORATION * e.up[t]) *
      veteranFactor(u);
    u.hp = u.max * r;
  }
  if (e.id === 0) log('sci', 'Amélioration : ' + UT[t].np.toLowerCase() + ' niveau ' + e.up[t] + '.', [0]);
  return null;
}
function surplus(e) {
  if (e.p === 'pirate') return;
  const m = e.surplus;
  if (m !== 'porte' && G.tick % PERIODE_AMELIORATIONS === 0) {
    const order = [e.upPrio, ...TYPES.filter(t => t !== e.upPrio)].sort(
      (a, b) => (a === e.upPrio ? -1 : 0) || upk(e, a) - upk(e, b),
    );
    for (const t of order) {
      if (upk(e, t) >= UPMAX) continue;
      buyUp(e, t, false);
      break;
    }
  }
  if (m !== 'ameliorations' && e.gate.ph < GATE.length) {
    let done = true;
    for (const r of RES) {
      const rem = gateNeed(e, r) - e.gate.pts[r];
      if (rem <= 0) continue;
      done = false;
      const over = e.res[r] - stockCap(e, r) * keepOf(e);
      if (over > 0) {
        const q = Math.min(rem, over * PORTE_PART_EXCEDENT);
        e.res[r] -= q;
        flow(e, r, 'porte', -q);
        e.gate.pts[r] += q;
      }
    }
    if (done) {
      e.gate.ph++;
      e.gate.pts = { metal: 0, energie: 0, cristaux: 0, credits: 0 };
      log(
        e.id === 0 ? 'sci' : 'evt',
        (e.id === 0 ? 'Porte stellaire' : 'Porte stellaire de ' + e.n) +
          ' : phase ' +
          e.gate.ph +
          ' sur ' +
          GATE.length +
          ' terminée.',
        [e.id],
      );
    }
  }
}
/* objectifs */
const OBJ = [
  { n: 'Explorer 12 systèmes', f: e => Object.keys(e.intel).length, v: 12, r: { credits: 80 } },
  { n: 'Posséder 3 colonies', f: e => own(e).length, v: 3, r: { metal: 150 } },
  {
    n: 'Poser une balise de détection',
    f: e => G.sys.filter(s => s.bld.balise === e.id + 1).length,
    v: 1,
    r: { cristaux: 60 },
  },
  {
    n: 'Livrer 1 000 ressources',
    f: e => Math.round(RES.reduce((a, k) => a + e.stats.deliv[k], 0)),
    v: 1000,
    r: { credits: 120 },
  },
  {
    n: 'Acheter une amélioration',
    f: e => TYPES.reduce((a, t) => a + upk(e, t), 0),
    v: 1,
    r: { energie: 120 },
  },
  { n: 'Posséder 5 colonies', f: e => own(e).length, v: 5, r: { metal: 250, energie: 150 } },
  { n: 'Détruire un repaire pirate', f: e => e.stats.lairs, v: 1, r: { credits: 200 } },
  {
    n: 'Atteindre 10 niveaux de recherche',
    f: e => TECH.reduce((a, t) => a + e.tech[t.k], 0),
    v: 10,
    r: { cristaux: 150 },
  },
  { n: 'Explorer 25 systèmes', f: e => Object.keys(e.intel).length, v: 25, r: { credits: 200 } },
  { n: 'Terminer la phase 1 de la porte stellaire', f: e => e.gate.ph, v: 1, r: { metal: 300 } },
  { n: 'Posséder 8 colonies', f: e => own(e).length, v: 8, r: { credits: 300, metal: 300 } },
  { n: 'Terminer la phase 3 de la porte stellaire', f: e => e.gate.ph, v: 3, r: { cristaux: 300 } },
  {
    n: 'Atteindre 25 niveaux de recherche',
    f: e => TECH.reduce((a, t) => a + e.tech[t.k], 0),
    v: 25,
    r: { credits: 400 },
  },
];
const objActive = e => {
  e.od = e.od || [];
  return OBJ.map((o, i) => i)
    .filter(i => !e.od.includes(i))
    .slice(0, 4);
};
function objectives() {
  const e = G.emp[0];
  for (const i of objActive(e)) {
    const o = OBJ[i];
    if (o.f(e) < o.v) continue;
    e.od.push(i);
    e.obj = e.od.length;
    for (const k in o.r) gain(e, k, 'objectifs', o.r[k]);
    log(
      'evt',
      'Objectif atteint : ' +
        o.n.toLowerCase() +
        ' (' +
        Object.entries(o.r)
          .map(([k, v]) => '+' + v + ' ' + RL[k].toLowerCase())
          .join(', ') +
        ').',
      [0],
    );
  }
}
/* décisions déclenchées par la situation */
/* chaque situation renvoie vrai si elle a posé une décision : son délai de garde démarre alors */
function convoyAlert(p) {
  for (const u of units(p, 'ext')) {
    if (u.cargo < 15) continue;
    const near = [u.loc, ...(u.path.length ? [u.path[0]] : [])];
    const enemies = G.units.filter(
      x => !x.dead && near.includes(x.loc) && UT[x.t].atk > 0 && hostile(0, x.emp),
    ).length;
    if (!enemies || !network(p).has(u.loc)) continue;
    if (G.units.some(x => !x.dead && x.emp === 0 && x.t === 'gar' && x.loc === u.loc)) continue;
    addDec('convoi', { u: u.id, s: u.loc, n: enemies });
    return true;
  }
  return false;
}
function merchantVisit(p) {
  if (G.tick <= 40 || rnd() >= PROBA_MARCHAND) return false;
  const plenty = RES.filter(r => r !== 'credits' && p.res[r] > stockCap(p, r) * 0.6);
  if (plenty.length) addDec('marchand', { r: pick(plenty), sens: 'vente' });
  else if (p.res.credits > 180) addDec('marchand', { r: wantRes(p)[0], sens: 'achat' });
  else return false;
  return true;
}
/* une seule proposition de sabotage par rival et par phase de sa porte */
function sabotageChance(p) {
  for (const o of majors()) {
    if (o.id === 0 || !p.contact[o.id] || o.gate.ph < PHASE_SABOTAGE) continue;
    p.sabS = p.sabS || {};
    if (p.sabS[o.id] === o.gate.ph) continue;
    p.sabS[o.id] = o.gate.ph;
    addDec('sabotage', { o: o.id });
    return true;
  }
  return false;
}
function allyRequest() {
  for (const o of majors()) {
    if (o.id === 0 || !ally(0, o.id)) continue;
    const foe = majors().find(x => x.id !== 0 && hostile(o.id, x.id));
    if (foe && rnd() < PROBA_AIDE) {
      addDec('aide', { o: o.id, f: foe.id });
      return true;
    }
  }
  return false;
}
const SITUATIONS = [
  ['conv', convoyAlert, DELAI_CONVOI],
  ['mar', merchantVisit, DELAI_MARCHAND],
  ['sab', sabotageChance, DELAI_SABOTAGE],
  ['aide', allyRequest, DELAI_AIDE],
];
function situations() {
  const p = G.emp[0];
  if (!p.alive) return;
  for (const [key, trigger, delay] of SITUATIONS)
    if ((p.cd[key] || 0) <= G.tick && trigger(p)) p.cd[key] = G.tick + delay;
  ambientSituation(p);
}

/* ---------- historique des statistiques ----------
   Une colonne de nombres par mesure, la plus ancienne en tête : bien plus léger en mémoire et dans la sauvegarde
   qu'une liste d'objets. Chaque colonne est [nom, écriture, lecture] ; les valeurs sont stockées en entiers */
const entier = [v => Math.round(v), v => v];
const HIST_COLS = [
  ['t', ...entier],
  ['lost', ...entier],
  ['lostU', ...entier],
  ['fresh', ...entier],
  ['known', ...entier],
  ['avail', v => Math.round(v * 100), v => v / 100],
  ['units', ...entier],
  ['pow', v => Math.round(v * 10), v => v / 10],
  ['cols', ...entier],
  ['kills', ...entier],
  ['bn', ...entier],
];
const HIST_DELIV = RES.map(r => 'd_' + r),
  HIST_SCORE = [0, 1, 2, 3, 4].map(i => 's' + i);
const newHistory = () =>
  Object.fromEntries([...HIST_COLS.map(c => c[0]), ...HIST_DELIV, ...HIST_SCORE].map(name => [name, []]));
const histLength = () => G.stat.t.length;
function histPush(rec) {
  const H = G.stat;
  for (const [name, write] of HIST_COLS) H[name].push(write(rec[name]));
  RES.forEach((r, i) => H[HIST_DELIV[i]].push(Math.round(rec.deliv[r])));
  HIST_SCORE.forEach((name, i) => H[name].push(rec.score[i] == null ? -1 : rec.score[i]));
  if (histLength() > limit('hist')) for (const name in H) H[name].shift();
}
/* relevé d'indice i sous la forme lue par le tableau de bord, ou undefined hors de l'historique */
function histAt(i) {
  const H = G.stat;
  if (i < 0 || i >= histLength()) return undefined;
  const rec = { deliv: {}, score: HIST_SCORE.map(name => (H[name][i] < 0 ? null : H[name][i])) };
  for (const [name, , read] of HIST_COLS) rec[name] = read(H[name][i]);
  RES.forEach((r, k) => (rec.deliv[r] = H[HIST_DELIV[k]][i]));
  return rec;
}
/* tout l'historique, reconstruit une fois par cycle au plus */
const histAll = () => cache('hist', () => Array.from({ length: histLength() }, (_, i) => histAt(i)));
/* limites de mémoire de l'état, réglables par l'hôte : la page garde de longs historiques, la barre des courts */
const LIMITES = { hist: 200, log: 300, rep: 80, jalons: JALONS_MAX };
const limit = key => (G.cfg && G.cfg[key]) || LIMITES[key];
function setLimits(limits) {
  G.cfg = { ...(G.cfg || {}), ...limits };
}
/* sauvegarde d'une version antérieure : historique en liste d'objets, converti en colonnes */
function migrateState(g) {
  /* les rivaux ne tiennent plus de comptabilité de flux ni d'historique de remplissage */
  for (const e of g.emp.slice(1)) {
    delete e.fa;
    delete e.fr;
    delete e.fl;
    delete e.stats.fills;
  }
  if (g.logN == null) {
    /* le marqueur « déjà vu » que la barre posait sur chaque ligne du journal n'existe plus */
    g.logN = g.log.length;
    for (const l of g.log) delete l._s;
  }
  if (!Array.isArray(g.stat)) return g;
  const old = g.stat,
    current = G;
  G = g;
  g.stat = newHistory();
  for (const rec of old) histPush(rec);
  G = current;
  return g;
}
/* statistiques pour le tableau de bord */
function stats() {
  const p = G.emp[0],
    ks = Object.keys(p.intel).map(Number),
    ages = ks.map(id => age(p, id));
  const cu = units(p).filter(u => UT[u.t].atk > 0),
    avail = cu.length
      ? cu.filter(u => u.hp >= u.max * 0.6 && !(u.m && u.m.k === 'repli')).length / cu.length
      : 1;
  const rec = {
    t: G.tick,
    deliv: p.stats.deliv,
    lost: p.stats.lost,
    lostU: p.stats.lostU,
    fresh: ages.length ? ages.reduce((a, b) => a + Math.min(b, 150), 0) / ages.length : 0,
    known: ks.length,
    avail,
    units: units(p).length,
    pow: combatPow(p),
    cols: own(p).length,
    kills: p.stats.kills,
    bn: Object.values(sx(p).bld).reduce((a, b) => a + b, 0),
    score: G.emp.map(e => (e.alive ? score(e) : null)),
  };
  histPush(rec);
  const old = histAt(histLength() - 26);
  if (old && p.alive && (p.cd.crash || 0) <= G.tick && old.pow > 15 && rec.pow < old.pow * 0.6) {
    p.cd.crash = G.tick + 80;
    log(
      'war',
      'Alerte : la puissance militaire de la Ligue a chuté de ' +
        Math.round((1 - rec.pow / old.pow) * 100) +
        ' % en 50 cycles.',
      [0],
    );
  }
}
function runEmpire(e) {
  economy(e);
  production(e);
  vision(e);
  const gs = units(e, 'gar');
  gs.forEach((u, i) => aiGar(u, e, i, gs.length));
  const AI = { exp: aiExp, ext: aiExt, ass: aiAss, bld: aiBld };
  for (const u of units(e)) {
    u.age++;
    if (u.nf) promote(u, e);
    if (AI[u.t]) AI[u.t](u, e);
  }
  groupAssault(e);
}
function regenSites() {
  if (G.tick % REGEN_PERIODE !== 0) return;
  for (const s of G.sys)
    for (const st of s.sites) {
      const d = SITES[st.t];
      if (d.r && st.amt < st.max)
        st.amt = Math.min(st.max, st.amt + d.regen * REGEN_PERIODE * (REGEN_RESERVE_BASSE - st.amt / st.max));
    }
}
function expireDecisions() {
  for (const d of [...G.dec]) {
    d.ttl--;
    if (d.ttl <= 0) decide(d.id, d.def, true);
  }
}
function clampStocks() {
  for (const e of majors())
    for (const k of RES) {
      const c = stockCap(e, k);
      if (e.res[k] > c) {
        flow(e, k, 'plafond', c - e.res[k]);
        e.res[k] = c;
      }
    }
}
const dominationNeed = () => Math.ceil(G.sys.length * PART_DOMINATION);
/* cycles consécutifs passés au-dessus du seuil de domination ; le début et la fin du compte à rebours sont annoncés */
function holdDomination(e) {
  const before = e.domT || 0;
  e.domT = own(e).length >= dominationNeed() ? before + 1 : 0;
  if (e.domT === 1 && DOMINATION_TENUE > 0)
    log(
      'evt',
      e.n + ' domine la galaxie : victoire dans ' + DOMINATION_TENUE + ' cycles si rien ne change.',
      [e.id],
    );
  else if (!e.domT && before > 1) log('evt', e.n + ' ne domine plus la galaxie.', [e.id]);
  return e.domT;
}
/* cycles restants avant la victoire par domination d'un empire, ou null s'il ne domine pas */
const dominationLeft = e => (e.domT ? Math.max(0, DOMINATION_TENUE + 1 - e.domT) : null);
function victoryOf(e) {
  if (holdDomination(e) > DOMINATION_TENUE) return 'Domination';
  if (TECH.every(t => e.tech[t.k] >= TMAX)) return 'Ascension';
  if (e.gate.ph >= GATE.length) return 'Porte stellaire';
  return null;
}
function checkEnd() {
  if (!G.emp[0].alive) {
    const w = majors().sort((a, b) => score(b) - score(a))[0];
    G.winner = { e: w ? w.id : 1, k: 'Anéantissement', t: G.tick };
    log('evt', "Défaite : la Ligue d'Orion est anéantie.", [0]);
    return;
  }
  for (const e of majors()) {
    const k = victoryOf(e);
    if (!k) continue;
    G.winner = { e: e.id, k, t: G.tick };
    log('evt', 'Victoire par ' + k.toLowerCase() + ' : ' + e.n + '.', [e.id]);
    return;
  }
}
function tick() {
  if (G.winner) return;
  G.tick++;
  for (const e of alive()) if (e.p !== 'pirate') runEmpire(e);
  for (const e of alive()) surplus(e);
  objectives();
  situations();
  regenSites();
  pirates();
  move();
  combat();
  diplomacy();
  expireDecisions();
  if (G.tick % 2 === 0) stats();
  clampStocks();
  checkEnd();
}
/* accès à l'état pour un hôte qui importe sim.js comme module ES (tests, portage sur la barre) */
const getGame = () => G;
function setGame(game) {
  G = migrateState(game);
  return G;
}
/*SIM-END*/
/*EXPORTS-START : bloc retiré par build.py et par tests/load.js, qui chargent sim.js comme un script classique */
export {
  newGame,
  tick,
  getGame,
  setGame,
  addDec,
  decide,
  buyUp,
  RES,
  RL,
  RC,
  PERSO,
  SITES,
  UT,
  TYPES,
  BLD,
  TECH,
  TMAX,
  UPMAX,
  GATE,
  OBJ,
  DEC,
  own,
  units,
  majors,
  maxUnits,
  stockCap,
  extCap,
  upCost,
  gateNeed,
  keepOf,
  score,
  combatPow,
  hostile,
  ally,
  network,
  known,
  age,
  relOf,
  threatAt,
  objActive,
  victoryOf,
  dominationNeed,
  dominationLeft,
  buildCost,
  colonyLevel,
  popCap,
  NIVEAUX_COLONIE,
  histAll,
  histLength,
  setLimits,
  migrateState,
  sx,
};
/*EXPORTS-END*/
