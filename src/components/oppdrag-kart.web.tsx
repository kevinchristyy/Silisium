import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { OppdragsFarger, Radius, Spacing } from '@/constants/theme';
import { hentKunde, type Oppdrag } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';
import { googleMapsVeibeskrivelse } from '@/utils/kart';

type OppdragKartProps = {
  oppdrag: Oppdrag[];
};

/**
 * Webversjonen av kartet (web-lenken fra `npx expo start`).
 * react-native-maps virker ikke i nettleseren, så her vises adressene med lenker
 * til Google Maps i stedet. På telefonen brukes oppdrag-kart.tsx med ekte kart.
 */
export function OppdragKart({ oppdrag }: OppdragKartProps) {
  const theme = useTheme();

  return (
    <View
      style={[styles.ramme, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
      <ThemedText type="smallBold">Kart</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Kartet vises i appen på telefonen. Trykk på en adresse for å åpne den i Google Maps.
      </ThemedText>
      {oppdrag.map((o) => {
        const kunde = hentKunde(o.kundeId);
        if (!kunde) return null;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="link"
            onPress={() =>
              Linking.openURL(
                googleMapsVeibeskrivelse(kunde.adresse, kunde.postnummer, kunde.poststed),
              )
            }
            style={styles.rad}>
            <View style={[styles.prikk, { backgroundColor: OppdragsFarger[o.type].tekst }]} />
            <ThemedText type="small" style={{ color: theme.accent }}>
              {kunde.navn} – {kunde.adresse}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ramme: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  prikk: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
