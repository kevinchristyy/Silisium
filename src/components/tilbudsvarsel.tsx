import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { markerSett, type Tilbudsvarsel as Varsel, useVarsler } from '@/data/varsler';
import { useTheme } from '@/hooks/use-theme';

/**
 * Varselet øverst i appen når en kunde har svart på et tilbud (epic 8).
 *
 * Vises over alle fanene til håndverkeren trykker på det eller lukker det.
 * «Hansen godtok tilbudet» åpner avtalen. «Hansen takket nei» åpner tilbudet.
 * Varselet ligger også i Meldinger etterpå.
 */
export function Tilbudsvarsel() {
  const varsler = useVarsler();
  const insets = useSafeAreaInsets();
  const nytt = varsler.find((v) => !v.sett);
  if (!nytt) return null;

  return (
    <View pointerEvents="box-none" style={[styles.ramme, { top: insets.top + Spacing.two }]}>
      <VarselBoks varsel={nytt} />
    </View>
  );
}

function VarselBoks({ varsel }: { varsel: Varsel }) {
  const theme = useTheme();
  const godtatt = varsel.type === 'godtatt';

  const åpne = () => {
    markerSett(varsel.id);
    if (godtatt) router.push({ pathname: '/avtale/[id]', params: { id: varsel.oppdragId } });
    else router.push({ pathname: '/tilbud/[id]', params: { id: varsel.oppdragId } });
  };

  const tittel = godtatt ? `✓ ${varsel.kundeNavn} godtok tilbudet` : `${varsel.kundeNavn} takket nei til tilbudet`;
  const handling = godtatt ? 'Se avtalen' : 'Se tilbudet';

  return (
    <View
      style={[
        styles.boks,
        godtatt
          ? { backgroundColor: theme.infoBackground, borderColor: theme.accent }
          : { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite">
      <Pressable
        onPress={åpne}
        accessibilityRole="button"
        accessibilityLabel={`${tittel}. ${varsel.jobb}. ${handling}`}
        style={({ pressed }) => [styles.innhold, pressed && styles.trykket]}>
        <ThemedText style={[styles.tittel, godtatt && { color: theme.info }]}>{tittel}</ThemedText>
        <ThemedText type="small" style={{ color: godtatt ? theme.info : theme.textSecondary }} numberOfLines={1}>
          {varsel.jobb} · <ThemedText type="smallBold" style={{ color: theme.accent }}>{handling} ›</ThemedText>
        </ThemedText>
      </Pressable>
      <Pressable
        onPress={() => markerSett(varsel.id)}
        accessibilityRole="button"
        accessibilityLabel="Lukk varselet"
        hitSlop={8}
        style={({ pressed }) => [styles.lukk, pressed && styles.trykket]}>
        <ThemedText style={[styles.lukkTegn, { color: theme.textSecondary }]}>✕</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ramme: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
    zIndex: 10,
    elevation: 10,
  },
  boks: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.card,
    boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
  },
  innhold: {
    flex: 1,
    paddingVertical: Spacing.three - Spacing.half,
    paddingLeft: Spacing.three,
    gap: Spacing.half,
  },
  tittel: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 700,
  },
  lukk: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lukkTegn: {
    fontSize: 18,
  },
  trykket: {
    opacity: 0.7,
  },
});
