---
name: yakardc-design
description: Applique les skills ui-ux-pro-max et design-system au projet YakaRDC (Expo Router, React Native Web) sans trahir son identité visuelle. À utiliser pour créer, refondre ou relire un écran ou un composant YakaRDC, ou quand l'utilisateur demande d'améliorer le design, l'UX, l'accessibilité ou les interactions de l'app.
---

# Design YakaRDC

Le skill `ui-ux-pro-max` fournit les règles d'UX et de qualité ; `design-system-yakardc.md` (racine du projet) fournit l'identité. En cas de conflit, l'identité YakaRDC gagne.

## Ce qu'on ne prend PAS dans ui-ux-pro-max

- Palettes, polices et styles recommandés par `--design-system` : ils sont génériques (SaaS bleu, Atkinson…). L'identité est figée : lave `#712B13`, crème `#FAF8F4`, Playfair Display (titres) + Manrope (texte), jetons de `lib/theme.ts`.
- Recettes shadcn, Tailwind, GSAP, HTML : le projet est en React Native, avec `StyleSheet` et `Animated`.

## Ce qu'on prend

Lancer la recherche avec la pile React Native :

```bash
python .cursor/skills/ui-ux-pro-max/scripts/search.py "<sujet>" --stack react-native
python .cursor/skills/ui-ux-pro-max/scripts/search.py "<sujet>" --domain ux
```

Puis appliquer la checklist de `.cursor/skills/ui-ux-pro-max/references/pro-rules.md`.

Pour le mouvement et la finition, lire selon le besoin :

- `animate-expo` : faut-il animer, quelle courbe, quelle durée, retour à l'appui. **Adaptation** : le projet n'importe pas Reanimated (+700 Ko sur le web, voir `lib/motion.ts`) ; on applique ses règles avec l'API `Animated` et les jetons de `lib/motion.ts`.
- `emil-design-eng` : relecture d'un composant (tableau Avant / Après / Pourquoi).
- `review-animations` : relecture d'une animation existante.
- `mobile-native` : comportement du site web sur téléphone (les correctifs de base sont dans `lib/focus-web.ts`).
- `break-ui` : tester un écran avec des données extrêmes (noms longs, listes vides, grands nombres).

## Conventions du code (à respecter dans toute modification)

- **Appui** : `components/Appuyable` à la place de `Pressable` (opacité 0,7 et échelle 0,98 à l'appui, opacité seule sous « réduire les animations », 0,85 au survol). `Button` et `ListingCard` gardent leur échelle animée.
- **Courbes** : `courbe.sortie` / `courbe.symetrique` (`courbeCss` pour le CSS), jamais `Easing.in` ni les courbes intégrées. Pas d'animation sur ce qui sert des dizaines de fois par minute (changement d'onglet).
- **Icônes** : `lucide-react-native` uniquement, `strokeWidth={icone.trait}`, jamais `1.75` en dur, jamais d'emoji. Une icône seule porte un `accessibilityLabel` (voir `BoutonIcone`).
- **Couleurs, espacements, rayons, typographie** : jetons de `lib/theme.ts` (`colors`, `spacing`, `radii`, `typography`, `cible`). Pas de hex dans les écrans.
- **Zones tactiles** : au moins `cible.min` (44 px) ; une exception est commentée sur place.
- **Mouvement** : jetons de `lib/motion.ts` (`duree`, `useAppuiAnime`) ; toute animation respecte `useMouvementReduit()`.
- **Accessibilité** : états en `aria-*` (pas `accessibilityState`), un seul h1 par écran (`accessibilityRole="header" aria-level={1}`).
- **Images** : `expo-image`.

## Vérification

1. `npx tsc --noEmit` passe.
2. Vérifier l'écran dans le navigateur (`npm run web:local`), en 375 px et en largeur bureau.
3. Mettre à jour `design-system-yakardc.md` si une règle change.
