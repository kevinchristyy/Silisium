/**
 * Testdata for fanen Meldinger: chat med de som sitter på kontoret, og påminnelser.
 * E-post med kundene ligger i src/data/samtaler.ts.
 *
 * Alt er oppdiktet. Ikke legg inn ekte data her, for repoet er offentlig.
 * Det håndverkeren gjør (lest, svar), lagres på telefonen. Se src/data/innboks.ts.
 */

/** En chat med én person på kontoret */
export type Kontorchat = {
  id: string;
  navn: string;
  /** For eksempel «Kundekoordinator» */
  rolle: string;
  /** Bokstavene i den runde avataren */
  initialer: string;
  /** Fargen på avataren */
  farge: string;
  /** Den siste meldingen fra kontoret */
  tekst: string;
  /** Når meldingen kom, slik den vises */
  tid: string;
  /** true hvis meldingen er ulest før håndverkeren åpner chatten */
  ulest: boolean;
  /** Ferdige svar. Ett trykk sender svaret, så det går med én hånd. */
  hurtigsvar: string[];
  /** Oppdraget chatten gjelder. Da får chatten knappen «Åpne oppdraget». */
  oppdragId?: string;
};

/** En påminnelse om et oppdrag. Trykk åpner oppdraget. */
export type Påminnelse = {
  id: string;
  tekst: string;
  tid: string;
  oppdragId: string;
};

/** Kollegaen en henvendelse kan sendes videre til */
export const KOLLEGA = 'Per Hagen';

/** Klokkeslettet en befaring fra en henvendelse bookes på */
export const BEFARING_KLOKKESLETT = '10:00';

export const kontoret: Kontorchat[] = [
  {
    id: 'mona',
    navn: 'Mona',
    rolle: 'Kundekoordinator',
    initialer: 'MO',
    farge: '#2B2D5C',
    tekst: 'Kari spør om dere kan komme 12:00 i stedet for 11:30. Passer det?',
    tid: '09:05',
    ulest: true,
    hurtigsvar: ['Ja, 12:00 passer', 'På vei', 'Ring meg'],
    oppdragId: 'o4',
  },
  {
    id: 'sindre',
    navn: 'Sindre',
    rolle: 'Prosjektleder',
    initialer: 'SI',
    farge: '#0F6E56',
    tekst: 'Husk å føre timene for denne uka innen fredag.',
    tid: '08:15',
    ulest: false,
    hurtigsvar: ['Skal bli', 'Gjør det i kveld'],
  },
];

export const påminnelser: Påminnelse[] = [
  {
    id: 'p1',
    tekst: 'Fenn kl. 14:00 – husk membran og fliser.',
    tid: '06:30',
    oppdragId: 'o6',
  },
];

/** Finner chatten med en gitt id. */
export function hentKontorchat(id: string): Kontorchat | undefined {
  return kontoret.find((c) => c.id === id);
}
