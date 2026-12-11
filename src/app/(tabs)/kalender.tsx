import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { OppdragRad } from '@/components/oppdrag-rad';
import { Plassholder, Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { avtaleSomOppdrag } from '@/data/avtaler';
import { useOppdragsliste } from '@/hooks/use-oppdrag';
import { formaterDatoKort, formaterUkeOgMåned, idag } from '@/utils/dato';

/**
 * Fanen «Kalender».
 *
 * Godkjente avtaler vises øverst med dato, klokkeslett og adresse (epic 8: Avtale
 * til håndverkeren). Trykk på en avtale åpner den. Ukeplanen kommer senere.
 */
export default function KalenderSkjerm() {
  const { avtaler } = useOppdragsliste();
  const kommende = avtaler.filter((a) => a.oppstart.slice(0, 10) >= idag());

  return (
    <Skjerm tittel="Kalender" ingress={formaterUkeOgMåned(idag())}>
      {kommende.length > 0 ? (
        <View style={styles.seksjon}>
          <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
            Avtalte jobber
          </ThemedText>
          <View style={styles.liste} accessibilityRole="list">
            {kommende.map((avtale) => {
              const jobb = avtaleSomOppdrag(avtale);
              return (
                <OppdragRad
                  key={jobb.id}
                  oppdrag={{ ...jobb, merknad: formaterDatoKort(jobb.dato) }}
                  kunde={avtale.kunde}
                  onPress={() => router.push({ pathname: '/avtale/[id]', params: { id: avtale.oppdragId } })}
                />
              );
            })}
          </View>
        </View>
      ) : null}

      <Plassholder
        tittel="Ukeplan"
        tekst="Dagene mandag–fredag med oppdragene for valgt dag, og en liste over senere oppdrag."
      />
    </Skjerm>
  );
}

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
  liste: {
    gap: Spacing.two,
  },
});
