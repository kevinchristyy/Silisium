import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MeldingAvatar } from '@/components/melding-avatar';
import { Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { antallUleste, erUlest, type Innboks, useInnboks } from '@/data/innboks';
import { type Melding, meldinger } from '@/data/meldinger';
import { markerAlleSett, type Tilbudsvarsel, useVarsler } from '@/data/varsler';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterKlokkeslett, idag, tilIsoDato } from '@/utils/dato';

/**
 * Fanen «Meldinger».
 *
 * Øverst ligger varsler om kunder som har godtatt eller avslått et tilbud
 * (epic 8: Avtale til håndverkeren). Når fanen åpnes, regnes varslene som sett.
 *
 * Under er innboksen fra prototypen: en ny henvendelse, chat med kontoret, en
 * påminnelse og en melding fra en kunde. Uleste meldinger har en rød prikk og
 * telles i merket på fanen. Trykk på en melding åpner den (meldinger/[id].tsx).
 */
export default function MeldingerSkjerm() {
  const varsler = useVarsler();
  const innboks = useInnboks();
  const uleste = antallUleste(innboks);

  useFocusEffect(
    useCallback(() => {
      markerAlleSett();
    }, []),
  );

  return (
    <Skjerm
      tittel="Meldinger"
      ingress={uleste === 0 ? 'Ingen uleste meldinger' : uleste === 1 ? '1 ulest melding' : `${uleste} uleste meldinger`}>
      {varsler.length > 0 ? (
        <View style={styles.liste} accessibilityRole="list">
          {varsler.map((varsel) => (
            <VarselRad key={varsel.id} varsel={varsel} />
          ))}
        </View>
      ) : null}

      <View style={styles.liste} accessibilityRole="list">
        {meldinger.map((melding) => (
          <MeldingRad key={melding.id} melding={melding} innboks={innboks} />
        ))}
      </View>
    </Skjerm>
  );
}

/** Teksten og tiden i innboksen: siste svar fra håndverkeren, eller hva som er gjort med henvendelsen. */
function forhåndsvisning(melding: Melding, innboks: Innboks): { tekst: string; tid: string } {
  const henvendelse = innboks.henvendelser[melding.id];
  if (henvendelse?.type === 'booket') {
    return {
      tekst: `✓ Befaring booket ${formaterDatoKort(henvendelse.dato).toLowerCase()} kl. ${henvendelse.tid}`,
      tid: formaterTid(henvendelse.tidspunkt),
    };
  }
  if (henvendelse?.type === 'videresendt') {
    return { tekst: `✓ Sendt til ${henvendelse.til}`, tid: formaterTid(henvendelse.tidspunkt) };
  }
  const svar = innboks.chat[melding.id];
  const siste = svar?.[svar.length - 1];
  if (siste) return { tekst: `Du: ${siste.tekst}`, tid: formaterTid(siste.tidspunkt) };
  return { tekst: melding.tekst, tid: melding.tid };
}

/** «10:45» i dag, ellers «Tir 8. des» */
function formaterTid(iso: string): string {
  const tid = new Date(iso);
  return tilIsoDato(tid) === idag() ? formaterKlokkeslett(tid) : formaterDatoKort(tilIsoDato(tid));
}

function MeldingRad({ melding, innboks }: { melding: Melding; innboks: Innboks }) {
  const theme = useTheme();
  const ulest = erUlest(melding, innboks);
  const { tekst, tid } = forhåndsvisning(melding, innboks);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/meldinger/[id]', params: { id: melding.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${ulest ? 'Ulest. ' : ''}${melding.tittel}. ${tekst}. ${tid}`}
      style={({ pressed }) => [
        styles.rad,
        { backgroundColor: theme.backgroundRow, borderColor: theme.border },
        pressed && styles.trykket,
      ]}>
      <MeldingAvatar melding={melding} />
      <View style={styles.midten}>
        <ThemedText type={ulest ? 'smallBold' : 'small'} numberOfLines={1}>
          {melding.tittel}
        </ThemedText>
        <ThemedText type="small" themeColor={ulest ? 'text' : 'textSecondary'} numberOfLines={1}>
          {tekst}
        </ThemedText>
      </View>
      <View style={styles.høyre}>
        <ThemedText type="small" themeColor="textSecondary">
          {tid}
        </ThemedText>
        {ulest ? <View style={[styles.ulestPrikk, { backgroundColor: theme.badge }]} /> : null}
      </View>
    </Pressable>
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
  høyre: {
    alignItems: 'flex-end',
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
