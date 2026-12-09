import { useCallback, useEffect, useRef, useState } from 'react';

export type Lagrestatus = 'ingen' | 'lagrer' | 'lagret' | 'feil';

/** Hvor lenge vi venter etter siste endring før vi lagrer */
const VENTETID_MS = 500;

type Valg<T> = {
  /** Når nøkkelen endres, hentes dataene på nytt (for eksempel oppdragets id) */
  nøkkel: string;
  /** Tomme data som vises før de lagrede er hentet */
  tom: () => T;
  /** Henter det som er lagret */
  hent: () => Promise<T>;
  /** Lagrer dataene */
  lagre: (data: T) => Promise<unknown>;
};

/**
 * Henter data fra telefonen og lagrer endringer automatisk.
 *
 * Brukes av befaringen (epic 4) og tilbudet (epic 5). Endringer lagres et halvt
 * sekund etter siste endring, og med en gang hvis skjermen lukkes før det.
 * Håndverkeren trenger derfor aldri å trykke «Lagre».
 *
 * `lagreNå` lagrer med en gang og svarer `true` hvis det gikk bra. Den brukes
 * når noe må være lagret før vi går videre, for eksempel når tilbudet sendes.
 */
export function useAutolagring<T extends object>({ nøkkel, tom, hent, lagre }: Valg<T>) {
  const [data, setData] = useState<T>(tom);
  const [lastet, setLastet] = useState(false);
  const [status, setStatus] = useState<Lagrestatus>('ingen');

  // Siste versjon av dataene. Oppdateres med en gang, ikke først ved neste tegning.
  const siste = useRef<T>(data);
  // Endringer som ikke er lagret ennå
  const ulagret = useRef(false);
  const tidtaker = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Funksjonene kan være nye ved hver tegning. Vi bruker alltid de nyeste.
  const funksjoner = useRef({ tom, hent, lagre });
  funksjoner.current = { tom, hent, lagre };

  // Hent det som er lagret når skjermen åpnes.
  useEffect(() => {
    let avbrutt = false;
    setLastet(false);
    funksjoner.current
      .hent()
      .then((lagret) => {
        if (avbrutt) return;
        siste.current = lagret;
        setData(lagret);
      })
      .catch(() => {
        if (!avbrutt) setStatus('feil');
      })
      .finally(() => {
        if (!avbrutt) setLastet(true);
      });
    return () => {
      avbrutt = true;
    };
  }, [nøkkel]);

  const lagreNå = useCallback(async (): Promise<boolean> => {
    if (tidtaker.current) {
      clearTimeout(tidtaker.current);
      tidtaker.current = null;
    }
    if (!ulagret.current) return true;
    ulagret.current = false;
    try {
      await funksjoner.current.lagre(siste.current);
      setStatus('lagret');
      return true;
    } catch {
      ulagret.current = true;
      setStatus('feil');
      return false;
    }
  }, []);

  // Lagre det som eventuelt venter når skjermen lukkes.
  useEffect(() => {
    return () => {
      void lagreNå();
    };
  }, [lagreNå]);

  const oppdater = useCallback(
    (endring: Partial<T>) => {
      const neste = { ...siste.current, ...endring };
      siste.current = neste;
      ulagret.current = true;
      setData(neste);
      setStatus('lagrer');
      if (tidtaker.current) clearTimeout(tidtaker.current);
      tidtaker.current = setTimeout(() => {
        void lagreNå();
      }, VENTETID_MS);
    },
    [lagreNå],
  );

  /** Går tilbake til tomme data uten å lagre. Brukes etter at noe er slettet. */
  const tilbakestill = useCallback(() => {
    if (tidtaker.current) {
      clearTimeout(tidtaker.current);
      tidtaker.current = null;
    }
    const tomme = funksjoner.current.tom();
    siste.current = tomme;
    ulagret.current = false;
    setData(tomme);
    setStatus('ingen');
  }, []);

  return { data, oppdater, lagreNå, tilbakestill, lastet, status };
}
