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

/** Klokkeslett som «TT:MM», for eksempel «10:45». */
export function formaterKlokkeslett(dato: Date): string {
  return `${String(dato.getHours()).padStart(2, '0')}:${String(dato.getMinutes()).padStart(2, '0')}`;
}

/** Datoen for neste mandag etter `fra`. Er `fra` en mandag, blir det mandagen uken etter. */
export function nesteMandag(fra = new Date()): string {
  const dato = new Date(fra.getFullYear(), fra.getMonth(), fra.getDate());
  const dagerTil = ((8 - dato.getDay()) % 7) || 7;
  dato.setDate(dato.getDate() + dagerTil);
  return tilIsoDato(dato);
}

/** De neste `antall` hverdagene (mandag–fredag) etter `fra`, som «ÅÅÅÅ-MM-DD». */
export function nesteHverdager(antall: number, fra = new Date()): string[] {
  const dager: string[] = [];
  const dato = new Date(fra.getFullYear(), fra.getMonth(), fra.getDate());
  while (dager.length < antall) {
    dato.setDate(dato.getDate() + 1);
    const ukedag = dato.getDay();
    if (ukedag !== 0 && ukedag !== 6) dager.push(tilIsoDato(dato));
  }
  return dager;
}

/** Setter sammen dato og klokkeslett til lokal tid «ÅÅÅÅ-MM-DDTTT:MM». */
export function tilLokaltTidspunkt(dato: string, klokkeslett: string): string {
  return `${dato}T${klokkeslett}`;
}

/** Leser «ÅÅÅÅ-MM-DDTTT:MM» som lokal tid. Svarer `undefined` hvis teksten ikke er et gyldig tidspunkt. */
export function fraLokaltTidspunkt(tekst: string): Date | undefined {
  const treff = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(tekst);
  if (!treff) return undefined;
  const [år, måned, dag, time, minutt] = treff.slice(1).map(Number);
  const dato = new Date(år, måned - 1, dag, time, minutt);
  // Avvis datoer som ikke finnes, for eksempel 31. februar.
  if (dato.getMonth() !== måned - 1 || dato.getDate() !== dag || time > 23 || minutt > 59) return undefined;
  return dato;
}

/** «Man 14. des, kl. 08:00», som oppstart i tilbudet i prototypen */
export function formaterOppstart(tekst: string): string {
  const dato = fraLokaltTidspunkt(tekst);
  if (!dato) return 'Velg dato og klokkeslett';
  return `${formaterDatoKort(tilIsoDato(dato))}, kl. ${formaterKlokkeslett(dato)}`;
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
