/**
 * Sender tilbudet til kunden på SMS (epic 6), fra appen sin side.
 *
 * Appen sender ikke SMS selv. Den kaller vår egen server (src/app/api/tilbud/send+api.ts),
 * som lager koden og sender SMS-ene gjennom LINK Mobility. Slik ligger nøkkelen til
 * SMS-tjenesten bare på serveren og aldri i appen.
 *
 * Under utvikling svarer Expo-serveren i codespacet på adressen. På telefonen gjør
 * Expo om «/api/…» til full adresse (tunnel-adressen) automatisk.
 */

import type { Kunde } from '@/data/oppdrag';
import { lesKvittering, type SmsKvittering, type Tilbud } from '@/data/tilbud';

/** Hvor lenge vi venter på serveren før vi gir opp */
const TIDSFRIST_MS = 20_000;

/** Sender tilbudet. Gir kvitteringen fra serveren, eller kaster en feil med forklaring på norsk. */
export async function sendTilbudPaSms(tilbud: Tilbud, kunde: Kunde): Promise<SmsKvittering> {
  const avbryt = new AbortController();
  const tidtaker = setTimeout(() => avbryt.abort(), TIDSFRIST_MS);

  let svar: Response;
  try {
    svar = await fetch('/api/tilbud/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        oppdragId: tilbud.oppdragId,
        jobb: tilbud.jobb,
        beskrivelse: tilbud.beskrivelse,
        pris: tilbud.pris,
        oppstart: tilbud.oppstart,
        kunde: { navn: kunde.navn, telefon: kunde.telefon },
      }),
      signal: avbryt.signal,
    });
  } catch {
    throw new Error('Fikk ikke kontakt med serveren. Sjekk nettet og prøv igjen.');
  } finally {
    clearTimeout(tidtaker);
  }

  const data = (await svar.json().catch(() => null)) as ({ feil?: string } & Partial<SmsKvittering>) | null;
  if (!svar.ok) {
    throw new Error(data?.feil ?? `Serveren svarte med en feil (${svar.status}).`);
  }
  const kvittering = lesKvittering(data);
  if (!kvittering) {
    throw new Error('Uventet svar fra serveren.');
  }
  return kvittering;
}
