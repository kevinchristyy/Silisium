/**
 * Lagring av befaringer på telefonen (epic 4: Registrering under befaring).
 *
 * Notat og bilder lagres i AsyncStorage, slik at de ligger der også etter at appen
 * er lukket. Alt ligger bare på telefonen. Ingenting sendes til en server ennå,
 * det kommer med backenden i sprint 3.
 *
 * Bildene lagres som henvisninger (uri) til filene på telefonen, ikke som selve bildet.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Kunde } from '@/data/oppdrag';
import { ryddMobilnummer } from '@/utils/telefon';

export type Befaring = {
  oppdragId: string;
  notat: string;
  /** Henvisninger til bildene på telefonen */
  bilder: string[];
  /**
   * Kundens mobilnummer, hvis håndverkeren har endret det på befaringen, som «912 34 567».
   * Mangler det, brukes nummeret fra oppdraget. Tilbudet sendes på SMS til dette nummeret.
   */
  telefon?: string;
  /** Når befaringen sist ble endret, som ISO-tidspunkt */
  sistEndret?: string;
};

const NØKKEL_PREFIKS = 'befaring:';

export function tomBefaring(oppdragId: string): Befaring {
  return { oppdragId, notat: '', bilder: [] };
}

/** Henter befaringen for et oppdrag. Finnes den ikke, får du en tom befaring. */
export async function hentBefaring(oppdragId: string): Promise<Befaring> {
  const lagret = await AsyncStorage.getItem(NØKKEL_PREFIKS + oppdragId);
  if (!lagret) {
    return tomBefaring(oppdragId);
  }
  try {
    const data = JSON.parse(lagret) as Partial<Befaring>;
    return {
      oppdragId,
      notat: typeof data.notat === 'string' ? data.notat : '',
      bilder: Array.isArray(data.bilder) ? data.bilder.filter((b) => typeof b === 'string') : [],
      telefon: typeof data.telefon === 'string' ? ryddMobilnummer(data.telefon) : undefined,
      sistEndret: typeof data.sistEndret === 'string' ? data.sistEndret : undefined,
    };
  } catch {
    // Ødelagte data: start med en tom befaring i stedet for å krasje.
    return tomBefaring(oppdragId);
  }
}

/** Lagrer befaringen og setter sistEndret til nå. */
export async function lagreBefaring(befaring: Befaring): Promise<Befaring> {
  const oppdatert = { ...befaring, sistEndret: new Date().toISOString() };
  await AsyncStorage.setItem(NØKKEL_PREFIKS + befaring.oppdragId, JSON.stringify(oppdatert));
  return oppdatert;
}

/** Sletter befaringen for et oppdrag. */
export async function slettBefaring(oppdragId: string): Promise<void> {
  await AsyncStorage.removeItem(NØKKEL_PREFIKS + oppdragId);
}

/** Nummeret tilbudet skal sendes til: det endrede nummeret fra befaringen, ellers nummeret fra oppdraget. */
export function kundensTelefon(befaring: Pick<Befaring, 'telefon'>, kunde: Pick<Kunde, 'telefon'>): string {
  return befaring.telefon ?? kunde.telefon;
}
