// Système de design Yaka — palette, rayons, typographie
// Couleurs en valeurs fixes (identité de marque), pas de variables CSS adaptatives :
// l'app a son propre thème clair indépendant du thème système pour la V1.
// Le mode sombre est un chantier séparé, prévu mais pas construit dans cette passe.
//
// Direction artistique "Terre & Fleuve" (phase 1 — design system + homepage) :
// la palette d'origine est conservée telle quelle ; les tons ci-dessous
// (laveDeep, nuit, nuit2, surfaceSunken) ne font qu'approfondir les sections
// sombres et les scrims photo, qui utilisaient jusqu'ici des rgba(0,0,0,x)
// génériques dispersés dans plusieurs écrans (Welcome, Login).

export const colors = {
  lave: '#712B13',
  laveSoft: '#FAECE7',
  laveDeep: '#4A1B0C',
  fleuve: '#0F6E56',
  fleuveDark: '#085041',
  fleuveSoft: '#E1F5EE',
  or: '#854F0B',
  orSoft: '#FAEEDA',
  amber: '#FAC775',
  foret: '#1F4D3A',
  foretSoft: '#DCEEE3',
  cream: '#FAF8F4',
  white: '#FFFFFF',
  ink: '#2C2C2A',
  muted: '#5F5E5A',
  // Assombri depuis #888780, qui donnait 3,40 de contraste sur cream et 3,61
  // sur blanc — sous le seuil de 4,5 exigé pour du texte courant. Il porte
  // pourtant 170 usages : légendes, indications de saisie, prix secondaires.
  // À 4,73 et 5,02, ces textes redeviennent lisibles en plein soleil sur un
  // téléphone d'entrée de gamme, et reste distinctement plus sombre :
  // la hiérarchie à trois niveaux tient toujours.
  faint: '#726F67',
  border: '#E5E3DA',
  borderStrong: '#D3D1C7',
  // Contour d'un champ de saisie. `border` et `borderStrong` sont des filets
  // de séparation : à 1,29 et 1,52 de contraste sur blanc, ils ne suffisent pas
  // à délimiter une zone où l'on doit cliquer (WCAG 1.4.11 demande 3:1 pour le
  // contour d'un composant). Celui-ci atteint 3,4 sur blanc et 3,2 sur cream.
  // À réserver aux champs : sur une carte ou un séparateur, il alourdirait.
  borderField: '#8F8B82',
  // Noir de marque (teinté lave), pour les scrims photo et sections sombres —
  // remplace les rgba(0,0,0,x) et hex ad hoc utilisés jusqu'ici.
  nuit: '#1A0A03',
  nuit2: '#2E0F05',
  // Crème légèrement plus soutenu, pour distinguer une bande éditoriale
  // du canevas principal sans sortir de la famille "cream".
  surfaceSunken: '#F2EDE3',

  // Jetons sémantiques (statuts, alertes) — alignés sur la palette "Terre &
  // Fleuve" existante plutôt que sur un rouge/vert/jaune générique.
  // success reprend exactement foret/foretSoft (déjà la couleur "site
  // touristique validé" de l'app) ; warning reprend or/orSoft (déjà utilisé
  // pour les notes/étoiles). danger est la seule teinte réellement nouvelle
  // ici : un rouge terracotta de la même famille chaude que lave, mais
  // distinct pour ne pas se confondre avec les états actifs/primaires.
  success: '#1F4D3A',
  successSoft: '#DCEEE3',
  warning: '#854F0B',
  warningSoft: '#FAEEDA',
  // Aligné sur #C0392B, déjà écrit en dur dans 20 fichiers. Adopter la valeur
  // en usage plutôt que la mienne évite un changement visuel dans toute
  // l'application pour un gain de contraste marginal — les deux passent AA.
  danger: '#C0392B',
  dangerSoft: '#FBEAE5',

  // ── Bordures assorties aux fonds `…Soft` ────────────────────────────────
  // Chaque fond doux appelle un filet de la même famille. Le système ne les
  // avait jamais nommés, alors chaque écran les a réécrits en dur : 15 usages
  // répartis sur admin/ et pro/, tous avec la même valeur. Ils sont repris ici
  // tels quels — les nommer ne change rien à l'écran, seulement à qui décide.
  // Note : leur contraste sur leur propre fond est faible (1,1 à 1,5). Ce sont
  // des filets décoratifs, jamais porteurs d'information ; les renforcer serait
  // un choix visuel à part, pas une unification.
  laveBorder: '#F5C4B3',
  successBorder: '#A8D5B5',
  warningBorder: '#F0C070',
  dangerBorder: '#FFD5D5',

  // ── Surfaces sombres et texte posé dessus ───────────────────────────────
  // `nuit` et `nuit2` couvraient les fonds sombres, mais rien ne nommait le
  // texte qu'on y pose. D'où trois gris inventés sur place dans admin/ et
  // (auth)/. Un seul suffit : il tient AA sur les deux fonds (6,9 et 6,4).
  nuit3: '#3D1408',        // brun de marque, fond plein de welcome et login
  chrome: '#1F1A16',       // gris très sombre, barre latérale de l'admin
  onDarkMuted: '#A8A39A',  // texte secondaire sur nuit3 ou chrome

  // ── Jetons nommés d'après l'audit du 26/11/2026 ─────────────────────────
  // Voile posé derrière une feuille ou un dialogue. Il existait en quatre
  // variantes (noir à 40, 45 et 50 %, nuit à 45 %) selon l'écran : une seule
  // désormais, teintée `nuit` comme le reste des fonds sombres.
  overlay: 'rgba(26,10,3,0.45)',
  // Ombre portée d'un texte posé sur une photo. Teintée comme `nuit`, pas
  // noire : la règle « jamais de #000 » vaut aussi pour les ombres de texte.
  ombreTexte: 'rgba(26,10,3,0.45)',
  // Texte secondaire posé sur `lave` ou sur une photo assombrie : le crème
  // atténué était réécrit une quinzaine de fois, entre 65 et 85 % d'opacité.
  // À 78 %, il garde 7,9 de contraste sur lave.
  onBrandMuted: 'rgba(250,248,244,0.78)',
  // Message d'erreur sur fond sombre (connexion) : `danger` y serait illisible.
  dangerOnDark: '#FFB4A8',
  // Couleurs d'illustration du lever de soleil (écran de chargement, onglet
  // Culture). Jamais pour du texte ni pour un état d'interface.
  soleil: '#F0A042',
  braise: '#D85A30',
} as const;

