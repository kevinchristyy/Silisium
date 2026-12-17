import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, KundeAvatar } from '@/components/avatar';
import { Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { antallUleste, erUlestChat, erUlestSamtale, type Innboks, useInnboks } from '@/data/innboks';
import { type Kontorchat, kontoret, type Påminnelse, påminnelser } from '@/data/meldinger';
import { hentKunde, hentOppdrag, type Kunde } from '@/data/oppdrag';
import { type Samtale, sisteEpost } from '@/data/samtaler';
import { markerAlleSett, type Tilbudsvarsel, useVarsler } from '@/data/varsler';
import { useSamtaler } from '@/hooks/use-samtaler';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterKlokkeslett, formaterTidKort, idag, tilIsoDato } from '@/utils/dato';
import { åpneOppdrag } from '@/utils/navigasjon';

/**
 * Fanen «Meldinger», i tre deler:
 *
 * - **Varsler:** kunder som har godtatt eller avslått et tilbud (epic 8), og påminnelser.
 *   Når fanen åpnes, regnes varslene som sett.
 * - **Kontoret:** chat med de som sitter på kontoret (meldinger/chat/[id].tsx).
 * - **Kunder:** én rad per kunde med e-post. Trykk åpner kundesiden med alle
 *   samtalene (meldinger/kunde/[id].tsx).
 *
 * Uleste chatter og samtaler har en rød prikk og telles i merket på fanen.
 */
export default function MeldingerSkjerm() {
  const varsler = useVarsler();
  const innboks = useInnboks();
  const samtaler = useSamtaler();
  const uleste = antallUleste(innboks);

  useFocusEffect(
    useCallback(() => {
      markerAlleSett();
    }, []),
  );

  // Én rad per kunde, i samme rekkefølge som samtalene (nyeste først).
  const perKunde = new Map<string, Samtale[]>();
  for (const s of samtaler) perKunde.set(s.kundeId, [...(perKunde.get(s.kundeId) ?? []), s]);

  return (
    <Skjerm
      tittel="Meldinger"
      ingress={uleste === 0 ? 'Ingen uleste meldinger' : uleste === 1 ? '1 ulest melding' : `${uleste} uleste meldinger`}>
      {varsler.length > 0 || påminnelser.length > 0 ? (
        <Seksjon tittel="Varsler">
          {varsler.map((varsel) => (
            <VarselRad key={varsel.id} varsel={varsel} />
          ))}
          {påminnelser.map((p) => (
            <PåminnelseRad key={p.id} påminnelse={p} />
          ))}
        </Seksjon>
      ) : null}

      <Seksjon tittel="Kontoret · chat">
        {kontoret.map((chat) => (
          <ChatRad key={chat.id} chat={chat} innboks={innboks} />
        ))}
      </Seksjon>

      <Seksjon tittel="Kunder · e-post">
        {[...perKunde.entries()].map(([kundeId, liste]) => {
          const kunde = hentKunde(kundeId);
          return kunde ? <KundeRad key={kundeId} kunde={kunde} samtaler={liste} innboks={innboks} /> : null;
        })}
      </Seksjon>
    </Skjerm>
  );
}

function Seksjon({ tittel, children }: { tittel: string; children: ReactNode }) {
  return (
    <View style={styles.seksjon}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        {tittel}
      </ThemedText>
      <View style={styles.liste} accessibilityRole="list">
        {children}
      </View>
    </View>
  );
}

type RadProps = {
  avatar: ReactNode;
  tittel: string;
  /** Linje under tittelen, for eksempel emnet i siste e-post */
  linje1: string;
  /** Valgfri linje nummer to, for eksempel første linje av siste e-post */
  linje2?: string;
  tid: string;
  ulest?: boolean;
  skjermleser: string;
  onPress: () => void;
};

