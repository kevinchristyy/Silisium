import { StyleSheet, View } from 'react-native';

import { Plassholder, Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { innloggetHandverker } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';

/**
 * Fanen «Meg».
 * Profil, ukestatistikk og innstillinger.
 */
export default function MegSkjerm() {
  const theme = useTheme();
  const { navn, initialer, rolle, firma } = innloggetHandverker;

  return (
    <Skjerm>
      <View style={styles.profil}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <ThemedText type="smallBold" style={[styles.initialer, { color: theme.onPrimary }]}>
            {initialer}
          </ThemedText>
        </View>
        <View>
          <ThemedText type="default" style={styles.navn}>
            {navn}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {rolle} · {firma}
          </ThemedText>
        </View>
      </View>

      <Plassholder
        tittel="Denne uka"
        tekst="Antall befaringer, sendte tilbud og godtatte tilbud."
      />
      <Plassholder
        tittel="Innstillinger"
        tekst="Påminnelse før neste oppdrag, språk og bransje, og knappen Logg ut."
      />
    </Skjerm>
  );
}

const AVATAR = 56;

const styles = StyleSheet.create({
  profil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.half,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialer: {
    fontSize: 20,
    lineHeight: 24,
  },
  navn: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: 700,
  },
});
