import { View, Text, TextInput, StyleSheet } from 'react-native';
import Appuyable from './Appuyable';
import { Plus, Trash2, GripVertical } from 'lucide-react-native';
import { colors, typography, radii, spacing, fonts, cible, icone } from '../lib/theme';
import { MENU_SECTION_SUGGESTIONS } from '../lib/menu';
import type { Menu, MenuSection, MenuItem } from '../lib/menu';
import Chip from './Chip';
import BoutonIcone from './BoutonIcone';

export interface MenuEditorProps {
  value: Menu;
  onChange: (menu: Menu) => void;
  establishmentType: 'restaurant' | 'site';
  accent?: string;
}

const EMPTY_ITEM: MenuItem = { label: '', description: null, price: null, currency: 'USD' };

/**
 * Saisie de la carte écrite.
 *
 * Le partenaire compose des sections (« Entrées », « Plats ») contenant des
 * lignes. Les suggestions couvrent le cas courant sans enfermer : un
 * établissement peut nommer ses sections comme il l'entend.
 *
 * Ce n'est pas l'éditeur d'offres : ce qui est saisi ici s'affiche, mais ne se
 * réserve pas et ne consomme aucune capacité.
 */
export default function MenuEditor({
  value, onChange, establishmentType, accent = colors.lave,
}: MenuEditorProps) {
  const sections = value.sections;
  const restaurant = establishmentType === 'restaurant';
  const suggestions = MENU_SECTION_SUGGESTIONS[establishmentType];
  const used = new Set(sections.map(s => s.title.trim().toLowerCase()));

  const patch = (next: MenuSection[]) => onChange({ sections: next });

  function addSection(title: string) {
    if (!title.trim()) return;
    patch([...sections, { title: title.trim(), items: [{ ...EMPTY_ITEM }] }]);
  }

  function setSectionTitle(idx: number, title: string) {
    patch(sections.map((s, i) => (i === idx ? { ...s, title } : s)));
  }

  function removeSection(idx: number) {
    patch(sections.filter((_, i) => i !== idx));
  }

  function addItem(sIdx: number) {
    patch(sections.map((s, i) =>
      i === sIdx ? { ...s, items: [...s.items, { ...EMPTY_ITEM }] } : s));
  }

  function setItem(sIdx: number, iIdx: number, field: keyof MenuItem, raw: string) {
    patch(sections.map((s, i) => {
      if (i !== sIdx) return s;
      return {
        ...s,
        items: s.items.map((it, j) => {
          if (j !== iIdx) return it;
          if (field === 'price') {
            // Le prix reste un nombre en base : une saisie vide vaut « pas de
            // prix affiché », pas zéro — offrir un plat et ne pas annoncer son
            // prix sont deux choses différentes.
            const cleaned = raw.replace(/[^\d.]/g, '');
            return { ...it, price: cleaned === '' ? null : Number(cleaned) };
          }
          if (field === 'description') return { ...it, description: raw || null };
          return { ...it, [field]: raw } as MenuItem;
        }),
      };
    }));
  }

  function removeItem(sIdx: number, iIdx: number) {
    patch(sections.map((s, i) =>
      i === sIdx ? { ...s, items: s.items.filter((_, j) => j !== iIdx) } : s));
  }

  return (
    <View style={{ gap: spacing.md }}>
      {sections.length === 0 && (
        <Text style={styles.empty}>
          {restaurant
            ? "Aucun plat saisi. Ajoutez une section pour composer votre carte — les voyageurs la verront sur votre fiche."
            : "Aucune attraction saisie. Ajoutez une section pour publier vos tarifs."}
        </Text>
      )}

      {sections.map((section, sIdx) => {
        // Les champs d'une carte se ressemblent tous et n'ont pas de libellé
        // visible : la lecture vocale doit pouvoir dire de quelle section et
        // de quelle ligne il s'agit, sans quoi elle n'annonce que « zone de
        // texte » d'un bout à l'autre du menu.
        const nomSection = section.title.trim() || `n° ${sIdx + 1}`;
        return (
          <View key={sIdx} style={styles.section}>
            <View style={styles.sectionHeader}>
              <GripVertical size={14} color={colors.faint} strokeWidth={icone.trait} />
              <TextInput
                style={styles.sectionTitle}
                value={section.title}
                onChangeText={v => setSectionTitle(sIdx, v)}
                placeholder="Nom de la section"
                placeholderTextColor={colors.faint}
                accessibilityLabel={`Nom de la section n° ${sIdx + 1}`}
              />
              <BoutonIcone
                label={`Supprimer la section ${nomSection}`}
                taille={15}
                onPress={() => removeSection(sIdx)}
                icon={<Trash2 size={15} color={colors.danger} strokeWidth={icone.trait} />}
              />
            </View>

            {section.items.map((item, iIdx) => {
              const ligne = `${restaurant ? 'du plat' : 'de la ligne'} n° ${iIdx + 1}, section ${nomSection}`;
              return (
                <View key={iIdx} style={styles.item}>
                  <View style={styles.itemTop}>
                    <TextInput
                      style={styles.itemLabel}
                      value={item.label}
                      onChangeText={v => setItem(sIdx, iIdx, 'label', v)}
                      placeholder={restaurant ? 'Poulet moambe' : 'Grande cascade'}
                      placeholderTextColor={colors.faint}
                      accessibilityLabel={`Nom ${ligne}`}
                    />
                    <TextInput
                      style={styles.itemPrice}
                      value={item.price == null ? '' : String(item.price)}
                      onChangeText={v => setItem(sIdx, iIdx, 'price', v)}
                      placeholder="12"
                      placeholderTextColor={colors.faint}
                      keyboardType="decimal-pad"
                      accessibilityLabel={`Prix en ${item.currency} ${ligne}`}
                    />
                    <Text style={styles.currency}>{item.currency}</Text>
                    <BoutonIcone
                      label={`Supprimer ${item.label.trim() || `${restaurant ? 'le plat' : 'la ligne'} n° ${iIdx + 1}`}, section ${nomSection}`}
                      taille={13}
                      onPress={() => removeItem(sIdx, iIdx)}
                      icon={<Trash2 size={13} color={colors.faint} strokeWidth={icone.trait} />}
                    />
                  </View>
                  <TextInput
                    style={styles.itemDescription}
                    value={item.description ?? ''}
                    onChangeText={v => setItem(sIdx, iIdx, 'description', v)}
                    placeholder="Description (facultatif)"
                    placeholderTextColor={colors.faint}
                    accessibilityLabel={`Description ${ligne}`}
                  />
                </View>
              );
            })}

            <Appuyable
              style={styles.addItem}
              onPress={() => addItem(sIdx)}
              accessibilityRole="button"
              accessibilityLabel={`${restaurant ? 'Ajouter un plat' : 'Ajouter une ligne'}, section ${nomSection}`}
            >
              <Plus size={13} color={accent} strokeWidth={2} />
              <Text style={[styles.addItemText, { color: accent }]}>
                {restaurant ? 'Ajouter un plat' : 'Ajouter une ligne'}
              </Text>
            </Appuyable>
          </View>
        );
      })}

      <View>
        <Text style={styles.addSectionLabel}>Ajouter une section</Text>
        <View style={styles.suggestions}>
          {suggestions.filter(t => !used.has(t.toLowerCase())).map(t => (
            <Chip key={t} label={t} onPress={() => addSection(t)} />
          ))}
          <Chip label="Autre…" onPress={() => addSection('Nouvelle section')} />
        </View>
      </View>
    </View>
  );
}

