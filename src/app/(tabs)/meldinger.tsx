import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Plassholder, Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { antallUleste, meldinger } from '@/data/meldinger';
import { markerAlleSett, type Tilbudsvarsel, useVarsler } from '@/data/varsler';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterKlokkeslett, idag, tilIsoDato } from '@/utils/dato';

/**
 * Fanen «Meldinger».
 *
 * Øverst ligger varsler om kunder som har godtatt eller avslått et tilbud
 * (epic 8: Avtale til håndverkeren). Når fanen åpnes, regnes varslene som sett.
 * Henvendelser og chat med kontoret kommer senere.
 */
export default function MeldingerSkjerm() {
  const varsler = useVarsler();

  useFocusEffect(
    useCallback(() => {
      markerAlleSett();
    }, []),
  );

  return (
    <Skjerm tittel="Meldinger">
      {varsler.length > 0 ? (
        <View style={styles.liste} accessibilityRole="list">
          {varsler.map((varsel) => (
            <VarselRad key={varsel.id} varsel={varsel} />
          ))}
        </View>
      ) : null}

      <Plassholder
        tittel={`Innboks: ${meldinger.length} meldinger, ${antallUleste()} uleste`}
        tekst="Nye henvendelser, chat med kontoret og påminnelser. Data ligger i src/data/meldinger.ts."
      />
    </Skjerm>
  );
}

function VarselRad({ varsel }: { varsel: Tilbudsvarsel }) {
  const theme = useTheme();
  const godtatt = varsel.type === 'godtatt';
  const tid = new Date(varsel.tidspunkt);
  const når = `${tilIsoDato(tid) === idag() ? 'I dag' : formaterDatoKort(tilIsoDato(tid))} kl. ${formaterKlokkeslett(tid)}`;
  const tittel = godtatt ? `${varsel.kundeNavn} godtok tilbudet` : `${varsel.kundeNavn} takket nei til tilbudet`;

  return (
    <Pressable
      onPress={() =>
        godtatt
          ? router.push({ pathname: '/avtale/[id]', params: { id: varsel.oppdragId } })
          : router.push({ pathname: '/tilbud/[id]', params: { id: varsel.oppdragId } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${tittel}. ${varsel.jobb}. ${når}. ${godtatt ? 'Se avtalen' : 'Se tilbudet'}`}
      style={({ pressed }) => [
        styles.rad,
        { backgroundColor: theme.backgroundRow, borderColor: theme.border },
        pressed && styles.trykket,
      ]}>
      <View
        style={[styles.ikon, { backgroundColor: godtatt ? theme.infoBackground : theme.backgroundElement }]}>
        <ThemedText style={[styles.ikonTegn, { color: godtatt ? theme.info : theme.textSecondary }]}>
          {godtatt ? '✓' : '✕'}
        </ThemedText>
      </View>
      <View style={styles.midten}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {tittel}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {varsel.jobb}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formaterKlokkeslett(tid)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  liste: {
    gap: Spacing.two,
  },
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
  },
  ikon: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ikonTegn: {
    fontSize: 18,
    fontWeight: 700,
  },
  midten: {
    flex: 1,
    gap: Spacing.half,
  },
  trykket: {
    opacity: 0.7,
  },
});
