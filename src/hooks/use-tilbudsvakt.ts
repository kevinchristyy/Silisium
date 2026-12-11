import { useEffect } from 'react';
import { AppState } from 'react-native';

import { hentAlleTilbud } from '@/data/avtaler';
import { hentTilbudForKunde } from '@/data/kundesvar';
import { registrerKundesvar } from '@/data/varsler';

/** Hvor ofte appen spør serveren om kundene har svart */
const INTERVALL_MS = 15_000;

/**
 * Følger med på sendte tilbud som ikke er besvart ennå (epic 8: varsel om godkjent tilbud).
 *
 * Kjøres én gang for hele appen (src/app/(tabs)/_layout.tsx). Hvert 15. sekund, og
 * med en gang appen kommer tilbake fra bakgrunnen, spør den serveren om kundene har
 * svart. Når et svar kommer, lagres det, og håndverkeren får et varsel øverst og en
 * melding i Meldinger.
 *
 * Bare tilbud som venter på svar sjekkes, så appen spør ikke serveren når det ikke
 * er noe å vente på. Varsler når appen er lukket (push) krever en server som kan
 * sende dem, og kommer i sprint 3.
 */
export function useTilbudsvakt() {
  useEffect(() => {
    let avbrutt = false;
    let sjekker = false;

    const sjekk = async () => {
      if (sjekker) return;
      sjekker = true;
      try {
        const venter = (await hentAlleTilbud()).filter(
          (t) => t.status === 'sendt' && t.sms && !t.kundeSvar,
        );
        for (const tilbud of venter) {
          if (avbrutt) return;
          const server = await hentTilbudForKunde(tilbud.sms!.tilbudId).catch(() => null);
          if (server?.svar && !avbrutt) {
            await registrerKundesvar(tilbud, server.svar);
          }
        }
      } catch {
        // Prøver igjen ved neste runde.
      } finally {
        sjekker = false;
      }
    };

    void sjekk();
    const tidtaker = setInterval(() => {
      if (AppState.currentState === 'active') void sjekk();
    }, INTERVALL_MS);
    const lytter = AppState.addEventListener('change', (tilstand) => {
      if (tilstand === 'active') void sjekk();
    });
    return () => {
      avbrutt = true;
      clearInterval(tidtaker);
      lytter.remove();
    };
  }, []);
}
