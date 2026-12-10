/**
 * Reglene for et tilbud: hva som må være fylt ut før det kan sendes.
 *
 * Ligger i egen fil fordi både appen og serveren bruker dem. Serveren sjekker
 * tilbudet på nytt før SMS-en sendes, og stoler ikke bare på appen.
 * Filen må derfor ikke importere noe som bare finnes på telefonen.
 */

import { fraLokaltTidspunkt } from '@/utils/dato';

/** Hvor mye prisen endres når man trykker − eller + */
export const PRIS_STEG = 500;
/** Høyeste pris appen godtar */
export const MAKS_PRIS = 10_000_000;
/** Klokkeslettet oppstart får hvis ingen annet er valgt */
export const STANDARD_KLOKKESLETT = '08:00';
/** Lengste tekst i feltet «Jobb» */
export const MAKS_JOBB = 80;
/** Lengste tekst i feltet «Beskrivelse» */
export const MAKS_BESKRIVELSE = 500;

type Innhold = { jobb: string; pris: number; oppstart: string };

/** Gjør prisen til et gyldig beløp: hele kroner, mellom 0 og MAKS_PRIS. */
export function begrensPris(pris: number): number {
  if (!Number.isFinite(pris)) return 0;
  return Math.min(MAKS_PRIS, Math.max(0, Math.round(pris)));
}

/**
 * Sjekker om tilbudet kan sendes.
 * Svarer med en liste over det som mangler. Tom liste betyr at alt er i orden.
 */
export function mangler(tilbud: Innhold, nå = new Date()): string[] {
  const feil: string[] = [];
  if (tilbud.jobb.trim() === '') feil.push('Skriv hva jobben gjelder.');
  if (tilbud.pris <= 0) feil.push('Legg inn en pris.');
  const oppstart = fraLokaltTidspunkt(tilbud.oppstart);
  if (!oppstart) feil.push('Velg oppstart.');
  else if (oppstart.getTime() <= nå.getTime()) feil.push('Oppstart har passert. Velg en ny dato.');
  return feil;
}
