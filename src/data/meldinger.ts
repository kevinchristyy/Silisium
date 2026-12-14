/**
 * Testdata for fanen Meldinger. Alt er oppdiktet og følger Figma-prototypen.
 * Ikke legg inn ekte kundedata her. Repoet er offentlig.
 *
 * Det håndverkeren gjør med meldingene (lest, svar i chatten, booket befaring),
 * lagres på telefonen. Se src/data/innboks.ts.
 */

export type MeldingsType = 'henvendelse' | 'kontoret' | 'påminnelse' | 'kunde';

export type Melding = {
  id: string;
  type: MeldingsType;
  /** Overskriften i innboksen */
  tittel: string;
  /** Selve meldingen. Første linje vises i innboksen. */
  tekst: string;
  /** Bokstavene i den runde avataren */
  initialer: string;
  /** Fargen på avataren */
  farge: string;
  /** Når meldingen kom, slik den vises i innboksen */
  tid: string;
  /** true hvis meldingen er ulest før håndverkeren åpner den */
  ulest: boolean;
  /** Kunden meldingen gjelder, se `kunder` i src/data/oppdrag.ts */
  kundeId?: string;
  /** Oppdraget meldingen gjelder. Da får meldingen knappen «Åpne oppdraget». */
  oppdragId?: string;
  /** Ferdige svar i chatten. Ett trykk sender svaret, så det går med én hånd. */
  hurtigsvar?: string[];
  /** Hva befaringen gjelder, for henvendelser som kan bookes */
  befaring?: string;
};

/** Kollegaen en henvendelse kan sendes videre til */
export const KOLLEGA = 'Per Hagen';

/** Klokkeslettet en befaring fra en henvendelse bookes på */
export const BEFARING_KLOKKESLETT = '10:00';

export const meldinger: Melding[] = [
  {
    id: 'm1',
    type: 'henvendelse',
    tittel: 'Ny henvendelse – Line Berg',
    tekst: 'Bad i Sognsveien 30. Kan dere komme på befaring denne uka?',
    initialer: 'LB',
    farge: '#A32D2D',
    tid: '07:52',
    ulest: true,
    kundeId: 'k-line-berg',
    befaring: 'Befaring av bad',
  },
  {
    id: 'm2',
    type: 'kontoret',
    tittel: 'Kontoret · Mona',
    tekst: 'Kari spør om dere kan komme 12:00 i stedet for 11:30. Passer det?',
    initialer: 'NB',
    farge: '#2B2D5C',
    tid: '09:05',
    ulest: true,
    oppdragId: 'o4',
    hurtigsvar: ['Ja, 12:00 passer', 'På vei', 'Ring meg'],
  },
  {
    id: 'm3',
    type: 'påminnelse',
    tittel: 'Påminnelse',
    tekst: 'Fenn kl. 14:00 – husk membran og fliser.',
    initialer: '!',
    farge: '#8A5A00',
    tid: '06:30',
    ulest: false,
    oppdragId: 'o6',
  },
  {
    id: 'm4',
    type: 'kunde',
    tittel: 'Fenn',
    tekst: 'Takk for i går! Vi sees i dag kl. 14.',
    initialer: 'F',
    farge: '#9A9AA0',
    tid: 'I går',
    ulest: false,
    kundeId: 'k-fenn',
    oppdragId: 'o6',
    hurtigsvar: ['Takk, vi sees!', 'Jeg er litt forsinket'],
  },
];

/** Finner meldingen med en gitt id. */
export function hentMelding(id: string): Melding | undefined {
  return meldinger.find((m) => m.id === id);
}
