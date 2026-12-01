import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  Ban, Camera, CircleCheck, CircleX, Keyboard, Lightbulb, QrCode, Search, TriangleAlert,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import Appuyable from '../../components/Appuyable';
import Button from '../../components/Button';
import { useAuth } from '../../lib/auth-context';
import { supabase } from '../../lib/supabase';
import { colors, fonts, typography, breakpoints, radii, spacing, cible, icone } from '../../lib/theme';
import { useZonesSures } from '../../lib/zones';

type ScanFailure = 'not_found' | 'wrong_establishment' | 'unknown';

type ScanResult = {
  success: boolean;
  alreadyUsed?: boolean;
  usedAt?: string;
  failure?: ScanFailure;
} | null;

type Mode = 'camera' | 'manual';

// validate_ticket distingue deux refus par un raise exception ; tout le reste
// (réseau, RLS, panne) reste 'unknown' pour ne pas accuser le ticket à tort.
function failureFromError(message?: string): ScanFailure {
  const m = (message ?? '').toLowerCase();
  if (m.includes('introuvable')) return 'not_found';
  if (m.includes('appartient')) return 'wrong_establishment';
  return 'unknown';
}

export default function ScanScreen() {
  const { profile } = useAuth();
  const { haut } = useZonesSures();
  const [mode, setMode] = useState<Mode>('camera');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const scanLockRef = useRef(false);

  // Le QR encode qr_token, un uuid que Postgres rend en minuscules : le passer
  // en majuscules le rendrait introuvable. Seule la saisie manuelle est
  // normalisée, car unique_code est stocké en majuscules ('YK-' || upper(...)).
  async function runValidation(rawCode: string, options?: { normalize?: boolean }) {
    if (!rawCode.trim() || !profile?.id) return;
    setLoading(true);
    setResult(null);

    const trimmed = rawCode.trim();

    try {
      const { data, error } = await supabase.rpc('validate_ticket', {
        p_code: options?.normalize ? trimmed.toUpperCase() : trimmed,
        p_validator: profile.id,
      });

      if (error) {
        setResult({ success: false, failure: failureFromError(error.message) });
      } else if (data && data.length > 0) {
        const row = data[0];
        setResult({ success: true, alreadyUsed: row.already_used, usedAt: row.used_at });
      } else {
        setResult({ success: false, failure: 'not_found' });
      }
    } catch {
      setResult({ success: false, failure: 'unknown' });
    }

    setLoading(false);
  }

  function handleBarcodeScanned({ data }: { data: string }) {
    // Empêche de traiter le même flux vidéo plusieurs fois pendant qu'un
    // résultat est déjà affiché — le partenaire doit d'abord réinitialiser.
    if (scanLockRef.current || loading || result) return;
    scanLockRef.current = true;
    runValidation(data);
  }

  function handleReset() {
    setCode('');
    setResult(null);
    scanLockRef.current = false;
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: haut }]}>
        <View style={styles.headerInner}>
          <Text style={styles.headerTitle} accessibilityRole="header" aria-level={1}>Scanner un ticket</Text>
          <Text style={styles.headerSub}>
            {mode === 'camera' ? 'Visez le QR code du client' : 'Entrez le code du ticket du client'}
          </Text>
        </View>
      </View>

      {/* Bascule caméra / saisie manuelle */}
      <View style={styles.modeSwitch}>
        <View style={styles.modeSwitchInner} accessibilityRole="tablist">
        <Appuyable
          style={styles.modeZone}
          accessibilityRole="tab"
          aria-selected={mode === 'camera'}
          onPress={() => { setMode('camera'); handleReset(); }}
        >
          <View style={[styles.modeBtn, mode === 'camera' && styles.modeBtnActive]}>
            <Camera size={14} color={mode === 'camera' ? colors.cream : colors.muted} strokeWidth={icone.trait} />
            <Text style={[styles.modeBtnText, mode === 'camera' && styles.modeBtnTextActive]}>Caméra</Text>
          </View>
        </Appuyable>
        <Appuyable
          style={styles.modeZone}
          accessibilityRole="tab"
          aria-selected={mode === 'manual'}
          onPress={() => { setMode('manual'); handleReset(); }}
        >
          <View style={[styles.modeBtn, mode === 'manual' && styles.modeBtnActive]}>
            <Keyboard size={14} color={mode === 'manual' ? colors.cream : colors.muted} strokeWidth={icone.trait} />
            <Text style={[styles.modeBtnText, mode === 'manual' && styles.modeBtnTextActive]}>Saisie manuelle</Text>
          </View>
        </Appuyable>
        </View>
      </View>

      <View style={styles.content}>
        {mode === 'camera' && !result && (
          <View style={styles.cameraCard}>
            {!permission ? (
              <ActivityIndicator color={colors.lave} style={{ marginVertical: 40 }} />
            ) : !permission.granted ? (
              <View style={styles.permissionBox}>
                <Camera size={32} color={colors.faint} strokeWidth={icone.trait} />
                <Text style={styles.permissionText}>
                  L'accès à la caméra est nécessaire pour scanner les tickets.
                </Text>
                <Button label="Autoriser la caméra" onPress={requestPermission} />
              </View>
            ) : (
              <View style={styles.cameraWrapper}>
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={handleBarcodeScanned}
                />
                <View style={styles.viewfinder} pointerEvents="none" />
                {loading && (
                  <View style={styles.cameraLoadingOverlay}>
                    <ActivityIndicator color={colors.cream} accessibilityLabel="Validation en cours" />
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {mode === 'manual' && !result && (
          <View style={styles.codeCard}>
            <QrCode size={36} color={colors.lave} style={{ alignSelf: 'center', marginBottom: spacing.v12 }} strokeWidth={icone.trait} />
            <Text style={styles.codeLabel}>Code du ticket</Text>
            <TextInput
              style={styles.codeInput}
              value={code}
              onChangeText={t => { setCode(t); setResult(null); }}
              placeholder="YK-XXXXXXX"
              placeholderTextColor={colors.faint}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={10}
              accessibilityLabel="Code du ticket"
            />
            <Text style={styles.codeHint}>
              Le code figure sur le ticket du client (ex : YK-4F9X2A)
            </Text>
            <Button
              label="Valider le ticket"
              onPress={() => runValidation(code, { normalize: true })}
              icon={<Search size={16} color={colors.cream} strokeWidth={icone.trait} />}
              loading={loading}
              disabled={!code.trim()}
            />
          </View>
        )}

        {/* Résultat — commun aux deux modes */}
        {result && (
          <View style={[
            styles.resultCard,
            result.success && !result.alreadyUsed ? styles.resultSuccess :
            result.success && result.alreadyUsed ? styles.resultWarning :
            styles.resultError,
          ]}>
            {/* Le verdict est annoncé dès qu'il apparaît : le partenaire a les
                yeux sur le client, pas sur l'écran. Le bouton reste hors de
                l'annonce, pour ne pas être lu avec elle. */}
            <View style={styles.resultMessage} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {result.success && !result.alreadyUsed ? (
                <>
                  <CircleCheck size={40} color={colors.success} strokeWidth={icone.trait} />
                  <Text style={[styles.resultTitle, { color: colors.success }]}>Ticket valide</Text>
                  <Text style={styles.resultText}>Le client est enregistré. Ce code est maintenant invalidé.</Text>
                </>
              ) : result.success && result.alreadyUsed ? (
                <>
                  <TriangleAlert size={40} color={colors.warning} strokeWidth={icone.trait} />
                  <Text style={[styles.resultTitle, { color: colors.warning }]}>Ticket déjà utilisé</Text>
                  <Text style={styles.resultText}>
                    Ce code a déjà été scanné.
                    {result.usedAt ? `\n(${new Date(result.usedAt).toLocaleString('fr-FR')})` : ''}
                  </Text>
                </>
              ) : (
                <>
                  {result.failure === 'wrong_establishment'
                    ? <Ban size={40} color={colors.danger} strokeWidth={icone.trait} />
                    : result.failure === 'unknown'
                    ? <TriangleAlert size={40} color={colors.danger} strokeWidth={icone.trait} />
                    : <CircleX size={40} color={colors.danger} strokeWidth={icone.trait} />}
                  <Text style={[styles.resultTitle, { color: colors.danger }]}>
                    {result.failure === 'wrong_establishment'
                      ? 'Autre établissement'
                      : result.failure === 'unknown'
                      ? 'Validation impossible'
                      : 'Code inconnu'}
                  </Text>
                  <Text style={styles.resultText}>
                    {result.failure === 'wrong_establishment'
                      ? "Ce ticket est valide mais concerne un autre établissement. Il ne peut pas être validé ici."
                      : result.failure === 'unknown'
                      ? "La validation n'a pas pu aboutir. Vérifiez votre connexion, puis réessayez."
                      : "Ce code ne correspond à aucun ticket. Vérifiez la saisie ou demandez au client d'afficher à nouveau son QR code."}
                  </Text>
                </>
              )}
            </View>
            <Appuyable style={styles.resetBtn} accessibilityRole="button" onPress={handleReset}>
              <Text style={styles.resetBtnText}>Scanner un autre ticket</Text>
            </Appuyable>
          </View>
        )}

        <View style={styles.note}>
          <Lightbulb size={14} color={colors.muted} style={styles.noteIcon} strokeWidth={icone.trait} />
          <Text style={styles.noteText}>
            Le client peut vous montrer son QR code ou vous lire son code à voix haute. Chaque code ne peut être validé qu'une seule fois.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  // Le retrait haut est ajouté à l'appel : il dépend de l'appareil (zone sûre).
  header: {
    backgroundColor: colors.lave,
    paddingBottom: spacing.md,
  },
  headerInner: {
    maxWidth: breakpoints.formMax, width: '100%', alignSelf: 'center',
    paddingHorizontal: spacing.v20,
  },
  headerTitle: { ...typography.titleLg, color: colors.cream, },
  headerSub: { ...typography.bodySm, color: colors.onBrandMuted, marginTop: spacing.xs, },
  // Le filet de séparation court sur toute la largeur ; les deux boutons, eux,
  // s'alignent sur l'en-tête et sur la carte du dessous. Sans cela, la barre
  // était le seul élément de l'écran à s'étirer d'un bord à l'autre.
  //
  // Le retrait vertical est passé de 12 à 8 : les zones tactiles montent à
  // 44 px autour de boutons qui gardent leur taille, et la barre sa hauteur.
  modeSwitch: {
    paddingVertical: spacing.sm,
    backgroundColor: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  modeSwitchInner: {
    maxWidth: breakpoints.formMax, width: '100%', alignSelf: 'center',
    flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md,
  },
  modeZone: { flex: 1, minHeight: cible.min, justifyContent: 'center' },
  modeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong,
    borderRadius: radii.md, paddingVertical: spacing.sm,
  },
  modeBtnActive: { backgroundColor: colors.lave, borderColor: colors.lave },
  modeBtnText: { ...typography.bodyXs, color: colors.muted, },
  modeBtnTextActive: { color: colors.cream, fontFamily: fonts.sansMedium },
  content: { maxWidth: breakpoints.formMax, width: '100%', alignSelf: 'center', padding: spacing.md, gap: spacing.md },
  cameraCard: {
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    borderRadius: radii.v16, overflow: 'hidden',
  },
  cameraWrapper: { width: '100%', aspectRatio: 1, position: 'relative', backgroundColor: colors.nuit },
  viewfinder: {
    position: 'absolute', top: '18%', left: '18%', right: '18%', bottom: '18%',
    borderWidth: 3, borderColor: colors.cream, borderRadius: radii.lg,
  },
  cameraLoadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center',
  },
  permissionBox: { alignItems: 'center', gap: spacing.v12, padding: spacing.xl },
  permissionText: { ...typography.bodySm, color: colors.muted, textAlign: 'center', },
  codeCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radii.v16, padding: spacing.v20 },
  codeLabel: { ...typography.pillLabel, color: colors.ink, marginBottom: spacing.sm, },
  codeInput: { ...typography.titleLg, borderWidth: 1.5, borderColor: colors.lave, borderRadius: radii.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.v12,
    color: colors.ink, textAlign: 'center', letterSpacing: 3, marginBottom: spacing.sm, },
  codeHint: { ...typography.captionSm, color: colors.faint, textAlign: 'center', marginBottom: spacing.md, },
  resultCard: { borderRadius: radii.v16, padding: spacing.lg, alignItems: 'center', gap: spacing.v12, borderWidth: 1 },
  resultMessage: { alignItems: 'center', gap: spacing.v12 },
  resultSuccess: { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
  resultWarning: { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
  resultError: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
  resultTitle: { ...typography.titleSm, },
  resultText: { ...typography.bodySm, color: colors.muted, textAlign: 'center', },
  resetBtn: {
    marginTop: spacing.sm, paddingHorizontal: spacing.v20, paddingVertical: spacing.v12,
    minHeight: cible.min, justifyContent: 'center',
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radii.md,
  },
  resetBtnText: { ...typography.pillLabel, color: colors.ink, },
  note: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    backgroundColor: colors.surfaceSunken, borderRadius: radii.md, padding: spacing.v12,
  },
  // Cale l'ampoule sur la première ligne du texte (interligne de 17).
  noteIcon: { marginTop: spacing.v2 },
  noteText: { ...typography.bodyXs, color: colors.muted, flex: 1 },
});