export const categoryColors: Record<string, { accent: string; soft: string; label: string }> = {
  hotel: { accent: colors.lave, soft: colors.laveSoft, label: 'Hôtels' },
  furnished_house: { accent: colors.fleuveDark, soft: colors.fleuveSoft, label: 'Maisons meublées' },
  restaurant: { accent: colors.or, soft: colors.orSoft, label: 'Restaurants' },
  site: { accent: colors.foret, soft: colors.foretSoft, label: 'Sites touristiques' },
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,

  // ── Graduations complémentaires ─────────────────────────────────────────
  // Deux valeurs que l'échelle sémantique ne portait pas, conservées après le
  // resserrement parce qu'elles correspondent à des formes réellement
  // distinctes : 4 pour les très petites pastilles, 16 pour les grandes
  // surfaces. Les rayons intermédiaires (6, 10, 14) ont été absorbés.
  //
  // Le rayon 10 était pourtant le plus employé du produit — 62 occurrences,
  // devant `sm` (8) et `md` (12). C'est ce qui rendait le dessin flou : trois
  // arrondis presque identiques cohabitaient sans qu'aucun ne domine. Ils sont
  // désormais répartis entre 8 et 12.
  v4: 4,
  v16: 16,
} as const;

// Rapports d'image — direction photographique.
//
// L'audit du 03/09/2026 n'a trouvé que cinq `aspectRatio` dans toute
// l'application, dont trois pour des aperçus d'administration. Les photos de
// contenu, elles, étaient posées dans des boîtes de hauteur fixe : la carte
// d'établissement imposait 130 px quelle que soit sa largeur, si bien que le
// recadrage changeait d'un écran à l'autre sans que personne l'ait décidé.
//
// Trois rapports suffisent, et trois seulement : au-delà, la contrainte cesse
// d'en être une. Ils valent pour les photos de contenu ; les vignettes carrées
// d'administration gardent leur dimension fixe, qui n'est pas une photo mais
// une pastille.
export const ratios = {
  carte: 3 / 2,     // photo de carte : assez haute pour situer un lieu
  bandeau: 16 / 9,  // bande pleine largeur, hero
  carre: 1,         // vignette, avatar
} as const;

