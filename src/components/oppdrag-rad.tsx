import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TypeEtikett } from '@/components/type-etikett';
import { Radius, Spacing } from '@/constants/theme';
import type { Kunde, Oppdrag } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';

type OppdragRadProps = {
  oppdrag: Oppdrag;
  kunde: Kunde | undefined;
  /**
   * Hva som skjer når raden trykkes. Uten onPress kan raden ikke trykkes.
   * På «I dag» åpner raden befaringen.
   */
  onPress?: () => void;
};

/**
 * Én rad i listen over oppdrag: klokkeslett, kunde, adresse og type.
 * Prioriterte oppdrag får ★ etter adressen, slik som i prototypen.
 */
export function OppdragRad({ oppdrag, kunde, onPress }: OppdragRadProps) {
  const theme = useTheme();

  const kundenavn = kunde?.navn ?? 'Ukjent kunde';
  const adresse = kunde?.adresse ?? '';
  // Venter oppdraget på svar fra kunden, står det i raden (epic 8).
  const status = oppdrag.status === 'tilbud_sendt' ? 'Tilbud sendt' : undefined;
  const adresselinje = [adresse, oppdrag.merknad, status].filter(Boolean).join(' · ');

  const skjermleser = [
    oppdrag.tid,
    kundenavn,
    adresselinje,
    oppdrag.type,
    oppdrag.prioritert ? 'prioritert' : undefined,
  ]
    .filter(Boolean)
    .join(', ');

  const innhold = (
    <>
      <ThemedText style={styles.tid}>{oppdrag.tid}</ThemedText>
      <View style={styles.midten}>
        <ThemedText style={styles.navn} numberOfLines={1}>
          {kundenavn}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {adresselinje}
          {oppdrag.prioritert ? ' ★' : ''}
        </ThemedText>
      </View>
      <TypeEtikett type={oppdrag.type} />
    </>
  );

  const radStil = [styles.rad, { backgroundColor: theme.backgroundRow, borderColor: theme.border }];

  if (!onPress) {
    return (
      <View style={radStil} accessible accessibilityLabel={skjermleser}>
        {innhold}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={skjermleser}
      style={({ pressed }) => [radStil, pressed && styles.trykket]}>
      {innhold}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rad: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.one,
    minHeight: 74,
    paddingVertical: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.three - Spacing.half,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  tid: {
    width: 64,
    fontSize: 16,
    lineHeight: 26,
    fontWeight: 700,
  },
  midten: {
    flex: 1,
    gap: Spacing.half,
  },
  navn: {
    fontSize: 16,
    lineHeight: 26,
    fontWeight: 700,
  },
  trykket: {
    opacity: 0.7,
  },
});
