/**
 * GET /api/tilbud/[id] (epic 7)
 *
 * Gir tilbudet og statusen. Brukes av:
 *   - kundens side (src/app/svar/[id].tsx) for å vise tilbudet
 *   - håndverkerens app for å se om kunden har svart
 *
 * Svaret inneholder ikke telefonnummer eller kode.
 */

import { hentSendtTilbud } from '@/server/kodelager';
import { json, lesTilbudId, offentligTilbud } from '@/server/svar-hjelp';

export async function GET(request: Request, params?: Record<string, string>): Promise<Response> {
  const tilbudId = lesTilbudId(request, params);
  if (!tilbudId) return json({ feil: 'Ugyldig tilbud.' }, 400);

  const sendt = await hentSendtTilbud(tilbudId);
  if (!sendt) return json({ feil: 'Fant ikke tilbudet.' }, 404);

  return json(offentligTilbud(sendt));
}
