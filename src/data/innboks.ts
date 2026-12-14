/**
 * Det håndverkeren gjør i fanen Meldinger: hvilke meldinger som er lest, svarene
 * i chatten og hva som er gjort med henvendelser (booket befaring eller sendt
 * til en kollega). Selve meldingene ligger i src/data/meldinger.ts.
 *
 * Alt lagres på telefonen, så det er der også etter at appen er lukket.
 * Ingenting sendes til kontoret eller kunden ennå. Det krever en server for
 * meldinger, som ikke er laget.
 *
 * Alle skjermene leser fra den samme innboksen (useInnboks). Når den endres,
 * oppdateres innboksen, chatten, Kalender og tallet på fanen samtidig.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { BEFARING_KLOKKESLETT, hentMelding, type Melding, meldinger } from '@/data/meldinger';
import type { Oppdrag } from '@/data/oppdrag';
import { nesteHverdager } from '@/utils/dato';

/** En melding håndverkeren har skrevet i chatten */
export type Chatmelding = {
  id: string;
  tekst: string;
  /** Når meldingen ble sendt, ISO-tidspunkt */
  tidspunkt: string;
};

/** Hva håndverkeren har gjort med en henvendelse */
export type Henvendelsessvar =
  | { type: 'booket'; dato: string; tid: string; tidspunkt: string }
  | { type: 'videresendt'; til: string; tidspunkt: string };

export type Innboks = {
  /** Meldinger som er åpnet */
  lest: string[];
  /** Svarene håndverkeren har skrevet, per melding */
  chat: Record<string, Chatmelding[]>;
  /** Svar på henvendelser, per melding */
  henvendelser: Record<string, Henvendelsessvar>;
};

const NØKKEL = 'innboks';
/** Så lang kan en melding i chatten være. */
export const MAKS_LENGDE = 500;
/** Så mange svar tas vare på per chat. De eldste forsvinner først. */
const MAKS_PER_CHAT = 100;
/** Id-en til en booket befaring i listene, for eksempel «henvendelse-m1» */
const HENVENDELSE_PREFIKS = 'henvendelse-';

let innboks: Innboks = { lest: [], chat: {}, henvendelser: {} };
let lastet: Promise<void> | null = null;
const lyttere = new Set<() => void>();

function endre(ny: Innboks) {
  innboks = ny;
  lyttere.forEach((lytter) => lytter());
  AsyncStorage.setItem(NØKKEL, JSON.stringify(ny)).catch(() => {});
}

function erTekst(x: unknown): x is string {
  return typeof x === 'string';
}

function lesChat(verdi: unknown): Chatmelding[] {
  if (!Array.isArray(verdi)) return [];
  return verdi.filter(
    (m): m is Chatmelding => !!m && erTekst(m.id) && erTekst(m.tekst) && erTekst(m.tidspunkt),
  );
}

function lesHenvendelsessvar(verdi: unknown): Henvendelsessvar | undefined {
  const s = verdi as Partial<Record<string, unknown>> | null;
  if (!s || !erTekst(s.tidspunkt)) return undefined;
  if (s.type === 'booket' && erTekst(s.dato) && erTekst(s.tid)) {
    return { type: 'booket', dato: s.dato, tid: s.tid, tidspunkt: s.tidspunkt };
  }
  if (s.type === 'videresendt' && erTekst(s.til)) {
    return { type: 'videresendt', til: s.til, tidspunkt: s.tidspunkt };
  }
  return undefined;
}

/** Leser lagrede data. Ødelagte deler hoppes over i stedet for å krasje. */
function lesInnboks(data: unknown): Innboks {
  const d = (data ?? {}) as Partial<Record<keyof Innboks, unknown>>;
  const chat: Innboks['chat'] = {};
  const henvendelser: Innboks['henvendelser'] = {};
  for (const m of meldinger) {
    const svar = lesChat((d.chat as Record<string, unknown> | undefined)?.[m.id]);
    if (svar.length > 0) chat[m.id] = svar;
    const h = lesHenvendelsessvar((d.henvendelser as Record<string, unknown> | undefined)?.[m.id]);
    if (h) henvendelser[m.id] = h;
  }
  return { lest: Array.isArray(d.lest) ? d.lest.filter(erTekst) : [], chat, henvendelser };
}

/** Leser innboksen fra telefonen. Gjøres bare én gang. */
export function lastInnboks(): Promise<void> {
  if (!lastet) {
    lastet = AsyncStorage.getItem(NØKKEL)
      .then((tekst) => {
        innboks = lesInnboks(tekst ? JSON.parse(tekst) : {});
        lyttere.forEach((lytter) => lytter());
      })
      .catch(() => {});
  }
  return lastet;
}

