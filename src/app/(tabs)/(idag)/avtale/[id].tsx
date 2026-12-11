import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OppdragKart } from '@/components/oppdrag-kart';
import { TilbakeKnapp } from '@/components/tilbake-knapp';
import { ThemedText } from '@/components/themed-text';
import { TypeEtikett } from '@/components/type-etikett';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { type Avtale, avtaleSomOppdrag, hentAvtale } from '@/data/avtaler';
import { hentOppdrag } from '@/data/oppdrag';
import { markerSett, useVarsler } from '@/data/varsler';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterKlokkeslett, idag, tilIsoDato } from '@/utils/dato';
import { googleMapsVeibeskrivelse } from '@/utils/kart';
import { formaterKroner } from '@/utils/kroner';

/**
 * Avtalen (epic 8: Avtale til håndverkeren).
 *
 * Vises når kunden har godtatt tilbudet, slik som skjermen «5 · Avtale bekreftet»
 * i prototypen: at kunden har godtatt, hva som skal gjøres, adresse og avtalt
 * tidspunkt, pris, kart og veibeskrivelse.
 *
 * Åpnes fra varselet øverst, fra Meldinger, fra Kalender, fra tilbudet og fra befaringen.
 * `id` er oppdraget (befaringen) tilbudet ble laget på.
 */
export default function AvtaleSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const varsler = useVarsler();
  const [avtale, setAvtale] = useState<Avtale | undefined>(undefined);
  const [lastet, setLastet] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      let avbrutt = false;
      hentAvtale(id)
        .then((funnet) => {
          if (avbrutt) return;
          setAvtale(funnet);
          setLastet(true);
        })
        .catch(() => setLastet(true));
      return () => {
        avbrutt = true;
      };
    }, [id]),
  );

  // Håndverkeren ser avtalen nå, så varselet om den trengs ikke lenger.
  const usettVarsel = varsler.find((v) => v.oppdragId === id && v.type === 'godtatt' && !v.sett)?.id;
  useEffect(() => {
    if (usettVarsel) markerSett(usettVarsel);
  }, [usettVarsel]);

  const tilbake = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (!lastet) {
    return <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]} />;
  }

  if (!avtale || !id) {
    const finnes = id ? !!hentOppdrag(id) : false;
    return (
      <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.innhold}>
          <TilbakeKnapp til="Tilbake" accessibilityLabel="Tilbake" onPress={tilbake} />
          <ThemedText style={styles.tittel}>Ingen avtale ennå</ThemedText>
          <ThemedText themeColor="textSecondary">
            Avtalen kommer her når kunden har godtatt tilbudet med koden fra SMS-en.
          </ThemedText>
          {finnes ? (
            <Pressable
              onPress={() => router.replace({ pathname: '/tilbud/[id]', params: { id } })}
              accessibilityRole="button"
              style={styles.lenkeKnapp}>
              <ThemedText style={{ color: theme.accent }}>Se tilbudet</ThemedText>
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  const { kunde } = avtale;
  const jobb = avtaleSomOppdrag(avtale);
  const godtatt = new Date(avtale.godtatt);
  const godtattDag = tilIsoDato(godtatt) === idag() ? 'i dag' : formaterDatoKort(tilIsoDato(godtatt));
  const tidspunkt = `${formaterDatoKort(jobb.dato)} · kl. ${jobb.tid}`;

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.innhold}>
        <TilbakeKnapp til="Tilbake" accessibilityLabel="Tilbake" onPress={tilbake} />

        <View
          style={[styles.godtattBoks, { backgroundColor: theme.infoBackground, borderColor: theme.accent }]}
          accessible
          accessibilityRole="header">
          <ThemedText style={[styles.godtattTittel, { color: theme.info }]}>✓ {kunde.navn} godtok avtalen</ThemedText>
          <ThemedText type="small" style={{ color: theme.info }}>
            Bekreftet med SMS-kode {godtattDag} kl. {formaterKlokkeslett(godtatt)}
          </ThemedText>
        </View>

        <ThemedText type="small" themeColor="textSecondary">
          Neste oppdrag hos {kunde.navn}
        </ThemedText>

        <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
          <View style={styles.kortTopp}>
            <ThemedText style={styles.jobb}>{avtale.jobb}</ThemedText>
            <TypeEtikett type="Arbeid" />
          </View>
          {avtale.beskrivelse ? (
            <ThemedText type="small" themeColor="textSecondary">
              {avtale.beskrivelse}
            </ThemedText>
          ) : null}
          <ThemedText style={styles.linje} accessibilityLabel={`Avtalt oppstart ${tidspunkt}`}>
            {tidspunkt}
          </ThemedText>
          <ThemedText style={styles.linje}>
            {kunde.adresse}, {kunde.postnummer} {kunde.poststed}
          </ThemedText>
          {avtale.telefon ? (
            <Pressable
              onPress={() => Linking.openURL(`tel:${avtale.telefon.replace(/\s/g, '')}`)}
              accessibilityRole="link"
              accessibilityLabel={`Ring ${kunde.navn} på ${avtale.telefon}`}>
              <ThemedText style={[styles.linje, { color: theme.accent }]}>Tlf. {avtale.telefon}</ThemedText>
            </Pressable>
          ) : null}
          <ThemedText style={styles.pris}>{formaterKroner(avtale.pris)} (tilbud)</ThemedText>
        </View>

        <OppdragKart oppdrag={[jobb]} />

        <Pressable
          onPress={() => Linking.openURL(googleMapsVeibeskrivelse(kunde.adresse, kunde.postnummer, kunde.poststed))}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.sekundærKnapp,
            { borderColor: theme.placeholder, backgroundColor: theme.background },
            pressed && styles.trykket,
          ]}>
          <ThemedText style={styles.sekundærKnappTekst}>Åpne i Google Maps</ThemedText>
        </Pressable>

        <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
          Avtalen ligger i Kalender · Kunden fikk bekreftelse på nettsiden
        </ThemedText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  innhold: {
    paddingHorizontal: Spacing.four - Spacing.one,
    paddingTop: Spacing.two,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  godtattBoks: {
    borderWidth: 1.5,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  godtattTittel: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: 700,
  },
  kort: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  kortTopp: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  jobb: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 700,
  },
  linje: {
    fontSize: 15,
    lineHeight: 24,
  },
  pris: {
    marginTop: Spacing.two,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  sekundærKnapp: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sekundærKnappTekst: {
    fontSize: 16,
  },
  lenkeKnapp: {
    alignSelf: 'flex-start',
  },
  midtstilt: {
    textAlign: 'center',
  },
  trykket: {
    opacity: 0.7,
  },
});
