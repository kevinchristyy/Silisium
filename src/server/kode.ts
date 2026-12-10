/**
 * Bekreftelseskoden (epic 6: «Implementere bekreftelseskode»).
 *
 * Bare serveren lager og sjekker koder. Koden lagres aldri i klartekst, bare som
 * en hash med eget salt, slik at den ikke kan leses ut av lagringsfilen.
 *
 * Bruker Web Crypto (globalThis.crypto), som finnes både i Node og på EAS Hosting.
 */

import { KODE_LENGDE } from '@/data/sms-tekst';

/** Lager en tilfeldig kode med `lengde` sifre, for eksempel «4827». Ledende nuller er lov. */
export function lagKode(lengde = KODE_LENGDE): string {
  const antall = 10 ** lengde;
  // Forkast tall over den største hele multippelen, så alle koder er like sannsynlige.
  const grense = Math.floor(2 ** 32 / antall) * antall;
  const tall = new Uint32Array(1);
  do {
    crypto.getRandomValues(tall);
  } while (tall[0] >= grense);
  return String(tall[0] % antall).padStart(lengde, '0');
}

/** Tilfeldig salt (16 byte som heksadesimal tekst) */
export function lagSalt(): string {
  return tilHeks(crypto.getRandomValues(new Uint8Array(16)));
}

/** SHA-256 av salt og kode */
export async function hashKode(kode: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${kode}`);
  return tilHeks(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
}

/** Sammenligner to hasher uten å avsløre hvor mange tegn som var like (konstant tid). */
export function likeHasher(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let forskjell = 0;
  for (let i = 0; i < a.length; i++) forskjell |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return forskjell === 0;
}

/**
 * Id for et sendt tilbud, for eksempel «o3-5f2c9a1b7d3e4f60».
 * Den står i lenken kunden får, så den er tilfeldig og vanskelig å gjette.
 */
export function lagTilbudId(oppdragId: string): string {
  return `${oppdragId}-${tilHeks(crypto.getRandomValues(new Uint8Array(8)))}`;
}

function tilHeks(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
