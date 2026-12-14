import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Knapp } from '@/components/knapp';
import { ThemedText } from '@/components/themed-text';
import { Underside } from '@/components/underside';
import { Radius, Spacing } from '@/constants/theme';
import { MAKS_LENGDE_EMNE, MAKS_LENGDE_EPOST, startSamtale } from '@/data/innboks';
import { hentKunde } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';

/**
 * Ny samtale med en kunde: en ny e-post der «Til» er fylt ut.
 * Emne og melding må fylles ut. Når den sendes, åpnes den nye samtalen.
 * E-posten lagres på telefonen og sendes ikke ennå (src/data/innboks.ts). `id` er kunden.
 */
export default function NySamtaleSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const kunde = id ? hentKunde(id) : undefined;
  const [emne, setEmne] = useState('');
  const [tekst, setTekst] = useState('');
  const [sender, setSender] = useState(false);

  if (!kunde) {
    return (
      <Underside tilbakeTil="Meldinger">
        <ThemedText style={styles.tittel}>Fant ikke kunden</ThemedText>
      </Underside>
    );
  }

  const klar = !!emne.trim() && !!tekst.trim() && !sender;
  const send = async () => {
    if (!klar) return;
    setSender(true);
    const samtaleId = await startSamtale(kunde.id, emne, tekst);
    setSender(false);
    if (samtaleId) router.replace({ pathname: '/meldinger/samtale/[id]', params: { id: samtaleId } });
  };

  const feltStil = [styles.felt, { borderColor: theme.inputBorder, color: theme.text, backgroundColor: theme.background }];

  return (
    <Underside
      tilbakeTil={kunde.navn}
      onTilbake={() => router.navigate({ pathname: '/meldinger/kunde/[id]', params: { id: kunde.id } })}>
      <ThemedText style={styles.tittel} accessibilityRole="header">
        Ny e-post
      </ThemedText>

      <View style={[styles.til, { borderColor: theme.border, backgroundColor: theme.backgroundRow }]}>
        <ThemedText type="small" themeColor="textSecondary">
          Til
        </ThemedText>
        <ThemedText type="smallBold" selectable>
          {kunde.navn} &lt;{kunde.epost}&gt;
        </ThemedText>
      </View>

      <View style={styles.seksjon}>
        <ThemedText type="small" themeColor="textSecondary" nativeID="emne-etikett">
          Emne
        </ThemedText>
        <TextInput
          value={emne}
          onChangeText={setEmne}
          maxLength={MAKS_LENGDE_EMNE}
          placeholder="For eksempel «Bekreftelse på befaring»"
          placeholderTextColor={theme.placeholder}
          accessibilityLabel="Emne"
          accessibilityLabelledBy="emne-etikett"
          returnKeyType="next"
          style={[feltStil, styles.enLinje]}
        />
      </View>

      <View style={styles.seksjon}>
        <ThemedText type="small" themeColor="textSecondary" nativeID="melding-etikett">
          Melding
        </ThemedText>
        <TextInput
          value={tekst}
          onChangeText={setTekst}
          multiline
          maxLength={MAKS_LENGDE_EPOST}
          placeholder={`Hei ${kunde.navn}! …`}
          placeholderTextColor={theme.placeholder}
          accessibilityLabel="Melding"
          accessibilityLabelledBy="melding-etikett"
          style={[feltStil, styles.melding]}
        />
      </View>

      <Knapp tekst={sender ? 'Sender …' : 'Send'} onPress={() => void send()} deaktivert={!klar} />
      <ThemedText type="small" themeColor="textMuted">
        {!emne.trim() || !tekst.trim()
          ? 'Fyll ut emne og melding.'
          : `E-posten lagres på telefonen. I denne versjonen sendes den ikke til ${kunde.epost}.`}
      </ThemedText>
    </Underside>
  );
}

const styles = StyleSheet.create({
  tittel: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  til: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.half,
  },
  seksjon: {
    gap: Spacing.one,
  },
  felt: {
    borderWidth: 1,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    lineHeight: 22,
  },
  enLinje: {
    minHeight: 48,
  },
  melding: {
    minHeight: 180,
    paddingVertical: Spacing.three - Spacing.half,
    textAlignVertical: 'top',
  },
});
