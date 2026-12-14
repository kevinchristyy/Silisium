/**
 * Det håndverkeren gjør i fanen Meldinger:
 * - hvilke chatter og samtaler som er lest,
 * - svarene i chatten med kontoret,
 * - e-postene til kundene: svar i en samtale og nye samtaler,
 * - hva som er gjort med en henvendelse (booket befaring eller sendt til en kollega).
 *
 * Selve testdataene ligger i src/data/meldinger.ts (kontoret) og src/data/samtaler.ts (kundene).
 *
 * Alt lagres på telefonen, så det er der også etter at appen er lukket.
 * Ingenting sendes til kontoret eller kunden ennå. Det krever en server for
 * meldinger og e-post, som ikke er laget.
 *
 * Alle skjermene leser fra den samme innboksen (useInnboks). Når den endres,
 * oppdateres Meldinger, Kalender og tallet på fanen samtidig.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { BEFARING_KLOKKESLETT, type Kontorchat, kontoret } from '@/data/meldinger';
import { hentKunde, type Oppdrag } from '@/data/oppdrag';
import { hentTestsamtale, type Samtale, testsamtaler } from '@/data/samtaler';
import { nesteHverdager } from '@/utils/dato';

/** En melding håndverkeren har skrevet, i chatten eller som e-post */
export type Utgående = {
  id: string;
  tekst: string;
  /** Når den ble sendt, ISO-tidspunkt */
  tidspunkt: string;
};

/** En samtale håndverkeren har startet med «Ny samtale» */
export type NySamtale = {
  id: string;
  kundeId: string;
  emne: string;
};

/** Hva håndverkeren har gjort med en henvendelse */
export type Henvendelsessvar =
  | { type: 'booket'; dato: string; tid: string; tidspunkt: string }
  | { type: 'videresendt'; til: string; tidspunkt: string };

export type Innboks = {
  /** Chatter og samtaler som er åpnet */
  lest: string[];
  /** Svarene til kontoret, per chat */
  chat: Record<string, Utgående[]>;
  /** E-postene til kundene, per samtale */
  svar: Record<string, Utgående[]>;
  /** Samtaler håndverkeren har startet */
  nye: NySamtale[];
  /** Svar på henvendelser, per samtale */
  henvendelser: Record<string, Henvendelsessvar>;
};

const NØKKEL = 'innboks';
/** Så lang kan en chatmelding være. */
export const MAKS_LENGDE = 500;
/** Så lang kan en e-post være. */
export const MAKS_LENGDE_EPOST = 4000;
/** Så langt kan et emne være. */
export const MAKS_LENGDE_EMNE = 120;
/** Så mange meldinger tas vare på per chat eller samtale. De eldste forsvinner først. */
const MAKS_PER_TRÅD = 100;
/** Id-en til en booket befaring i listene, for eksempel «henvendelse-s-line-berg» */
const HENVENDELSE_PREFIKS = 'henvendelse-';

function tom(): Innboks {
  return { lest: [], chat: {}, svar: {}, nye: [], henvendelser: {} };
}

let innboks: Innboks = tom();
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

function lesUtgående(verdi: unknown): Utgående[] {
  if (!Array.isArray(verdi)) return [];
  return verdi.filter((m): m is Utgående => !!m && erTekst(m.id) && erTekst(m.tekst) && erTekst(m.tidspunkt));
}

function lesPerTråd(verdi: unknown): Record<string, Utgående[]> {
  const ut: Record<string, Utgående[]> = {};
  if (!verdi || typeof verdi !== 'object') return ut;
  for (const [id, liste] of Object.entries(verdi as Record<string, unknown>)) {
    const meldinger = lesUtgående(liste);
    if (meldinger.length > 0) ut[id] = meldinger;
  }
  return ut;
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
  const henvendelser: Innboks['henvendelser'] = {};
  for (const s of testsamtaler) {
    const h = lesHenvendelsessvar((d.henvendelser as Record<string, unknown> | undefined)?.[s.id]);
    if (h && s.henvendelse) henvendelser[s.id] = h;
  }
  const nye = Array.isArray(d.nye)
    ? d.nye.filter(
        (n): n is NySamtale =>
          !!n && erTekst(n.id) && erTekst(n.kundeId) && erTekst(n.emne) && !!hentKunde(n.kundeId),
      )
    : [];
  return {
    lest: Array.isArray(d.lest) ? d.lest.filter(erTekst) : [],
    chat: lesPerTråd(d.chat),
    svar: lesPerTråd(d.svar),
    nye,
    henvendelser,
  };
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

/** true hvis chatten med kontoret ikke er åpnet ennå */
export function erUlestChat(chat: Kontorchat, i: Innboks): boolean {
  return chat.ulest && !i.lest.includes(chat.id);
}

/** true hvis samtalen har en e-post fra kunden som ikke er lest */
export function erUlestSamtale(samtale: Samtale, i: Innboks): boolean {
  return !!samtale.ulest && !i.lest.includes(samtale.id);
}

/** Antall uleste chatter og samtaler. Vises som rødt merke på fanen Meldinger. */
export function antallUleste(i: Innboks): number {
  return (
    kontoret.filter((c) => erUlestChat(c, i)).length + testsamtaler.filter((s) => erUlestSamtale(s, i)).length
  );
}

/** Markerer en chat eller samtale som lest, for eksempel når den åpnes. */
export async function markerLest(id: string): Promise<void> {
  await lastInnboks();
  if (innboks.lest.includes(id)) return;
  endre({ ...innboks, lest: [...innboks.lest, id] });
}

function lagMelding(tekst: string): Utgående {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tekst,
    tidspunkt: new Date().toISOString(),
  };
}

