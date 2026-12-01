import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Platform, TextInput, ActivityIndicator, KeyboardAvoidingView, Image, Modal,
} from 'react-native';
import Appuyable from '../../components/Appuyable';
import { Alert } from '../../lib/alert';
import { useConfirm } from '../../lib/confirm-context';
import * as ImagePicker from 'expo-image-picker';
import {
  Save, Camera, Check, Building2, X,
  ChevronLeft, ChevronRight, Trash2,
  Images, Info, Contact, MapPin, Sparkles, Tag, DollarSign,
  UtensilsCrossed, Ticket, Clock, Users, AlertTriangle,
} from 'lucide-react-native';
import LogoYaka from '../../components/LogoYaka';
import BoutonIcone from '../../components/BoutonIcone';
import Button from '../../components/Button';
import FormField from '../../components/FormField';
import StatCard from '../../components/StatCard';
import { supabase } from '../../lib/supabase';
import { ecrire } from '../../lib/db';
import { photoAssezGrande, LARGEUR_MINIMALE } from '../../lib/images';
import { uploadToStorage, COTE_MAX } from '../../lib/photo-upload';
import { useAuth } from '../../lib/auth-context';
import { useZonesSures } from '../../lib/zones';
import { colors, fonts, typography, spacing, radii, breakpoints, cible, icone } from '../../lib/theme';
import { getCitySubdivisions } from '../../lib/geography';
import OfferManager from '../../components/OfferManager';
import type { Establishment, ListingPhoto, EstablishmentType } from '../../lib/types';
import type { DayKey, DayHours, OpeningHours } from '../../lib/opening-hours';
import { parseMenu, isMenuEmpty, countMenuItems, menuTitleFor } from '../../lib/menu';
import type { Menu } from '../../lib/menu';
import MenuEditor from '../../components/MenuEditor';

// Titre de section : icône lucide nue + libellé. La pastille colorée qui
// entourait l'icône a été retirée (anti-pattern « icône dans un cercle
// coloré »), en même temps que components/SectionIcons.tsx — une seconde
// bibliothèque d'icônes maison dans un projet qui impose lucide.
function CardTitle({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.cardTitleRow}>
      {icon}
      <Text style={styles.cardTitleText} accessibilityRole="header" aria-level={2}>{label}</Text>
    </View>
  );
}

const SECTION_ICON = { size: 15, color: colors.lave, strokeWidth: 1.75 } as const;

// Un hôtelier ne parle pas d'« offres » : le titre suit son métier.
const OFFER_SECTION_TITLE: Record<EstablishmentType, string> = {
  hotel: 'Mes chambres',
  furnished_house: 'Mon logement',
  restaurant: 'Mes formules',
  site: 'Mes billets',
};

const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Lundi' },
  { key: 'tue', label: 'Mardi' },
  { key: 'wed', label: 'Mercredi' },
  { key: 'thu', label: 'Jeudi' },
  { key: 'fri', label: 'Vendredi' },
  { key: 'sat', label: 'Samedi' },
  { key: 'sun', label: 'Dimanche' },
];

const ALL_AMENITIES = [
  'Wifi', 'Parking', 'Climatisation', 'Petit-déjeuner',
  'Piscine', 'Salle de conférence', 'Restaurant', 'Bar',
  'Sécurité 24h', 'Générateur', 'Eau chaude', 'TV satellite',
];

