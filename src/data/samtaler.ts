/**
 * E-post med kundene. Hver samtale er en e-posttråd med ett emne, slik som i en
 * vanlig e-postapp. Kundesiden i Meldinger viser alle samtalene med en kunde.
 *
 * Samtalene kommer fra tre steder:
 * - testdataene under (tidligere e-poster med kundene),
 * - nye samtaler håndverkeren starter med «Ny samtale» (lagres i src/data/innboks.ts),
 * - tilbud som er sendt på SMS. De blir en tråd «Tilbud: …», og kundens svar kommer i
 *   samme tråd. Da ligger all kontakt med kunden på ett sted.
 *
 * E-postene sendes ikke ennå. De lagres på telefonen, og det står i appen.
 * Alt er oppdiktet, og adressene bruker example.com, som er reservert til eksempler.
 */

import type { Innboks } from '@/data/innboks';
import { hentOppdrag } from '@/data/oppdrag';
import type { Tilbud } from '@/data/tilbud';
import { dagerFraIdag, formaterDato, formaterOppstart, fraLokaltTidspunkt, idag } from '@/utils/dato';
import { formaterKroner } from '@/utils/kroner';

/** Hvordan meldingen ble sendt. Vises i tråden. */
export type Kanal = 'E-post' | 'SMS' | 'Nettside';

export type Epost = {
  id: string;
  /** true hvis kunden skrev den, false hvis håndverkeren skrev den */
  fraKunde: boolean;
  tekst: string;
  /** Når den ble sendt, ISO-tidspunkt */
  tidspunkt: string;
  kanal: Kanal;
};

export type Samtale = {
  id: string;
  kundeId: string;
  emne: string;
  /** E-postene i rekkefølge, eldste først */
  eposter: Epost[];
  /** true hvis den siste e-posten fra kunden er ulest før samtalen åpnes */
  ulest?: boolean;
  /** Oppdraget samtalen gjelder. Da får tråden knappen «Åpne oppdraget». */
  oppdragId?: string;
  /** En ny henvendelse som kan bookes som befaring eller sendes til en kollega */
  henvendelse?: { befaring: string };
};

/** ISO-tidspunkt et antall dager fra i dag, på et gitt klokkeslett. */
function tid(dager: number, klokkeslett: string): string {
  return (fraLokaltTidspunkt(`${dagerFraIdag(dager)}T${klokkeslett}`) ?? new Date()).toISOString();
}

function fraKunde(id: string, dager: number, klokkeslett: string, tekst: string): Epost {
  return { id, fraKunde: true, tekst, tidspunkt: tid(dager, klokkeslett), kanal: 'E-post' };
}

function fraMeg(id: string, dager: number, klokkeslett: string, tekst: string): Epost {
  return { id, fraKunde: false, tekst, tidspunkt: tid(dager, klokkeslett), kanal: 'E-post' };
}

/** Tidligere e-poster med kundene. Datoene regnes ut fra dagens dato. */
export const testsamtaler: Samtale[] = [
  {
    id: 's-line-berg',
    kundeId: 'k-line-berg',
    emne: 'Befaring av bad i Sognsveien 30',
    ulest: true,
    henvendelse: { befaring: 'Befaring av bad' },
    eposter: [
      fraKunde(
        'e1',
        0,
        '07:52',
        'Hei! Vi skal pusse opp badet i Sognsveien 30. Kan dere komme på befaring denne uka?\n\nMvh Line Berg',
      ),
    ],
  },
  {
    id: 's-nilsen',
    kundeId: 'k-nilsen',
    emne: 'Pris på ny garderobe',
    ulest: true,
    oppdragId: 'o5',
    eposter: [
      fraKunde(
        'e1',
        0,
        '07:10',
        'Hei! Hva vil det koste å bygge en garderobe på soverommet? Veggen er ca. 2,5 meter bred.\n\nHilsen Nilsen',
      ),
    ],
  },
  {
    id: 's-kari',
    kundeId: 'k-kari',
    emne: 'Tilbud på nye vinduer',
    ulest: true,
    oppdragId: 'o4',
    eposter: [
      fraMeg(
        'e1',
        -8,
        '15:20',
        'Hei Kari! Her er tilbudet på nye vinduer i stue og soverom, slik vi snakket om. Si fra hvis noe er uklart.\n\nMvh Ola Nordli, Nordbygg AS',
      ),
      fraKunde(
        'e2',
        -1,
        '20:05',
        'Takk for tilbudet! Vi lurer på hvor lang leveringstid det er på vinduene. Kan vi ta det når dere kommer i morgen?\n\nHilsen Kari',
      ),
    ],
  },
  {
    id: 's-fenn',
    kundeId: 'k-fenn',
    emne: 'Nytt gulv i stua',
    oppdragId: 'o6',
    eposter: [
      fraMeg(
        'e1',
        -2,
        '16:00',
        `Hei! Vi starter på gulvet ${formaterDato(idag())} kl. 14:00 og fortsetter dagen etter kl. 08:00.\n\nMvh Ola Nordli, Nordbygg AS`,
      ),
      fraKunde('e2', -1, '18:20', 'Takk! Vi sees i morgen kl. 14.\n\nFenn'),
    ],
  },
  {
    id: 's-hansen',
    kundeId: 'k-hansen',
    emne: 'Oppussing av bad',
    oppdragId: 'o3',
    eposter: [
      fraKunde(
        'e1',
        -6,
        '19:40',
        'Hei! Vi skal pusse opp badet og lurer på om dere kan ta jobben. Badet er ca. 8 kvm. Kan dere komme på befaring?\n\nHilsen Hansen',
      ),
      fraMeg(
        'e2',
        -5,
        '08:12',
        `Hei! Takk for henvendelsen. Vi kan komme på befaring ${formaterDato(idag())} kl. 08:00. Passer det?\n\nMvh Ola Nordli, Nordbygg AS`,
      ),
      fraKunde('e3', -5, '09:30', 'Det passer fint. Vi sees!\n\nHansen'),
    ],
  },
];