// Côté minimal d'une cible tactile (Apple HIG, WCAG 2.5.5). Le dessin peut être
// plus petit — une pastille de 32, une icône de 18 — mais la zone qui reçoit le
// doigt, elle, ne descend pas sous cette valeur. Voir components/BoutonIcone.
export const cible = { min: 44 } as const;

// Épaisseur du trait des icônes (lucide). Sans valeur, une icône prend 2 : sur
// un même écran se côtoyaient des traits de 1,75, 1,8 et 2, ce qui suffit à
// faire paraître une interface assemblée de pièces diverses. 1,75 était déjà
// la valeur la plus employée. Un trait différent reste permis quand il dit
// quelque chose (coche appuyée à 2,5, dessin fin à 1).
export const icone = { trait: 1.75 } as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
  // Gouttière d'écran — 18, officialisée d'après la Homepage (écran de
  // référence), qui l'exprimait jusqu'ici en `spacing.md + 2`. Arithmétiquement
  // étrangère à l'échelle par doublement ci-dessus, mais c'est la valeur
  // réellement en place sur 15 fichiers : la nommer vaut mieux que la laisser
  // se propager en littéral. Ne pas l'utiliser pour autre chose qu'une
  // gouttière horizontale d'écran.
  gutter: 18,

  // ── Graduations complémentaires ─────────────────────────────────────────
  // Trois valeurs que l'échelle sémantique ne portait pas — 2, 12 et 20 — et
  // qui comptent parmi les plus employées du produit (12 à lui seul : 297
  // usages après resserrement).
  //
  // ── Ce qu'a fait le resserrement ────────────────────────────────────────
  // Le produit employait une vingtaine d'écarts distincts : 2, 3, 4, 5, 6, 7,
  // 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 20, 22, 24. Une page dont les
  // gouttières valent 6, 7, 8, 9 et 10 n'a pas de rythme, elle a du bruit —
  // l'œil ne trouve aucun battement auquel se raccrocher.
  //
  // 547 valeurs ont été reportées sur l'ancre la plus proche, en tranchant les
  // égalités vers l'ancre la plus employée : le produit s'est resserré vers son
  // propre centre de gravité, pas vers une grille importée. Aucun déplacement
  // ne dépasse 2 px. Les trois principaux : 10 → 12 (175 fois), 14 → 12 (101),
  // 6 → 8 (96).
  //
  // Il reste sept ancres : 2, 4, 8, 12, 16, 20, 24 — puis 32, 48, 64 pour les
  // grandes respirations, et 18 pour la seule gouttière.
  //
  // Deux limites posées volontairement. Au-delà de 24, on ne touche à rien :
  // ce ne sont plus des écarts de rythme mais des dimensions de mise en page
  // (un dégagement sous la barre d'onglets vaut 90, le ramener à 64 casserait
  // l'écran). Et les valeurs fractionnaires (1,5 sur les petites pastilles)
  // sont des ajustements optiques, pas des écarts.
  v2: 2,
  v12: 12,
  v20: 20,
} as const;

