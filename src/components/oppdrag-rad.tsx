import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { TypeEtikett } from '@/components/type-etikett';
import { Radius, Spacing } from '@/constants/theme';
import type { Kunde, Oppdrag, OppdragsStatus } from '@/data/oppdrag';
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

/** Teksten etter adressen. Planlagte oppdrag har ingen statustekst. */
const STATUSTEKST: Record<OppdragsStatus, string | undefined> = {
  planlagt: undefined,
  tilbud_sendt: 'Tilbud sendt',
  tilbud_godtatt: '✓ Tilbud godtatt',
  tilbud_avslått: 'Tilbud avslått',
  ferdig: 'Ferdig',
};

/**
 * Én rad i listen over oppdrag: klokkeslett, kunde, adresse og type.
 */
export function OppdragRad({ oppdrag, kunde, onPress }: OppdragRadProps) {
  const theme = useTheme();

  const kundenavn = kunde?.navn ?? 'Ukjent kunde';
  const adresse = kunde?.adresse ?? '';
  // Statusen står i raden (epic 8). «I dag» viser bare oppdrag som er planlagt eller
  // venter på svar, mens Kalender også viser oppdrag kunden har svart på.
  const status = STATUSTEKST[oppdrag.status];
  const adresselinje = [adresse, oppdrag.merknad, status].filter(Boolean).join(' · ');

  const skjermleser = [
    oppdrag.tid,
    kundenavn,
    adresselinje,
    oppdrag.type,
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
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {adresselinje}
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
