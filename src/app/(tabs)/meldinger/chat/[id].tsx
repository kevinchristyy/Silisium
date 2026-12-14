import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, type ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Knapp } from '@/components/knapp';
import { ThemedText } from '@/components/themed-text';
import { Underside } from '@/components/underside';
import { Radius, Spacing } from '@/constants/theme';
import { MAKS_LENGDE, markerLest, sendChatmelding, useInnboks } from '@/data/innboks';
import { hentKontorchat } from '@/data/meldinger';
import { hentKunde, hentOppdrag } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';
import { formaterKlokkeslett } from '@/utils/dato';
import { åpneOppdrag } from '@/utils/navigasjon';

/**
 * Chat med en som sitter på kontoret, for eksempel Mona.
 * Hurtigsvar med ett trykk, eller et eget svar i feltet nederst.
 * Chatten regnes som lest når den åpnes. Svarene lagres på telefonen (src/data/innboks.ts).
 */
export default function ChatSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const chat = id ? hentKontorchat(id) : undefined;
  const innboks = useInnboks();
  const [tekst, setTekst] = useState('');
  const rulling = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (chat) void markerLest(chat.id);
  }, [chat]);

  if (!chat) {
    return (
      <Underside tilbakeTil="Meldinger">
        <ThemedText style={styles.tittel}>Fant ikke chatten</ThemedText>
      </Underside>
    );
  }

  const svar = innboks.chat[chat.id] ?? [];
  const oppdrag = chat.oppdragId ? hentOppdrag(chat.oppdragId) : undefined;

  const send = (innhold: string) => {
    if (!innhold.trim()) return;
    void sendChatmelding(chat.id, innhold).then(() =>
      setTimeout(() => rulling.current?.scrollToEnd({ animated: true }), 50),
    );
    setTekst('');
  };

  return (
    <Underside tilbakeTil="Meldinger" rullRef={rulling}>
      <View style={styles.hode}>
        <Avatar initialer={chat.initialer} farge={chat.farge} størrelse={52} />
        <View style={styles.midten}>
          <ThemedText style={styles.tittel} accessibilityRole="header">
            {chat.navn}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {chat.rolle} · Kontoret
          </ThemedText>
        </View>
      </View>

      <View style={styles.tråd} accessibilityRole="list">
        <Boble tekst={chat.tekst} tid={chat.tid} fraMeg={false} avsender={chat.navn} />
        {svar.map((s) => (
          <Boble key={s.id} tekst={s.tekst} tid={formaterKlokkeslett(new Date(s.tidspunkt))} fraMeg avsender="Du" />
        ))}
      </View>

      <View style={styles.hurtigsvar}>
        {chat.hurtigsvar.map((h) => (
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

      <View style={styles.skriverad}>
        <TextInput
          value={tekst}
          onChangeText={setTekst}
          onSubmitEditing={() => send(tekst)}
          returnKeyType="send"
          submitBehavior="submit"
          maxLength={MAKS_LENGDE}
          placeholder={`Skriv til ${chat.navn} …`}
          placeholderTextColor={theme.placeholder}
          accessibilityLabel={`Skriv til ${chat.navn}`}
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
        Svarene lagres på telefonen. I denne versjonen sendes de ikke videre til kontoret.
      </ThemedText>

      {oppdrag ? (
        <Knapp
          tekst={`Åpne oppdraget: ${hentKunde(oppdrag.kundeId)?.navn ?? 'kunden'} kl. ${oppdrag.tid}`}
          variant="sekundær"
          onPress={() => åpneOppdrag(oppdrag)}
        />
      ) : null}
    </Underside>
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

const styles = StyleSheet.create({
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
  deaktivert: {
    opacity: 0.5,
  },
  trykket: {
    opacity: 0.7,
  },
});