// « Ajouter un plat » tient sur une ligne de texte. Sa zone tactile en fait 44 :
// le surplus déborde à parts égales au-dessus et au-dessous, et les marges
// négatives le rendent pour que la section ne grandisse pas.
const DEBORD_AJOUT = (cible.min - typography.caption.lineHeight) / 2;

const styles = StyleSheet.create({
  empty: { ...typography.caption, color: colors.muted, lineHeight: 18 },
  section: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.sm, gap: spacing.xs, backgroundColor: colors.white,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  sectionTitle: { flex: 1, ...typography.cardTitle, color: colors.ink, paddingVertical: spacing.xs },
  item: { paddingVertical: spacing.xs, gap: spacing.v2 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemLabel: { flex: 1, ...typography.body, color: colors.ink, paddingVertical: spacing.v2 },
  itemPrice: {
    width: 58, ...typography.body, color: colors.ink, textAlign: 'right',
    borderBottomWidth: 1, borderBottomColor: colors.borderField, paddingVertical: spacing.v2,
  },
  currency: { ...typography.caption, color: colors.faint },
  itemDescription: { ...typography.caption, color: colors.muted, paddingVertical: spacing.v2 },
  // Le retrait haut de 4 px d'origine est repris dans la marge.
  addItem: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: cible.min,
    marginTop: spacing.xs - DEBORD_AJOUT, marginBottom: -DEBORD_AJOUT,
  },
  addItemText: { ...typography.caption, fontFamily: fonts.sansSemiBold },
  addSectionLabel: { ...typography.badgeSm, color: colors.faint, marginBottom: spacing.sm },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
