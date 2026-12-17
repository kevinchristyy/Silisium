/**
 * Testdata for OneDev feltapp.
 *
 * Alt her er oppdiktet: kunder, adresser og oppdrag. Kundene har ikke telefonnummer,
 * se `telefon` under.
 * Innholdet følger Figma-prototypen (Nordbygg AS, tømreren Ola Nordli og kundene
 * Hansen, Kari, Nilsen og Fenn). Koordinatene er omtrentlige punkter i Oslo
 * og er bare ment for kartet.
 *
 * Datoene regnes ut fra dagens dato, slik at «I dag» alltid har oppdrag
 * når dere tester appen.
 *
 * Ikke legg inn ekte kundedata her. Repoet er offentlig.
 */

import { dagerFraIdag, idag } from '@/utils/dato';

export type OppdragsType = 'Befaring' | 'Oppfølging' | 'Henvendelse' | 'Arbeid';

export type OppdragsStatus =
  | 'planlagt'
  | 'tilbud_sendt'
  | 'tilbud_godtatt'
  | 'tilbud_avslått'
  | 'ferdig';

export type Kunde = {
  id: string;
  navn: string;
  /**
   * Kundens mobilnummer, som «912 34 567». Tomt i testdataene, fordi oppdiktede numre
   * kan tilhøre ekte personer, og SMS-ene sendes på ordentlig. Håndverkeren legger
   * inn nummeret på befaringen.
   */
  telefon: string;
  /** Kundens e-post. I testdataene brukes example.com, som er reservert til eksempler. */
  epost: string;
  adresse: string;
  postnummer: string;
  poststed: string;
  koordinater: { latitude: number; longitude: number };
};

export type Oppdrag = {
  id: string;
  kundeId: string;
  type: OppdragsType;
  /** Dato som «ÅÅÅÅ-MM-DD» */
  dato: string;
  /** Klokkeslett som «TT:MM» */
  tid: string;
  /** Kort tekst om hva oppdraget gjelder */
  beskrivelse: string;
  status: OppdragsStatus;
  /** Ekstra info i listen, for eksempel «dag 2» */
  merknad?: string;
};

export type Handverker = {
  id: string;
  navn: string;
  initialer: string;
  rolle: string;
  firma: string;
};

/** Den innloggede håndverkeren. Innlogging kommer i en senere sprint. */
export const innloggetHandverker: Handverker = {
  id: 'h1',
  navn: 'Ola Nordli',
  initialer: 'ON',
  rolle: 'Tømrer',
  firma: 'Nordbygg AS',
};

export const kunder: Kunde[] = [
  {
    id: 'k-hansen',
    navn: 'Hansen',
    telefon: '',
    epost: 'hansen@example.com',
    adresse: 'Storgata 12',
    postnummer: '0155',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9136, longitude: 10.7537 },
  },
  {
    id: 'k-kari',
    navn: 'Kari',
    telefon: '',
    epost: 'kari@example.com',
    adresse: 'Granveien 9A',
    postnummer: '0371',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9395, longitude: 10.7238 },
  },
  {
    id: 'k-nilsen',
    navn: 'Nilsen',
    telefon: '',
    epost: 'nilsen@example.com',
    adresse: 'Kirkeveien 45',
    postnummer: '0368',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9298, longitude: 10.7201 },
  },
  {
    id: 'k-fenn',
    navn: 'Fenn',
    telefon: '',
    epost: 'fenn@example.com',
    adresse: 'Hegersgate 5',
    postnummer: '0356',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9227, longitude: 10.7318 },
  },
  {
    id: 'k-berg',
    navn: 'Berg',
    telefon: '',
    epost: 'berg@example.com',
    adresse: 'Thereses gate 8',
    postnummer: '0358',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9256, longitude: 10.7329 },
  },
  {
    id: 'k-lie',
    navn: 'Lie',
    telefon: '',
    epost: 'lie@example.com',
    adresse: 'Ullevålsveien 40',
    postnummer: '0171',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9226, longitude: 10.7419 },
  },
  {
    // Ny kunde fra henvendelsen i Meldinger (src/data/meldinger.ts)
    id: 'k-line-berg',
    navn: 'Line Berg',
    telefon: '',
    epost: 'line.berg@example.com',
    adresse: 'Sognsveien 30',
    postnummer: '0855',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9446, longitude: 10.7283 },
  },
  {
    id: 'k-dahl',
    navn: 'Dahl',
    telefon: '',
    epost: 'dahl@example.com',
    adresse: 'Bogstadveien 20',
    postnummer: '0355',
    poststed: 'Oslo',
    koordinater: { latitude: 59.9255, longitude: 10.7266 },
  },
];

