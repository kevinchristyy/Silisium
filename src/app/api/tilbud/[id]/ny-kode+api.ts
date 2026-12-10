/**
 * POST /api/tilbud/[id]/ny-kode (epic 7)
 *
 * Sender en ny kode til kunden, for eksempel fordi den gamle har gått ut,
 * eller fordi kunden har skrevet feil 5 ganger.
 *
 * Begrensninger, så ingen kan sende SMS i det uendelige eller gjette seg til koden:
 *   - maks 3 nye koder per tilbud
 *   - minst 60 sekunder mellom hver
 *   - koden går alltid til nummeret tilbudet ble sendt til, aldri til et nummer fra forespørselen
 */

import { lagKodeSms } from '@/data/sms-tekst';
import { lagNyKode } from '@/server/kodelager';
import { SmsFeil, sendSms } from '@/server/link-sms';
import { json, lesTilbudId } from '@/server/svar-hjelp';

export async function POST(request: Request, params?: Record<string, string>): Promise<Response> {
  const tilbudId = lesTilbudId(request, params);
  if (!tilbudId) return json({ feil: 'Ugyldig tilbud.' }, 400);

  const ny = await lagNyKode(tilbudId);
  if (!ny.ok) {
    const feil = {
      ukjent: { tekst: 'Fant ikke tilbudet.', status: 404 },
      besvart: { tekst: 'Du har allerede svart på tilbudet.', status: 409 },
      'for-mange': { tekst: 'Du har bedt om for mange nye koder. Ta kontakt med Nordbygg AS.', status: 429 },
      'for-tidlig': { tekst: `Vent ${ny.ventSekunder ?? 60} sekunder før du ber om en ny kode.`, status: 429 },
    }[ny.grunn];
    return json({ feil: feil.tekst }, feil.status);
  }

  try {
    await sendSms(ny.mottaker, lagKodeSms(ny.kode));
  } catch (feil) {
    const tekst = feil instanceof SmsFeil ? feil.message : 'Kunne ikke sende ny kode.';
    return json({ feil: tekst }, 502);
  }
  return json({ ok: true, gyldigTil: ny.gyldigTil });
}
