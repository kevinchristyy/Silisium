/**
 * Tilbud til kunden (epic 5: Tilbudshåndtering).
 *
 * Håndverkeren lager tilbudet rett etter befaringen. Tilbudet lagres på telefonen
 * mens det skrives (status «utkast»), og låses når det sendes (status «sendt»).
 *
 * Alt ligger bare på telefonen. Selve SMS-en med bekreftelseskode til kunden
 * kommer i epic 6, og svaret fra kunden (godta eller avslå) i epic 7.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { fraLokaltTidspunkt, nesteMandag, tilLokaltTidspunkt } from '@/utils/dato';

export type TilbudStatus = 'utkast' | 'sendt';

export type Tilbud = {
  oppdragId: string;
  /** Kort tekst om jobben, for eksempel «Nytt gulv på bad, ca. 8 kvm» */
  jobb: string;
  /** Hva som er med i prisen, for eksempel «Fliser og membran» */
  beskrivelse: string;
  /** Fast pris i hele kroner, inkludert mva. 0 betyr at prisen ikke er fylt ut. */
  pris: number;
  /** Oppstart som lokal tid «ÅÅÅÅ-MM-DDTTT:MM» */
  oppstart: string;
  status: TilbudStatus;
  /** Når tilbudet ble sendt, som ISO-tidspunkt */
  sendt?: string;
  /** Når tilbudet sist ble endret, som ISO-tidspunkt */
  sistEndret?: string;
};

/** Hvor mye prisen endres når man trykker − eller + */
export const PRIS_STEG = 500;
/** Høyeste pris appen godtar */
export const MAKS_PRIS = 10_000_000;
/** Klokkeslettet oppstart får hvis ingen annet er valgt */
export const STANDARD_KLOKKESLETT = '08:00';

const NØKKEL_PREFIKS = 'tilbud:';

/** Et nytt, tomt tilbud. Oppstart foreslås til neste mandag kl. 08:00. */
export function tomtTilbud(oppdragId: string, nå = new Date()): Tilbud {
  return {
    oppdragId,
    jobb: '',
    beskrivelse: '',
    pris: 0,
    oppstart: tilLokaltTidspunkt(nesteMandag(nå), STANDARD_KLOKKESLETT),
    status: 'utkast',
  };
}

/** Gjør prisen til et gyldig beløp: hele kroner, mellom 0 og MAKS_PRIS. */
export function begrensPris(pris: number): number {
  if (!Number.isFinite(pris)) return 0;
  return Math.min(MAKS_PRIS, Math.max(0, Math.round(pris)));
}

/**
 * Sjekker om tilbudet kan sendes.
 * Svarer med en liste over det som mangler. Tom liste betyr at alt er i orden.
 */
export function mangler(tilbud: Tilbud, nå = new Date()): string[] {
  const feil: string[] = [];
  if (tilbud.jobb.trim() === '') feil.push('Skriv hva jobben gjelder.');
  if (tilbud.pris <= 0) feil.push('Legg inn en pris.');
  const oppstart = fraLokaltTidspunkt(tilbud.oppstart);
  if (!oppstart) feil.push('Velg oppstart.');
  else if (oppstart.getTime() <= nå.getTime()) feil.push('Oppstart har passert. Velg en ny dato.');
  return feil;
}

/** Henter tilbudet for et oppdrag. Finnes det ikke, får du et nytt, tomt tilbud. */
export async function hentTilbud(oppdragId: string): Promise<Tilbud> {
  const lagret = await AsyncStorage.getItem(NØKKEL_PREFIKS + oppdragId);
  if (!lagret) {
    return tomtTilbud(oppdragId);
  }
  try {
    const data = JSON.parse(lagret) as Partial<Tilbud>;
    const tomt = tomtTilbud(oppdragId);
    return {
      oppdragId,
      jobb: typeof data.jobb === 'string' ? data.jobb : '',
      beskrivelse: typeof data.beskrivelse === 'string' ? data.beskrivelse : '',
      pris: typeof data.pris === 'number' ? begrensPris(data.pris) : 0,
      oppstart:
        typeof data.oppstart === 'string' && fraLokaltTidspunkt(data.oppstart) ? data.oppstart : tomt.oppstart,
      status: data.status === 'sendt' ? 'sendt' : 'utkast',
      sendt: typeof data.sendt === 'string' ? data.sendt : undefined,
      sistEndret: typeof data.sistEndret === 'string' ? data.sistEndret : undefined,
    };
  } catch {
    // Ødelagte data: start med et tomt tilbud i stedet for å krasje.
    return tomtTilbud(oppdragId);
  }
}

/** Lagrer tilbudet og setter sistEndret til nå. */
export async function lagreTilbud(tilbud: Tilbud): Promise<Tilbud> {
  const oppdatert = { ...tilbud, sistEndret: new Date().toISOString() };
  await AsyncStorage.setItem(NØKKEL_PREFIKS + tilbud.oppdragId, JSON.stringify(oppdatert));
  return oppdatert;
}

/** Sletter tilbudet for et oppdrag. */
export async function slettTilbud(oppdragId: string): Promise<void> {
  await AsyncStorage.removeItem(NØKKEL_PREFIKS + oppdragId);
}
