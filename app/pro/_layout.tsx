import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { Tabs, router } from 'expo-router';
import { LayoutDashboard, CalendarCheck, QrCode, Building2, MoreHorizontal } from 'lucide-react-native';
import { useAuth } from '../../lib/auth-context';
import { colors, typography, icone } from '../../lib/theme';
import { useResponsive } from '../../lib/responsive';
import BarreBureau, { type Destination } from '../../components/BarreBureau';

const DESTINATIONS: Destination[] = [
  { name: 'index', href: '/pro', label: 'Tableau de bord', Icon: LayoutDashboard },
  { name: 'bookings', href: '/pro/bookings', label: 'Réservations', Icon: CalendarCheck },
  { name: 'establishment', href: '/pro/establishment', label: 'Établissement', Icon: Building2 },
  { name: 'scan', href: '/pro/scan', label: 'Scanner', Icon: QrCode },
  { name: 'more', href: '/pro/more', label: 'Plus', Icon: MoreHorizontal },
];

export default function PartnerLayout() {
  const { profile, loading } = useAuth();
  const { isDesktop } = useResponsive();

  useEffect(() => {
    if (loading) return;
    if (!profile) { router.replace('/(auth)/login'); return; }
    if (profile.role !== 'partner' && profile.role !== 'admin') {
      router.replace('/(tabs)');
    }
  }, [profile, loading]);

  if (loading || !profile) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.lave} />
      </View>
    );
  }

  if (profile.role !== 'partner' && profile.role !== 'admin') return null;

  return (
    <Tabs
      // Même principe que l'espace voyageur : navigation en haut sur ordinateur.
      tabBar={isDesktop
        ? props => <BarreBureau {...props} destinations={DESTINATIONS} mention="Espace partenaire" />
        : undefined}
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? 'top' : 'bottom',
        tabBarActiveTintColor: colors.lave,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          borderTopColor: colors.border,
          backgroundColor: colors.cream,
          height: Platform.OS === 'web' ? 60 : undefined,
        },
        // `fontWeight: 'normal'` n'ajoute pas de graisse : il retire le 500 que
        // react-navigation pose d'office sur ses libellés. Sans cela le
        // navigateur épaissit artificiellement Manrope Regular (faux gras).
        tabBarLabelStyle: { ...typography.captionSm, fontWeight: 'normal' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Tableau de bord',
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} strokeWidth={icone.trait} />,
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Réservations',
          tabBarIcon: ({ color, size }) => <CalendarCheck color={color} size={size} strokeWidth={icone.trait} />,
        }}
      />
      <Tabs.Screen
        name="establishment"
        options={{
          title: 'Établissement',
          tabBarIcon: ({ color, size }) => <Building2 color={color} size={size} strokeWidth={icone.trait} />,
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: 'Scanner',
          tabBarIcon: ({ color, size }) => <QrCode color={color} size={size} strokeWidth={icone.trait} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'Plus',
          tabBarIcon: ({ color, size }) => <MoreHorizontal color={color} size={size} strokeWidth={icone.trait} />,
        }}
      />
      {/*
        `pro-reviews` est une route atteinte depuis « Plus », pas un onglet.
        Faute d'être déclarée ici, Expo Router l'ajoutait d'office à la barre —
        elle s'y affichait sous son nom de fichier, « pro-reviews », avec
        l'icône par défaut. `href: null` la retire de la barre sans toucher à
        la navigation : le lien depuis « Plus » continue de fonctionner.
      */}
      <Tabs.Screen name="pro-reviews" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream },
});