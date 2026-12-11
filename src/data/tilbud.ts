/**
 * Tilbud til kunden (epic 5: Tilbudshåndtering).
 *
 * Håndverkeren lager tilbudet rett etter befaringen. Tilbudet lagres på telefonen
 * mens det skrives (status «utkast»), og låses når det sendes (status «sendt»).
 *
 * Tilbudet lagres på telefonen. Når det sendes, sendes det også til serveren,
 * som sender SMS-ene til kunden (epic 6, se src/data/sms.ts). Svaret fra kunden
 * (godta eller avslå) kommer i epic 7.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KundeSvar } from '@/data/kundesvar';
import { begrensPris, STANDARD_KLOKKESLETT } from '@/data/tilbud-regler';
import { fraLokaltTidspunkt, nesteMandag, tilLokaltTidspunkt } from '@/utils/dato';

export type TilbudStatus = 'utkast' | 'sendt';

/** Det serveren svarer når SMS-ene til kunden er sendt (se src/app/api/tilbud/send+api.ts) */
export type SmsKvittering = {
  /** Id-en til det sendte tilbudet på serveren. Står i lenken kunden får. */
  tilbudId: string;
  /** «lokal»: ingenting sendt, «test»: LINK testmodus, «ekte»: sendt på ordentlig */
  modus: 'lokal' | 'test' | 'ekte';
  /** true hvis SMS-ene gikk til testnummeret og ikke til kunden. Bare i tilbud sendt før #11. */
  tilTestnummer: boolean;
  /** Hvem SMS-ene gikk til, slik det skal vises i appen */
  mottaker: string;
  /** Når koden slutter å gjelde, ISO-tidspunkt */
  gyldigTil: string;
  /** Lenken kunden fikk */
  lenke: string;
};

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
  /** Kundens mobilnummer da tilbudet ble sendt, som «912 34 567» */
  telefon?: string;
  /** Svaret fra serveren da SMS-ene ble sendt (epic 6) */
  sms?: SmsKvittering;
  /** Kundens svar, hentet fra serveren (epic 7) */
  kundeSvar?: KundeSvar;
  /** Når tilbudet sist ble endret, som ISO-tidspunkt */
  sistEndret?: string;
};

export { begrensPris, MAKS_PRIS, mangler, PRIS_STEG, STANDARD_KLOKKESLETT } from '@/data/tilbud-regler';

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
      telefon: typeof data.telefon === 'string' ? data.telefon : undefined,
      sms: lesKvittering(data.sms),
      kundeSvar: lesKundeSvar(data.kundeSvar),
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

/** Leser en lagret SMS-kvittering. Svarer `undefined` hvis den mangler eller er ødelagt. */
export function lesKvittering(verdi: unknown): SmsKvittering | undefined {
  if (!verdi || typeof verdi !== 'object') return undefined;
  const k = verdi as Partial<SmsKvittering>;
  if (
    typeof k.tilbudId !== 'string' ||
    (k.modus !== 'lokal' && k.modus !== 'test' && k.modus !== 'ekte') ||
    typeof k.mottaker !== 'string' ||
    typeof k.gyldigTil !== 'string' ||
    typeof k.lenke !== 'string'
  ) {
    return undefined;
  }
  return {
    tilbudId: k.tilbudId,
    modus: k.modus,
    tilTestnummer: k.tilTestnummer === true,
    mottaker: k.mottaker,
    gyldigTil: k.gyldigTil,
    lenke: k.lenke,
  };
}

/** Leser et lagret kundesvar. Svarer `undefined` hvis det mangler eller er ødelagt. */
function lesKundeSvar(verdi: unknown): KundeSvar | undefined {
  if (!verdi || typeof verdi !== 'object') return undefined;
  const svar = verdi as Partial<KundeSvar>;
  if ((svar.type !== 'godtatt' && svar.type !== 'avslatt') || typeof svar.tidspunkt !== 'string') return undefined;
  return {
    type: svar.type,
    tidspunkt: svar.tidspunkt,
    ...(typeof svar.grunn === 'string' && svar.grunn ? { grunn: svar.grunn } : {}),
  };
}
