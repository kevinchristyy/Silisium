import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MeldingAvatar } from '@/components/melding-avatar';
import { TilbakeKnapp } from '@/components/tilbake-knapp';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  angreHenvendelse,
  bookBefaring,
  forslagTilBefaring,
  MAKS_LENGDE,
  markerLest,
  sendChatmelding,
  sendTilKollega,
  useInnboks,
} from '@/data/innboks';
import { BEFARING_KLOKKESLETT, hentMelding, KOLLEGA, type Melding } from '@/data/meldinger';
import { hentKunde, hentOppdrag } from '@/data/oppdrag';
import { useOppdragsliste } from '@/hooks/use-oppdrag';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterKlokkeslett } from '@/utils/dato';
import { åpneOppdrag } from '@/utils/navigasjon';

/**
 * En melding fra innboksen i fanen Meldinger, slik som i prototypen:
 *
 * - **Ny henvendelse:** «Book befaring» på første dag med ledig kapasitet, eller
 *   «Send til kollega». Begge gir en kvittering og kan angres. En booket befaring
 *   vises i Kalender og på «I dag» den dagen.
 * - **Chat med kontoret og med kunden:** hurtigsvar med ett trykk, eller skriv selv.
 * - **Påminnelse:** teksten og knappen «Åpne oppdraget».
 *
 * Meldingen regnes som lest når den åpnes. Alt lagres på telefonen (src/data/innboks.ts).
 */
