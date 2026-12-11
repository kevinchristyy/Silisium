import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ryddMobilnummer } from '@/utils/telefon';

/**
 * Kundens telefonnummer på befaringen, med «Endre».
 *
 * Brukerhistorie: «Som håndverker vil jeg kunne endre telefonnummeret på befaringssiden.»
 * For eksempel hvis kunden har fått nytt nummer, eller vil ha tilbudet på et annet nummer.
 *
 * Det nye nummeret lagres på befaringen (se src/data/befaringer.ts), og tilbudet
 * sendes på SMS til det. Nummeret i oppdraget endres ikke. Bare norske mobilnumre
 * godtas, fordi tilbudet og koden sendes på SMS.
 *
 * Mangler kunden nummer, som i testdataene, står det «Mangler mobilnummer» og «Legg til».
 */
/** Nummeret med harde mellomrom, så det ikke deles over to linjer */
function hel(nummer: string) {
  return nummer.replace(/ /g, '\u00A0');
}

export function TelefonFelt({
  kundeNavn,
  telefon,
  fraOppdraget,
  onEndre,
  redigerbar,
  tilbudSendt = false,
}: {
  kundeNavn: string;
  /** Nummeret som gjelder nå */
  telefon: string;
  /** Nummeret som står i oppdraget */
  fraOppdraget: string;
  /** Får det nye nummeret, eller `undefined` når nummeret fra oppdraget skal brukes igjen */
  onEndre: (telefon: string | undefined) => void;
  redigerbar: boolean;
  /** Tilbudet er allerede sendt, så endringen gjelder ikke det */
  tilbudSendt?: boolean;
}) {
  const theme = useTheme();
  const [redigerer, setRedigerer] = useState(false);
  const [tekst, setTekst] = useState('');
  const [feil, setFeil] = useState<string | null>(null);

  const original = ryddMobilnummer(fraOppdraget) ?? fraOppdraget;
  const harNummer = telefon.trim() !== '';
  // «Endret» gir bare mening når oppdraget har et nummer fra før.
  const endret = original !== '' && (ryddMobilnummer(telefon) ?? telefon) !== original;

  const startRedigering = () => {
    setTekst(telefon);
    setFeil(null);
    setRedigerer(true);
  };

  const avbryt = () => {
    setFeil(null);
    setRedigerer(false);
  };

  const lagre = () => {
    const nummer = ryddMobilnummer(tekst);
    if (!nummer) {
      setFeil('Skriv et norsk mobilnummer med 8 sifre, for eksempel 912 34 567.');
      return;
    }
    onEndre(nummer === original ? undefined : nummer);
    setFeil(null);
    setRedigerer(false);
  };

  const brukOriginal = () => {
    onEndre(undefined);
    setFeil(null);
    setRedigerer(false);
  };

  if (!redigerer) {
    return (
      <View style={styles.visning}>
        <View style={styles.rad}>
          {harNummer ? (
            <Pressable
              onPress={() => Linking.openURL(`tel:${telefon.replace(/\s/g, '')}`)}
              accessibilityRole="link"
              accessibilityLabel={`Ring ${kundeNavn} på ${telefon}`}>
              <ThemedText style={[styles.nummer, { color: theme.accent }]}>Tlf. {hel(telefon)}</ThemedText>
            </Pressable>
          ) : (
            <ThemedText style={[styles.nummer, { color: theme.textSecondary }]}>Mangler mobilnummer</ThemedText>
          )}
          <Pressable
            onPress={startRedigering}
            disabled={!redigerbar}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={
              harNummer ? `Endre telefonnummeret til ${kundeNavn}` : `Legg til mobilnummeret til ${kundeNavn}`
            }
            accessibilityState={{ disabled: !redigerbar }}
            style={({ pressed }) => [styles.endreKnapp, (pressed || !redigerbar) && styles.dempet]}>
            <ThemedText type="smallBold" style={{ color: theme.accent }}>
              {harNummer ? 'Endre' : 'Legg til'}
            </ThemedText>
          </Pressable>
        </View>
        {endret ? (
          <ThemedText type="small" themeColor="textSecondary">
            Endret på befaringen. Oppdraget har {hel(original)}.
          </ThemedText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.redigering}>
      <ThemedText type="small" themeColor="textSecondary" nativeID="telefon-etikett">
        Mobilnummeret til {kundeNavn}
      </ThemedText>
      <TextInput
        value={tekst}
        onChangeText={(verdi) => {
          setTekst(verdi);
          if (feil) setFeil(null);
        }}
        inputMode="tel"
        autoComplete="tel"
        textContentType="telephoneNumber"
        autoFocus
        maxLength={20}
        returnKeyType="done"
        onSubmitEditing={lagre}
        placeholder="912 34 567"
        placeholderTextColor={theme.placeholder}
        accessibilityLabel={`Mobilnummeret til ${kundeNavn}`}
        accessibilityLabelledBy="telefon-etikett"
        style={[
          styles.felt,
          { borderColor: feil ? theme.danger : theme.inputBorder, color: theme.text, backgroundColor: theme.background },
        ]}
      />
      {feil ? (
        <ThemedText type="small" style={{ color: theme.danger }} accessibilityLiveRegion="polite">
          {feil}
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {tilbudSendt
            ? 'Tilbudet er allerede sendt. Det nye nummeret gjelder ikke det sendte tilbudet.'
            : 'Tilbudet og bekreftelseskoden sendes på SMS til dette nummeret.'}
        </ThemedText>
      )}
      <View style={styles.knapper}>
        <Pressable
          onPress={lagre}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.knapp,
            { backgroundColor: theme.primary, borderColor: theme.primary },
            pressed && styles.dempet,
          ]}>
          <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
            Lagre nummer
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={avbryt}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.knapp,
            { backgroundColor: theme.background, borderColor: theme.placeholder },
            pressed && styles.dempet,
          ]}>
          <ThemedText type="smallBold">Avbryt</ThemedText>
        </Pressable>
      </View>
      {endret ? (
        <Pressable onPress={brukOriginal} accessibilityRole="button" hitSlop={8} style={styles.lenkeKnapp}>
          <ThemedText type="small" style={{ color: theme.accent }}>
            Bruk nummeret fra oppdraget ({hel(original)})
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  visning: {
    gap: Spacing.half,
  },
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  nummer: {
    fontSize: 15,
    lineHeight: 24,
  },
  endreKnapp: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  redigering: {
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  felt: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.three,
    fontSize: 17,
  },
  knapper: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  knapp: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lenkeKnapp: {
    alignSelf: 'flex-start',
  },
  dempet: {
    opacity: 0.6,
  },
});