// Points de rupture pour l'adaptation desktop/tablette/mobile (lib/responsive.ts).
export const breakpoints = {
  tablet: 768,
  desktop: 1024,
  // Largeur de contenu maximale sur grand écran — au-delà, on centre plutôt
  // que d'étirer la mise en page mobile indéfiniment.
  contentMax: 1200,
  // Largeur maximale d'un formulaire ou d'un texte suivi. `contentMax` convient
  // à une grille de cartes ; appliqué à un champ de saisie, il donne un champ de
  // mot de passe de 1200 px, que l'œil ne sait plus parcourir. 480 correspond à
  // la mesure de lecture confortable (environ 65 signes) et à la largeur d'un
  // formulaire à une colonne.
  formMax: 480,
  // Deux largeurs intermédiaires, qui ne sont pas inventées : ce sont celles
  // déjà en place côté admin, où 700 revient quatre fois et 900 une. Les nommer
  // permet aux écrans pro — qui n'avaient aucune limite et s'étiraient d'un
  // bord à l'autre — de rejoindre la même échelle plutôt que d'en créer une.
  panelMax: 700,      // liste ou panneau à une colonne
  dashboardMax: 900,  // tableau de bord à plusieurs colonnes
} as const;

export const fonts = {
  // Chargées via @expo-google-fonts/playfair-display et @expo-google-fonts/manrope
  // dans app/_layout.tsx.
  // Playfair Display — voix éditoriale : titres, noms d'établissements, citations.
  display: 'PlayfairDisplay_400Regular_Italic',
  displayMedium: 'PlayfairDisplay_500Medium',
  displaySemiBold: 'PlayfairDisplay_600SemiBold',
  displayBoldItalic: 'PlayfairDisplay_700Bold_Italic',
  // Manrope — voix d'interface : navigation, boutons, formulaires, données.
  sans: 'Manrope_400Regular',
  sansMedium: 'Manrope_500Medium',
  sansSemiBold: 'Manrope_600SemiBold',
  sansBold: 'Manrope_700Bold',
} as const;

