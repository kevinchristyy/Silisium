/**
 * Små hjelpefunksjoner for datoer på norsk.
 *
 * Vi formaterer selv i stedet for å bruke toLocaleDateString('nb-NO'),
 * slik at teksten blir lik på iPhone, Android og web.
 */

const UKEDAGER = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const UKEDAGER_KORT = ['Søn', 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør'];
const MÅNEDER_KORT = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
const MÅNEDER = [
  'januar',
  'februar',
  'mars',
  'april',
  'mai',
  'juni',
  'juli',
  'august',
  'september',
  'oktober',
  'november',
  'desember',
];

/** Gjør en dato om til «ÅÅÅÅ-MM-DD» etter lokal tid. */
export function tilIsoDato(dato: Date): string {
  const år = dato.getFullYear();
  const måned = String(dato.getMonth() + 1).padStart(2, '0');
  const dag = String(dato.getDate()).padStart(2, '0');
  return `${år}-${måned}-${dag}`;
}

/** Leser «ÅÅÅÅ-MM-DD» som en lokal dato. */
export function fraIsoDato(iso: string): Date {
  const [år, måned, dag] = iso.split('-').map(Number);
  return new Date(år, måned - 1, dag);
}

/** Dagens dato som «ÅÅÅÅ-MM-DD». */
export function idag(): string {
  return tilIsoDato(new Date());
}

/** Datoen et antall dager fra i dag. Negative tall gir dager bakover. */
export function dagerFraIdag(antall: number): string {
  const dato = new Date();
  dato.setDate(dato.getDate() + antall);
  return tilIsoDato(dato);
}

/** «tirsdag 8. des» */
export function formaterDato(iso: string): string {
  const dato = fraIsoDato(iso);
  return `${UKEDAGER[dato.getDay()]} ${dato.getDate()}. ${MÅNEDER_KORT[dato.getMonth()]}`;
}

/** «Tir 8. des» */
export function formaterDatoKort(iso: string): string {
  const dato = fraIsoDato(iso);
  return `${UKEDAGER_KORT[dato.getDay()]} ${dato.getDate()}. ${MÅNEDER_KORT[dato.getMonth()]}`;
}

/** Ukenummer etter ISO 8601, som brukes i Norge. */
export function ukenummer(iso: string): number {
  const dato = fraIsoDato(iso);
  const torsdag = new Date(dato);
  torsdag.setDate(dato.getDate() + 3 - ((dato.getDay() + 6) % 7));
  const førsteTorsdag = new Date(torsdag.getFullYear(), 0, 4);
  const dager = Math.round((torsdag.getTime() - førsteTorsdag.getTime()) / 86400000);
  return 1 + Math.round((dager - 3 + ((førsteTorsdag.getDay() + 6) % 7)) / 7);
}

/** «Uke 50 · desember 2026», som i kalenderen i prototypen */
export function formaterUkeOgMåned(iso: string): string {
  const dato = fraIsoDato(iso);
  return `Uke ${ukenummer(iso)} · ${MÅNEDER[dato.getMonth()]} ${dato.getFullYear()}`;
}
