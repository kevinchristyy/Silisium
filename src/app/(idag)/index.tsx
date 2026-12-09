import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { OppdragKart } from '@/components/oppdrag-kart';
import { OppdragRad } from '@/components/oppdrag-rad';
import { Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { hentDagsoversikt, hentKunde } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';
import { formaterDato, idag } from '@/utils/dato';

/**
 * Fanen «I dag» (epic 2: Oversikt over dagen).
 *
 * Viser dagens aktive oppdrag sortert etter klokkeslett, med type og ★ for prioriterte.
 * Oppdrag som er avtalt, avslått eller ferdige vises ikke, slik som i prototypen.
 * Kartet over listen viser de samme oppdragene (epic 3: Oppdrag på kart).
 * Trykk på et oppdrag åpner befaringen (epic 4: Registrering under befaring).
 */
export default function IdagSkjerm() {
  const theme = useTheme();
  const { aktive, antallAvsluttet, antallPrioritert } = hentDagsoversikt();

  return (
    <Skjerm tittel="I dag" undertittel={formaterDato(idag())}>
      <OppdragKart oppdrag={aktive} />

      {aktive.length > 0 ? (
        <View style={styles.liste} accessibilityRole="list">
          {aktive.map((oppdrag) => (
            <OppdragRad
              key={oppdrag.id}
              oppdrag={oppdrag}
              kunde={hentKunde(oppdrag.kundeId)}
              onPress={() => router.push({ pathname: '/befaring/[id]', params: { id: oppdrag.id } })}
            />
          ))}
        </View>
      ) : (
        <View
          style={[styles.tom, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
          <ThemedText type="smallBold">Ingen flere oppdrag i dag</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Se Kalender for oppdragene de neste dagene.
          </ThemedText>
        </View>
      )}

      <ThemedText type="small" themeColor="textSecondary" style={styles.oppsummering}>
        {lagOppsummering(aktive.length, antallAvsluttet, antallPrioritert)}
      </ThemedText>
    </Skjerm>
  );
}

/**
 * Teksten under listen, for eksempel
 * «4 oppdrag i dag · 1 prioritert (★)» eller «3 oppdrag igjen».
 */
function lagOppsummering(antallAktive: number, antallAvsluttet: number, antallPrioritert: number) {
  const deler = [`${antallAktive} oppdrag ${antallAvsluttet > 0 ? 'igjen' : 'i dag'}`];
  if (antallPrioritert > 0) {
    deler.push(`${antallPrioritert} prioritert (★)`);
  }
  return deler.join(' · ');
}

const styles = StyleSheet.create({
  liste: {
    gap: Spacing.two,
  },
  tom: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  oppsummering: {
    marginTop: -Spacing.one,
  },
});
