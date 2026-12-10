import { useCallback } from 'react';

import { hentTilbud, lagreTilbud, slettTilbud, type Tilbud, tomtTilbud } from '@/data/tilbud';
import { useAutolagring } from '@/hooks/use-autolagring';

/**
 * Henter tilbudet for et oppdrag og lagrer endringer automatisk
 * (se src/hooks/use-autolagring.ts).
 *
 * `send` låser tilbudet (status «sendt») og lagrer med en gang.
 * Selve SMS-en til kunden legges til i epic 6.
 */
export function useTilbud(oppdragId: string) {
  const { data, oppdater, lagreNå, tilbakestill, lastet, status } = useAutolagring<Tilbud>({
    nøkkel: oppdragId,
    tom: () => tomtTilbud(oppdragId),
    hent: () => hentTilbud(oppdragId),
    lagre: lagreTilbud,
  });

  /** Sender tilbudet. Svarer `true` hvis det gikk bra. */
  const send = useCallback(async (): Promise<boolean> => {
    oppdater({
      jobb: data.jobb.trim(),
      beskrivelse: data.beskrivelse.trim(),
      status: 'sendt',
      sendt: new Date().toISOString(),
    });
    const lagret = await lagreNå();
    if (!lagret) {
      // Kunne ikke lagre: la tilbudet være et utkast, så kan håndverkeren prøve igjen.
      oppdater({ status: 'utkast', sendt: undefined });
    }
    return lagret;
  }, [data.jobb, data.beskrivelse, oppdater, lagreNå]);

  /** Sletter tilbudet og starter på nytt. Brukes bare under testing. */
  const slett = useCallback(async () => {
    await slettTilbud(oppdragId);
    tilbakestill();
  }, [oppdragId, tilbakestill]);

  return { tilbud: data, oppdater, send, slett, lastet, status };
}
