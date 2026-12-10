/// <reference types="node" />
/**
 * Lagring av sendte tilbud og bekreftelseskoder på serveren (epic 6).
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

import { MAKS_KODEFORSØK } from '@/data/sms-tekst';
import { likeHasher, hashKode } from '@/server/kode';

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
  /** Antall ganger kunden har skrevet feil kode */
  feilForsok: number;
  /** Når kunden skrev riktig kode */
  bekreftet?: string;
};

export type KodeResultat = 'riktig' | 'feil' | 'utlopt' | 'sperret' | 'ukjent' | 'allerede-bekreftet';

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

/** Lagrer et sendt tilbud med koden (som hash). */
export function lagreSendtTilbud(sendt: SendtTilbud): Promise<void> {
  return iKø(async () => {
    const lager = await lesLager();
    lager[sendt.tilbudId] = sendt;
    await skrivLager(lager);
  });
}

/** Henter et sendt tilbud. Brukes av kundens side i epic 7. */
export async function hentSendtTilbud(tilbudId: string): Promise<SendtTilbud | undefined> {
  const lager = await lesLager();
  return Object.hasOwn(lager, tilbudId) ? lager[tilbudId] : undefined;
}

/**
 * Sjekker koden kunden har skrevet inn.
 *
 * - Riktig kode: tilbudet markeres som bekreftet.
 * - Feil kode: teller opp. Etter MAKS_KODEFORSØK feil sperres tilbudet.
 * - Utløpt eller sperret: koden sjekkes ikke i det hele tatt.
 */
export function sjekkKode(
  tilbudId: string,
  kode: string,
  nå = new Date(),
): Promise<{ resultat: KodeResultat; forsokIgjen: number }> {
  return iKø(async () => {
    const lager = await lesLager();
    const sendt = Object.hasOwn(lager, tilbudId) ? lager[tilbudId] : undefined;
    if (!sendt) return { resultat: 'ukjent', forsokIgjen: 0 };

    const forsokIgjen = Math.max(0, MAKS_KODEFORSØK - sendt.feilForsok);
    if (sendt.bekreftet) return { resultat: 'allerede-bekreftet', forsokIgjen };
    if (nå.getTime() > new Date(sendt.utloper).getTime()) return { resultat: 'utlopt', forsokIgjen };
    if (forsokIgjen === 0) return { resultat: 'sperret', forsokIgjen: 0 };

    const riktig = likeHasher(await hashKode(kode, sendt.salt), sendt.kodeHash);
    if (riktig) {
      sendt.bekreftet = nå.toISOString();
      await skrivLager(lager);
      return { resultat: 'riktig', forsokIgjen };
    }

    sendt.feilForsok += 1;
    await skrivLager(lager);
    const igjen = Math.max(0, MAKS_KODEFORSØK - sendt.feilForsok);
    return { resultat: igjen === 0 ? 'sperret' : 'feil', forsokIgjen: igjen };
  });
}
