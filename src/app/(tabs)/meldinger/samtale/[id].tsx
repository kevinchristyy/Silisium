import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, type ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';

import { KundeAvatar } from '@/components/avatar';
import { Knapp } from '@/components/knapp';
import { ThemedText } from '@/components/themed-text';
import { Underside } from '@/components/underside';
import { Radius, Spacing } from '@/constants/theme';
import {
  angreHenvendelse,
  bookBefaring,
  forslagTilBefaring,
  MAKS_LENGDE_EPOST,
  markerLest,
  sendTilKollega,
  svarPåSamtale,
  useInnboks,
} from '@/data/innboks';
import { BEFARING_KLOKKESLETT, KOLLEGA } from '@/data/meldinger';
import { hentKunde, hentOppdrag, type Kunde } from '@/data/oppdrag';
import type { Epost, Samtale } from '@/data/samtaler';
import { useOppdragsliste } from '@/hooks/use-oppdrag';
import { useSamtaler } from '@/hooks/use-samtaler';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterTidLang } from '@/utils/dato';
import { åpneOppdrag } from '@/utils/navigasjon';

/** Så lenge skjermen venter på lagrede data før den sier at samtalen ikke finnes */
const VENT_MS = 1500;

/**
 * En e-postsamtale med en kunde: e-postene i rekkefølge, og «Svar» nederst.
 *
 * Er samtalen en ny henvendelse, kan håndverkeren booke befaring på første dag med
 * ledig kapasitet eller sende den til en kollega. Begge kan angres.
 * Er samtalen et tilbud, viser den tilbudet på SMS og kundens svar fra nettsiden.
 *
 * Samtalen regnes som lest når den åpnes. E-postene lagres på telefonen og sendes
 * ikke ennå (src/data/innboks.ts).
 */
