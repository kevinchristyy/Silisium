/**
 * Avtaler og oppdragsstatus (epic 8: Avtale til håndverkeren).
 *
 * En avtale er et tilbud kunden har godtatt. Den lages ikke for seg, men leses
 * ut av tilbudene som ligger på telefonen (se src/data/tilbud.ts). Da kan ikke
 * avtalen og tilbudet bli uenige.
 *
 * Statusen på et oppdrag følger også tilbudet: tilbud sendt, godtatt eller avslått.
 * Den avtalte jobben blir et nytt oppdrag av typen «Arbeid» på avtalt dato,
 * slik som skjermen «5 · Avtale bekreftet» i prototypen.
 */

import {
  hentKunde,
  hentOppdrag,
  oppdrag as alleOppdrag,
  type Kunde,
  type Oppdrag,
  type OppdragsStatus,
} from '@/data/oppdrag';
import { hentTilbud, type Tilbud } from '@/data/tilbud';

export type Avtale = {
  /** Oppdraget (befaringen) tilbudet ble laget på */
  oppdragId: string;
  kunde: Kunde;
  jobb: string;
  beskrivelse: string;
  /** Fast pris i hele kroner, inkludert mva */
  pris: number;
  /** Avtalt oppstart som lokal tid «ÅÅÅÅ-MM-DDTTT:MM» */
  oppstart: string;
  /** Nummeret tilbudet ble sendt til */
  telefon: string;
  /** Når kunden godtok, ISO-tidspunkt */
  godtatt: string;
};

/** Id-en til den avtalte jobben i listene, for eksempel «avtale-o3» */
const AVTALE_PREFIKS = 'avtale-';

/** Lager avtalen fra et tilbud. Svarer `undefined` hvis kunden ikke har godtatt tilbudet. */
export function avtaleFraTilbud(tilbud: Tilbud): Avtale | undefined {
  if (tilbud.status !== 'sendt' || tilbud.kundeSvar?.type !== 'godtatt') return undefined;
  const o = hentOppdrag(tilbud.oppdragId);
  const kunde = o ? hentKunde(o.kundeId) : undefined;
  if (!kunde) return undefined;
  return {
    oppdragId: tilbud.oppdragId,
    kunde,
    jobb: tilbud.jobb,
    beskrivelse: tilbud.beskrivelse,
    pris: tilbud.pris,
    oppstart: tilbud.oppstart,
    telefon: tilbud.telefon ?? kunde.telefon,
    godtatt: tilbud.kundeSvar.tidspunkt,
  };
}

/** Alle tilbud som er påbegynt eller sendt, ett per oppdrag. */
export async function hentAlleTilbud(): Promise<Tilbud[]> {
  const tilbud = await Promise.all(alleOppdrag.map((o) => hentTilbud(o.id).catch(() => undefined)));
  return tilbud.filter((t): t is Tilbud => !!t?.sistEndret);
}

/** Alle avtaler, sortert etter oppstart. */
export function avtalerFraTilbud(tilbud: Tilbud[]): Avtale[] {
  return tilbud
    .map(avtaleFraTilbud)
    .filter((a): a is Avtale => !!a)
    .sort((a, b) => a.oppstart.localeCompare(b.oppstart));
}

/** Avtalen for et oppdrag, hvis kunden har godtatt tilbudet. */
export async function hentAvtale(oppdragId: string): Promise<Avtale | undefined> {
  return avtaleFraTilbud(await hentTilbud(oppdragId));
}

/** Den avtalte jobben som et oppdrag i listene: «Arbeid» på avtalt dato og klokkeslett. */
export function avtaleSomOppdrag(avtale: Avtale): Oppdrag {
  const [dato, tid] = avtale.oppstart.split('T');
  return {
    id: AVTALE_PREFIKS + avtale.oppdragId,
    kundeId: avtale.kunde.id,
    type: 'Arbeid',
    dato,
    tid,
    beskrivelse: avtale.jobb,
    status: 'planlagt',
  };
}

/**
 * Hvis oppdraget er en avtalt jobb, svarer den id-en til befaringen avtalen kom fra.
 * Brukes for å åpne avtalen i stedet for befaringen.
 */
export function avtaleIdFraOppdrag(oppdragId: string): string | undefined {
  return oppdragId.startsWith(AVTALE_PREFIKS) ? oppdragId.slice(AVTALE_PREFIKS.length) : undefined;
}

/** Statusen på oppdraget, ut fra tilbudet: sendt, godtatt eller avslått. */
export function statusFraTilbud(o: Oppdrag, tilbud: Tilbud | undefined): OppdragsStatus {
  if (!tilbud || tilbud.status !== 'sendt') return o.status;
  if (tilbud.kundeSvar?.type === 'godtatt') return 'tilbud_godtatt';
  if (tilbud.kundeSvar?.type === 'avslatt') return 'tilbud_avslått';
  return 'tilbud_sendt';
}

/**
 * Alle oppdrag med oppdatert status, pluss de avtalte jobbene.
 * Det er dette «I dag» og Kalender viser.
 */
export function oppdragMedAvtaler(tilbud: Tilbud[]): { oppdrag: Oppdrag[]; avtaler: Avtale[] } {
  const tilbudPerOppdrag = new Map(tilbud.map((t) => [t.oppdragId, t]));
  const avtaler = avtalerFraTilbud(tilbud);
  const oppdatert = alleOppdrag.map((o) => {
    const status = statusFraTilbud(o, tilbudPerOppdrag.get(o.id));
    return status === o.status ? o : { ...o, status };
  });
  return { oppdrag: [...oppdatert, ...avtaler.map(avtaleSomOppdrag)], avtaler };
}