// Échelle typographique — source de vérité unique pour toute l'application.
// (voir SectionHeading pour un exemple d'utilisation).
//
// Harmonisation (généralisation post-Homepage) : les entrées ci-dessous sous
// "styles homepage généralisés" reprennent exactement les valeurs littérales
// qui vivaient jusqu'ici dans app/(tabs)/index.tsx — mêmes graisses, mêmes
// tailles, mêmes interlignages (ou absence d'interlignage) qu'avant. Aucune
// n'a été ajustée pour "faire joli" : le but de cette passe est zéro
// changement visuel, seulement un nommage propre.
export const typography = {
  // Échelle display existante
  displayHero: { fontFamily: fonts.displayMedium, fontSize: 40, lineHeight: 44 },
  displayLg: { fontFamily: fonts.displayMedium, fontSize: 28, lineHeight: 33 },
  displayMd: { fontFamily: fonts.displayMedium, fontSize: 21, lineHeight: 26 },
  // Interligne corrigé à 25 (au lieu de 22) pour refléter la vraie valeur
  // utilisée par la citation de la bande éditoriale — cette entrée n'était
  // utilisée nulle part ailleurs, la correction ne change donc rien de plus.
  displaySm: { fontFamily: fonts.display, fontSize: 17, lineHeight: 25 },

  // Échelle sans/overline existante
  overline: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1.4 },
  bodyLg: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 21 },
  caption: { fontFamily: fonts.sansMedium, fontSize: 12.5, lineHeight: 17 },
  button: { fontFamily: fonts.sansSemiBold, fontSize: 15 },

  // Styles homepage généralisés — noms sémantiques (par rôle), pas par taille
  brand: { fontFamily: fonts.displayMedium, fontSize: 21 }, // logo / nom de marque
  heroTitle: { fontFamily: fonts.displayMedium }, // titre du hero — taille responsive gérée à l'appel
  tileTitle: { fontFamily: fonts.displayMedium, fontSize: 19 }, // libellé de tuile catégorie
  cardTitle: { fontFamily: fonts.displayMedium, fontSize: 15.5 }, // nom d'établissement (carte)
  editorialTitle: { fontFamily: fonts.displayBoldItalic, fontSize: 27, lineHeight: 33 }, // moment fort (ex. bande Fleuve Congo)
  // Ces trois styles valaient 10,5, 10 et 9,5 px, sous le plancher de 11 que
  // l'échelle se fixe plus bas (« les textes écrits sous 10 px remontent à
  // 11 »). Ils y sont ramenés : l'écart ne dépasse pas 1,5 px.
  overlineSm: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 1 }, // kicker sur photo (tuile)
  overlineXs: { fontFamily: fonts.sansSemiBold, fontSize: 11, letterSpacing: 0.5 }, // étiquette de catégorie (carte)
  badgeSm: { fontFamily: fonts.sansSemiBold, fontSize: 11 }, // texte de pastille ("Nouveau")
  pillLabel: { fontFamily: fonts.sansMedium, fontSize: 13 }, // libellé de pastille (commune, filtre)
  sheetTitle: { fontFamily: fonts.displayMedium, fontSize: 17 }, // titre de bottom-sheet
  sheetOption: { fontFamily: fonts.sansMedium, fontSize: 15 }, // option de bottom-sheet

  // Graisses SemiBold/Bold — chargées mais pas encore consommées par la
  // Homepage (qui doit rester pixel-identique). Prêtes pour Recherche et
  // les écrans suivants, là où une hiérarchie plus marquée sera utile.
  displayStrong: { fontFamily: fonts.displaySemiBold, fontSize: 24, lineHeight: 29 },
  buttonStrong: { fontFamily: fonts.sansBold, fontSize: 15 },

  // ── Voix d'interface : les rôles qui manquaient ─────────────────────────
  // Constat mesuré : 359 styles sur 370 écrivent une taille en dur sans
  // `fontFamily`. Ils ne rendent donc PAS en Manrope — ils retombent sur la
  // police du système. Vérifié dans le DOM : sur le seul écran Profil, 23
  // éléments s'affichent en -apple-system à côté de textes en Manrope.
  //
  // La cause n'est pas la négligence : l'échelle ci-dessus fusionne taille,
  // graisse et police sous un seul nom. Elle sait dire « caption » (Medium
  // 12,5) mais pas « 13 px en Regular ». Les écrans admin et pro, qui ont
  // besoin de texte courant dense, n'avaient donc rien à quoi se raccrocher
  // et ont écrit leurs tailles à la main.
  //
  // Ces cinq entrées comblent ce manque. Elles ne sont pas décoratives : chaque
  // taille reprend une signature réellement présente dans le code.
  // Règle de reprise : aucune taille existante ne se déplace de plus de 0,5 px.
  // Seule exception, assumée — les textes écrits sous 10 px (jusqu'à 8,5)
  // remontent à 11. Leur petitesse était un défaut relevé par l'audit, pas une
  // intention de dessin.
  titleLg: { fontFamily: fonts.sansSemiBold, fontSize: 22 },              // titre d'écran (admin, pro)
  titleMd: { fontFamily: fonts.sansSemiBold, fontSize: 19 },              // valeur de statistique, sous-titre
  titleSm: { fontFamily: fonts.sansSemiBold, fontSize: 16 },              // titre de carte ou de fenêtre
  labelMd: { fontFamily: fonts.sansMedium, fontSize: 14 },                // libellé de formulaire, action secondaire
  captionMd: { fontFamily: fonts.sansMedium, fontSize: 11 },              // étiquette dense en demi-gras
  bodySm: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19 },       // texte courant dense (listes admin)
  bodyXs: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },       // texte courant très dense
  captionSm: { fontFamily: fonts.sans, fontSize: 11, lineHeight: 15 },    // légende, métadonnée
} as const;