export default function SamtaleSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const samtale = useSamtaler().find((s) => s.id === id);
  const kunde = samtale ? hentKunde(samtale.kundeId) : undefined;
  const [tekst, setTekst] = useState('');
  const [ventet, setVentet] = useState(false);
  const rulling = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (id) void markerLest(id);
  }, [id]);

  // Tilbud og nye samtaler leses fra telefonen. Vent litt før vi sier at samtalen ikke finnes.
  useEffect(() => {
    const tidtaker = setTimeout(() => setVentet(true), VENT_MS);
    return () => clearTimeout(tidtaker);
  }, []);

  if (!samtale || !kunde) {
    return (
      <Underside tilbakeTil="Meldinger">
        {ventet ? (
          <>
            <ThemedText style={styles.tittel}>Fant ikke samtalen</ThemedText>
            <ThemedText themeColor="textSecondary">Den kan være slettet. Gå tilbake til Meldinger.</ThemedText>
          </>
        ) : null}
      </Underside>
    );
  }

  const oppdrag = samtale.oppdragId ? hentOppdrag(samtale.oppdragId) : undefined;
  const send = () => {
    if (!tekst.trim()) return;
    void svarPåSamtale(samtale.id, tekst).then(() =>
      setTimeout(() => rulling.current?.scrollToEnd({ animated: true }), 50),
    );
    setTekst('');
  };

  return (
    <Underside
      tilbakeTil={kunde.navn}
      onTilbake={() => router.navigate({ pathname: '/meldinger/kunde/[id]', params: { id: kunde.id } })}
      rullRef={rulling}>
      <ThemedText style={styles.tittel} accessibilityRole="header">
        {samtale.emne}
      </ThemedText>

      <Pressable
        onPress={() => router.navigate({ pathname: '/meldinger/kunde/[id]', params: { id: kunde.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Alle samtaler med ${kunde.navn}`}
        style={({ pressed }) => [styles.kunde, pressed && styles.trykket]}>
        <KundeAvatar kunde={kunde} størrelse={36} />
        <View style={styles.midten}>
          <ThemedText type="smallBold">{kunde.navn}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {kunde.epost}
          </ThemedText>
        </View>
        <ThemedText type="small" style={{ color: theme.accent }}>
          Alle samtaler
        </ThemedText>
      </Pressable>

      <View style={styles.tråd} accessibilityRole="list">
        {samtale.eposter.map((e) => (
          <EpostKort key={e.id} epost={e} kunde={kunde} />
        ))}
      </View>

      {samtale.henvendelse ? <Henvendelse samtale={samtale} kunde={kunde} /> : null}

      <View style={styles.seksjon}>
        <ThemedText type="smallBold" themeColor="textSecondary" nativeID="svar-etikett">
          Svar til {kunde.navn}
        </ThemedText>
        <TextInput
          value={tekst}
          onChangeText={setTekst}
          multiline
          maxLength={MAKS_LENGDE_EPOST}
          placeholder="Skriv e-posten …"
          placeholderTextColor={theme.placeholder}
          accessibilityLabel={`Svar til ${kunde.navn}`}
          accessibilityLabelledBy="svar-etikett"
          style={[styles.felt, { borderColor: theme.inputBorder, color: theme.text, backgroundColor: theme.background }]}
        />
        <Knapp tekst="Send svar" onPress={send} deaktivert={!tekst.trim()} />
        <ThemedText type="small" themeColor="textMuted">
          E-posten lagres på telefonen. I denne versjonen sendes den ikke til {kunde.epost}.
        </ThemedText>
      </View>

      {oppdrag ? (
        <Knapp
          tekst={`Åpne oppdraget: ${oppdrag.type.toLowerCase()} ${formaterDatoKort(oppdrag.dato).toLowerCase()} kl. ${oppdrag.tid}`}
          variant="sekundær"
          onPress={() => åpneOppdrag(oppdrag)}
        />
      ) : null}
    </Underside>
  );
}

function EpostKort({ epost, kunde }: { epost: Epost; kunde: Kunde }) {
  const theme = useTheme();
  const avsender = epost.fraKunde ? kunde.navn : 'Du';
  const tid = formaterTidLang(epost.tidspunkt);
  return (
    <View
      style={[
        styles.epost,
        epost.fraKunde
          ? { backgroundColor: theme.backgroundRow, borderColor: theme.border }
          : { backgroundColor: theme.infoBackground, borderColor: theme.infoBackground },
      ]}
      accessible
      accessibilityLabel={`${avsender}, ${epost.kanal}, ${tid}: ${epost.tekst}`}>
      <View style={styles.epostHode}>
        <ThemedText type="smallBold">{avsender}</ThemedText>
        {epost.kanal !== 'E-post' ? (
          <View style={[styles.kanal, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={[styles.kanalTekst, { color: theme.textSecondary }]}>{epost.kanal}</ThemedText>
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.epostTid}>
          {tid}
        </ThemedText>
      </View>
      <ThemedText type="default">{epost.tekst}</ThemedText>
    </View>
  );
}

function Henvendelse({ samtale, kunde }: { samtale: Samtale; kunde: Kunde }) {
  const theme = useTheme();
  const innboks = useInnboks();
  const { oppdrag } = useOppdragsliste();
  const svar = innboks.henvendelser[samtale.id];
  const forslag = forslagTilBefaring(oppdrag);

  if (!svar) {
    return (
      <View style={styles.seksjon}>
        <Knapp
          tekst={`Book befaring ${formaterDatoKort(forslag).toLowerCase()} kl. ${BEFARING_KLOKKESLETT}`}
          onPress={() => void bookBefaring(samtale.id, forslag)}
        />
        <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
          Første dag med ledig kapasitet i Kalender.
        </ThemedText>
        <Knapp
          tekst={`Send til kollega (${KOLLEGA})`}
          variant="sekundær"
          onPress={() => void sendTilKollega(samtale.id, KOLLEGA)}
        />
      </View>
    );
  }

  return (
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
          ? `Befaringen ligger i Kalender som «${kunde.navn}». Send gjerne en bekreftelse til kunden under.`
          : `${svar.til} tar kontakt med kunden.`}
      </ThemedText>
      <Pressable
        onPress={() => void angreHenvendelse(samtale.id)}
        accessibilityRole="button"
        accessibilityLabel={svar.type === 'booket' ? 'Angre bookingen' : 'Angre videresendingen'}
        hitSlop={8}
        style={styles.angre}>
        <ThemedText type="smallBold" style={{ color: theme.accent }}>
          Angre
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  kunde: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  midten: {
    flex: 1,
  },
  tråd: {
    gap: Spacing.two,
  },
  epost: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  epostHode: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  epostTid: {
    marginLeft: 'auto',
  },
  kanal: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  kanalTekst: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: 700,
  },
  seksjon: {
    gap: Spacing.two,
  },
  felt: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three - Spacing.half,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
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
  midtstilt: {
    textAlign: 'center',
  },
  trykket: {
    opacity: 0.7,
  },
});
