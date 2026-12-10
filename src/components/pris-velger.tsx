import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { begrensPris, PRIS_STEG } from '@/data/tilbud';
import { useTheme } from '@/hooks/use-theme';
import { formaterBeløp, formaterKroner, lesBeløp } from '@/utils/kroner';

type Props = {
  pris: number;
  onEndre: (pris: number) => void;
  redigerbar?: boolean;
};

/**
 * Prisfeltet i tilbudet: stort beløp med − og + ved siden av, slik som i prototypen.
 *
 * Man kan skrive beløpet selv eller justere med knappene (500 kr per trykk).
 * Mens man skriver vises bare sifrene. Når feltet forlates, vises «28 000 kr».
 */
export function PrisVelger({ pris, onEndre, redigerbar = true }: Props) {
  const theme = useTheme();
  const [skriver, setSkriver] = useState(false);

  const visning = pris > 0 ? (skriver ? String(pris) : formaterKroner(pris)) : '';
  const kanSenke = redigerbar && pris > 0;

  return (
    <View style={styles.seksjon}>
      <ThemedText type="small" themeColor="textSecondary">
        Pris inkl. mva
      </ThemedText>
      <View style={[styles.felt, { borderColor: theme.inputBorder, backgroundColor: theme.background }]}>
        <TextInput
          value={visning}
          onChangeText={(tekst) => onEndre(begrensPris(lesBeløp(tekst)))}
          onFocus={() => setSkriver(true)}
          onBlur={() => setSkriver(false)}
          editable={redigerbar}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={skriver ? 8 : 14}
          placeholder="0 kr"
          placeholderTextColor={theme.placeholder}
          accessibilityLabel="Pris inkludert mva, i kroner"
          style={[styles.beløp, { color: theme.text }]}
        />
        <Pressable
          onPress={() => onEndre(begrensPris(pris - PRIS_STEG))}
          disabled={!kanSenke}
          accessibilityRole="button"
          accessibilityLabel={`Senk prisen med ${formaterBeløp(PRIS_STEG)} kroner`}
          accessibilityState={{ disabled: !kanSenke }}
          hitSlop={6}
          style={({ pressed }) => [
            styles.rund,
            { borderColor: theme.primary },
            !kanSenke && styles.deaktivert,
            pressed && styles.trykket,
          ]}>
          <ThemedText style={[styles.tegn, { color: theme.primary }]}>−</ThemedText>
        </Pressable>
        <Pressable
          onPress={() => onEndre(begrensPris(pris + PRIS_STEG))}
          disabled={!redigerbar}
          accessibilityRole="button"
          accessibilityLabel={`Øk prisen med ${formaterBeløp(PRIS_STEG)} kroner`}
          accessibilityState={{ disabled: !redigerbar }}
          hitSlop={6}
          style={({ pressed }) => [
            styles.rund,
            { borderColor: theme.primary, backgroundColor: theme.primary },
            !redigerbar && styles.deaktivert,
            pressed && styles.trykket,
          ]}>
          <ThemedText style={[styles.tegn, { color: theme.onPrimary }]}>+</ThemedText>
        </Pressable>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.hjelp}>
        Fast pris – beløpet i tilbudet er bindende
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
  felt: {
    minHeight: 64,
    borderWidth: 1.5,
    borderRadius: Radius.card,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two + Spacing.half,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
  },
  beløp: {
    flex: 1,
    minWidth: 0,
    fontSize: 26,
    fontWeight: 700,
    paddingVertical: Spacing.two,
  },
  rund: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tegn: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: 700,
  },
  hjelp: {
    fontSize: 13,
    lineHeight: 18,
  },
  deaktivert: {
    opacity: 0.35,
  },
  trykket: {
    opacity: 0.7,
  },
});
