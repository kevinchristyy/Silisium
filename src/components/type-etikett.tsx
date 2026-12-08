import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { OppdragsFarger, Radius, Spacing } from '@/constants/theme';
import type { OppdragsType } from '@/data/oppdrag';

type TypeEtikettProps = {
  type: OppdragsType;
};

/**
 * Liten farget etikett som viser hva slags oppdrag det er:
 * Befaring, Oppfølging, Henvendelse eller Arbeid.
 * Fargene ligger i OppdragsFarger i src/constants/theme.ts.
 */
export function TypeEtikett({ type }: TypeEtikettProps) {
  const farger = OppdragsFarger[type];

  return (
    <View style={[styles.etikett, { backgroundColor: farger.bakgrunn }]}>
      <ThemedText style={[styles.tekst, { color: farger.tekst }]}>{type}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  etikett: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two + Spacing.half,
    paddingVertical: Spacing.one,
  },
  tekst: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 700,
  },
});