export const oppdrag: Oppdrag[] = [
  // I går
  {
    id: 'o1',
    kundeId: 'k-berg',
    type: 'Arbeid',
    dato: dagerFraIdag(-1),
    tid: '07:30',
    beskrivelse: 'Montere kjøkkenskap',
    status: 'ferdig',
  },
  {
    id: 'o2',
    kundeId: 'k-lie',
    type: 'Befaring',
    dato: dagerFraIdag(-1),
    tid: '13:00',
    beskrivelse: 'Befaring av kjøkken',
    status: 'ferdig',
  },

  // I dag
  {
    id: 'o3',
    kundeId: 'k-hansen',
    type: 'Befaring',
    dato: idag(),
    tid: '08:00',
    beskrivelse: 'Befaring av bad som skal pusses opp',
    status: 'planlagt',
  },
  {
    id: 'o4',
    kundeId: 'k-kari',
    type: 'Oppfølging',
    dato: idag(),
    tid: '11:30',
    beskrivelse: 'Følge opp tilbud på nye vinduer',
    status: 'planlagt',
  },
  {
    id: 'o5',
    kundeId: 'k-nilsen',
    type: 'Henvendelse',
    dato: idag(),
    tid: '12:30',
    beskrivelse: 'Kunden lurer på pris for ny garderobe',
    status: 'planlagt',
  },
  {
    id: 'o6',
    kundeId: 'k-fenn',
    type: 'Arbeid',
    dato: idag(),
    tid: '14:00',
    beskrivelse: 'Legge nytt gulv i stue',
    status: 'planlagt',
  },

  // I morgen
  {
    id: 'o7',
    kundeId: 'k-fenn',
    type: 'Arbeid',
    dato: dagerFraIdag(1),
    tid: '08:00',
    beskrivelse: 'Legge nytt gulv i stue',
    status: 'planlagt',
    merknad: 'dag 2',
  },
  {
    id: 'o8',
    kundeId: 'k-dahl',
    type: 'Befaring',
    dato: dagerFraIdag(1),
    tid: '13:00',
    beskrivelse: 'Befaring av loft som skal bygges om',
    status: 'planlagt',
  },

  // Om to dager
  {
    id: 'o9',
    kundeId: 'k-kari',
    type: 'Arbeid',
    dato: dagerFraIdag(2),
    tid: '08:00',
    beskrivelse: 'Bytte vinduer',
    status: 'planlagt',
  },

  // Neste uke
  {
    id: 'o10',
    kundeId: 'k-lie',
    type: 'Arbeid',
    dato: dagerFraIdag(6),
    tid: '08:00',
    beskrivelse: 'Nytt kjøkken',
    status: 'planlagt',
  },
];

/** Finner oppdraget med en gitt id. */
export function hentOppdrag(oppdragId: string): Oppdrag | undefined {
  return oppdrag.find((o) => o.id === oppdragId);
}

/** Finner kunden med en gitt id. */
export function hentKunde(kundeId: string): Kunde | undefined {
  return kunder.find((kunde) => kunde.id === kundeId);
}

/** Alle oppdrag på en dato, sortert etter klokkeslett. */
export function hentOppdragForDato(dato: string): Oppdrag[] {
  return oppdrag
    .filter((o) => o.dato === dato)
    .sort((a, b) => a.tid.localeCompare(b.tid));
}

/** Dagens oppdrag, sortert etter klokkeslett. */
export function hentDagensOppdrag(): Oppdrag[] {
  return hentOppdragForDato(idag());
}

/**
 * Et oppdrag er aktivt så lenge håndverkeren fortsatt har noe å gjøre med det.
 * Når kunden har godtatt eller avslått tilbudet, eller jobben er ferdig,
 * forsvinner det fra «I dag», slik som i prototypen.
 */
export function erAktivt(o: Oppdrag): boolean {
  return o.status === 'planlagt' || o.status === 'tilbud_sendt';
}

export type Dagsoversikt = {
  /** Oppdrag som gjenstår i dag, sortert etter klokkeslett */
  aktive: Oppdrag[];
  /** Antall oppdrag i dag som allerede er avsluttet */
  antallAvsluttet: number;
};

/** Alt «I dag»-skjermen trenger om dagens oppdrag. */
export function hentDagsoversikt(oppdragIDag: Oppdrag[] = hentDagensOppdrag()): Dagsoversikt {
  const aktive = [...oppdragIDag].sort((a, b) => a.tid.localeCompare(b.tid)).filter(erAktivt);
  return {
    aktive,
    antallAvsluttet: oppdragIDag.length - aktive.length,
  };
}
