import { Pressable, StyleSheet, type PressableProps, type PressableStateCallbackType } from 'react-native';
import { ECHELLE_APPUI, OPACITE_APPUI, OPACITE_SURVOL, useMouvementReduit } from '../lib/motion';

/** Rôles des commandes : ce qui, sous le doigt, doit montrer que le geste est reçu. */
const ROLES_COMMANDES = new Set([
  'button', 'link', 'tab', 'radio', 'checkbox', 'switch', 'menuitem', 'togglebutton', 'imagebutton',
]);

/**
 * `Pressable` avec un retour visuel à l'appui, et au survol sur ordinateur.
 *
 * L'audit du 01/12/2026 a compté 147 `Pressable` sur 150 qui ne réagissaient
 * pas au toucher : rien ne disait que le geste avait été reçu avant que
 * l'écran ne change, parfois une seconde plus tard sur un réseau lent.
 *
 * À l'appui, l'élément pâlit et se rétracte légèrement (`ECHELLE_APPUI`) :
 * l'échelle emporte le libellé et l'icône, ce qui fait lire le geste comme
 * physique. C'est une transformation, pas un changement de dimensions : les
 * voisins ne bougent pas. Sous « réduire les animations », seule l'opacité
 * reste. Le survol, propre à la souris, ne fait que pâlir.
 *
 * Seuls les éléments déclarés comme commandes (rôle bouton, lien, onglet…)
 * réagissent. Les voiles de fond et les conteneurs qui interceptent un appui
 * n'ont pas de rôle : ils ne clignotent pas. Une commande indisponible ne
 * réagit pas non plus.
 *
 * Un `style` en fonction (`({ pressed }) => …`) reste permis : son résultat
 * passe en premier, le retour s'y ajoute.
 */
export default function Appuyable({ style, ...props }: PressableProps) {
  const reduit = useMouvementReduit();
  const role = props.accessibilityRole ?? props.role;
  const indisponible = props.disabled === true || props['aria-disabled'] === true;
  const commande = typeof role === 'string' && ROLES_COMMANDES.has(role) && !indisponible;

  return (
    <Pressable
      {...props}
      style={(etat) => {
        const base = typeof style === 'function' ? style(etat) : style;
        if (!commande) return base;
        // `hovered` n'existe que sur le web (react-native-web) ; absent ailleurs.
        const { pressed, hovered } = etat as PressableStateCallbackType & { hovered?: boolean };
        if (pressed) return [base, reduit ? styles.appuiReduit : styles.appui];
        return [base, hovered ? styles.survol : null];
      }}
    />
  );
}

const styles = StyleSheet.create({
  appui: { opacity: OPACITE_APPUI, transform: [{ scale: ECHELLE_APPUI }] },
  appuiReduit: { opacity: OPACITE_APPUI },
  survol: { opacity: OPACITE_SURVOL },
});
