import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type BefaringBilderProps = {
  bilder: string[];
  onEndre: (bilder: string[]) => void;
};

/** Hvor mange bilder som kan legges til per befaring */
const MAKS_BILDER = 10;

/** Bildekvalitet 0–1. Lavere gir mindre filer, og det holder for en befaring. */
const KVALITET = 0.6;

/**
 * Bilder fra befaringen: ta bilde med kameraet eller velg fra telefonens bilder.
 * Trykk på et bilde for å fjerne det.
 *
 * Personvern: Bilder av kundens hjem er personopplysninger. De lagres bare på telefonen,
 * og appen ber om tilgang til kameraet først når håndverkeren trykker «Ta bilde».
 */
export function BefaringBilder({ bilder, onEndre }: BefaringBilderProps) {
  const theme = useTheme();
  const plassIgjen = MAKS_BILDER - bilder.length;

  const leggTil = (nye: ImagePicker.ImagePickerAsset[]) => {
    const uris = nye.map((a) => a.uri).slice(0, plassIgjen);
    if (uris.length > 0) onEndre([...bilder, ...uris]);
  };

  const taBilde = async () => {
    const tilgang = await ImagePicker.requestCameraPermissionsAsync();
    if (!tilgang.granted) {
      Alert.alert(
        'Ingen tilgang til kameraet',
        'Gi appen tilgang til kameraet i innstillingene på telefonen for å ta bilder.',
      );
      return;
    }
    const resultat = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: KVALITET });
    if (!resultat.canceled) leggTil(resultat.assets);
  };

  const velgBilder = async () => {
    const resultat = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: KVALITET,
      allowsMultipleSelection: true,
      selectionLimit: plassIgjen,
    });
    if (!resultat.canceled) leggTil(resultat.assets);
  };

  const fjern = (uri: string) => {
    Alert.alert('Fjerne bildet?', 'Bildet fjernes fra befaringen.', [
      { text: 'Avbryt', style: 'cancel' },
      {
        text: 'Fjern',
        style: 'destructive',
        onPress: () => onEndre(bilder.filter((b) => b !== uri)),
      },
    ]);
  };

  return (
    <View style={styles.seksjon}>
      <ThemedText type="small" themeColor="textSecondary">
        Bilder ({bilder.length})
      </ThemedText>

      {bilder.length > 0 ? (
        <View style={styles.rutenett}>
          {bilder.map((uri, i) => (
            <Pressable
              key={uri}
              onPress={() => fjern(uri)}
              accessibilityRole="button"
              accessibilityLabel={`Bilde ${i + 1}. Trykk for å fjerne`}>
              <Image
                source={{ uri }}
                style={[styles.bilde, { borderColor: theme.border }]}
                contentFit="cover"
              />
            </Pressable>
          ))}
        </View>
      ) : null}

      {plassIgjen > 0 ? (
        <View style={styles.knapper}>
          <BildeKnapp tekst="Ta bilde" onPress={taBilde} />
          <BildeKnapp tekst="Velg fra bilder" onPress={velgBilder} />
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Du kan legge til opptil {MAKS_BILDER} bilder.
        </ThemedText>
      )}
    </View>
  );
}

function BildeKnapp({ tekst, onPress }: { tekst: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.knapp,
        { borderColor: theme.inputBorder, backgroundColor: theme.background },
        pressed && styles.trykket,
      ]}>
      <ThemedText type="default">{tekst}</ThemedText>
    </Pressable>
  );
}

const BILDE = 76;

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
  rutenett: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  bilde: {
    width: BILDE,
    height: BILDE,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  knapper: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  knapp: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  trykket: {
    opacity: 0.7,
  },
});