function Rad({ avatar, tittel, linje1, linje2, tid, ulest = false, skjermleser, onPress }: RadProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${ulest ? 'Ulest. ' : ''}${skjermleser}`}
      style={({ pressed }) => [
        styles.rad,
        { backgroundColor: theme.backgroundRow, borderColor: theme.border },
        pressed && styles.trykket,
      ]}>
      {avatar}
      <View style={styles.midten}>
        <ThemedText type={ulest ? 'smallBold' : 'small'} numberOfLines={1}>
          {tittel}
        </ThemedText>
        <ThemedText type="small" themeColor={ulest ? 'text' : 'textSecondary'} numberOfLines={1}>
          {linje1}
        </ThemedText>
        {linje2 ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {linje2}
          </ThemedText>
        ) : null}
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

/** Første linje av en tekst, uten hilsen og tomme linjer */
function førsteLinje(tekst: string): string {
  return tekst.split('\n').find((l) => l.trim()) ?? '';
}

function ChatRad({ chat, innboks }: { chat: Kontorchat; innboks: Innboks }) {
  const svar = innboks.chat[chat.id];
  const siste = svar?.[svar.length - 1];
  const tekst = siste ? `Du: ${siste.tekst}` : chat.tekst;
  const tid = siste ? formaterTidKort(siste.tidspunkt) : chat.tid;
  const tittel = `${chat.navn} · ${chat.rolle}`;
  return (
    <Rad
      avatar={<Avatar initialer={chat.initialer} farge={chat.farge} />}
      tittel={tittel}
      linje1={tekst}
      tid={tid}
      ulest={erUlestChat(chat, innboks)}
      skjermleser={`Chat med ${tittel}. ${tekst}. ${tid}`}
      onPress={() => router.push({ pathname: '/meldinger/chat/[id]', params: { id: chat.id } })}
    />
  );
}

function KundeRad({ kunde, samtaler, innboks }: { kunde: Kunde; samtaler: Samtale[]; innboks: Innboks }) {
  const nyeste = samtaler[0];
  const siste = sisteEpost(nyeste);
  const tekst = siste ? `${siste.fraKunde ? '' : 'Du: '}${førsteLinje(siste.tekst)}` : '';
  const tid = siste ? formaterTidKort(siste.tidspunkt) : '';
  const ulest = samtaler.some((s) => erUlestSamtale(s, innboks));
  const antall = samtaler.length === 1 ? '1 samtale' : `${samtaler.length} samtaler`;
  return (
    <Rad
      avatar={<KundeAvatar kunde={kunde} />}
      tittel={kunde.navn}
      linje1={nyeste.emne}
      linje2={tekst}
      tid={tid}
      ulest={ulest}
      skjermleser={`${kunde.navn}, ${antall}. Siste: ${nyeste.emne}. ${tekst}. ${tid}`}
      onPress={() => router.push({ pathname: '/meldinger/kunde/[id]', params: { id: kunde.id } })}
    />
  );
}

function PåminnelseRad({ påminnelse }: { påminnelse: Påminnelse }) {
  const oppdrag = hentOppdrag(påminnelse.oppdragId);
  return (
    <Rad
      avatar={<Avatar initialer="!" farge="#8A5A00" />}
      tittel="Påminnelse"
      linje1={påminnelse.tekst}
      tid={påminnelse.tid}
      skjermleser={`Påminnelse. ${påminnelse.tekst}. Åpne oppdraget`}
      onPress={() => oppdrag && åpneOppdrag(oppdrag)}
    />
  );
}

function VarselRad({ varsel }: { varsel: Tilbudsvarsel }) {
  const theme = useTheme();
  const godtatt = varsel.type === 'godtatt';
  const tid = new Date(varsel.tidspunkt);
  const når = `${tilIsoDato(tid) === idag() ? 'I dag' : formaterDatoKort(tilIsoDato(tid))} kl. ${formaterKlokkeslett(tid)}`;
  const tittel = godtatt ? `${varsel.kundeNavn} godtok tilbudet` : `${varsel.kundeNavn} takket nei til tilbudet`;

  return (
    <Rad
      avatar={
        <View style={[styles.ikon, { backgroundColor: godtatt ? theme.infoBackground : theme.backgroundElement }]}>
          <ThemedText style={[styles.ikonTegn, { color: godtatt ? theme.info : theme.textSecondary }]}>
            {godtatt ? '✓' : '✕'}
          </ThemedText>
        </View>
      }
      tittel={tittel}
      linje1={varsel.jobb}
      tid={formaterKlokkeslett(tid)}
      skjermleser={`${tittel}. ${varsel.jobb}. ${når}. ${godtatt ? 'Se avtalen' : 'Se tilbudet'}`}
      onPress={() =>
        godtatt
          ? router.push({ pathname: '/avtale/[id]', params: { id: varsel.oppdragId } })
          : router.push({ pathname: '/tilbud/[id]', params: { id: varsel.oppdragId } })
      }
    />
  );
}

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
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
    width: 44,
    height: 44,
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
