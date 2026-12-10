import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { lagKodeSms, lagTilbudSms, skjultKode } from '@/data/sms-tekst';
import type { Tilbud } from '@/data/tilbud';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  tilbud: Tilbud;
  kundeNavn: string;
  lenke: string;
};

/**
 * Viser SMS-ene kunden får, slik som Figma-skjermen «4a · Hansens SMS».
 * Koden er skjult, fordi bare kunden skal kjenne den.
 */
export function SmsForhandsvisning({ tilbud, kundeNavn, lenke }: Props) {
  const theme = useTheme();
  const [åpen, setÅpen] = useState(false);

  return (
    <View style={styles.seksjon}>
      <Pressable
        onPress={() => setÅpen((forrige) => !forrige)}
        accessibilityRole="button"
        accessibilityState={{ expanded: åpen }}
        hitSlop={8}
        style={styles.lenkeKnapp}>
        <ThemedText type="small" style={{ color: theme.accent }}>
          {åpen ? 'Skjul SMS-ene' : `Se SMS-ene ${kundeNavn} får`}
        </ThemedText>
      </Pressable>

      {åpen ? (
        <View style={[styles.telefon, { borderColor: theme.border, backgroundColor: theme.background }]}>
          <ThemedText type="small" themeColor="textMuted" style={styles.midtstilt}>
            Tekstmelding fra Nordbygg AS
          </ThemedText>
          <Boble tekst={lagTilbudSms(tilbud, lenke)} />
          <Boble tekst={lagKodeSms(skjultKode())} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
            Koden er skjult her. Bare kunden skal kjenne den.
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

function Boble({ tekst }: { tekst: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.boble, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={styles.bobleTekst} selectable>
        {tekst}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
  lenkeKnapp: {
    alignSelf: 'flex-start',
  },
  telefon: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  boble: {
    alignSelf: 'flex-start',
    maxWidth: '90%',
    borderRadius: 18,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
  },
  bobleTekst: {
    fontSize: 15,
    lineHeight: 21,
  },
  midtstilt: {
    textAlign: 'center',
  },
});
