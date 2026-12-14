/**
 * Varsler om kundens svar (epic 8: Avtale til håndverkeren).
 *
 * Når en kunde godtar eller avslår et tilbud, får håndverkeren et varsel øverst
 * i appen (src/components/tilbudsvarsel.tsx) og en melding i fanen Meldinger.
 * Varslene lagres på telefonen, så de er der også etter at appen er lukket.
 *
 * Varslene ligger i én liste som alle skjermene leser fra (useVarsler). Når listen
 * endres, oppdateres varselet øverst, Meldinger og tallet på fanen samtidig.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import type { KundeSvar } from '@/data/kundesvar';
import { hentKunde, hentOppdrag } from '@/data/oppdrag';
import { lagreTilbud, type Tilbud } from '@/data/tilbud';

export type Tilbudsvarsel = {
  /** Id-en til det sendte tilbudet. Ett varsel per tilbud. */
  id: string;
  /** Oppdraget (befaringen) tilbudet ble laget på */
  oppdragId: string;
  kundeNavn: string;
  jobb: string;
  type: KundeSvar['type'];
  /** Når kunden svarte, ISO-tidspunkt */
  tidspunkt: string;
  /** true når håndverkeren har sett varselet */
  sett: boolean;
};

const NØKKEL = 'varsler';
/** Så mange varsler tas vare på. De eldste forsvinner først. */
const MAKS_ANTALL = 50;

let varsler: Tilbudsvarsel[] = [];
let lastet: Promise<void> | null = null;
const lyttere = new Set<() => void>();

function endre(nye: Tilbudsvarsel[]) {
  varsler = nye.slice(0, MAKS_ANTALL);
  lyttere.forEach((lytter) => lytter());
  AsyncStorage.setItem(NØKKEL, JSON.stringify(varsler)).catch(() => {});
}

function erVarsel(v: unknown): v is Tilbudsvarsel {
  const x = v as Partial<Tilbudsvarsel> | null;
  return (
    !!x &&
    typeof x.id === 'string' &&
    typeof x.oppdragId === 'string' &&
    typeof x.kundeNavn === 'string' &&
    typeof x.jobb === 'string' &&
    (x.type === 'godtatt' || x.type === 'avslatt') &&
    typeof x.tidspunkt === 'string' &&
    typeof x.sett === 'boolean'
  );
}

/** Leser varslene fra telefonen. Gjøres bare én gang. */
export function lastVarsler(): Promise<void> {
  if (!lastet) {
    lastet = AsyncStorage.getItem(NØKKEL)
      .then((tekst) => {
        const data: unknown = tekst ? JSON.parse(tekst) : [];
        const lagrede = Array.isArray(data) ? data.filter(erVarsel) : [];
        // Ta med varsler som kom før lagringen var lest.
        const nye = varsler.filter((v) => !lagrede.some((l) => l.id === v.id));
        varsler = [...nye, ...lagrede];
        lyttere.forEach((lytter) => lytter());
      })
      .catch(() => {});
  }
  return lastet;
}

/** Alle varsler, nyeste først. Skjermen oppdateres når listen endres. */
export function useVarsler(): Tilbudsvarsel[] {
  useEffect(() => {
    void lastVarsler();
  }, []);
  return useSyncExternalStore(
    (lytter) => {
      lyttere.add(lytter);
      return () => lyttere.delete(lytter);
    },
    () => varsler,
    () => varsler,
  );
}

/** Antall varsler håndverkeren ikke har sett */
export function antallNyeVarsler(liste: Tilbudsvarsel[]): number {
  return liste.filter((v) => !v.sett).length;
}

/**
 * Lagrer kundens svar på tilbudet og lager et varsel.
 * Brukes av alle stedene appen kan få vite om svaret, så varselet kommer bare én gang.
 * `sett` er true når håndverkeren allerede ser svaret, for eksempel på tilbudsskjermen.
 */
export async function registrerKundesvar(tilbud: Tilbud, svar: KundeSvar, sett = false): Promise<void> {
  if (!tilbud.sms) return;
  if (!tilbud.kundeSvar) {
    await lagreTilbud({ ...tilbud, kundeSvar: svar });
  }
  await lastVarsler();
  const o = hentOppdrag(tilbud.oppdragId);
  const kunde = o ? hentKunde(o.kundeId) : undefined;
  const id = tilbud.sms.tilbudId;
  const finnes = varsler.find((v) => v.id === id);
  if (finnes) {
    if (sett && !finnes.sett) markerSett(id);
    return;
  }
  endre([
    {
      id,
      oppdragId: tilbud.oppdragId,
      kundeNavn: kunde?.navn ?? 'Kunden',
      jobb: tilbud.jobb,
      type: svar.type,
      tidspunkt: svar.tidspunkt,
      sett,
    },
    ...varsler,
  ]);
}

/** Markerer ett varsel som sett, så det forsvinner fra toppen av skjermen. */
export function markerSett(id: string) {
  if (varsler.some((v) => v.id === id && !v.sett)) {
    endre(varsler.map((v) => (v.id === id ? { ...v, sett: true } : v)));
  }
}

/** Sletter alle varsler, for eksempel når testdataene nullstilles (src/data/testdata.ts). */
export async function slettAlleVarsler(): Promise<void> {
  // Vent til lagrede varsler er lest, så de ikke kommer tilbake etterpå.
  await lastVarsler();
  varsler = [];
  lyttere.forEach((lytter) => lytter());
  await AsyncStorage.removeItem(NØKKEL);
}

/** Markerer alle varsler som sett, for eksempel når Meldinger åpnes. */
export function markerAlleSett() {
  if (varsler.some((v) => !v.sett)) {
    endre(varsler.map((v) => (v.sett ? v : { ...v, sett: true })));
  }
}