export default function MeldingSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const melding = id ? hentMelding(id) : undefined;
  const rulling = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (melding) void markerLest(melding.id);
  }, [melding]);

  const tilbake = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/meldinger');
  };

  const oppdrag = melding?.oppdragId ? hentOppdrag(melding.oppdragId) : undefined;
  const erChat = melding?.type === 'kontoret' || melding?.type === 'kunde';

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        ref={rulling}
        contentContainerStyle={styles.innhold}
        keyboardShouldPersistTaps="handled">
        <TilbakeKnapp til="Meldinger" accessibilityLabel="Tilbake til Meldinger" onPress={tilbake} />

        {!melding ? (
          <View style={styles.seksjon}>
            <ThemedText style={styles.tittel}>Fant ikke meldingen</ThemedText>
            <ThemedText themeColor="textSecondary">Den kan være slettet. Gå tilbake til innboksen.</ThemedText>
          </View>
        ) : (
          <>
            <View style={styles.hode}>
              <MeldingAvatar melding={melding} størrelse={52} />
              <View style={styles.midten}>
                <ThemedText style={styles.tittel} accessibilityRole="header">
                  {melding.tittel}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {TYPETEKST[melding.type]} · {melding.tid}
                </ThemedText>
              </View>
            </View>

            {melding.type === 'henvendelse' ? <Henvendelse melding={melding} /> : null}
            {erChat ? (
              <Chat
                melding={melding}
                onSendt={() => setTimeout(() => rulling.current?.scrollToEnd({ animated: true }), 50)}
              />
            ) : null}
            {melding.type === 'påminnelse' ? (
              <View style={[styles.kort, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="default">{melding.tekst}</ThemedText>
              </View>
            ) : null}

            {oppdrag ? (
              <Knapp
                tekst={`Åpne oppdraget: ${hentKunde(oppdrag.kundeId)?.navn ?? 'kunden'} kl. ${oppdrag.tid}`}
                variant={melding.type === 'påminnelse' ? 'hoved' : 'sekundær'}
                onPress={() => åpneOppdrag(oppdrag)}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const TYPETEKST: Record<Melding['type'], string> = {
  henvendelse: 'Ny henvendelse',
  kontoret: 'Chat med kontoret',
  påminnelse: 'Påminnelse',
  kunde: 'Melding fra kunde',
};

function Henvendelse({ melding }: { melding: Melding }) {
  const theme = useTheme();
  const innboks = useInnboks();
  const { oppdrag } = useOppdragsliste();
  const svar = innboks.henvendelser[melding.id];
  const kunde = melding.kundeId ? hentKunde(melding.kundeId) : undefined;
  const forslag = forslagTilBefaring(oppdrag);

  return (
    <View style={styles.seksjon}>
      <View style={[styles.kort, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="default">{melding.tekst}</ThemedText>
        {kunde ? (
          <ThemedText type="small" themeColor="textSecondary">
            {kunde.navn} · {kunde.adresse}, {kunde.postnummer} {kunde.poststed}
          </ThemedText>
        ) : null}
      </View>

      {!svar ? (
        <>
          <Knapp
            tekst={`Book befaring ${formaterDatoKort(forslag).toLowerCase()} kl. ${BEFARING_KLOKKESLETT}`}
            variant="hoved"
            onPress={() => void bookBefaring(melding.id, forslag)}
          />
          <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
            Første dag med ledig kapasitet i Kalender.
          </ThemedText>
          <Knapp
            tekst={`Send til kollega (${KOLLEGA})`}
            variant="sekundær"
            onPress={() => void sendTilKollega(melding.id, KOLLEGA)}
          />
        </>
      ) : (
        <View
          style={[styles.kvittering, { backgroundColor: theme.successBackground }]}
          accessibilityLiveRegion="polite"
          aria-live="polite">
          <ThemedText type="smallBold" style={{ color: theme.success }}>
            {svar.type === 'booket'
              ? `✓ Befaring booket ${formaterDatoKort(svar.dato).toLowerCase()} kl. ${svar.tid}`
              : `✓ Sendt til ${svar.til}`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {svar.type === 'booket'
              ? `Befaringen ligger i Kalender${kunde ? ` som «${kunde.navn}»` : ''}.`
              : `${svar.til} tar kontakt med kunden.`}
          </ThemedText>
          <Pressable
            onPress={() => void angreHenvendelse(melding.id)}
            accessibilityRole="button"
            accessibilityLabel={svar.type === 'booket' ? 'Angre bookingen' : 'Angre videresendingen'}
            hitSlop={8}
            style={styles.angre}>
            <ThemedText type="smallBold" style={{ color: theme.accent }}>
              Angre
            </ThemedText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function Chat({ melding, onSendt }: { melding: Melding; onSendt: () => void }) {
  const theme = useTheme();
  const innboks = useInnboks();
  const [tekst, setTekst] = useState('');
  const svar = innboks.chat[melding.id] ?? [];
  const avsender = melding.type === 'kontoret' ? melding.tittel.replace('Kontoret · ', '') : melding.tittel;

  const send = (innhold: string) => {
    if (!innhold.trim()) return;
    void sendChatmelding(melding.id, innhold).then(onSendt);
    setTekst('');
  };

  return (
    <View style={styles.seksjon}>
      <View style={styles.tråd} accessibilityRole="list">
        <Boble tekst={melding.tekst} tid={melding.tid} fraMeg={false} avsender={avsender} />
        {svar.map((s) => (
          <Boble key={s.id} tekst={s.tekst} tid={formaterKlokkeslett(new Date(s.tidspunkt))} fraMeg avsender="Du" />
        ))}
      </View>

      {melding.hurtigsvar ? (
        <View style={styles.hurtigsvar}>
          {melding.hurtigsvar.map((h) => (
            <Pressable
              key={h}
              onPress={() => send(h)}
              accessibilityRole="button"
              accessibilityLabel={`Send «${h}»`}
              style={({ pressed }) => [
                styles.hurtigknapp,
                { borderColor: theme.primary, backgroundColor: theme.background },
                pressed && styles.trykket,
              ]}>
              <ThemedText type="smallBold" style={{ color: theme.primary }}>
                {h}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.skriverad}>
        <TextInput
          value={tekst}
          onChangeText={setTekst}
          onSubmitEditing={() => send(tekst)}
          returnKeyType="send"
          submitBehavior="submit"
          maxLength={MAKS_LENGDE}
          placeholder={`Skriv til ${avsender} …`}
          placeholderTextColor={theme.placeholder}
          accessibilityLabel={`Skriv til ${avsender}`}
          style={[styles.felt, { borderColor: theme.inputBorder, color: theme.text, backgroundColor: theme.background }]}
        />
        <Pressable
          onPress={() => send(tekst)}
          disabled={!tekst.trim()}
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !tekst.trim() }}
          style={({ pressed }) => [
            styles.sendKnapp,
            { backgroundColor: theme.primary },
            !tekst.trim() && styles.deaktivert,
            pressed && styles.trykket,
          ]}>
          <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
            Send
          </ThemedText>
        </Pressable>
      </View>
      <ThemedText type="small" themeColor="textMuted">
        Svarene lagres på telefonen. I denne versjonen sendes de ikke videre.
      </ThemedText>
    </View>
  );
}

function Boble({ tekst, tid, fraMeg, avsender }: { tekst: string; tid: string; fraMeg: boolean; avsender: string }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.bobleRad, fraMeg && styles.bobleRadMeg]}
      accessible
      accessibilityLabel={`${avsender}: ${tekst}. ${tid}`}>
      <View
        style={[
          styles.boble,
          fraMeg
            ? { backgroundColor: theme.primary, borderBottomRightRadius: Radius.small / 2 }
            : { backgroundColor: theme.backgroundElement, borderBottomLeftRadius: Radius.small / 2 },
        ]}>
        <ThemedText type="default" style={fraMeg ? { color: theme.onPrimary } : undefined}>
          {tekst}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textMuted">
        {fraMeg ? `Sendt ${tid}` : tid}
      </ThemedText>
    </View>
  );
}

function Knapp({ tekst, variant, onPress }: { tekst: string; variant: 'hoved' | 'sekundær'; onPress: () => void }) {
  const theme = useTheme();
  const hoved = variant === 'hoved';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.knapp,
        hoved
          ? { backgroundColor: theme.action, borderColor: theme.actionBorder }
          : { backgroundColor: theme.background, borderColor: theme.placeholder },
        pressed && styles.trykket,
      ]}>
      <ThemedText style={[styles.knappTekst, { color: hoved ? theme.onPrimary : theme.text }]}>{tekst}</ThemedText>
    </Pressable>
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
  seksjon: {
    gap: Spacing.three,
  },
  hode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  midten: {
    flex: 1,
  },
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  kort: {
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  kvittering: {
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  angre: {
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
  },
  tråd: {
    gap: Spacing.three,
  },
  bobleRad: {
    alignItems: 'flex-start',
    gap: Spacing.half,
  },
  bobleRadMeg: {
    alignItems: 'flex-end',
  },
  boble: {
    maxWidth: '85%',
    borderRadius: Radius.card,
    paddingVertical: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.three,
  },
  hurtigsvar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  hurtigknapp: {
    borderWidth: 1.5,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  skriverad: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  felt: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  sendKnapp: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knapp: {
    minHeight: 56,
    borderWidth: 1,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  knappTekst: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 700,
    textAlign: 'center',
  },
  midtstilt: {
    textAlign: 'center',
    marginTop: -Spacing.two,
  },
  deaktivert: {
    opacity: 0.5,
  },
  trykket: {
    opacity: 0.7,
  },
});
