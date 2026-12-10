/**
 * Beløp på norsk.
 *
 * Vi formaterer selv i stedet for å bruke toLocaleString('nb-NO'),
 * slik at teksten blir lik på iPhone, Android og web.
 */

/** «28 000» (mellomrom mellom tusener, uten «kr») */
export function formaterBeløp(beløp: number): string {
  return String(Math.round(beløp)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** «28 000 kr» */
export function formaterKroner(beløp: number): string {
  return `${formaterBeløp(beløp)} kr`;
}

/** Leser et beløp som er skrevet inn, for eksempel «28 000» eller «28000 kr». Alt som ikke er sifre ignoreres. */
export function lesBeløp(tekst: string): number {
  const sifre = tekst.replace(/\D/g, '');
  return sifre === '' ? 0 : Number(sifre);
}
