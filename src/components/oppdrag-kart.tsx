import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { ThemedText } from '@/components/themed-text';
import { OppdragsFarger, Radius, Spacing } from '@/constants/theme';
import { hentKunde, type Kunde, type Oppdrag } from '@/data/oppdrag';
import { useTheme } from '@/hooks/use-theme';
import { appleMapsVeibeskrivelse, beregnUtsnitt, googleMapsVeibeskrivelse } from '@/utils/kart';

type OppdragKartProps = {
  /** Oppdragene som skal vises på kartet, vanligvis dagens aktive oppdrag */
  oppdrag: Oppdrag[];
};

const LITEN_HØYDE = 220;
const STOR_HØYDE = 420;

/**
 * Kart over oppdragene (epic 3: Oppdrag på kart).
 *
 * Hver kunde får en nål i fargen til oppdragstypen og et navneskilt, slik som i prototypen.
 * Prioriterte oppdrag får ★ i navneskiltet. Trykk på en nål spør om håndverkeren vil åpne
 * veibeskrivelse i Apple Maps eller Google Maps (bare Google Maps på Android).
 *
 * Personvern: Kartet viser bare kundenes adresser, aldri hvor håndverkeren er.
 * Derfor er showsUserLocation av, og appen ber ikke om tilgang til posisjon.
 *
 * Kartet er Apple Maps på iPhone og Google Maps på Android.
 * Webversjonen ligger i oppdrag-kart.web.tsx.
 */
export function OppdragKart({ oppdrag }: OppdragKartProps) {
  const theme = useTheme();
  const [utvidet, setUtvidet] = useState(false);

  const punkter = oppdrag.flatMap((o) => {
    const kunde = hentKunde(o.kundeId);
    return kunde ? [{ oppdrag: o, kunde }] : [];
  });
  const utsnitt = beregnUtsnitt(punkter.map((p) => p.kunde.koordinater));

  return (
    <View
      style={[
        styles.ramme,
        { height: utvidet ? STOR_HØYDE : LITEN_HØYDE, borderColor: theme.border },
      ]}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={utsnitt}
        showsUserLocation={false}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        accessibilityLabel={`Kart med ${punkter.length} oppdrag`}>
        {punkter.map(({ oppdrag: o, kunde }) => (
          <Marker
            key={o.id}
            coordinate={kunde.koordinater}
            anchor={{ x: 0.5, y: 1 }}
            onPress={() => spørOmVeibeskrivelse(o, kunde)}
            accessibilityLabel={`${kunde.navn}, ${kunde.adresse}. Trykk for veibeskrivelse`}>
            <KartNål navn={kunde.navn} farge={OppdragsFarger[o.type].tekst} prioritert={o.prioritert} />
          </Marker>
        ))}
      </MapView>

      <Pressable
        onPress={() => setUtvidet((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={utvidet ? 'Gjør kartet mindre' : 'Utvid kartet'}
        style={({ pressed }) => [
          styles.utvid,
          { backgroundColor: theme.background, borderColor: theme.border },
          pressed && styles.trykket,
        ]}>
        <ThemedText type="small" style={styles.utvidTekst}>
          {utvidet ? 'Mindre' : 'Utvid'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

/**
 * Spør om håndverkeren vil åpne veibeskrivelse til kunden.
 * iPhone: Apple Maps eller Google Maps. Android: Google Maps.
 * Google Maps-lenken åpner appen hvis den er installert, ellers nettleseren.
 */
function spørOmVeibeskrivelse(oppdrag: Oppdrag, kunde: Kunde) {
  const { adresse, postnummer, poststed } = kunde;

  const åpne = (lenke: string) => {
    Linking.openURL(lenke).catch(() =>
      Alert.alert('Kunne ikke åpne kartet', 'Prøv igjen, eller søk opp adressen selv.'),
    );
  };

  const kartvalg =
    Platform.OS === 'ios'
      ? [
          {
            text: 'Apple Maps',
            onPress: () => åpne(appleMapsVeibeskrivelse(adresse, postnummer, poststed)),
          },
          {
            text: 'Google Maps',
            onPress: () => åpne(googleMapsVeibeskrivelse(adresse, postnummer, poststed)),
          },
        ]
      : [
          {
            text: 'Google Maps',
            onPress: () => åpne(googleMapsVeibeskrivelse(adresse, postnummer, poststed)),
          },
        ];

  Alert.alert(
    `${kunde.navn} – ${adresse}`,
    `${oppdrag.tid} · ${oppdrag.type}\nVil du åpne veibeskrivelse?`,
    [...kartvalg, { text: 'Avbryt', style: 'cancel' }],
  );
}

type KartNålProps = {
  navn: string;
  farge: string;
  prioritert?: boolean;
};

/**
 * Hvitt navneskilt over en farget nål. Spissen på nålen står nøyaktig på adressen
 * (anchor x 0.5, y 1 på Marker).
 */
function KartNål({ navn, farge, prioritert }: KartNålProps) {
  return (
    <View style={styles.nål}>
      <View style={styles.skilt}>
        <ThemedText style={styles.skiltTekst}>
          {navn}
          {prioritert ? ' ★' : ''}
        </ThemedText>
      </View>
      <View style={[styles.nålHode, { backgroundColor: farge }]}>
        <View style={styles.nålPrikk} />
      </View>
      <View style={[styles.nålSpiss, { borderTopColor: farge }]} />
    </View>
  );
}

const NÅL = 22;

const styles = StyleSheet.create({
  ramme: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  utvid: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three - Spacing.one,
    paddingVertical: Spacing.half,
  },
  utvidTekst: {
    fontSize: 12,
    lineHeight: 18,
  },
  trykket: {
    opacity: 0.7,
  },
  nål: {
    alignItems: 'center',
  },
  nålHode: {
    width: NÅL,
    height: NÅL,
    borderRadius: NÅL / 2,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nålPrikk: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  nålSpiss: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  skilt: {
    marginBottom: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.small,
    paddingHorizontal: 6,
    paddingVertical: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  skiltTekst: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: 700,
  },
});
