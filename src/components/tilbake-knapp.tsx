import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';

type Props = {
  /** Teksten etter pilen, for eksempel «I dag» eller «Befaring» */
  til: string;
  /** Det skjermleseren sier, for eksempel «Tilbake til I dag» */
  accessibilityLabel: string;
  onPress: () => void;
};

/** «← I dag» øverst på undersidene, slik som i prototypen. */
export function TilbakeKnapp({ til, accessibilityLabel, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={12}
      style={styles.tilbake}>
      <ThemedText themeColor="textSecondary" style={styles.tekst}>
        ← {til}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tilbake: {
    alignSelf: 'flex-start',
  },
  tekst: {
    fontSize: 15,
  },
});
