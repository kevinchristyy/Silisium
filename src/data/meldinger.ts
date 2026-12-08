/**
 * Testdata for fanen Meldinger. Alt er oppdiktet og følger Figma-prototypen.
 * Ikke legg inn ekte kundedata her. Repoet er offentlig.
 */

export type MeldingsType = 'henvendelse' | 'kontoret' | 'påminnelse' | 'kunde';

export type Melding = {
  id: string;
  type: MeldingsType;
  /** Overskriften i innboksen */
  tittel: string;
  /** Første linje av meldingen */
  tekst: string;
  /** Bokstavene i den runde avataren */
  initialer: string;
  /** Fargen på avataren */
  farge: string;
  /** Når meldingen kom, slik den vises i innboksen */
  tid: string;
  ulest: boolean;
};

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
  },
];

/** Antall uleste meldinger. Vises som rødt merke på fanen Meldinger. */
export function antallUleste(): number {
  return meldinger.filter((m) => m.ulest).length;
}
