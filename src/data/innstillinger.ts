/**
 * Innstillingene på Meg: påminnelse før neste oppdrag, bransje og språk.
 * Lagres på telefonen, så de er der også etter at appen er lukket.
 *
 * Bransjen vises i profilen øverst på Meg. Casen fra OneDev sier at appen skal
 * kunne tilpasses andre bransjer enn bygg, for eksempel renhold.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

export const BRANSJER = ['Tømrer', 'Elektriker', 'Rørlegger', 'Maler', 'Renhold'] as const;
export type Bransje = (typeof BRANSJER)[number];

/** Hva håndverkeren kalles i profilen for hver bransje */
export const YRKE: Record<Bransje, string> = {
  Tømrer: 'Tømrer',
  Elektriker: 'Elektriker',
  Rørlegger: 'Rørlegger',
  Maler: 'Maler',
  Renhold: 'Renholder',
};

export const SPRÅK = ['Norsk', 'English', 'Polski'] as const;
export type Språk = (typeof SPRÅK)[number];

export type Innstillinger = {
  /** Påminnelse 30 minutter før neste oppdrag */
  påminnelse: boolean;
  bransje: Bransje;
  språk: Språk;
};

/** Hvor lenge før oppdraget påminnelsen kommer */
export const PÅMINNELSE_MINUTTER = 30;

const NØKKEL = 'innstillinger';
const STANDARD: Innstillinger = { påminnelse: true, bransje: 'Tømrer', språk: 'Norsk' };

let innstillinger: Innstillinger = STANDARD;
let lastet: Promise<void> | null = null;
const lyttere = new Set<() => void>();

function lesInnstillinger(data: unknown): Innstillinger {
  const d = (data ?? {}) as Partial<Record<keyof Innstillinger, unknown>>;
  return {
    påminnelse: typeof d.påminnelse === 'boolean' ? d.påminnelse : STANDARD.påminnelse,
    bransje: BRANSJER.includes(d.bransje as Bransje) ? (d.bransje as Bransje) : STANDARD.bransje,
    språk: SPRÅK.includes(d.språk as Språk) ? (d.språk as Språk) : STANDARD.språk,
  };
}

/** Leser innstillingene fra telefonen. Gjøres bare én gang. */
export function lastInnstillinger(): Promise<void> {
  if (!lastet) {
    lastet = AsyncStorage.getItem(NØKKEL)
      .then((tekst) => {
        innstillinger = lesInnstillinger(tekst ? JSON.parse(tekst) : {});
        lyttere.forEach((lytter) => lytter());
      })
      .catch(() => {});
  }
  return lastet;
}

/** Innstillingene. Skjermen oppdateres når de endres. */
export function useInnstillinger(): Innstillinger {
  useEffect(() => {
    void lastInnstillinger();
  }, []);
  return useSyncExternalStore(
    (lytter) => {
      lyttere.add(lytter);
      return () => lyttere.delete(lytter);
    },
    () => innstillinger,
    () => innstillinger,
  );
}

/** Endrer én eller flere innstillinger og lagrer dem. */
export async function endreInnstillinger(endring: Partial<Innstillinger>): Promise<void> {
  await lastInnstillinger();
  innstillinger = { ...innstillinger, ...endring };
  lyttere.forEach((lytter) => lytter());
  await AsyncStorage.setItem(NØKKEL, JSON.stringify(innstillinger)).catch(() => {});
}

/** Setter innstillingene tilbake til standard. Brukes når testdataene nullstilles. */
export async function tilbakestillInnstillinger(): Promise<void> {
  await lastInnstillinger();
  innstillinger = STANDARD;
  lyttere.forEach((lytter) => lytter());
  await AsyncStorage.removeItem(NØKKEL);
}
