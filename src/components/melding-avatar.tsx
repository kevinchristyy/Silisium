import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import type { Melding } from '@/data/meldinger';

/** Den runde avataren med initialer foran en melding, slik som i prototypen. */
export function MeldingAvatar({ melding, størrelse = 44 }: { melding: Melding; størrelse?: number }) {
  return (
    <View
      style={[
        styles.avatar,
        { backgroundColor: melding.farge, width: størrelse, height: størrelse },
      ]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      <ThemedText style={[styles.initialer, { fontSize: størrelse * 0.36, lineHeight: størrelse * 0.46 }]}>
        {melding.initialer}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialer: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
});
