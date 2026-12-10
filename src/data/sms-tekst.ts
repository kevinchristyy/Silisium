/**
 * Tekstene i SMS-ene kunden får (epic 6: SMS-bekreftelse fra kunden).
 *
 * Kunden får to SMS, slik som i storyboardet og Figma-skjermen «4a · Hansens SMS»:
 *   1. selve tilbudet, med lenke til siden der tilbudet godtas eller avslås
 *   2. bekreftelseskoden i en egen SMS, så kunden vet hvor den finnes
 *
 * Filen brukes både av serveren (som sender SMS-ene) og av appen (som viser
 * en forhåndsvisning). Derfor ligger det ingen hemmeligheter her.
 */

import type { Tilbud } from '@/data/tilbud';
import { formaterOppstart } from '@/utils/dato';
import { formaterKroner } from '@/utils/kroner';

/** Navnet kunden ser som avsender og i teksten. Maks 11 tegn som avsendernavn på SMS. */
export const FIRMANAVN = 'Nordbygg AS';
/** Hvor mange dager koden gjelder */
export const KODE_GYLDIG_DAGER = 7;
/** Hvor mange ganger kunden kan skrive feil kode før tilbudet sperres */
export const MAKS_KODEFORSØK = 5;
/** Antall sifre i koden, som «4827» i prototypen */
export const KODE_LENGDE = 4;

/**
 * Lengste beskrivelse vi tar med i SMS-en. Resten ser kunden på lenken.
 * Vi forkorter med «...» og ikke «…», fordi «…» ikke finnes i SMS-alfabetet
 * og gjør at hver SMS-del bare får plass til 70 tegn i stedet for 160.
 */
const MAKS_BESKRIVELSE_I_SMS = 120;

type TilbudTekst = Pick<Tilbud, 'jobb' | 'beskrivelse' | 'pris' | 'oppstart'>;

/** SMS 1: tilbudet med pris, oppstart og lenke. */
export function lagTilbudSms(tilbud: TilbudTekst, lenke: string): string {
  const beskrivelse = forkort(tilbud.beskrivelse.trim(), MAKS_BESKRIVELSE_I_SMS);
  const oppstart = formaterOppstart(tilbud.oppstart);
  const linjer = [
    `Tilbud fra ${FIRMANAVN}: ${tilbud.jobb.trim()}`,
    beskrivelse,
    `${formaterKroner(tilbud.pris)} inkl. mva (fast pris)`,
    `Oppstart: ${oppstart.charAt(0).toLowerCase()}${oppstart.slice(1)}`,
    'Angreskjema finner du på lenken.',
    `Godta eller avslå med koden din her: ${lenke}`,
  ];
  return linjer.filter((linje) => linje !== '').join('\n');
}

/** SMS 2: koden. Sendes for seg, slik som i storyboardet. */
export function lagKodeSms(kode: string): string {
  return [
    `Din kode: ${kode}`,
    `Koden gjelder i ${KODE_GYLDIG_DAGER} dager. Ikke del den med andre, heller ikke med håndverkeren.`,
  ].join('\n');
}

/** Koden slik den vises i forhåndsvisningen i håndverkerens app: «••••» */
export function skjultKode(): string {
  return '•'.repeat(KODE_LENGDE);
}

function forkort(tekst: string, maks: number): string {
  if (tekst.length <= maks) return tekst;
  return `${tekst.slice(0, maks - 3).trimEnd()}...`;
}
