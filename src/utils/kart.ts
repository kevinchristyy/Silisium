/**
 * Hjelpefunksjoner for kartet.
 */

export type Koordinat = { latitude: number; longitude: number };

export type KartUtsnitt = Koordinat & { latitudeDelta: number; longitudeDelta: number };

/** Sentrum av Oslo. Brukes hvis det ikke finnes noen oppdrag å vise. */
const OSLO: KartUtsnitt = {
  latitude: 59.9139,
  longitude: 10.7522,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

/**
 * Regner ut et kartutsnitt som viser alle punktene, med litt luft rundt.
 */
export function beregnUtsnitt(punkter: Koordinat[]): KartUtsnitt {
  if (punkter.length === 0) {
    return OSLO;
  }

  const breddegrader = punkter.map((p) => p.latitude);
  const lengdegrader = punkter.map((p) => p.longitude);
  const minLat = Math.min(...breddegrader);
  const maxLat = Math.max(...breddegrader);
  const minLng = Math.min(...lengdegrader);
  const maxLng = Math.max(...lengdegrader);

  const luft = 1.6;
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * luft, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * luft, 0.01),
  };
}

/** «Storgata 12, 0155 Oslo» */
function fullAdresse(adresse: string, postnummer?: string, poststed?: string) {
  return [adresse, [postnummer, poststed].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

/**
 * Lenke som åpner veibeskrivelse til adressen i Google Maps.
 * Åpner Google Maps-appen hvis den er installert, ellers nettleseren.
 * Trenger ingen API-nøkkel.
 */
export function googleMapsVeibeskrivelse(adresse: string, postnummer?: string, poststed?: string) {
  const mål = fullAdresse(adresse, postnummer, poststed);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mål)}`;
}

/**
 * Lenke som åpner veibeskrivelse med bil til adressen i Apple Maps (bare på iPhone).
 */
export function appleMapsVeibeskrivelse(adresse: string, postnummer?: string, poststed?: string) {
  const mål = fullAdresse(adresse, postnummer, poststed);
  return `https://maps.apple.com/?daddr=${encodeURIComponent(mål)}&dirflg=d`;
}
