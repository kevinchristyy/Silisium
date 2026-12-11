import { useCallback } from 'react';

import type { Kunde } from '@/data/oppdrag';
import { sendTilbudPaSms } from '@/data/sms';
import { hentTilbud, lagreTilbud, slettTilbud, type Tilbud, tomtTilbud } from '@/data/tilbud';
import { useAutolagring } from '@/hooks/use-autolagring';

/**
 * Henter tilbudet for et oppdrag og lagrer endringer automatisk
 * (se src/hooks/use-autolagring.ts).
 *
 * `send` sender tilbudet til kunden på SMS (epic 6) og låser det (status «sendt»).
 */
export function useTilbud(oppdragId: string) {
  const { data, oppdater, lagreNå, tilbakestill, lastet, status } = useAutolagring<Tilbud>({
    nøkkel: oppdragId,
    tom: () => tomtTilbud(oppdragId),
    hent: () => hentTilbud(oppdragId),
    lagre: lagreTilbud,
  });

  /**
   * Sender tilbudet til kunden, på nummeret i `kunde.telefon`. Svarer `{ ok: true }` hvis SMS-ene ble sendt,
   * ellers en feilmelding som kan vises til håndverkeren.
   */
  const send = useCallback(
    async (kunde: Kunde): Promise<{ ok: true } | { ok: false; feil: string }> => {
      const ryddet = { ...data, jobb: data.jobb.trim(), beskrivelse: data.beskrivelse.trim() };
      let sms;
      try {
        sms = await sendTilbudPaSms(ryddet, kunde);
      } catch (feil) {
        return { ok: false, feil: feil instanceof Error ? feil.message : 'Kunne ikke sende tilbudet.' };
      }
      // SMS-ene er sendt. Lås tilbudet, også om lagringen på telefonen skulle feile.
      oppdater({ ...ryddet, status: 'sendt', sendt: new Date().toISOString(), telefon: kunde.telefon, sms });
      await lagreNå();
      return { ok: true };
    },
    [data, oppdater, lagreNå],
  );

  /** Sletter tilbudet og starter på nytt. Brukes bare under testing. */
  const slett = useCallback(async () => {
    await slettTilbud(oppdragId);
    tilbakestill();
  }, [oppdragId, tilbakestill]);

  return { tilbud: data, oppdater, send, slett, lastet, status };
}
