/// <reference types="node" />
/**
 * Lagring av sendte tilbud, bekreftelseskoder og kundens svar på serveren (epic 6 og 7).
 *
 * I sprint 2 har vi ingen database ennå. Serveren (Expo-serveren i codespacet)
 * lagrer derfor i en JSON-fil i mappen `.data/`, som ikke sjekkes inn i git.
 * Filen forsvinner hvis codespacet slettes. I sprint 3 bytter vi den ut med en
 * database. Da trenger bare denne filen å endres.
 *
 * Koden lagres aldri i klartekst, bare som hash med salt (se kode.ts).
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { KundeSvar, SvarResultat, TilbudStatusServer } from '@/data/kundesvar';
import { KODE_GYLDIG_DAGER, MAKS_KODEFORSØK } from '@/data/sms-tekst';
import { hashKode, lagKode, lagSalt, likeHasher } from '@/server/kode';

/** Hvor mange nye koder kunden kan be om per tilbud */
export const MAKS_NYE_KODER = 3;
/** Hvor lenge kunden må vente før en ny kode kan sendes */
export const SEKUNDER_MELLOM_KODER = 60;

export type SendtTilbud = {
  tilbudId: string;
  oppdragId: string;
  kundeNavn: string;
  /** Nummeret SMS-ene ble sendt til, «47xxxxxxxx» */
  mottaker: string;
  tilbud: { jobb: string; beskrivelse: string; pris: number; oppstart: string };
  kodeHash: string;
  salt: string;
  /** ISO-tidspunkter */
  opprettet: string;
  utloper: string;
  /** Antall ganger kunden har skrevet feil kode siden siste kode ble sendt */
  feilForsok: number;
  /** Antall nye koder kunden har bedt om */
  nyeKoder: number;
  /** Når siste kode ble sendt */
  sistKodeSendt: string;
  /** Kundens svar, når kunden har svart */
  svar?: KundeSvar;
};

type Lager = Record<string, SendtTilbud>;

function filsti(): string {
  return process.env.KODELAGER_FIL ?? path.join(process.cwd(), '.data', 'sendte-tilbud.json');
}

async function lesLager(): Promise<Lager> {
  try {
    const innhold = await readFile(filsti(), 'utf8');
    const data = JSON.parse(innhold) as unknown;
    return data && typeof data === 'object' ? (data as Lager) : {};
  } catch {
    // Filen finnes ikke ennå, eller er ødelagt: start med tomt lager.
    return {};
  }
}

async function skrivLager(lager: Lager): Promise<void> {
  const fil = filsti();
  await mkdir(path.dirname(fil), { recursive: true });
  // Skriv til en midlertidig fil først, så filen aldri blir halvskrevet.
  const midlertidig = `${fil}.${process.pid}.tmp`;
  await writeFile(midlertidig, JSON.stringify(lager, null, 2), 'utf8');
  await rename(midlertidig, fil);
}

// Alle endringer går i kø, så to forespørsler samtidig ikke overskriver hverandre.
let kø: Promise<unknown> = Promise.resolve();
function iKø<T>(oppgave: () => Promise<T>): Promise<T> {
  const neste = kø.then(oppgave, oppgave);
  kø = neste.catch(() => undefined);
  return neste;
}

function finn(lager: Lager, tilbudId: string): SendtTilbud | undefined {
  if (!Object.hasOwn(lager, tilbudId)) return undefined;
  const sendt = lager[tilbudId];
  // Tilbud lagret før epic 7 mangler noen felt.
  sendt.nyeKoder ??= 0;
  sendt.sistKodeSendt ??= sendt.opprettet;
  return sendt;
}

/** Statusen til et sendt tilbud akkurat nå. */
export function statusFor(sendt: SendtTilbud, nå = new Date()): TilbudStatusServer {
  if (sendt.svar) return sendt.svar.type;
  if (sendt.feilForsok >= MAKS_KODEFORSØK) return 'sperret';
  if (nå.getTime() > new Date(sendt.utloper).getTime()) return 'utlopt';
  return 'venter';
}

/** Lagrer et sendt tilbud med koden (som hash). */
export function lagreSendtTilbud(sendt: SendtTilbud): Promise<void> {
  return iKø(async () => {
    const lager = await lesLager();
    lager[sendt.tilbudId] = sendt;
    await skrivLager(lager);
  });
}

