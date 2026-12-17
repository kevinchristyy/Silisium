import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BefaringBilder } from '@/components/befaring-bilder';
import { LagreStatus } from '@/components/lagre-status';
import { TelefonFelt } from '@/components/telefon-felt';
import { TilbakeKnapp } from '@/components/tilbake-knapp';
import { ThemedText } from '@/components/themed-text';
import { TypeEtikett } from '@/components/type-etikett';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { kundensTelefon } from '@/data/befaringer';
import { hentKunde, hentOppdrag } from '@/data/oppdrag';
import { hentTilbudForKunde, type KundeSvar } from '@/data/kundesvar';
import { hentTilbud } from '@/data/tilbud';
import { registrerKundesvar } from '@/data/varsler';
import { useBefaring } from '@/hooks/use-befaring';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, idag } from '@/utils/dato';
import { googleMapsVeibeskrivelse } from '@/utils/kart';

/**
 * Befaringen (epic 4: Registrering under befaring).
 *
 * Åpnes ved å trykke på et oppdrag på «I dag». Viser tid, adresse og telefon,
 * og lar håndverkeren skrive notat, legge til bilder og endre kundens
 * mobilnummer (se src/components/telefon-felt.tsx). Alt lagres automatisk
 * på telefonen (se src/hooks/use-befaring.ts).
 *
 * «E-post med …» åpner kundesiden i Meldinger med alle samtalene med kunden.
 *
 * Knappen «Lag tilbud» åpner tilbudet (epic 5: Tilbudshåndtering).
 */

/** Hvor langt tilbudet har kommet: ikke laget, påbegynt eller sendt */
type Tilbudstilstand = 'ingen' | 'utkast' | 'sendt';

const TILBUD_KNAPP: Record<Tilbudstilstand, string> = {
  ingen: 'Lag tilbud',
  utkast: 'Fortsett på tilbudet',
  sendt: 'Se tilbudet',
};

