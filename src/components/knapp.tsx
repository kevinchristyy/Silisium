import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type KnappProps = {
  tekst: string;
  /** «hoved» er den grønne knappen, «sekundær» er hvit med kant */
  variant?: 'hoved' | 'sekundær';
  onPress: () => void;
  deaktivert?: boolean;
  /** Det skjermleseren sier, hvis det skal være noe annet enn teksten */
  accessibilityLabel?: string;
};

/** Stor knapp i full bredde, slik som «Lag tilbud» og «Åpne i Google Maps» på befaringen. */
export function Knapp({ tekst, variant = 'hoved', onPress, deaktivert = false, accessibilityLabel }: KnappProps) {
  const theme = useTheme();
  const hoved = variant === 'hoved';
  return (
    <Pressable
      onPress={onPress}
      disabled={deaktivert}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: deaktivert }}
      style={({ pressed }) => [
        styles.knapp,
        hoved
          ? { backgroundColor: theme.action, borderColor: theme.actionBorder }
          : { backgroundColor: theme.background, borderColor: theme.placeholder },
        deaktivert && styles.deaktivert,
        pressed && styles.trykket,
      ]}>
      <ThemedText style={[styles.tekst, { color: hoved ? theme.onPrimary : theme.text }]}>{tekst}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  knapp: {
    minHeight: 56,
    borderWidth: 1,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  tekst: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 700,
    textAlign: 'center',
  },
  deaktivert: {
    opacity: 0.5,
  },
  trykket: {
    opacity: 0.7,
  },
});