/** Henter et sendt tilbud. */
export async function hentSendtTilbud(tilbudId: string): Promise<SendtTilbud | undefined> {
  return finn(await lesLager(), tilbudId);
}

/**
 * Kunden godtar eller avslår tilbudet med koden fra SMS-en (epic 7).
 *
 * - Riktig kode: svaret lagres. Etter det kan tilbudet ikke besvares på nytt.
 * - Feil kode: teller opp. Etter MAKS_KODEFORSØK feil sperres koden.
 * - Utløpt eller sperret: koden sjekkes ikke. Kunden må be om en ny kode.
 */
export function besvarTilbud(
  tilbudId: string,
  kode: string,
  svar: 'godta' | 'avsla',
  grunn?: string,
  nå = new Date(),
): Promise<{ resultat: SvarResultat; forsokIgjen: number }> {
  return iKø(async () => {
    const lager = await lesLager();
    const sendt = finn(lager, tilbudId);
    if (!sendt) return { resultat: 'ukjent', forsokIgjen: 0 };

    const forsokIgjen = Math.max(0, MAKS_KODEFORSØK - sendt.feilForsok);
    const status = statusFor(sendt, nå);
    if (status === 'godtatt' || status === 'avslatt') return { resultat: 'allerede-besvart', forsokIgjen };
    if (status === 'sperret') return { resultat: 'sperret', forsokIgjen: 0 };
    if (status === 'utlopt') return { resultat: 'utlopt', forsokIgjen };

    const riktig = likeHasher(await hashKode(kode, sendt.salt), sendt.kodeHash);
    if (!riktig) {
      sendt.feilForsok += 1;
      await skrivLager(lager);
      const igjen = Math.max(0, MAKS_KODEFORSØK - sendt.feilForsok);
      return { resultat: igjen === 0 ? 'sperret' : 'feil', forsokIgjen: igjen };
    }

    sendt.svar = {
      type: svar === 'godta' ? 'godtatt' : 'avslatt',
      tidspunkt: nå.toISOString(),
      ...(svar === 'avsla' && grunn ? { grunn } : {}),
    };
    await skrivLager(lager);
    return { resultat: sendt.svar.type, forsokIgjen };
  });
}

/**
 * Lager en ny kode når kunden ber om det, for eksempel fordi koden har gått ut.
 * Svarer med koden og nummeret den skal sendes til, eller en grunn til at det ikke går.
 * Koden lagres som hash før den returneres, så den alltid kan sjekkes når SMS-en kommer frem.
 */
export function lagNyKode(
  tilbudId: string,
  nå = new Date(),
): Promise<
  | { ok: true; kode: string; mottaker: string; gyldigTil: string }
  | { ok: false; grunn: 'ukjent' | 'besvart' | 'for-mange' | 'for-tidlig'; ventSekunder?: number }
> {
  return iKø(async () => {
    const lager = await lesLager();
    const sendt = finn(lager, tilbudId);
    if (!sendt) return { ok: false, grunn: 'ukjent' };
    if (sendt.svar) return { ok: false, grunn: 'besvart' };
    if (sendt.nyeKoder >= MAKS_NYE_KODER) return { ok: false, grunn: 'for-mange' };

    const sidenSist = (nå.getTime() - new Date(sendt.sistKodeSendt).getTime()) / 1000;
    if (sidenSist < SEKUNDER_MELLOM_KODER) {
      return { ok: false, grunn: 'for-tidlig', ventSekunder: Math.ceil(SEKUNDER_MELLOM_KODER - sidenSist) };
    }

    const kode = lagKode();
    sendt.salt = lagSalt();
    sendt.kodeHash = await hashKode(kode, sendt.salt);
    sendt.feilForsok = 0;
    sendt.nyeKoder += 1;
    sendt.sistKodeSendt = nå.toISOString();
    sendt.utloper = new Date(nå.getTime() + KODE_GYLDIG_DAGER * 24 * 60 * 60 * 1000).toISOString();
    await skrivLager(lager);
    return { ok: true, kode, mottaker: sendt.mottaker, gyldigTil: sendt.utloper };
  });
}
