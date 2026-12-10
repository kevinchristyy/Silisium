import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { hentTilbudForKunde, type TilbudForKunde } from '@/data/kundesvar';

/** Hvor ofte appen spør serveren om kunden har svart */
const INTERVALL_MS = 10_000;

/**
 * Sjekker om kunden har svart på tilbudet (epic 7).
 *
 * Spør serveren hvert 10. sekund mens skjermen vises, og med en gang appen kommer
 * tilbake fra bakgrunnen. Slutter å spørre når `aktiv` er false, for eksempel når
 * kunden allerede har svart.
 *
 * Varsler når appen er lukket (push) krever mer oppsett og kommer senere.
 */
export function useKundesvar(tilbudId: string | undefined, aktiv: boolean) {
  const [server, setServer] = useState<TilbudForKunde | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!tilbudId || !aktiv) return;
      let avbrutt = false;

      const sjekk = async () => {
        try {
          const svar = await hentTilbudForKunde(tilbudId);
          if (!avbrutt) setServer(svar);
        } catch {
          // Ingen nett eller serveren er nede. Vi prøver igjen ved neste runde.
        }
      };

      void sjekk();
      const tidtaker = setInterval(() => void sjekk(), INTERVALL_MS);
      const lytter = AppState.addEventListener('change', (tilstand) => {
        if (tilstand === 'active') void sjekk();
      });
      return () => {
        avbrutt = true;
        clearInterval(tidtaker);
        lytter.remove();
      };
    }, [tilbudId, aktiv]),
  );

  return server;
}