export default function BefaringSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const oppdrag = id ? hentOppdrag(id) : undefined;
  const kunde = oppdrag ? hentKunde(oppdrag.kundeId) : undefined;
  const { befaring, oppdater, lagreNå, lastet, status } = useBefaring(id ?? '');
  const [tilbudstilstand, setTilbudstilstand] = useState<Tilbudstilstand>('ingen');
  const [kundeSvar, setKundeSvar] = useState<KundeSvar['type'] | undefined>(undefined);

  // Sjekk tilbudet hver gang skjermen vises, også når man kommer tilbake fra tilbudet.
  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      let avbrutt = false;
      hentTilbud(id)
        .then(async (tilbud) => {
          if (avbrutt) return;
          setTilbudstilstand(tilbud.sistEndret ? tilbud.status : 'ingen');
          setKundeSvar(tilbud.kundeSvar?.type);
          // Har kunden svart siden sist? Spør serveren én gang (epic 7).
          if (tilbud.status === 'sendt' && tilbud.sms && !tilbud.kundeSvar) {
            const server = await hentTilbudForKunde(tilbud.sms.tilbudId).catch(() => null);
            if (server?.svar && !avbrutt) {
              await registrerKundesvar(tilbud, server.svar);
              setKundeSvar(server.svar.type);
            }
          }
        })
        .catch(() => {});
      return () => {
        avbrutt = true;
      };
    }, [id]),
  );

  const åpneTilbud = async () => {
    if (!id) return;
    // Lagre notatet først, så tilbudet kan bruke det.
    await lagreNå();
    // Når kunden har godtatt, er det avtalen håndverkeren trenger (epic 8).
    if (kundeSvar === 'godtatt') router.push({ pathname: '/avtale/[id]', params: { id } });
    else router.push({ pathname: '/tilbud/[id]', params: { id } });
  };

  const tilbake = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (!oppdrag || !kunde) {
    return (
      <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.innhold}>
          <TilbakeKnapp til="I dag" accessibilityLabel="Tilbake til I dag" onPress={tilbake} />
          <ThemedText style={styles.tittel}>Fant ikke oppdraget</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  const tidspunkt = oppdrag.dato === idag() ? 'i dag' : formaterDatoKort(oppdrag.dato);
  const tittel = `${oppdrag.type} hos ${kunde.navn}`;

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.innhold}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <TilbakeKnapp til="I dag" accessibilityLabel="Tilbake til I dag" onPress={tilbake} />

        <View style={styles.topp}>
          <ThemedText style={styles.tittel} accessibilityRole="header">
            {tittel}
          </ThemedText>
          <View style={styles.etiketter}>
            <TypeEtikett type={oppdrag.type} />
          </View>
        </View>

        <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
          <ThemedText style={styles.kortTid}>
            Kl. {oppdrag.tid} {tidspunkt}
          </ThemedText>
          <ThemedText style={styles.kortLinje}>
            {kunde.adresse}, {kunde.postnummer} {kunde.poststed}
          </ThemedText>
          <TelefonFelt
            kundeNavn={kunde.navn}
            telefon={kundensTelefon(befaring, kunde)}
            fraOppdraget={kunde.telefon}
            onEndre={(telefon) => oppdater({ telefon })}
            redigerbar={lastet}
            tilbudSendt={tilbudstilstand === 'sendt'}
          />
          {oppdrag.beskrivelse ? (
            <ThemedText type="small" themeColor="textSecondary">
              {oppdrag.beskrivelse}
            </ThemedText>
          ) : null}
        </View>

        <Pressable
          onPress={() =>
            Linking.openURL(googleMapsVeibeskrivelse(kunde.adresse, kunde.postnummer, kunde.poststed))
          }
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.sekundærKnapp,
            { borderColor: theme.placeholder, backgroundColor: theme.background },
            pressed && styles.trykket,
          ]}>
          <ThemedText style={styles.sekundærKnappTekst}>Åpne i Google Maps</ThemedText>
        </Pressable>

        <Pressable
          onPress={() => router.push({ pathname: '/meldinger/kunde/[id]', params: { id: kunde.id } })}
          accessibilityRole="button"
          accessibilityLabel={`E-post med ${kunde.navn}`}
          style={({ pressed }) => [
            styles.sekundærKnapp,
            { borderColor: theme.placeholder, backgroundColor: theme.background },
            pressed && styles.trykket,
          ]}>
          <ThemedText style={styles.sekundærKnappTekst}>E-post med {kunde.navn}</ThemedText>
        </Pressable>

        <View style={styles.seksjon}>
          <ThemedText type="small" themeColor="textSecondary" nativeID="notat-etikett">
            Notat fra befaringen
          </ThemedText>
          <TextInput
            value={befaring.notat}
            onChangeText={(notat) => oppdater({ notat })}
            editable={lastet}
            multiline
            placeholder="Trykk for å skrive notat …"
            placeholderTextColor={theme.placeholder}
            accessibilityLabelledBy="notat-etikett"
            accessibilityLabel="Notat fra befaringen"
            style={[
              styles.notat,
              { borderColor: theme.inputBorder, color: theme.text, backgroundColor: theme.background },
            ]}
          />
        </View>

        <BefaringBilder bilder={befaring.bilder} onEndre={(bilder) => oppdater({ bilder })} />

        <LagreStatus status={status} />

        <View style={styles.seksjon}>
          <Pressable
            onPress={åpneTilbud}
            disabled={!lastet}
            accessibilityRole="button"
            accessibilityState={{ disabled: !lastet }}
            style={({ pressed }) => [
              styles.hovedKnapp,
              { backgroundColor: theme.action, borderColor: theme.actionBorder },
              !lastet && styles.deaktivert,
              pressed && styles.trykket,
            ]}>
            <ThemedText style={[styles.hovedKnappTekst, { color: theme.onPrimary }]}>
              {kundeSvar === 'godtatt' ? 'Se avtalen' : TILBUD_KNAPP[tilbudstilstand]}
            </ThemedText>
          </Pressable>
          {tilbudstilstand === 'sendt' ? (
            <ThemedText
              type="small"
              style={[styles.midtstilt, { color: kundeSvar === 'avslatt' ? theme.textSecondary : theme.success }]}>
              {kundeSvar === 'godtatt'
                ? `✓ ${kunde.navn} godtok tilbudet`
                : kundeSvar === 'avslatt'
                  ? `${kunde.navn} takket nei til tilbudet`
                  : `✓ Tilbudet er sendt til ${kunde.navn}`}
            </ThemedText>
          ) : null}
        </View>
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
  topp: {
    gap: Spacing.two,
  },
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  etiketter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  kort: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  kortTid: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  kortLinje: {
    fontSize: 15,
    lineHeight: 24,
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
  seksjon: {
    gap: Spacing.two,
  },
  notat: {
    minHeight: 130,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three - Spacing.half,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  hovedKnapp: {
    minHeight: 56,
    borderWidth: 1,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hovedKnappTekst: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 700,
  },
  deaktivert: {
    opacity: 0.5,
  },
  midtstilt: {
    textAlign: 'center',
  },
  trykket: {
    opacity: 0.7,
  },
});
