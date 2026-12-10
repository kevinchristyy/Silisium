import { useCallback, useEffect, useRef, useState } from 'react';

import { type Befaring, hentBefaring, lagreBefaring, tomBefaring } from '@/data/befaringer';

export type Lagrestatus = 'ingen' | 'lagrer' | 'lagret' | 'feil';

/** Hvor lenge vi venter etter siste tastetrykk før notatet lagres */
const VENTETID_MS = 500;

/**
 * Henter befaringen for et oppdrag og lagrer endringer automatisk.
 *
 * Endringer lagres et halvt sekund etter siste endring, og med en gang hvis
 * skjermen lukkes før det. Håndverkeren trenger derfor aldri å trykke «Lagre».
 */
export function useBefaring(oppdragId: string) {
  const [befaring, setBefaring] = useState<Befaring>(() => tomBefaring(oppdragId));
  const [lastet, setLastet] = useState(false);
  const [status, setStatus] = useState<Lagrestatus>('ingen');

  const venter = useRef<Befaring | null>(null);
  const tidtaker = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hent lagret befaring når skjermen åpnes.
  useEffect(() => {
    let avbrutt = false;
    hentBefaring(oppdragId)
      .then((lagret) => {
        if (!avbrutt) setBefaring(lagret);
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
  }, [oppdragId]);

  const lagreNå = useCallback(async () => {
    if (tidtaker.current) {
      clearTimeout(tidtaker.current);
      tidtaker.current = null;
    }
    const data = venter.current;
    venter.current = null;
    if (!data) return;
    try {
      await lagreBefaring(data);
      setStatus('lagret');
    } catch {
      setStatus('feil');
    }
  }, []);

  // Lagre det som eventuelt venter når skjermen lukkes.
  useEffect(() => {
    return () => {
      void lagreNå();
    };
  }, [lagreNå]);

  const oppdater = useCallback(
    (endring: Partial<Omit<Befaring, 'oppdragId'>>) => {
      setBefaring((forrige) => {
        const neste = { ...forrige, ...endring };
        venter.current = neste;
        return neste;
      });
      setStatus('lagrer');
      if (tidtaker.current) clearTimeout(tidtaker.current);
      tidtaker.current = setTimeout(() => {
        void lagreNå();
      }, VENTETID_MS);
    },
    [lagreNå],
  );

  return { befaring, oppdater, lastet, status };
}
