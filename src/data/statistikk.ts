/**
 * Tallene for «Denne uka» på Meg. De regnes ut fra oppdragene og tilbudene som
 * ligger på telefonen, så de går opp når håndverkeren sender tilbud og kunden svarer.
 */

import type { Oppdrag } from '@/data/oppdrag';
import type { Tilbud } from '@/data/tilbud';
import { leggTilDager, mandagIUka, tilIsoDato, ukenummer } from '@/utils/dato';

export type Ukestatistikk = {
  /** Ukenummeret, for eksempel 51 */
  uke: number;
  /** Befaringer i kalenderen denne uka, også de som er booket fra henvendelser */
  befaringer: number;
  /** Tilbud sendt til kunder denne uka */
  sendteTilbud: number;
  /** Tilbud kunden har godtatt denne uka */
  godtatteTilbud: number;
};

/** Datoen i lokal tid for et ISO-tidspunkt, som «ÅÅÅÅ-MM-DD». */
function lokalDato(iso: string): string {
  return tilIsoDato(new Date(iso));
}

/** Tallene for uka (mandag–søndag) som `iDag` ligger i. */
export function ukestatistikk(oppdrag: Oppdrag[], tilbud: Tilbud[], iDag: string): Ukestatistikk {
  const mandag = mandagIUka(iDag);
  const søndag = leggTilDager(mandag, 6);
  const iUka = (dato: string) => dato >= mandag && dato <= søndag;

  return {
    uke: ukenummer(iDag),
    befaringer: oppdrag.filter((o) => o.type === 'Befaring' && iUka(o.dato)).length,
    sendteTilbud: tilbud.filter((t) => t.status === 'sendt' && !!t.sendt && iUka(lokalDato(t.sendt))).length,
    godtatteTilbud: tilbud.filter(
      (t) => t.kundeSvar?.type === 'godtatt' && iUka(lokalDato(t.kundeSvar.tidspunkt)),
    ).length,
  };
}