/** Innboksen. Skjermen oppdateres når den endres. */
export function useInnboks(): Innboks {
  useEffect(() => {
    void lastInnboks();
  }, []);
  return useSyncExternalStore(
    (lytter) => {
      lyttere.add(lytter);
      return () => lyttere.delete(lytter);
    },
    () => innboks,
    () => innboks,
  );
}

/** true hvis meldingen ikke er åpnet ennå */
export function erUlest(melding: Melding, i: Innboks): boolean {
  return melding.ulest && !i.lest.includes(melding.id);
}

/** Antall uleste meldinger. Vises som rødt merke på fanen Meldinger. */
export function antallUleste(i: Innboks): number {
  return meldinger.filter((m) => erUlest(m, i)).length;
}

/** Markerer en melding som lest, for eksempel når den åpnes. */
export async function markerLest(id: string): Promise<void> {
  await lastInnboks();
  if (innboks.lest.includes(id)) return;
  endre({ ...innboks, lest: [...innboks.lest, id] });
}

/** Sender et svar i chatten. Tomme meldinger sendes ikke. */
export async function sendChatmelding(meldingId: string, tekst: string): Promise<void> {
  const ryddet = tekst.trim().slice(0, MAKS_LENGDE);
  if (!ryddet) return;
  await lastInnboks();
  const tidspunkt = new Date().toISOString();
  const ny: Chatmelding = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, tekst: ryddet, tidspunkt };
  const tidligere = innboks.chat[meldingId] ?? [];
  endre({
    ...innboks,
    chat: { ...innboks.chat, [meldingId]: [...tidligere, ny].slice(-MAKS_PER_CHAT) },
  });
}

/**
 * Dagen befaringen foreslås: den første hverdagen etter i dag uten oppdrag,
 * altså en dag med ledig kapasitet i Kalender. Er alle de neste tre ukene fulle,
 * foreslås første hverdag.
 */
export function forslagTilBefaring(oppdrag: Oppdrag[], fra = new Date()): string {
  const opptatt = new Set(oppdrag.map((o) => o.dato));
  const dager = nesteHverdager(15, fra);
  return dager.find((dato) => !opptatt.has(dato)) ?? dager[0];
}

/** Booker befaring for en henvendelse. Befaringen vises i Kalender og på «I dag» den dagen. */
export async function bookBefaring(meldingId: string, dato: string, tid = BEFARING_KLOKKESLETT): Promise<void> {
  await lastInnboks();
  const svar: Henvendelsessvar = { type: 'booket', dato, tid, tidspunkt: new Date().toISOString() };
  endre({ ...innboks, henvendelser: { ...innboks.henvendelser, [meldingId]: svar } });
}

/** Sender en henvendelse videre til en kollega. */
export async function sendTilKollega(meldingId: string, til: string): Promise<void> {
  await lastInnboks();
  const svar: Henvendelsessvar = { type: 'videresendt', til, tidspunkt: new Date().toISOString() };
  endre({ ...innboks, henvendelser: { ...innboks.henvendelser, [meldingId]: svar } });
}

/** Angrer bookingen eller videresendingen, så henvendelsen er ny igjen. */
export async function angreHenvendelse(meldingId: string): Promise<void> {
  await lastInnboks();
  if (!innboks.henvendelser[meldingId]) return;
  const henvendelser = { ...innboks.henvendelser };
  delete henvendelser[meldingId];
  endre({ ...innboks, henvendelser });
}

/** Sletter alt i innboksen: lest, svar og henvendelser. Brukes når testdataene nullstilles. */
export async function slettInnboks(): Promise<void> {
  await lastInnboks();
  innboks = { lest: [], chat: {}, henvendelser: {} };
  lyttere.forEach((lytter) => lytter());
  await AsyncStorage.removeItem(NØKKEL);
}

/** Befaringene som er booket fra henvendelser, som oppdrag i listene. */
export function bookedeBefaringer(i: Innboks): Oppdrag[] {
  return Object.entries(i.henvendelser).flatMap(([meldingId, svar]) => {
    const melding = hentMelding(meldingId);
    if (svar.type !== 'booket' || !melding?.kundeId) return [];
    return [
      {
        id: HENVENDELSE_PREFIKS + meldingId,
        kundeId: melding.kundeId,
        type: 'Befaring' as const,
        dato: svar.dato,
        tid: svar.tid,
        beskrivelse: melding.befaring ?? 'Befaring',
        status: 'planlagt' as const,
        merknad: 'ny kunde',
      },
    ];
  });
}

/**
 * Hvis oppdraget er en befaring booket fra en henvendelse, svarer den id-en til meldingen.
 * Brukes for å åpne henvendelsen i stedet for befaringen.
 */
export function meldingIdFraOppdrag(oppdragId: string): string | undefined {
  return oppdragId.startsWith(HENVENDELSE_PREFIKS) ? oppdragId.slice(HENVENDELSE_PREFIKS.length) : undefined;
}