export default function EstablishmentScreen() {
  const { profile } = useAuth();
  const confirm = useConfirm();
  const { haut, bas } = useZonesSures();
  const [establishment, setEstablishment] = useState<Establishment | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [name, setName]               = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone]             = useState('');
  const [email, setEmail]             = useState('');
  const [instagram, setInstagram]     = useState('');
  const [tiktok, setTiktok]           = useState('');
  const [commune, setCommune]         = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [avenue, setAvenue]           = useState('');
  const [numero, setNumero]           = useState('');
  const [reference, setReference]     = useState('');
  const [amenities, setAmenities]     = useState<string[]>([]);
  const [price, setPrice]             = useState('');
  const [currency, setCurrency]       = useState('USD');
  const [discountPercent, setDiscountPercent] = useState('');
  const [discountLabel, setDiscountLabel]     = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [checkinCount, setCheckinCount] = useState(0);
  const [photos, setPhotos] = useState<ListingPhoto[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Photos Menu (restaurant) ou Tarifs (site)
  const [menuPhotos, setMenuPhotos] = useState<ListingPhoto[]>([]);
  const [uploadingMenuPhoto, setUploadingMenuPhoto] = useState(false);
  const [menuViewerIndex, setMenuViewerIndex] = useState<number | null>(null);

  // Index de la photo affichée en plein écran dans la visionneuse (null = fermée)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // Horaires d'ouverture
  const [alwaysOpen, setAlwaysOpen] = useState(false);
  // Carte écrite — plats ou attractions. Distincte des offres réservables.
  const [menu, setMenu] = useState<Menu>({ sections: [] });
  const [hours, setHours] = useState<Partial<Record<DayKey, DayHours | null>>>({});

  const fetchEstablishment = useCallback(async () => {
    if (!profile?.id) return;
    const { data } = await supabase
      .from('establishments').select('*')
      .eq('owner_id', profile.id).limit(1).maybeSingle();

    if (data) {
      const e = data as Establishment;
      setEstablishment(e);
      setName(e.name ?? '');
      setDescription(e.description ?? '');
      setPhone(e.phone ?? '');
      setEmail((e as any).email ?? '');
      setInstagram((e as any).instagram ?? '');
      setTiktok((e as any).tiktok ?? '');
      setCommune((e as any).commune ?? '');
      setNeighborhood(e.neighborhood ?? '');
      setAvenue((e as any).avenue ?? '');
      setNumero((e as any).numero ?? '');
      setReference((e as any).reference ?? '');
      setAmenities(e.amenities ?? []);
      setDiscountPercent(e.discount_percent != null ? String(e.discount_percent) : '');
      setDiscountLabel(e.discount_label ?? '');
      setLogoUrl(e.logo_url ?? null);
      const oh = (e as any).opening_hours as OpeningHours | null | undefined;
      setAlwaysOpen(oh?.always_open ?? false);
      setHours(oh?.days ?? {});
      setMenu(parseMenu((e as any).menu));

      const { data: photoRows } = await supabase.from('listing_photos')
        .select('*').eq('establishment_id', e.id).order('position', { ascending: true });
      const allPhotos = (photoRows as ListingPhoto[]) ?? [];
      // Les photos rattachées à une offre (offer_id) sont gérées dans « Mes
      // offres » et ne doivent pas apparaître dans la galerie générale.
      setPhotos(allPhotos.filter(p => !p.offer_id && (!p.category || p.category === 'general')));
      setMenuPhotos(allPhotos.filter(p => p.category === 'menu' || p.category === 'pricing'));

      // « À partir de » affiché sur la vignette : l'offre active la moins
      // chère. Lu directement dans le catalogue, plus dans `rates`.
      const { data: cheapest } = await supabase.from('establishment_offers')
        .select('price, currency').eq('establishment_id', e.id).eq('is_active', true)
        .order('price', { ascending: true }).limit(1).maybeSingle();
      if (cheapest) { setPrice(String(cheapest.price)); setCurrency(cheapest.currency); }
      else { setPrice(''); }

      const { data: bookings } = await supabase.from('bookings')
        .select('status').eq('establishment_id', e.id);
      if (bookings) {
        setPendingCount(bookings.filter((b: any) => b.status === 'pending').length);
        setConfirmedCount(bookings.filter((b: any) => b.status === 'confirmed').length);
        setCheckinCount(bookings.filter((b: any) => b.status === 'checked_in').length);
      }
    }
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => { fetchEstablishment(); }, [fetchEstablishment]);

  // Si des photos sont supprimées pendant que la visionneuse est ouverte,
  // ramène l'index dans les limites valides (ou ferme si plus aucune photo)
  useEffect(() => {
    if (viewerIndex === null) return;
    if (photos.length === 0) { setViewerIndex(null); return; }
    if (viewerIndex > photos.length - 1) { setViewerIndex(photos.length - 1); }
  }, [photos.length, viewerIndex]);

  useEffect(() => {
    if (menuViewerIndex === null) return;
    if (menuPhotos.length === 0) { setMenuViewerIndex(null); return; }
    if (menuViewerIndex > menuPhotos.length - 1) { setMenuViewerIndex(menuPhotos.length - 1); }
  }, [menuPhotos.length, menuViewerIndex]);

  // Ouvre le sélecteur d'image et retourne l'URI choisie, ou null si annulé
  async function pickImage(): Promise<string | null> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "L'accès à vos photos est nécessaire pour en ajouter une.");
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
    });
    if (result.canceled || !result.assets?.[0]) return null;
    // Contrôle unique pour tous les téléversements de l'app : une photo trop
    // petite est refusée ici plutôt que découverte floue sur la fiche.
    if (!photoAssezGrande(result.assets[0])) return null;
    return result.assets[0].uri;
  }

  async function handlePickLogo() {
    if (!establishment) return;
    const uri = await pickImage();
    if (!uri) return;
    setUploadingLogo(true);
    const path = `${establishment.id}/logo-${Date.now()}.jpg`;
    const publicUrl = await uploadToStorage(uri, path, COTE_MAX.vignette);
    if (publicUrl) {
      // L'image est déjà dans le stockage, mais tant que cette ligne n'est pas
      // écrite elle n'est rattachée à rien. Afficher le nouveau logo sans
      // l'avoir enregistré ferait croire au partenaire que c'est fait.
      const enregistre = await ecrire(
        supabase.from('establishments').update({ logo_url: publicUrl }).eq('id', establishment.id),
        'Enregistrement du logo',
      );
      if (enregistre) setLogoUrl(publicUrl);
    }
    setUploadingLogo(false);
  }

  async function handleAddPhoto() {
    if (!establishment) return;
    if (photos.length >= 10) {
      Alert.alert('Limite atteinte', 'Vous ne pouvez pas ajouter plus de 10 photos.');
      return;
    }
    const uri = await pickImage();
    if (!uri) return;
    setUploadingPhoto(true);
    const path = `${establishment.id}/photo-${Date.now()}.jpg`;
    const publicUrl = await uploadToStorage(uri, path);
    if (publicUrl) {
      const { data } = await supabase.from('listing_photos')
        .insert({ establishment_id: establishment.id, url: publicUrl, position: photos.length, category: 'general' })
        .select()
        .single();
      if (data) setPhotos(prev => [...prev, data as ListingPhoto]);
    }
    setUploadingPhoto(false);
  }

  async function handleDeletePhoto(photo: ListingPhoto) {
    const ok = await confirm({
      title: 'Supprimer cette photo',
      message: 'Cette action est irréversible.',
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;
    // La ligne d'abord, le fichier ensuite : si la base refuse, la photo doit
    // rester intacte des deux côtés plutôt que de disparaître de la grille
    // pour réapparaître au prochain chargement.
    const supprimee = await ecrire(
      supabase.from('listing_photos').delete().eq('id', photo.id),
      'Suppression de la photo',
    );
    if (!supprimee) return;
    const storagePath = photo.url.split('/establishment-photos/')[1];
    if (storagePath) {
      // Un fichier orphelin dans le stockage n'est plus visible nulle part :
      // inutile d'alarmer le partenaire si seul ce nettoyage échoue.
      await supabase.storage.from('establishment-photos').remove([storagePath]);
    }
    setPhotos(prev => prev.filter(p => p.id !== photo.id));
  }

  // ── Photos Menu / Tarifs ──
  const menuCategory: 'menu' | 'pricing' | null =
    establishment?.type === 'restaurant' ? 'menu' :
    establishment?.type === 'site' ? 'pricing' : null;

  async function handleAddMenuPhoto() {
    if (!establishment || !menuCategory) return;
    if (menuPhotos.length >= 10) {
      Alert.alert('Limite atteinte', 'Vous ne pouvez pas ajouter plus de 10 photos.');
      return;
    }
    const uri = await pickImage();
    if (!uri) return;
    setUploadingMenuPhoto(true);
    const path = `${establishment.id}/${menuCategory}-${Date.now()}.jpg`;
    const publicUrl = await uploadToStorage(uri, path);
    if (publicUrl) {
      const { data } = await supabase.from('listing_photos')
        .insert({ establishment_id: establishment.id, url: publicUrl, position: menuPhotos.length, category: menuCategory })
        .select()
        .single();
      if (data) setMenuPhotos(prev => [...prev, data as ListingPhoto]);
    }
    setUploadingMenuPhoto(false);
  }

  async function handleDeleteMenuPhoto(photo: ListingPhoto) {
    const ok = await confirm({
      title: 'Supprimer cette photo',
      message: 'Cette action est irréversible.',
      confirmLabel: 'Supprimer',
      destructive: true,
    });
    if (!ok) return;
    const supprimee = await ecrire(
      supabase.from('listing_photos').delete().eq('id', photo.id),
      'Suppression de la photo',
    );
    if (!supprimee) return;
    const storagePath = photo.url.split('/establishment-photos/')[1];
    if (storagePath) {
      await supabase.storage.from('establishment-photos').remove([storagePath]);
    }
    setMenuPhotos(prev => prev.filter(p => p.id !== photo.id));
  }

  async function handleSave() {
    if (!establishment) return;
    setSaving(true);

    const bad = incompleteDays();
    if (bad.length > 0) {
      setSaving(false);
      Alert.alert(
        'Horaires incomplets',
        `Complétez les heures de : ${bad.join(', ')}. Format attendu : 08:00. Un horaire incomplet rendrait votre établissement non réservable ce jour-là.`,
      );
      return;
    }

    // « Ouvert 24h/24 » masquait les jours sans les effacer : la ligne
    // enregistrée gardait des horaires résiduels contredisant l'indicateur.
    // On ne conserve les jours que lorsqu'ils font foi.
    const openingHours: OpeningHours = {
      always_open: alwaysOpen,
      days: alwaysOpen ? {} : hours,
    };
    const { error } = await supabase.from('establishments').update({
      name, description, phone,
      email, instagram, tiktok,
      commune, neighborhood, avenue, numero, reference, amenities,
      discount_percent: discountPercent ? parseInt(discountPercent, 10) : null,
      discount_label: discountLabel.trim() || null,
      opening_hours: openingHours,
      // Sections sans titre et lignes sans libellé sont écartées ici : les
      // garder produirait des lignes vides sur la fiche du voyageur.
      menu: {
        sections: menu.sections
          .map(sec => ({ ...sec, title: sec.title.trim(), items: sec.items.filter(i => i.label.trim()) }))
          .filter(sec => sec.title && sec.items.length > 0),
      },
    }).eq('id', establishment.id);

    // 42703 = colonne inexistante : la migration opening_hours n'a pas encore
    // été appliquée en base. On le dit clairement plutôt que d'échouer en
    // silence sur l'ensemble de l'enregistrement.
    if (error) {
      setSaving(false);
      Alert.alert(
        'Enregistrement incomplet',
        (error as any).code === '42703'
          ? "Les horaires n'ont pas pu être enregistrés : la colonne opening_hours n'existe pas encore en base. Les autres informations non plus — contactez le support."
          : error.message,
      );
      return;
    }

    // `rates` n'est plus écrite ici : elle est désormais alimentée par le
    // trigger sur establishment_offers, qui y répercute le prix le plus bas
    // parmi les offres actives. Réécrire depuis cet écran écraserait la valeur
    // calculée par une valeur d'état devenue périmée dès la première offre.
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  // Un jour absent/null = fermé. Basculer vers « ouvert » propose un créneau
  // par défaut plutôt que deux champs vides.
  function toggleDay(key: DayKey) {
    setHours(prev => ({
      ...prev,
      [key]: prev[key] ? null : { from: '08:00', to: '18:00' },
    }));
  }

  function setDayTime(key: DayKey, field: 'from' | 'to', value: string) {
    setHours(prev => {
      const cur = prev[key];
      if (!cur) return prev;
      return { ...prev, [key]: { ...cur, [field]: maskTime(value, cur[field]) } };
    });
  }

  /**
   * Guide la saisie vers « HH:MM » sans la bloquer.
   *
   * Le champ acceptait n'importe quoi et `parseTime` écartait ensuite en
   * silence les valeurs mal formées : le partenaire croyait ses horaires
   * publiés alors que l'app les ignorait. On insère le deux-points, on refuse
   * les caractères non numériques, et on plafonne heures et minutes.
   */
  function maskTime(next: string, previous: string): string {
    // Suppression : on laisse faire, sinon le deux-points serait irretirable.
    if (next.length < previous.length) return next;

    const digits = next.replace(/\D/g, '').slice(0, 4);
    if (digits.length === 0) return '';

    if (digits.length === 1) {
      // Un premier chiffre de 3 à 9 ne peut commencer aucune heure valable :
      // il n'existe pas d'heure « 30 » à « 99 ». C'est donc 9h, pas 9x —
      // on complète en « 09 » pour que la saisie continue vers les minutes.
      // Sans ça, taper « 930 » pour 9h30 bloquait sur « 9 » : le masque
      // refusait « 93 » puis tous les chiffres suivants, et il fallait
      // deviner qu'on devait écrire « 0930 ».
      return Number(digits) >= 3 ? `0${digits}` : digits;
    }

    if (digits.length === 2) {
      // Une heure au-delà de 23 est impossible : on ignore la frappe.
      return Number(digits) > 23 ? previous : digits;
    }

    const h = digits.slice(0, 2);
    const m = digits.slice(2);
    if (Number(h) > 23) return previous;
    if (m.length === 2 && Number(m) > 59) return previous;
    return `${h}:${m}`;
  }

  /** Un horaire est publiable dès qu'il est complet et lisible. */
  function isTimeComplete(v: string): boolean {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(v.trim());
  }

  /**
   * Jours dont l'horaire est incomplet. Bloquer l'enregistrement entier
   * serait disproportionné — mais publier un horaire tronqué reviendrait à
   * rendre l'établissement inréservable sans que personne ne le sache.
   */
  function incompleteDays(): string[] {
    if (alwaysOpen) return [];
    return DAYS
      .filter(d => { const h = hours[d.key]; return !!h && (!isTimeComplete(h.from) || !isTimeComplete(h.to)); })
      .map(d => d.label);
  }

  // Saisir sept fois le même créneau est pénible : on recopie lundi partout.
  // Les jours explicitement fermés le restent.
  function applyMondayToAll() {
    const monday = hours.mon;
    if (!monday) {
      Alert.alert('Lundi fermé', "Renseignez d'abord les horaires du lundi.");
      return;
    }
    setHours(prev => {
      const next: Partial<Record<DayKey, DayHours | null>> = { ...prev };
      for (const d of DAYS) {
        if (prev[d.key]) next[d.key] = { ...monday };
      }
      next.mon = { ...monday };
      return next;
    });
  }

  function toggleAmenity(a: string) {
    setAmenities(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);
  }

  // Les créneaux de réservation découlent des horaires : sans eux, un
  // restaurant ou un site n'est tout simplement pas réservable. Un hôtel, si.
  const needsSlots = establishment?.type === 'restaurant' || establishment?.type === 'site';
  const hoursPublished = alwaysOpen || DAYS.some(d => !!hours[d.key]);

  if (loading) return <View style={styles.loading}><ActivityIndicator color={colors.lave} /></View>;
  if (!establishment) return (
    <View style={styles.loading}>
      <Building2 size={36} color={colors.borderStrong} strokeWidth={icone.trait} />
      <Text style={styles.emptyText}>Aucun établissement trouvé.</Text>
    </View>
  );

  const unitLabel = establishment.type === 'hotel' || establishment.type === 'furnished_house'
    ? 'nuit' : 'personne';
  // La commune est déterminée par la ville de l'établissement (fixe, non
  // modifiable ici) — pas par une ville "actuellement parcourue".
  const subdivisions = getCitySubdivisions(establishment.city);
  // Donnée historique qui ne correspond à aucune commune connue (ex. saisie
  // libre d'avant ce chantier) — à signaler, jamais à corriger seule ni à
  // bloquer la sauvegarde du reste de la fiche.
  const isUnknownCommune = !!(commune && subdivisions && !subdivisions.all.includes(commune));
  const currentViewerPhoto = viewerIndex !== null ? photos[viewerIndex] : null;
  const currentMenuViewerPhoto = menuViewerIndex !== null ? menuPhotos[menuViewerIndex] : null;
  const menuSectionTitle = menuCategory === 'menu' ? 'Photos du menu' : 'Tarifs des attractions';
  // Complément des libellés lus à voix haute (« Supprimer la photo 2 du menu »).
  const menuPhotoNom = menuCategory === 'menu' ? 'du menu' : 'des tarifs';
  const menuSectionHint = menuCategory === 'menu'
    ? 'Prenez en photo votre carte ou votre menu — les voyageurs la verront sur votre fiche.'
    : "Prenez en photo votre grille tarifaire — les voyageurs la verront sur votre fiche.";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.screen}>
        <View style={[styles.header, { paddingTop: haut }]}>
          <View style={styles.headerInner}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle} accessibilityRole="header" aria-level={1}>Mon établissement</Text>
            <Text style={styles.headerSub}>Modifications visibles par les voyageurs</Text>
          </View>
          {/* La confirmation s'affiche dans le bouton lui-même : la zone est
              déclarée vivante pour que « Sauvegardé » soit aussi annoncé. */}
          <Appuyable
            style={styles.saveZone}
            accessibilityRole="button"
            accessibilityLabel={saving ? 'Sauvegarde en cours' : saved ? 'Modifications sauvegardées' : 'Sauvegarder'}
            aria-disabled={saving} aria-busy={saving}
            accessibilityLiveRegion="polite"
            onPress={handleSave}
            disabled={saving}
          >
            <View style={[styles.saveBtn, saving && { opacity: 0.7 }]}>
              {saving ? <ActivityIndicator color={colors.cream} size="small" /> :
               saved ? <><Check size={14} color={colors.cream} strokeWidth={icone.trait} /><Text style={styles.saveBtnText}>Sauvegardé</Text></> :
               <><Save size={14} color={colors.cream} strokeWidth={icone.trait} /><Text style={styles.saveBtnText}>Sauvegarder</Text></>}
            </View>
          </Appuyable>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

          {/* Stats */}
          <View style={styles.statsRow}>
            <StatCard value={pendingCount} label="En attente" couleur={colors.lave} style={styles.statCard} />
            <StatCard value={confirmedCount} label="Confirmées" couleur={colors.success} style={styles.statCard} />
            <StatCard value={checkinCount} label="Check-ins" style={styles.statCard} />
            {/* Le prix reste une carte locale : `StatCard` fixe le chiffre à
                19 px, et un tarif à quatre chiffres ne tient plus dans un
                quart de la largeur d'un téléphone. */}
            <View
              style={styles.priceCard}
              accessible
              accessibilityLabel={price ? `À partir de ${price} $ par ${unitLabel}` : 'Prix non renseigné'}
            >
              <Text style={styles.priceVal}>{price ? `${price}$` : '—'}</Text>
              <Text style={styles.priceLabel}>/{unitLabel}</Text>
            </View>
          </View>

          {/* Logo + Photos */}
          <View style={styles.card}>
            <CardTitle icon={<Images {...SECTION_ICON} strokeWidth={icone.trait} />} label="Logo & Photos" />
            <View style={{ flexDirection: 'row', gap: spacing.v12, alignItems: 'flex-start' }}>
              <View style={{ alignItems: 'center', gap: spacing.xs }}>
                <Text style={styles.subLabel}>Logo</Text>
                <Appuyable
                  style={styles.logoBox}
                  accessibilityRole="button"
                  accessibilityLabel="Changer le logo"
                  aria-disabled={uploadingLogo} aria-busy={uploadingLogo}
                  onPress={handlePickLogo}
                  disabled={uploadingLogo}
                >
                  {uploadingLogo ? (
                    <ActivityIndicator color={colors.lave} size="small" />
                  ) : logoUrl ? (
                    <Image source={{ uri: logoUrl }} style={styles.logoImage} />
                  ) : (
                    // La plaque était peinte `#993C1D`, un brun plus clair que
                    // le jeton de marque, hérité de la recopie du logo. Alignée
                    // sur `colors.lave` (#712B13) : ce logo d'attente suit
                    // désormais la charte comme les quatre autres.
                    <LogoYaka size={40} plateRadius={20} />
                  )}
                  <Text style={styles.logoAction}>Changer</Text>
                </Appuyable>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.subLabel}>Photos ({photos.length}/10)</Text>
                {/* L'attente est dite avant le choix, pas après le refus :
                    un partenaire qui apprend la contrainte au moment où sa
                    photo est rejetée l'a déjà vécue comme un échec. */}
                <Text style={styles.consignePhoto}>
                  Format paysage, {LARGEUR_MINIMALE} px de large au minimum. Les photos claires et bien
                  cadrées font la différence sur votre fiche.
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {photos.map((photo, index) => (
                    <View key={photo.id} style={styles.photoThumbWrap}>
                      <Appuyable
                        accessibilityRole="button"
                        accessibilityLabel={`Agrandir la photo ${index + 1}`}
                        onPress={() => setViewerIndex(index)}
                      >
                        <Image source={{ uri: photo.url }} style={styles.photoThumb} />
                      </Appuyable>
                      <BoutonIcone
                        icon={<X size={11} color={colors.white} strokeWidth={icone.trait} />}
                        label={`Supprimer la photo ${index + 1}`}
                        taille={20}
                        fond={colors.danger}
                        bordure={colors.cream}
                        onPress={() => handleDeletePhoto(photo)}
                        style={styles.photoDeleteBtn}
                      />
                    </View>
                  ))}
                  {photos.length < 10 && (
                    <Appuyable
                      style={styles.addPhotoBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Ajouter une photo"
                      aria-disabled={uploadingPhoto} aria-busy={uploadingPhoto}
                      onPress={handleAddPhoto}
                      disabled={uploadingPhoto}
                    >
                      {uploadingPhoto ? (
                        <ActivityIndicator color={colors.faint} size="small" />
                      ) : (
                        <>
                          <Camera size={20} color={colors.faint} strokeWidth={icone.trait} />
                          <Text style={styles.addPhotoText}>Ajouter</Text>
                        </>
                      )}
                    </Appuyable>
                  )}
                </View>
                <Text style={styles.hint}>JPG, PNG · Max 5 MB · 10 photos max · Touchez une photo pour l'agrandir</Text>
              </View>
            </View>
          </View>

          {/* Menu (restaurant) ou Tarifs (site) — uniquement pour ces deux types.
              Deux voies de publication cohabitent : saisir ses plats un par un,
              ou photographier sa carte. La saisie passe en premier parce qu'elle
              est lisible, cherchable et se met à jour sans reprendre une photo. */}
          {menuCategory && (
            <View style={styles.card}>
              <CardTitle
                icon={menuCategory === 'menu' ? <UtensilsCrossed {...SECTION_ICON} strokeWidth={icone.trait} /> : <Ticket {...SECTION_ICON} strokeWidth={icone.trait} />}
                label={menuTitleFor(establishment.type)}
              />
              <Text style={styles.promoHint}>
                {menuCategory === 'menu'
                  ? 'Les voyageurs consultent votre carte depuis votre fiche. Saisissez vos plats, et ajoutez une photo de la carte si vous le souhaitez.'
                  : 'Les voyageurs consultent vos tarifs depuis votre fiche. Saisissez vos attractions, et ajoutez une photo de la grille si vous le souhaitez.'}
              </Text>

              <MenuEditor
                value={menu}
                onChange={setMenu}
                establishmentType={menuCategory === 'menu' ? 'restaurant' : 'site'}
              />

              <Text style={styles.menuPhotoLabel} accessibilityRole="header" aria-level={3}>{menuSectionTitle}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {menuPhotos.map((photo, index) => (
                  <View key={photo.id} style={styles.photoThumbWrap}>
                    <Appuyable
                      accessibilityRole="button"
                      accessibilityLabel={`Agrandir la photo ${index + 1} ${menuPhotoNom}`}
                      onPress={() => setMenuViewerIndex(index)}
                    >
                      <Image source={{ uri: photo.url }} style={styles.photoThumb} />
                    </Appuyable>
                    <BoutonIcone
                      icon={<X size={11} color={colors.white} strokeWidth={icone.trait} />}
                      label={`Supprimer la photo ${index + 1} ${menuPhotoNom}`}
                      taille={20}
                      fond={colors.danger}
                      bordure={colors.cream}
                      onPress={() => handleDeleteMenuPhoto(photo)}
                      style={styles.photoDeleteBtn}
                    />
                  </View>
                ))}
                {menuPhotos.length < 10 && (
                  <Appuyable
                    style={styles.addPhotoBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Ajouter une photo ${menuPhotoNom}`}
                    aria-disabled={uploadingMenuPhoto} aria-busy={uploadingMenuPhoto}
                    onPress={handleAddMenuPhoto}
                    disabled={uploadingMenuPhoto}
                  >
                    {uploadingMenuPhoto ? (
                      <ActivityIndicator color={colors.faint} size="small" />
                    ) : (
                      <>
                        <Camera size={20} color={colors.faint} strokeWidth={icone.trait} />
                        <Text style={styles.addPhotoText}>Ajouter</Text>
                      </>
                    )}
                  </Appuyable>
                )}
              </View>
              <Text style={styles.hint}>
                {menuPhotos.length}/10 photos
                {!isMenuEmpty(menu) && ` · ${countMenuItems(menu)} ligne${countMenuItems(menu) > 1 ? 's' : ''} saisie${countMenuItems(menu) > 1 ? 's' : ''}`}
              </Text>
            </View>
          )}

          {/* Infos générales */}
          <View style={styles.card}>
            <CardTitle icon={<Info {...SECTION_ICON} strokeWidth={icone.trait} />} label="Informations générales" />
            <FormField label="Nom de l'établissement" value={name} onChange={setName} placeholder="Ex : Hôtel Wenge" />
            <FormField label="Description" value={description} onChange={setDescription}
              placeholder="Décrivez votre établissement en quelques phrases..." multiline lines={4} />
          </View>

          {/* Contact */}
          <View style={styles.card}>
            <CardTitle icon={<Contact {...SECTION_ICON} strokeWidth={icone.trait} />} label="Contact & Réseaux sociaux" />
            <View style={styles.row}>
              <View style={{ flex: 1 }}><FormField label="Téléphone" value={phone} onChange={setPhone} placeholder="+243 8xx xxx xxx" keyboardType="phone-pad" autoComplete="tel" /></View>
              <View style={{ flex: 1 }}><FormField label="Email" value={email} onChange={setEmail} placeholder="contact@exemple.cd" keyboardType="email-address" autoComplete="email" autoCapitalize="none" /></View>
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1 }}><FormField label="Instagram" value={instagram} onChange={setInstagram} placeholder="@votre_compte" /></View>
              <View style={{ flex: 1 }}><FormField label="TikTok" value={tiktok} onChange={setTiktok} placeholder="@votre_compte" /></View>
            </View>
          </View>

          {/* Adresse */}
          <View style={styles.card}>
            <CardTitle icon={<MapPin {...SECTION_ICON} strokeWidth={icone.trait} />} label="Adresse complète" />
            {subdivisions && (
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Commune</Text>
                {isUnknownCommune && (
                  <View style={styles.communeWarning} accessibilityRole="alert" accessibilityLiveRegion="polite">
                    <Text style={styles.communeWarningText}>
                      Valeur actuelle non reconnue : « {commune} ».{'\n'}Sélectionnez une commune pour mettre à jour cette information.
                    </Text>
                  </View>
                )}
                <View style={styles.amenitiesGrid} accessibilityRole="radiogroup" accessibilityLabel="Commune">
                  {subdivisions.all.map(c => {
                    const active = commune === c;
                    return (
                      <Appuyable
                        key={c}
                        style={styles.chipZone}
                        accessibilityRole="radio"
                        aria-checked={active}
                        onPress={() => setCommune(c)}
                      >
                        <View style={[styles.communeChip, active && styles.communeChipActive]}>
                          <Text style={[styles.communeChipText, active && styles.communeChipTextActive]}>{c}</Text>
                        </View>
                      </Appuyable>
                    );
                  })}
                </View>
              </View>
            )}
            <FormField label="Quartier" value={neighborhood} onChange={setNeighborhood} placeholder="Ex : Centre-ville" />
            <View style={styles.row}>
              <View style={{ flex: 2 }}><FormField label="Avenue" value={avenue} onChange={setAvenue} placeholder="Ex : Roi Baudouin" /></View>
              <View style={{ flex: 1 }}><FormField label="Numéro" value={numero} onChange={setNumero} placeholder="Ex : 14" /></View>
            </View>
            <FormField label="Référence / point de repère" value={reference} onChange={setReference}
              placeholder="Ex : En face de la Banque Centrale" />
          </View>

          {/* Équipements */}
          <View style={styles.card}>
            <CardTitle icon={<Sparkles {...SECTION_ICON} strokeWidth={icone.trait} />} label="Équipements & services" />
            <View style={styles.amenitiesGrid}>
              {ALL_AMENITIES.map(a => {
                const active = amenities.includes(a);
                return (
                  <Appuyable key={a}
                    style={styles.chipZone}
                    accessibilityRole="checkbox"
                    aria-checked={active}
                    onPress={() => toggleAmenity(a)}>
                    <View style={[styles.amenityChip, active && styles.amenityChipActive]}>
                      {active && <Check size={11} color={colors.success} strokeWidth={icone.trait} />}
                      <Text style={[styles.amenityText, active && styles.amenityTextActive]}>{a}</Text>
                    </View>
                  </Appuyable>
                );
              })}
            </View>
          </View>

          {/* Promotion du jour */}
          <View style={styles.card}>
            <CardTitle icon={<Tag {...SECTION_ICON} strokeWidth={icone.trait} />} label="Promotion du jour" />
            <Text style={styles.promoHint}>
              Affichez une réduction dans le planificateur de voyage des utilisateurs. Laissez vide pour ne pas afficher de promotion.
            </Text>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <FormField label="Réduction (%)" value={discountPercent} onChange={setDiscountPercent} placeholder="Ex : 20" keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 2 }}>
                <FormField label="Libellé (optionnel)" value={discountLabel} onChange={setDiscountLabel} placeholder="Ex : Happy hour -20%" />
              </View>
            </View>
          </View>

          {/* Horaires d'ouverture */}
          <View style={styles.card}>
            <CardTitle icon={<Clock {...SECTION_ICON} strokeWidth={icone.trait} />} label="Horaires d'ouverture" />

            {/* Les créneaux proposés au voyageur découlent de ces horaires.
                Tant qu'ils sont vides, l'établissement n'est pas réservable —
                il faut le dire ici, pas le laisser découvrir. */}
            {!hoursPublished && (
              <View style={styles.hoursWarning} accessibilityRole="alert" accessibilityLiveRegion="polite">
                <AlertTriangle size={14} color={colors.warning} strokeWidth={2} />
                <Text style={styles.hoursWarningText}>
                  {needsSlots
                    ? "Vos horaires ne sont pas publiés : aucun créneau n'est proposé aux voyageurs et votre établissement ne peut pas être réservé. Renseignez-les ci-dessous."
                    : "Vos horaires ne sont pas publiés. Les voyageurs ne savent pas quand vous joindre."}
                </Text>
              </View>
            )}

            <Appuyable
              style={styles.hoursToggleRow}
              accessibilityRole="checkbox"
              aria-checked={alwaysOpen}
              onPress={() => setAlwaysOpen(v => !v)}
            >
              <View style={[styles.checkbox, alwaysOpen && styles.checkboxOn]}>
                {alwaysOpen && <Check size={12} color={colors.cream} strokeWidth={2.5} />}
              </View>
              <Text style={styles.hoursToggleLabel}>Ouvert 24h/24</Text>
            </Appuyable>

            {!alwaysOpen && (
              <>
                <Appuyable style={styles.applyAllBtn} accessibilityRole="button" onPress={applyMondayToAll}>
                  <Text style={styles.applyAllText}>Appliquer lundi à tous les jours</Text>
                </Appuyable>

                {DAYS.map(d => {
                  const dh = hours[d.key];
                  const isOpen = !!dh;
                  return (
                    <View key={d.key} style={styles.dayRow}>
                      {/* Le nom du jour seul ne dit pas ce que la case coche. */}
                      <Appuyable
                        style={styles.dayToggle}
                        accessibilityRole="checkbox"
                        accessibilityLabel={`${d.label} : ouvert`}
                        aria-checked={isOpen}
                        onPress={() => toggleDay(d.key)}
                      >
                        <View style={[styles.checkbox, isOpen && styles.checkboxOn]}>
                          {isOpen && <Check size={12} color={colors.cream} strokeWidth={2.5} />}
                        </View>
                        <Text style={styles.dayLabel}>{d.label}</Text>
                      </Appuyable>

                      {isOpen ? (
                        <View style={styles.dayTimes}>
                          <TextInput
                            style={styles.timeInput}
                            value={dh!.from}
                            onChangeText={v => setDayTime(d.key, 'from', v)}
                            placeholder="08:00"
                            placeholderTextColor={colors.faint}
                            maxLength={5}
                            keyboardType="number-pad"
                            selectTextOnFocus
                            accessibilityLabel={`${d.label}, heure d'ouverture`}
                          />
                          <Text style={styles.timeSeparator} aria-hidden>→</Text>
                          <TextInput
                            style={styles.timeInput}
                            value={dh!.to}
                            onChangeText={v => setDayTime(d.key, 'to', v)}
                            placeholder="22:00"
                            placeholderTextColor={colors.faint}
                            maxLength={5}
                            keyboardType="number-pad"
                            selectTextOnFocus
                            accessibilityLabel={`${d.label}, heure de fermeture`}
                          />
                        </View>
                      ) : (
                        <Text style={styles.dayClosed}>Fermé</Text>
                      )}
                    </View>
                  );
                })}
                <Text style={styles.hoursHint}>
                  Format 24h (ex. 08:00). Une fermeture après minuit s'écrit 19:00 → 02:00.
                </Text>
              </>
            )}
          </View>

          {/* Tarif */}
          <View style={styles.card}>
            <CardTitle icon={<DollarSign {...SECTION_ICON} strokeWidth={icone.trait} />} label={OFFER_SECTION_TITLE[establishment.type]} />
            {/* Le prix n'est plus saisi ici : il découle des offres. Depuis le
                lot B2, tous les écrans lisent `establishment_offers`
                directement — la table `rates` n'a plus de lecteur. */}
            <OfferManager
              establishmentId={establishment.id}
              establishmentType={establishment.type}
              amenityOptions={ALL_AMENITIES}
              onChanged={fetchEstablishment}
            />
          </View>


          <Button
            label="Sauvegarder les modifications"
            onPress={handleSave}
            loading={saving}
            icon={<Save size={16} color={colors.cream} strokeWidth={icone.trait} />}
          />
        </ScrollView>

        {/* Visionneuse plein écran : photos générales */}
        <Modal
          visible={viewerIndex !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setViewerIndex(null)}
        >
          <View style={styles.viewerOverlay}>
            <View style={[styles.viewerHeader, { paddingTop: haut }]}>
              <Text style={styles.viewerCounter}>
                {viewerIndex !== null ? `${viewerIndex + 1} / ${photos.length}` : ''}
              </Text>
              <BoutonIcone
                icon={<X size={22} color={colors.white} strokeWidth={icone.trait} />}
                label="Fermer la galerie"
                taille={22}
                onPress={() => setViewerIndex(null)}
              />
            </View>

            <View style={styles.viewerImageWrap}>
              {currentViewerPhoto && (
                <Image
                  source={{ uri: currentViewerPhoto.url }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="contain"
                  accessibilityLabel={`Photo ${(viewerIndex ?? 0) + 1} sur ${photos.length}`}
                />
              )}
            </View>

            <View style={[styles.viewerFooter, { paddingBottom: bas }]}>
              <Appuyable accessibilityRole="button" accessibilityLabel="Photo précédente"
                aria-disabled={viewerIndex === 0}
                style={[styles.viewerNavBtn, viewerIndex === 0 && styles.viewerNavBtnDisabled]}
                onPress={() => setViewerIndex(i => (i !== null && i > 0 ? i - 1 : i))}
                disabled={viewerIndex === 0}
                hitSlop={10}
              >
                <ChevronLeft size={22} color={colors.white} strokeWidth={icone.trait} />
              </Appuyable>

              <Appuyable
                style={styles.viewerDeleteBtn}
                accessibilityRole="button"
                accessibilityLabel="Supprimer cette photo"
                onPress={() => currentViewerPhoto && handleDeletePhoto(currentViewerPhoto)}
              >
                <Trash2 size={15} color={colors.white} strokeWidth={icone.trait} />
                <Text style={styles.viewerDeleteText}>Supprimer</Text>
              </Appuyable>

              <Appuyable accessibilityRole="button" accessibilityLabel="Photo suivante"
                aria-disabled={viewerIndex === photos.length - 1}
                style={[styles.viewerNavBtn, viewerIndex === photos.length - 1 && styles.viewerNavBtnDisabled]}
                onPress={() => setViewerIndex(i => (i !== null && i < photos.length - 1 ? i + 1 : i))}
                disabled={viewerIndex === photos.length - 1}
                hitSlop={10}
              >
                <ChevronRight size={22} color={colors.white} strokeWidth={icone.trait} />
              </Appuyable>
            </View>
          </View>
        </Modal>

        {/* Visionneuse plein écran : Menu / Tarifs */}
        <Modal
          visible={menuViewerIndex !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuViewerIndex(null)}
        >
          <View style={styles.viewerOverlay}>
            <View style={[styles.viewerHeader, { paddingTop: haut }]}>
              <Text style={styles.viewerCounter}>
                {menuViewerIndex !== null ? `${menuViewerIndex + 1} / ${menuPhotos.length}` : ''}
              </Text>
              <BoutonIcone
                icon={<X size={22} color={colors.white} strokeWidth={icone.trait} />}
                label="Fermer la galerie du menu"
                taille={22}
                onPress={() => setMenuViewerIndex(null)}
              />
            </View>

            <View style={styles.viewerImageWrap}>
              {currentMenuViewerPhoto && (
                <Image
                  source={{ uri: currentMenuViewerPhoto.url }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="contain"
                  accessibilityLabel={`Photo ${(menuViewerIndex ?? 0) + 1} sur ${menuPhotos.length} ${menuPhotoNom}`}
                />
              )}
            </View>

            <View style={[styles.viewerFooter, { paddingBottom: bas }]}>
              <Appuyable accessibilityRole="button" accessibilityLabel="Photo précédente"
                aria-disabled={menuViewerIndex === 0}
                style={[styles.viewerNavBtn, menuViewerIndex === 0 && styles.viewerNavBtnDisabled]}
                onPress={() => setMenuViewerIndex(i => (i !== null && i > 0 ? i - 1 : i))}
                disabled={menuViewerIndex === 0}
                hitSlop={10}
              >
                <ChevronLeft size={22} color={colors.white} strokeWidth={icone.trait} />
              </Appuyable>

              <Appuyable
                style={styles.viewerDeleteBtn}
                accessibilityRole="button"
                accessibilityLabel="Supprimer cette photo"
                onPress={() => currentMenuViewerPhoto && handleDeleteMenuPhoto(currentMenuViewerPhoto)}
              >
                <Trash2 size={15} color={colors.white} strokeWidth={icone.trait} />
                <Text style={styles.viewerDeleteText}>Supprimer</Text>
              </Appuyable>

              <Appuyable accessibilityRole="button" accessibilityLabel="Photo suivante"
                aria-disabled={menuViewerIndex === menuPhotos.length - 1}
                style={[styles.viewerNavBtn, menuViewerIndex === menuPhotos.length - 1 && styles.viewerNavBtnDisabled]}
                onPress={() => setMenuViewerIndex(i => (i !== null && i < menuPhotos.length - 1 ? i + 1 : i))}
                disabled={menuViewerIndex === menuPhotos.length - 1}
                hitSlop={10}
              >
                <ChevronRight size={22} color={colors.white} strokeWidth={icone.trait} />
              </Appuyable>
            </View>
          </View>
        </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.v12, backgroundColor: colors.cream },
  emptyText: { ...typography.body, color: colors.muted, },
  // Le retrait haut est ajouté à l'appel : il dépend de l'appareil (zone sûre).
  header: {
    backgroundColor: colors.lave,
    paddingBottom: spacing.md,
  },
  headerInner: {
    maxWidth: breakpoints.dashboardMax, width: '100%', alignSelf: 'center',
    paddingHorizontal: spacing.gutter, gap: spacing.v12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  // Sans `flex`, le sous-titre poussait le bouton hors d'un écran étroit.
  headerText: { flex: 1 },
  headerTitle: { ...typography.titleSm, color: colors.cream, },
  headerSub: { ...typography.captionSm, color: colors.onBrandMuted, marginTop: spacing.v2, },
  // Zone tactile de 44 px autour du bouton dessiné, qui garde sa taille. La
  // marge négative rend le surplus : l'en-tête ne grandit pas.
  saveZone: { minHeight: cible.min, justifyContent: 'center', marginVertical: -spacing.xs },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radii.sm,
    paddingHorizontal: spacing.v12, paddingVertical: spacing.sm,
  },
  saveBtnText: { ...typography.caption, color: colors.cream, },
  content: { maxWidth: breakpoints.dashboardMax, width: '100%', alignSelf: 'center', padding: spacing.md, gap: spacing.v12, paddingBottom: 40 },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: { flex: 1 },
  priceCard: {
    flex: 1, backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningBorder,
    borderRadius: radii.md, padding: spacing.v12, gap: spacing.v2,
  },
  priceVal: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.warning },
  priceLabel: { ...typography.captionSm, color: colors.warning },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.v12 },
  cardTitle: { ...typography.pillLabel, color: colors.ink, marginBottom: spacing.v12, },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.v12 },
  cardTitleText: { ...typography.pillLabel, color: colors.ink, },
  // ── Horaires d'ouverture ──
  menuPhotoLabel: {
    ...typography.badgeSm, color: colors.faint,
    marginTop: spacing.lg, marginBottom: spacing.sm,
  },
  hoursToggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, minHeight: cible.min },
  hoursWarning: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    backgroundColor: colors.warningSoft, borderRadius: radii.sm,
    padding: spacing.sm, marginBottom: spacing.sm,
  },
  hoursWarningText: { flex: 1, ...typography.caption, color: colors.warning, lineHeight: 17 },
  hoursToggleLabel: { ...typography.body, color: colors.ink },
  checkbox: {
    width: 20, height: 20, borderRadius: radii.sm, borderWidth: 1.5,
    borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.lave, borderColor: colors.lave },
  applyAllBtn: { alignSelf: 'flex-start', paddingVertical: spacing.sm, minHeight: cible.min, justifyContent: 'center' },
  applyAllText: { ...typography.caption, color: colors.lave, textDecorationLine: 'underline' },
  // La case et les deux champs font 44 px de haut ; le retrait vertical de la
  // ligne est réduit d'autant, pour qu'un jour ouvert garde sa hauteur.
  dayRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border,
  },
  dayToggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, minHeight: cible.min },
  dayLabel: { ...typography.body, color: colors.ink },
  dayTimes: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  timeInput: {
    ...typography.caption, color: colors.ink, textAlign: 'center',
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderField,
    borderRadius: radii.sm, paddingHorizontal: spacing.v12, paddingVertical: spacing.sm, width: 66,
    minHeight: cible.min,
  },
  timeSeparator: { ...typography.caption, color: colors.faint },
  dayClosed: { ...typography.caption, color: colors.faint },
  hoursHint: { ...typography.caption, color: colors.faint, marginTop: spacing.sm, lineHeight: 17 },
  subLabel: { ...typography.captionSm, color: colors.faint, },
  consignePhoto: { ...typography.captionSm, color: colors.faint, marginTop: spacing.v2, marginBottom: spacing.sm, lineHeight: 15 },
  logoBox: { width: 70, height: 70, borderRadius: radii.md, backgroundColor: colors.laveSoft, borderWidth: 1, borderColor: colors.laveBorder, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logoImage: { width: '100%', height: '100%', borderRadius: radii.md },
  logoAction: { ...typography.captionSm, color: colors.lave, marginTop: spacing.xs },
  addPhotoBtn: { width: 72, height: 72, borderRadius: radii.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { ...typography.captionSm, color: colors.faint, marginTop: spacing.xs, textAlign: 'center' },
  photoThumbWrap: { width: 72, height: 72, borderRadius: radii.md, overflow: 'visible', position: 'relative' },
  photoThumb: { width: 72, height: 72, borderRadius: radii.md, backgroundColor: colors.surfaceSunken },
  // Position de la pastille ; son dessin et sa zone tactile viennent de BoutonIcone.
  photoDeleteBtn: { position: 'absolute', top: -6, right: -6 },
  hint: { ...typography.captionSm, color: colors.faint, marginTop: spacing.sm, },
  promoHint: { ...typography.captionSm, color: colors.muted, marginBottom: spacing.v12, },
  row: { flexDirection: 'row', gap: spacing.v12 },
  // Libellé d'un groupe de choix : mêmes valeurs que celui de FormField, pour
  // qu'il ne se distingue pas des champs voisins.
  fieldWrap: { marginBottom: spacing.v12 },
  fieldLabel: { ...typography.caption, color: colors.ink, marginBottom: spacing.xs, },
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  // Zone tactile de 44 px autour d'une pastille qui garde sa taille ; la marge
  // négative empêche les rangées de s'écarter d'autant.
  chipZone: { minHeight: cible.min, minWidth: cible.min, justifyContent: 'center', marginVertical: -spacing.xs },
  amenityChip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.sm, paddingHorizontal: spacing.v12, paddingVertical: spacing.sm },
  amenityChipActive: { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
  amenityText: { ...typography.captionSm, color: colors.muted, },
  amenityTextActive: { color: colors.success, fontFamily: fonts.sansMedium },
  communeChip: { paddingHorizontal: spacing.v12, paddingVertical: spacing.sm, borderRadius: radii.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong },
  communeChipActive: { backgroundColor: colors.laveSoft, borderColor: colors.lave },
  communeChipText: { ...typography.captionSm, color: colors.muted, },
  communeChipTextActive: { color: colors.lave, fontFamily: fonts.sansMedium },
  communeWarning: { backgroundColor: colors.orSoft, borderRadius: radii.sm, padding: spacing.v12, marginBottom: spacing.v12 },
  communeWarningText: { ...typography.captionSm, color: colors.or, },

  // Visionneuse plein écran. Les retraits haut et bas sont ajoutés à l'appel
  // (zone sûre de l'appareil).
  viewerOverlay: { flex: 1, backgroundColor: colors.nuit },
  viewerHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.gutter, paddingBottom: spacing.v12,
  },
  viewerCounter: { ...typography.pillLabel, color: colors.white, },
  viewerImageWrap: { flex: 1, paddingHorizontal: spacing.v12 },
  viewerFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingTop: spacing.v12,
  },
  viewerNavBtn: {
    width: 44, height: 44, borderRadius: radii.lg,
    backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center',
  },
  viewerNavBtnDisabled: { opacity: 0.3 },
  viewerDeleteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.danger, borderRadius: radii.md, minHeight: cible.min,
    paddingHorizontal: spacing.md, paddingVertical: spacing.v12,
  },
  viewerDeleteText: { ...typography.pillLabel, color: colors.white, },
});