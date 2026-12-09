import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BefaringBilder } from '@/components/befaring-bilder';
import { ThemedText } from '@/components/themed-text';
import { TypeEtikett } from '@/components/type-etikett';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { hentKunde, hentOppdrag } from '@/data/oppdrag';
import { type Lagrestatus, useBefaring } from '@/hooks/use-befaring';
import { useTheme } from '@/hooks/use-theme';
import { formaterDatoKort, idag } from '@/utils/dato';
import { googleMapsVeibeskrivelse } from '@/utils/kart';

/**
 * Befaringen (epic 4: Registrering under befaring).
 *
 * Åpnes ved å trykke på et oppdrag på «I dag». Viser tid, adresse og telefon,
 * og lar håndverkeren skrive notat og legge til bilder. Alt lagres automatisk
 * på telefonen (se src/hooks/use-befaring.ts).
 *
 * Knappen «Lag tilbud» kobles til tilbudsskjermen i epic 5 (Tilbudshåndtering).
 */
export default function BefaringSkjerm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const oppdrag = id ? hentOppdrag(id) : undefined;
  const kunde = oppdrag ? hentKunde(oppdrag.kundeId) : undefined;
  const { befaring, oppdater, lastet, status } = useBefaring(id ?? '');

  const tilbake = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (!oppdrag || !kunde) {
    return (
      <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.innhold}>
          <TilbakeKnapp onPress={tilbake} />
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
        <TilbakeKnapp onPress={tilbake} />

        <View style={styles.topp}>
          <ThemedText style={styles.tittel} accessibilityRole="header">
            {tittel}
          </ThemedText>
          <View style={styles.etiketter}>
            <TypeEtikett type={oppdrag.type} />
            {oppdrag.prioritert ? (
              <ThemedText style={[styles.prioritert, { color: theme.warning }]}>★ Prioritert</ThemedText>
            ) : null}
          </View>
        </View>

        <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
          <ThemedText style={styles.kortTid}>
            Kl. {oppdrag.tid} {tidspunkt}
          </ThemedText>
          <ThemedText style={styles.kortLinje}>
            {kunde.adresse}, {kunde.postnummer} {kunde.poststed}
          </ThemedText>
          <Pressable
            onPress={() => Linking.openURL(`tel:${kunde.telefon.replace(/\s/g, '')}`)}
            accessibilityRole="link"
            accessibilityLabel={`Ring ${kunde.navn} på ${kunde.telefon}`}>
            <ThemedText style={[styles.kortLinje, { color: theme.accent }]}>Tlf. {kunde.telefon}</ThemedText>
          </Pressable>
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
            disabled
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            style={[
              styles.hovedKnapp,
              styles.deaktivert,
              { backgroundColor: theme.action, borderColor: theme.actionBorder },
            ]}>
            <ThemedText style={[styles.hovedKnappTekst, { color: theme.onPrimary }]}>Lag tilbud</ThemedText>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
            Tilbudet kommer i epic 5.
          </ThemedText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TilbakeKnapp({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Tilbake til I dag"
      hitSlop={12}
      style={styles.tilbake}>
      <ThemedText themeColor="textSecondary" style={styles.tilbakeTekst}>
        ← I dag
      </ThemedText>
    </Pressable>
  );
}

function LagreStatus({ status }: { status: Lagrestatus }) {
  const theme = useTheme();
  if (status === 'ingen') return null;
  const tekst = {
    lagrer: 'Lagrer …',
    lagret: '✓ Lagret på telefonen',
    feil: 'Kunne ikke lagre. Prøv igjen.',
  }[status];
  const farge = status === 'feil' ? theme.danger : status === 'lagret' ? theme.success : theme.textSecondary;
  return (
    <ThemedText type="small" style={{ color: farge }} accessibilityLiveRegion="polite">
      {tekst}
    </ThemedText>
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
  tilbake: {
    alignSelf: 'flex-start',
  },
  tilbakeTekst: {
    fontSize: 15,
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
  prioritert: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 700,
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
