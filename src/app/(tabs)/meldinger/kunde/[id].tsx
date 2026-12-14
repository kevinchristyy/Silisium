import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { KundeAvatar } from '@/components/avatar';
import { Knapp } from '@/components/knapp';
import { OppdragRad } from '@/components/oppdrag-rad';
import { ThemedText } from '@/components/themed-text';
import { Underside } from '@/components/underside';
import { Radius, Spacing } from '@/constants/theme';
import { erUlestSamtale, useInnboks } from '@/data/innboks';
import { hentKunde } from '@/data/oppdrag';
import { type Samtale, sisteEpost } from '@/data/samtaler';
import { useOppdragsliste } from '@/hooks/use-oppdrag';
import { useSamtaler } from '@/hooks/use-samtaler';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterTidKort } from '@/utils/dato';
import { åpneOppdrag } from '@/utils/navigasjon';

/** Så mange oppdrag vises på kundesiden. */
const MAKS_OPPDRAG = 5;

/**
 * Kundesiden i Meldinger: kontaktinfo, «Ny samtale», alle e-postsamtalene med
 * kunden og kundens oppdrag. Da ligger all kontakt med kunden på ett sted.
 * Åpnes fra Meldinger og fra befaringen. `id` er kunden.
 */
export default function KundeSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const kunde = id ? hentKunde(id) : undefined;
  const innboks = useInnboks();
  const samtaler = useSamtaler().filter((s) => s.kundeId === id);
  const { oppdrag } = useOppdragsliste();

  if (!kunde) {
    return (
      <Underside tilbakeTil="Meldinger">
        <ThemedText style={styles.tittel}>Fant ikke kunden</ThemedText>
      </Underside>
    );
  }

  const kundensOppdrag = oppdrag
    .filter((o) => o.kundeId === kunde.id)
    .sort((a, b) => a.dato.localeCompare(b.dato) || a.tid.localeCompare(b.tid))
    .slice(-MAKS_OPPDRAG);

  return (
    <Underside tilbakeTil="Meldinger">
      <View style={styles.hode}>
        <KundeAvatar kunde={kunde} størrelse={56} />
        <View style={styles.midten}>
          <ThemedText style={styles.tittel} accessibilityRole="header">
            {kunde.navn}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Kunde
          </ThemedText>
        </View>
      </View>

      <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
        <Info etikett="E-post" verdi={kunde.epost} />
        <Info etikett="Adresse" verdi={`${kunde.adresse}, ${kunde.postnummer} ${kunde.poststed}`} />
        <Info etikett="Mobil" verdi={kunde.telefon || 'Legges inn på befaringen'} />
      </View>

      <Knapp
        tekst="Ny samtale"
        onPress={() => router.push({ pathname: '/meldinger/ny/[id]', params: { id: kunde.id } })}
        accessibilityLabel={`Ny samtale med ${kunde.navn}`}
      />

      <View style={styles.seksjon}>
        <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
          Samtaler ({samtaler.length})
        </ThemedText>
        {samtaler.length > 0 ? (
          <View style={styles.liste} accessibilityRole="list">
            {samtaler.map((s) => (
              <SamtaleRad key={s.id} samtale={s} ulest={erUlestSamtale(s, innboks)} />
            ))}
          </View>
        ) : (
          <View style={[styles.tom, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
            <ThemedText type="small" themeColor="textSecondary">
              Ingen samtaler ennå. Trykk «Ny samtale» for å skrive til {kunde.navn}.
            </ThemedText>
          </View>
        )}
      </View>

      {kundensOppdrag.length > 0 ? (
        <View style={styles.seksjon}>
          <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
            Oppdrag
          </ThemedText>
          <View style={styles.liste} accessibilityRole="list">
            {kundensOppdrag.map((o) => (
              <OppdragRad
                key={o.id}
                oppdrag={{ ...o, merknad: [formaterDatoKort(o.dato), o.merknad].filter(Boolean).join(', ') }}
                kunde={kunde}
                onPress={() => åpneOppdrag(o)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Underside>
  );
}

function Info({ etikett, verdi }: { etikett: string; verdi: string }) {
  return (
    <View style={styles.info}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.etikett}>
        {etikett}
      </ThemedText>
      <ThemedText type="small" style={styles.verdi} selectable>
        {verdi}
      </ThemedText>
    </View>
  );
}

function SamtaleRad({ samtale, ulest }: { samtale: Samtale; ulest: boolean }) {
  const theme = useTheme();
  const siste = sisteEpost(samtale);
  const forhåndsvisning = siste
    ? `${siste.fraKunde ? '' : 'Du: '}${siste.tekst.split('\n').find((l) => l.trim()) ?? ''}`
    : '';
  const tid = siste ? formaterTidKort(siste.tidspunkt) : '';
  const antall = samtale.eposter.length;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/meldinger/samtale/[id]', params: { id: samtale.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${ulest ? 'Ulest. ' : ''}${samtale.emne}, ${antall} ${antall === 1 ? 'melding' : 'meldinger'}. ${forhåndsvisning}. ${tid}`}
      style={({ pressed }) => [
        styles.rad,
        { backgroundColor: theme.backgroundRow, borderColor: theme.border },
        pressed && styles.trykket,
      ]}>
      <View style={styles.midten}>
        <ThemedText type={ulest ? 'smallBold' : 'small'} numberOfLines={1}>
          {samtale.emne}
        </ThemedText>
        <ThemedText type="small" themeColor={ulest ? 'text' : 'textSecondary'} numberOfLines={1}>
          {forhåndsvisning}
        </ThemedText>
      </View>
      <View style={styles.høyre}>
        <ThemedText type="small" themeColor="textSecondary">
          {tid}
        </ThemedText>
        <View style={styles.høyreRad}>
          {antall > 1 ? (
            <ThemedText type="small" themeColor="textMuted">
              {antall}
            </ThemedText>
          ) : null}
          {ulest ? <View style={[styles.ulestPrikk, { backgroundColor: theme.badge }]} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  midten: {
    flex: 1,
    gap: Spacing.half,
  },
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  kort: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  info: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  etikett: {
    width: 72,
  },
  verdi: {
    flex: 1,
  },
  seksjon: {
    gap: Spacing.two,
  },
  liste: {
    gap: Spacing.two,
  },
  tom: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
  },
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
  },
  høyre: {
    alignItems: 'flex-end',
    gap: Spacing.one,
  },
  høyreRad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  ulestPrikk: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  trykket: {
    opacity: 0.7,
  },
});