/** Sender et svar i chatten med kontoret. Tomme meldinger sendes ikke. */
export async function sendChatmelding(chatId: string, tekst: string): Promise<void> {
  const ryddet = tekst.trim().slice(0, MAKS_LENGDE);
  if (!ryddet) return;
  await lastInnboks();
  const tidligere = innboks.chat[chatId] ?? [];
  endre({ ...innboks, chat: { ...innboks.chat, [chatId]: [...tidligere, lagMelding(ryddet)].slice(-MAKS_PER_TRÅD) } });
}

/** Svarer på en samtale med en e-post. Tomme e-poster sendes ikke. */
export async function svarPåSamtale(samtaleId: string, tekst: string): Promise<void> {
  const ryddet = tekst.trim().slice(0, MAKS_LENGDE_EPOST);
  if (!ryddet) return;
  await lastInnboks();
  const tidligere = innboks.svar[samtaleId] ?? [];
  endre({ ...innboks, svar: { ...innboks.svar, [samtaleId]: [...tidligere, lagMelding(ryddet)].slice(-MAKS_PER_TRÅD) } });
}

/**
 * Starter en ny samtale med en kunde og sender den første e-posten.
 * Svarer id-en til samtalen, eller `undefined` hvis emne eller melding mangler.
 */
export async function startSamtale(kundeId: string, emne: string, tekst: string): Promise<string | undefined> {
  const ryddetEmne = emne.trim().slice(0, MAKS_LENGDE_EMNE);
  const ryddetTekst = tekst.trim().slice(0, MAKS_LENGDE_EPOST);
  if (!ryddetEmne || !ryddetTekst || !hentKunde(kundeId)) return undefined;
  await lastInnboks();
  const id = `ny-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  endre({
    ...innboks,
    nye: [...innboks.nye, { id, kundeId, emne: ryddetEmne }],
    svar: { ...innboks.svar, [id]: [lagMelding(ryddetTekst)] },
  });
  return id;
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
export async function bookBefaring(samtaleId: string, dato: string, tid = BEFARING_KLOKKESLETT): Promise<void> {
  await lastInnboks();
  const svar: Henvendelsessvar = { type: 'booket', dato, tid, tidspunkt: new Date().toISOString() };
  endre({ ...innboks, henvendelser: { ...innboks.henvendelser, [samtaleId]: svar } });
}

/** Sender en henvendelse videre til en kollega. */
export async function sendTilKollega(samtaleId: string, til: string): Promise<void> {
  await lastInnboks();
  const svar: Henvendelsessvar = { type: 'videresendt', til, tidspunkt: new Date().toISOString() };
  endre({ ...innboks, henvendelser: { ...innboks.henvendelser, [samtaleId]: svar } });
}

/** Angrer bookingen eller videresendingen, så henvendelsen er ny igjen. */
export async function angreHenvendelse(samtaleId: string): Promise<void> {
  await lastInnboks();
  if (!innboks.henvendelser[samtaleId]) return;
  const henvendelser = { ...innboks.henvendelser };
  delete henvendelser[samtaleId];
  endre({ ...innboks, henvendelser });
}

/** Sletter alt i innboksen. Brukes når testdataene nullstilles. */
export async function slettInnboks(): Promise<void> {
  await lastInnboks();
  innboks = tom();
  lyttere.forEach((lytter) => lytter());
  await AsyncStorage.removeItem(NØKKEL);
}

/** Befaringene som er booket fra henvendelser, som oppdrag i listene. */
export function bookedeBefaringer(i: Innboks): Oppdrag[] {
  return Object.entries(i.henvendelser).flatMap(([samtaleId, svar]) => {
    const samtale = hentTestsamtale(samtaleId);
    if (svar.type !== 'booket' || !samtale?.henvendelse) return [];
    return [
      {
        id: HENVENDELSE_PREFIKS + samtaleId,
        kundeId: samtale.kundeId,
        type: 'Befaring' as const,
        dato: svar.dato,
        tid: svar.tid,
        beskrivelse: samtale.henvendelse.befaring,
        status: 'planlagt' as const,
        merknad: 'ny kunde',
      },
    ];
  });
}

/**
 * Hvis oppdraget er en befaring booket fra en henvendelse, svarer den id-en til samtalen.
 * Brukes for å åpne henvendelsen i stedet for befaringen.
 */
export function samtaleIdFraOppdrag(oppdragId: string): string | undefined {
  return oppdragId.startsWith(HENVENDELSE_PREFIKS) ? oppdragId.slice(HENVENDELSE_PREFIKS.length) : undefined;
}
