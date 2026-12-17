import { router } from 'expo-router';
import type { ReactNode, Ref } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TilbakeKnapp } from '@/components/tilbake-knapp';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type UndersideProps = {
  /** Teksten etter pilen øverst, for eksempel «Meldinger» eller «Hansen» */
  tilbakeTil: string;
  children?: ReactNode;
  /** For å rulle til bunnen, for eksempel når et svar er sendt */
  rullRef?: Ref<ScrollViewInstance>;
  /** Hva tilbakeknappen gjør. Uten denne går den til Meldinger. */
  onTilbake?: () => void;
};

/** Går til oversikten i Meldinger, også når siden ble åpnet fra en annen fane. */
export function tilMeldinger() {
  router.navigate('/meldinger');
}

/**
 * Felles ramme for undersidene i Meldinger: «← Tilbake» øverst og innhold som kan
 * rulles. Tastaturet skyver innholdet opp, så feltet nederst ikke havner bak det.
 *
 * Tilbakeknappen går dit den sier, ikke bare ett steg tilbake. Da blir det riktig
 * også når siden er åpnet fra en annen fane, for eksempel fra befaringen eller Kalender.
 */
export function Underside({ tilbakeTil, children, rullRef, onTilbake = tilMeldinger }: UndersideProps) {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        ref={rullRef}
        contentContainerStyle={styles.innhold}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <TilbakeKnapp til={tilbakeTil} accessibilityLabel={`Tilbake til ${tilbakeTil}`} onPress={onTilbake} />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  innhold: {
    paddingHorizontal: Spacing.four - Spacing.one,
    paddingTop: Spacing.two,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