/** Finner en samtale i testdataene. */
export function hentTestsamtale(id: string): Samtale | undefined {
  return testsamtaler.find((s) => s.id === id);
}

/** Id-en til tråden for et tilbud, for eksempel «tilbud-o3» */
export function tilbudSamtaleId(oppdragId: string): string {
  return `tilbud-${oppdragId}`;
}

/** Et sendt tilbud som en tråd: tilbudet på SMS, og kundens svar fra nettsiden. */
function tilbudSomSamtale(t: Tilbud): Samtale | undefined {
  const o = hentOppdrag(t.oppdragId);
  if (!o || t.status !== 'sendt' || !t.sendt) return undefined;
  const mottaker = t.sms?.mottaker ?? t.telefon ?? 'kunden';
  const eposter: Epost[] = [
    {
      id: 'tilbud',
      fraKunde: false,
      kanal: 'SMS',
      tidspunkt: t.sendt,
      tekst:
        `Tilbud sendt på SMS til ${mottaker}: ${t.jobb || 'tilbud'}. ` +
        `Fast pris ${formaterKroner(t.pris)} inkl. mva. Oppstart ${formaterOppstart(t.oppstart).toLowerCase()}.` +
        `${t.beskrivelse ? `\n\n${t.beskrivelse}` : ''}\n\nKunden fikk en lenke og en kode for å svare.`,
    },
  ];
  if (t.kundeSvar) {
    eposter.push({
      id: 'svar',
      fraKunde: true,
      kanal: 'Nettside',
      tidspunkt: t.kundeSvar.tidspunkt,
      tekst:
        t.kundeSvar.type === 'godtatt'
          ? 'Godtok tilbudet med koden fra SMS-en.'
          : `Takket nei til tilbudet.${t.kundeSvar.grunn ? `\n\nGrunn: ${t.kundeSvar.grunn}` : ''}`,
    });
  }
  return {
    id: tilbudSamtaleId(t.oppdragId),
    kundeId: o.kundeId,
    emne: `Tilbud: ${t.jobb || 'tilbud'}`,
    oppdragId: t.oppdragId,
    eposter,
  };
}

/** Den siste e-posten i en samtale */
export function sisteEpost(s: Samtale): Epost | undefined {
  return s.eposter[s.eposter.length - 1];
}

/**
 * Alle samtaler med svarene håndverkeren har skrevet, nyeste aktivitet først.
 * `tilbud` er tilbudene på telefonen, se useOppdragsliste.
 */
export function byggSamtaler(innboks: Innboks, tilbud: Tilbud[]): Samtale[] {
  const nye: Samtale[] = innboks.nye.map((n) => ({ id: n.id, kundeId: n.kundeId, emne: n.emne, eposter: [] }));
  const fraTilbud = tilbud.map(tilbudSomSamtale).filter((s): s is Samtale => !!s);

  return [...testsamtaler, ...nye, ...fraTilbud]
    .map((s) => {
      const svar = (innboks.svar[s.id] ?? []).map(
        (m): Epost => ({ id: m.id, fraKunde: false, tekst: m.tekst, tidspunkt: m.tidspunkt, kanal: 'E-post' }),
      );
      const eposter = [...s.eposter, ...svar].sort((a, b) => a.tidspunkt.localeCompare(b.tidspunkt));
      return { ...s, eposter };
    })
    .filter((s) => s.eposter.length > 0)
    .sort((a, b) => (sisteEpost(b)?.tidspunkt ?? '').localeCompare(sisteEpost(a)?.tidspunkt ?? ''));
}
