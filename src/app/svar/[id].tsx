import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KodeFelt } from '@/components/kode-felt';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  beOmNyKode,
  hentTilbudForKunde,
  sendSvar,
  type SvarResultat,
  type TilbudForKunde,
} from '@/data/kundesvar';
import { FIRMANAVN, KODE_LENGDE } from '@/data/sms-tekst';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, formaterKlokkeslett, formaterOppstart, idag, tilIsoDato } from '@/utils/dato';
import { formaterKroner } from '@/utils/kroner';

/**
 * Kundens side (epic 7: Godta eller avslå tilbud).
 *
 * Kunden kommer hit fra lenken i SMS-en, i nettleseren på sin egen telefon.
 * Siden følger Figma-skjermen «4b · Nettside – godta avtalen»: tilbudet, koden fra
 * SMS-en og knappene «Godta avtalen» og «Nei takk».
 *
 * Siden ligger utenfor (tabs), så kunden ser ikke håndverkerens fanelinje.
 * Svaret lagres på serveren, og håndverkerens app henter det derfra.
 */
export default function KundeSvarSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const [tilbud, setTilbud] = useState<TilbudForKunde | null | undefined>(undefined);
  const [lastefeil, setLastefeil] = useState<string | null>(null);
  const [kode, setKode] = useState('');
  const [melding, setMelding] = useState<{ tekst: string; type: 'feil' | 'info' } | null>(null);
  const [sender, setSender] = useState(false);
  const [viserAvslag, setViserAvslag] = useState(false);
  const [grunn, setGrunn] = useState('');

  const last = useCallback(async () => {
    if (!id) return;
    setLastefeil(null);
    try {
      setTilbud(await hentTilbudForKunde(id));
    } catch (feil) {
      setLastefeil(feil instanceof Error ? feil.message : 'Kunne ikke hente tilbudet.');
    }
  }, [id]);

  useEffect(() => {
    void last();
  }, [last]);

  const svar = async (type: 'godta' | 'avsla') => {
    if (!id) return;
    if (kode.length !== KODE_LENGDE) {
      setMelding({ tekst: 'Skriv inn koden fra SMS-en først.', type: 'feil' });
      return;
    }
    setSender(true);
    setMelding(null);
    try {
      const resultat = await sendSvar(id, kode, type, type === 'avsla' ? grunn : undefined);
      håndterResultat(resultat.resultat, resultat.forsokIgjen);
    } catch (feil) {
      setMelding({ tekst: feil instanceof Error ? feil.message : 'Noe gikk galt.', type: 'feil' });
    } finally {
      setSender(false);
    }
  };

  const håndterResultat = (resultat: SvarResultat, forsokIgjen: number) => {
    if (resultat === 'feil') {
      setKode('');
      setMelding({
        tekst: `Feil kode. Du har ${forsokIgjen} forsøk igjen.`,
        type: 'feil',
      });
      return;
    }
    // Alle andre svar endrer statusen. Hent tilbudet på nytt for å vise riktig side.
    setKode('');
    void last();
  };

  const nyKode = async () => {
    if (!id) return;
    setSender(true);
    setMelding(null);
    try {
      const resultat = await beOmNyKode(id);
      if (resultat.ok) {
        setMelding({ tekst: 'Vi har sendt deg en ny kode på SMS.', type: 'info' });
        await last();
      } else {
        setMelding({ tekst: resultat.feil, type: 'feil' });
      }
    } finally {
      setSender(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <Head>
        <title>{`Tilbud fra ${FIRMANAVN}`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ScrollView contentContainerStyle={styles.innhold} keyboardShouldPersistTaps="handled">
        <View style={styles.firma}>
          <View style={[styles.logo, { backgroundColor: theme.primary }]}>
            <ThemedText style={[styles.logoTekst, { color: theme.onPrimary }]}>{FIRMANAVN.charAt(0)}</ThemedText>
          </View>
          <ThemedText style={styles.firmanavn}>{FIRMANAVN}</ThemedText>
        </View>

        {tilbud === undefined && !lastefeil ? (
          <ActivityIndicator style={styles.laster} color={theme.primary} accessibilityLabel="Henter tilbudet" />
        ) : null}

        {lastefeil ? (
          <View style={styles.seksjon}>
            <ThemedText style={styles.tittel}>Noe gikk galt</ThemedText>
            <ThemedText themeColor="textSecondary">{lastefeil}</ThemedText>
            <Knapp tekst="Prøv igjen" onPress={() => void last()} variant="sekundær" />
          </View>
        ) : null}

        {tilbud === null ? (
          <View style={styles.seksjon}>
            <ThemedText style={styles.tittel} accessibilityRole="header">
              Fant ikke tilbudet
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              Sjekk at du har åpnet hele lenken fra SMS-en. Ta kontakt med {FIRMANAVN} hvis det fortsatt ikke virker.
            </ThemedText>
          </View>
        ) : null}

        {tilbud ? (
          <>
            <ThemedText style={styles.tittel} accessibilityRole="header">
              Ditt tilbud
            </ThemedText>
            <TilbudKort tilbud={tilbud} />

            {tilbud.status === 'godtatt' ? <Godtatt tilbud={tilbud} /> : null}
            {tilbud.status === 'avslatt' ? <Avslatt tilbud={tilbud} /> : null}

            {tilbud.status === 'utlopt' || tilbud.status === 'sperret' ? (
              <View style={[styles.boks, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                <ThemedText style={styles.boksTittel}>
                  {tilbud.status === 'utlopt' ? 'Koden har gått ut' : 'For mange feil forsøk'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {tilbud.kanBeOmNyKode
                    ? 'Be om en ny kode, så sender vi den på SMS til samme nummer.'
                    : `Ta kontakt med ${FIRMANAVN} for å få tilbudet på nytt.`}
                </ThemedText>
                {melding ? <Melding {...melding} /> : null}
                {tilbud.kanBeOmNyKode ? (
                  <Knapp tekst="Send meg en ny kode" onPress={nyKode} variant="sekundær" deaktivert={sender} />
                ) : null}
              </View>
            ) : null}

            {tilbud.status === 'venter' ? (
              <>
                <View style={styles.seksjon}>
                  <ThemedText style={styles.etikett} nativeID="kode-etikett">
                    Tast inn koden fra SMS-en
                  </ThemedText>
                  <KodeFelt
                    verdi={kode}
                    onEndre={(ny) => {
                      setKode(ny);
                      if (melding?.type === 'feil') setMelding(null);
                    }}
                    feil={melding?.type === 'feil'}
                    deaktivert={sender}
                  />
                </View>

                {melding ? <Melding {...melding} /> : null}

                {viserAvslag ? (
                  <View style={[styles.boks, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                    <ThemedText style={styles.boksTittel}>Vil du takke nei til tilbudet?</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" nativeID="grunn-etikett">
                      Vil du si hvorfor? (valgfritt)
                    </ThemedText>
                    <TextInput
                      value={grunn}
                      onChangeText={setGrunn}
                      multiline
                      maxLength={300}
                      placeholder="For eksempel «Vi har valgt et annet firma»"
                      placeholderTextColor={theme.placeholder}
                      accessibilityLabel="Grunn til at du takker nei, valgfritt"
                      style={[styles.grunn, { borderColor: theme.inputBorder, color: theme.text, backgroundColor: theme.background }]}
                    />
                    <Knapp tekst="Ja, takk nei" onPress={() => void svar('avsla')} variant="fare" deaktivert={sender} />
                    <Knapp tekst="Avbryt" onPress={() => setViserAvslag(false)} variant="lenke" />
                  </View>
                ) : (
                  <>
                    <Knapp
                      tekst={sender ? 'Sender …' : 'Godta avtalen'}
                      onPress={() => void svar('godta')}
                      variant="hoved"
                      deaktivert={sender}
                    />
                    <Knapp tekst="Nei takk" onPress={() => setViserAvslag(true)} variant="sekundær" deaktivert={sender} />
                  </>
                )}

                {tilbud.kanBeOmNyKode ? (
                  <Knapp tekst="Fikk du ikke koden? Send meg en ny" onPress={nyKode} variant="lenke" deaktivert={sender} />
                ) : null}
              </>
            ) : null}

            <Angrerett tilbud={tilbud} />

            {tilbud.status === 'venter' ? (
              <ThemedText type="small" themeColor="textMuted" style={styles.midtstilt}>
                Les i ro – ingen hast
              </ThemedText>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function TilbudKort({ tilbud }: { tilbud: TilbudForKunde }) {
  const theme = useTheme();
  const oppstart = formaterOppstart(tilbud.tilbud.oppstart);
  return (
    <View style={[styles.kort, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={styles.kortJobb}>{tilbud.tilbud.jobb}</ThemedText>
      {tilbud.tilbud.beskrivelse ? (
        <ThemedText type="small" themeColor="textSecondary">
          {tilbud.tilbud.beskrivelse}
        </ThemedText>
      ) : null}
      <ThemedText style={styles.kortPris}>{formaterKroner(tilbud.tilbud.pris)} inkl. mva</ThemedText>
      <ThemedText type="small">
        Oppstart: {oppstart.charAt(0).toLowerCase()}
        {oppstart.slice(1)}
      </ThemedText>
    </View>
  );
}

function Godtatt({ tilbud }: { tilbud: TilbudForKunde }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.boks, { backgroundColor: theme.successBackground, borderColor: theme.success }]}
      accessibilityLiveRegion="polite">
      <ThemedText style={[styles.boksTittel, { color: theme.success }]}>✓ Takk! Du har godtatt tilbudet</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Bekreftet med SMS-kode {tidspunkt(tilbud.svar?.tidspunkt)}. {tilbud.firmanavn} har fått beskjed.
      </ThemedText>
    </View>
  );
}

function Avslatt({ tilbud }: { tilbud: TilbudForKunde }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.boks, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}
      accessibilityLiveRegion="polite">
      <ThemedText style={styles.boksTittel}>Du har takket nei til tilbudet</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {tilbud.firmanavn} har fått beskjed {tidspunkt(tilbud.svar?.tidspunkt)}. Takk for at du svarte.
      </ThemedText>
    </View>
  );
}

/**
 * Angrerett og angreskjema. Kunden har 14 dagers angrerett fordi avtalen inngås
 * etter et besøk hjemme hos kunden.
 */
function Angrerett({ tilbud }: { tilbud: TilbudForKunde }) {
  const theme = useTheme();
  const [åpen, setÅpen] = useState(false);
  const inngått = tilbud.svar?.type === 'godtatt' ? formaterDatoKort(tilIsoDato(new Date(tilbud.svar.tidspunkt))) : '';

  return (
    <View style={styles.seksjon}>
      <Pressable
        onPress={() => setÅpen((forrige) => !forrige)}
        accessibilityRole="button"
        accessibilityState={{ expanded: åpen }}
        hitSlop={8}
        style={styles.midtstiltKnapp}>
        <ThemedText type="small" style={{ color: theme.accent }}>
          {åpen ? 'Skjul angreskjema' : 'Les angreskjema (14 dagers angrerett)'}
        </ThemedText>
      </Pressable>
      {åpen ? (
        <View style={[styles.boks, { backgroundColor: theme.background, borderColor: theme.border }]}>
          <ThemedText style={styles.boksTittel}>Angrerett</ThemedText>
          <ThemedText type="small">
            Fordi avtalen inngås etter et besøk hjemme hos deg, har du 14 dagers angrerett fra den dagen avtalen
            inngås. Vil du angre, gir du beskjed til {tilbud.firmanavn} innen fristen, for eksempel med skjemaet
            under.
          </ThemedText>
          <View style={[styles.skjema, { borderColor: theme.border }]}>
            <ThemedText type="smallBold">Angreskjema</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              (Fyll ut og returner dette skjemaet dersom du ønsker å gå fra avtalen)
            </ThemedText>
            <ThemedText type="small">Til: {tilbud.firmanavn}</ThemedText>
            <ThemedText type="small">
              Jeg underretter herved at jeg ønsker å gå fra min avtale om kjøp av følgende tjeneste:{' '}
              {tilbud.tilbud.jobb}
            </ThemedText>
            <ThemedText type="small">Avtalen ble inngått den: {inngått || '__________'}</ThemedText>
            <ThemedText type="small">Forbrukerens navn: {tilbud.kundeNavn}</ThemedText>
            <ThemedText type="small">Forbrukerens adresse: __________</ThemedText>
            <ThemedText type="small">Dato: __________</ThemedText>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Melding({ tekst, type }: { tekst: string; type: 'feil' | 'info' }) {
  const theme = useTheme();
  return (
    <ThemedText
      type="small"
      style={{ color: type === 'feil' ? theme.danger : theme.success }}
      accessibilityLiveRegion="polite">
      {tekst}
    </ThemedText>
  );
}

function Knapp({
  tekst,
  onPress,
  variant,
  deaktivert = false,
}: {
  tekst: string;
  onPress: () => void;
  variant: 'hoved' | 'sekundær' | 'fare' | 'lenke';
  deaktivert?: boolean;
}) {
  const theme = useTheme();
  if (variant === 'lenke') {
    return (
      <Pressable onPress={onPress} disabled={deaktivert} accessibilityRole="button" hitSlop={8} style={styles.midtstiltKnapp}>
        <ThemedText type="small" style={{ color: theme.accent }}>
          {tekst}
        </ThemedText>
      </Pressable>
    );
  }
  const farger = {
    hoved: { bakgrunn: theme.action, kant: theme.actionBorder, tekst: theme.onPrimary },
    sekundær: { bakgrunn: theme.background, kant: theme.placeholder, tekst: theme.text },
    fare: { bakgrunn: theme.background, kant: theme.danger, tekst: theme.danger },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={deaktivert}
      accessibilityRole="button"
      accessibilityState={{ disabled: deaktivert }}
      style={({ pressed }) => [
        styles.knapp,
        variant === 'hoved' && styles.hovedKnapp,
        { backgroundColor: farger.bakgrunn, borderColor: farger.kant },
        deaktivert && styles.deaktivert,
        pressed && styles.trykket,
      ]}>
      <ThemedText style={[variant === 'hoved' ? styles.hovedKnappTekst : styles.knappTekst, { color: farger.tekst }]}>
        {tekst}
      </ThemedText>
    </Pressable>
  );
}

/** «i dag kl. 19:32» eller «tir 8. des kl. 19:32» */
function tidspunkt(iso?: string): string {
  if (!iso) return '';
  const dato = new Date(iso);
  const dag = tilIsoDato(dato) === idag() ? 'i dag' : formaterDatoKort(tilIsoDato(dato)).toLowerCase();
  return `${dag} kl. ${formaterKlokkeslett(dato)}`;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  innhold: {
    paddingHorizontal: Spacing.four - Spacing.one,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  firma: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTekst: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: 700,
  },
  firmanavn: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 700,
  },
  laster: {
    marginTop: Spacing.five,
  },
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  seksjon: {
    gap: Spacing.two,
  },
  etikett: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 700,
  },
  kort: {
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
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
    marginTop: Spacing.one,
  },
  boks: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  boksTittel: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  skjema: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
    gap: Spacing.one,
  },
  grunn: {
    minHeight: 80,
    borderWidth: 1.5,
    borderRadius: Radius.small,
    padding: Spacing.two + Spacing.half,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  knapp: {
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  hovedKnapp: {
    minHeight: 56,
  },
  knappTekst: {
    fontSize: 17,
  },
  hovedKnappTekst: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 700,
  },
  midtstiltKnapp: {
    alignSelf: 'center',
    paddingVertical: Spacing.one,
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
