import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LagreStatus } from '@/components/lagre-status';
import { OppstartVelger } from '@/components/oppstart-velger';
import { PrisVelger } from '@/components/pris-velger';
import { TilbakeKnapp } from '@/components/tilbake-knapp';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { hentBefaring } from '@/data/befaringer';
import { type Kunde, hentKunde, hentOppdrag } from '@/data/oppdrag';
import { mangler, type Tilbud } from '@/data/tilbud';
import { useTheme } from '@/hooks/use-theme';
import { useTilbud } from '@/hooks/use-tilbud';
import { bekreft } from '@/utils/bekreft';
import { formaterDatoKort, formaterKlokkeslett, formaterOppstart, idag, tilIsoDato } from '@/utils/dato';
import { formaterKroner } from '@/utils/kroner';

/**
 * Tilbudet (epic 5: Tilbudshåndtering).
 *
 * Åpnes med «Lag tilbud» på befaringen. Håndverkeren skriver hva jobben gjelder,
 * setter fast pris og velger oppstart, slik som skjermen «3 · Tilbud» i prototypen.
 * Tilbudet lagres automatisk mens det skrives, og låses når det sendes.
 *
 * Selve SMS-en med bekreftelseskode til kunden kommer i epic 6.
 */
export default function TilbudSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const oppdrag = id ? hentOppdrag(id) : undefined;
  const kunde = oppdrag ? hentKunde(oppdrag.kundeId) : undefined;
  const { tilbud, oppdater, send, slett, lastet, status } = useTilbud(id ?? '');

  const [prøvdSende, setPrøvdSende] = useState(false);
  const [sender, setSender] = useState(false);
  const [sendeFeil, setSendeFeil] = useState(false);
  const [notat, setNotat] = useState('');
  const rulle = useRef<ScrollViewInstance>(null);

  // Notatet fra befaringen kan brukes som beskrivelse i tilbudet.
  useEffect(() => {
    if (!id) return;
    let avbrutt = false;
    hentBefaring(id)
      .then((befaring) => {
        if (!avbrutt) setNotat(befaring.notat.trim());
      })
      .catch(() => {});
    return () => {
      avbrutt = true;
    };
  }, [id]);

  const tilbake = () => {
    if (router.canGoBack()) router.back();
    else if (id) router.replace({ pathname: '/befaring/[id]', params: { id } });
    else router.replace('/');
  };

  if (!oppdrag || !kunde) {
    return (
      <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.innhold}>
          <TilbakeKnapp til="I dag" accessibilityLabel="Tilbake til I dag" onPress={() => router.replace('/')} />
          <ThemedText style={styles.tittel}>Fant ikke oppdraget</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  const feil = mangler(tilbud);
  const visFeil = prøvdSende && feil.length > 0;

  const sendTrykk = async () => {
    Keyboard.dismiss();
    setSendeFeil(false);
    if (feil.length > 0) {
      setPrøvdSende(true);
      return;
    }
    const svar = await bekreft(
      `Sende tilbudet til ${kunde.navn}?`,
      `${formaterKroner(tilbud.pris)} inkl. mva for «${tilbud.jobb.trim()}». ` +
        `Prisen er bindende når tilbudet er sendt.`,
      'Send',
    );
    if (!svar) return;
    setSender(true);
    const sendt = await send();
    setSender(false);
    if (sendt) {
      rulle.current?.scrollTo({ y: 0, animated: true });
    } else {
      setSendeFeil(true);
    }
  };

  const slettTrykk = async () => {
    const svar = await bekreft(
      'Slette tilbudet?',
      'Tilbudet slettes fra telefonen, så du kan teste på nytt. Dette vises bare under utvikling.',
      'Slett',
    );
    if (!svar) return;
    await slett();
    setPrøvdSende(false);
  };

  const erSendt = tilbud.status === 'sendt';

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        ref={rulle}
        contentContainerStyle={styles.innhold}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <TilbakeKnapp til="Befaring" accessibilityLabel="Tilbake til befaringen" onPress={tilbake} />

        <ThemedText style={styles.tittel} accessibilityRole="header">
          Tilbud til {kunde.navn}
        </ThemedText>

        {erSendt ? (
          <SendtTilbud
            tilbud={tilbud}
            kunde={kunde}
            onTilbake={() => router.dismissTo('/')}
            onSlett={__DEV__ ? slettTrykk : undefined}
          />
        ) : (
          <>
            <View style={styles.seksjon}>
              <ThemedText type="small" themeColor="textSecondary" nativeID="jobb-etikett">
                Jobb
              </ThemedText>
              <TextInput
                value={tilbud.jobb}
                onChangeText={(jobb) => oppdater({ jobb })}
                editable={lastet}
                placeholder="F.eks. nytt gulv på bad, ca. 8 kvm"
                placeholderTextColor={theme.placeholder}
                returnKeyType="done"
                maxLength={80}
                accessibilityLabel="Jobb"
                accessibilityLabelledBy="jobb-etikett"
                style={[styles.felt, { borderColor: theme.inputBorder, color: theme.text }]}
              />
            </View>

            <View style={styles.seksjon}>
              <ThemedText type="small" themeColor="textSecondary" nativeID="beskrivelse-etikett">
                Beskrivelse
              </ThemedText>
              <TextInput
                value={tilbud.beskrivelse}
                onChangeText={(beskrivelse) => oppdater({ beskrivelse })}
                editable={lastet}
                multiline
                maxLength={500}
                placeholder="Hva er med i prisen? F.eks. fliser og membran"
                placeholderTextColor={theme.placeholder}
                accessibilityLabel="Beskrivelse"
                accessibilityLabelledBy="beskrivelse-etikett"
                style={[styles.felt, styles.beskrivelse, { borderColor: theme.inputBorder, color: theme.text }]}
              />
              {notat !== '' && tilbud.beskrivelse.trim() === '' ? (
                <Pressable
                  onPress={() => oppdater({ beskrivelse: notat.slice(0, 500) })}
                  accessibilityRole="button"
                  hitSlop={8}
                  style={styles.lenkeKnapp}>
                  <ThemedText type="small" style={{ color: theme.accent }}>
                    Bruk notatet fra befaringen
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>

            <PrisVelger pris={tilbud.pris} onEndre={(pris) => oppdater({ pris })} redigerbar={lastet} />

            <OppstartVelger
              verdi={tilbud.oppstart}
              onEndre={(oppstart) => oppdater({ oppstart })}
              redigerbar={lastet}
            />

            <Angreskjema />

            {visFeil ? (
              <View
                style={[styles.feilboks, { borderColor: theme.danger }]}
                accessibilityLiveRegion="polite">
                {feil.map((tekst) => (
                  <ThemedText key={tekst} type="small" style={{ color: theme.danger }}>
                    {tekst}
                  </ThemedText>
                ))}
              </View>
            ) : null}

            {sendeFeil ? (
              <ThemedText type="small" style={{ color: theme.danger }} accessibilityLiveRegion="polite">
                Kunne ikke sende tilbudet. Prøv igjen.
              </ThemedText>
            ) : null}

            <Pressable
              onPress={sendTrykk}
              disabled={!lastet || sender}
              accessibilityRole="button"
              accessibilityState={{ disabled: !lastet || sender, busy: sender }}
              style={({ pressed }) => [
                styles.hovedKnapp,
                { backgroundColor: theme.action, borderColor: theme.actionBorder },
                (!lastet || sender) && styles.deaktivert,
                pressed && styles.trykket,
              ]}>
              <ThemedText style={[styles.hovedKnappTekst, { color: theme.onPrimary }]}>
                {sender ? 'Sender …' : `Send til ${kunde.navn} på SMS`}
              </ThemedText>
            </Pressable>

            <LagreStatus status={status} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** «Angreskjema legges ved automatisk». Alltid på, så den kan ikke skrus av. */
function Angreskjema() {
  const theme = useTheme();
  return (
    <View
      style={styles.angreskjema}
      accessible
      accessibilityRole="checkbox"
      accessibilityState={{ checked: true, disabled: true }}
      accessibilityLabel="Angreskjema legges ved automatisk">
      <View style={[styles.avkrysning, { backgroundColor: theme.primary }]}>
        <ThemedText style={[styles.hake, { color: theme.onPrimary }]}>✓</ThemedText>
      </View>
      <ThemedText style={styles.angreskjemaTekst}>Angreskjema legges ved automatisk</ThemedText>
    </View>
  );
}

/** Det håndverkeren ser etter at tilbudet er sendt. */
function SendtTilbud({
  tilbud,
  kunde,
  onTilbake,
  onSlett,
}: {
  tilbud: Tilbud;
  kunde: Kunde;
  onTilbake: () => void;
  onSlett?: () => void;
}) {
  const theme = useTheme();
  const sendt = tilbud.sendt ? new Date(tilbud.sendt) : undefined;
  const når = sendt
    ? `${tilIsoDato(sendt) === idag() ? 'I dag' : formaterDatoKort(tilIsoDato(sendt))} kl. ${formaterKlokkeslett(sendt)}`
    : undefined;

  return (
    <>
      <View
        style={[styles.sendtBoks, { backgroundColor: theme.successBackground, borderColor: theme.success }]}
        accessibilityLiveRegion="polite">
        <ThemedText style={[styles.sendtTittel, { color: theme.success }]}>✓ Sendt til {kunde.navn}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {når ? `${når} · ` : ''}Venter på svar fra kunden
        </ThemedText>
      </View>

      <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
        <ThemedText style={styles.kortJobb}>{tilbud.jobb}</ThemedText>
        {tilbud.beskrivelse ? <ThemedText style={styles.kortLinje}>{tilbud.beskrivelse}</ThemedText> : null}
        <ThemedText style={styles.kortPris}>{formaterKroner(tilbud.pris)} inkl. mva</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Fast pris – beløpet er bindende
        </ThemedText>
        <ThemedText style={styles.kortLinje}>Oppstart: {formaterOppstart(tilbud.oppstart)}</ThemedText>
        <ThemedText style={styles.kortLinje}>✓ Angreskjema lagt ved</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Til {kunde.navn}, tlf. {kunde.telefon}
        </ThemedText>
      </View>

      <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
        SMS-en med bekreftelseskode til kunden kommer i epic 6.
      </ThemedText>

      <Pressable
        onPress={onTilbake}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.sekundærKnapp,
          { borderColor: theme.placeholder, backgroundColor: theme.background },
          pressed && styles.trykket,
        ]}>
        <ThemedText style={styles.sekundærKnappTekst}>Tilbake til I dag</ThemedText>
      </Pressable>

      {onSlett ? (
        <Pressable onPress={onSlett} accessibilityRole="button" hitSlop={8} style={styles.lenkeKnappMidt}>
          <ThemedText type="small" style={{ color: theme.danger }}>
            Slett tilbudet (bare under testing)
          </ThemedText>
        </Pressable>
      ) : null}
    </>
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
  seksjon: {
    gap: Spacing.two,
  },
  felt: {
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
    fontSize: 17,
  },
  beskrivelse: {
    minHeight: 90,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  lenkeKnapp: {
    alignSelf: 'flex-start',
  },
  lenkeKnappMidt: {
    alignSelf: 'center',
  },
  angreskjema: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
  },
  avkrysning: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hake: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: 700,
  },
  angreskjemaTekst: {
    flex: 1,
    fontSize: 16,
  },
  feilboks: {
    borderWidth: 1,
    borderRadius: Radius.small,
    padding: Spacing.three - Spacing.one,
    gap: Spacing.one,
  },
  hovedKnapp: {
    minHeight: 56,
    borderWidth: 1,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  hovedKnappTekst: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 700,
    textAlign: 'center',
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
  sendtBoks: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  sendtTittel: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 700,
  },
  kort: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one + Spacing.half,
  },
  kortJobb: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  kortPris: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 700,
    marginTop: Spacing.one,
  },
  kortLinje: {
    fontSize: 15,
    lineHeight: 22,
  },
  midtstilt: {
    textAlign: 'center',
  },
  deaktivert: {
    opacity: 0.5,
  },
  trykket: {
    opacity: 0.7,
  },
});
