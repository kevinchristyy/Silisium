/**
 * POST /api/tilbud/[id]/svar (epic 7: godkjenning og avslag)
 *
 * Kunden godtar eller avslår tilbudet med koden fra SMS-en.
 *
 * Forespørsel: { "kode": "4827", "svar": "godta" | "avsla", "grunn": "valgfri tekst ved avslag" }
 * Svar:        { "resultat": "godtatt" | "avslatt" | "feil" | "utlopt" | "sperret" | "ukjent" | "allerede-besvart",
 *                "forsokIgjen": 4 }
 *
 * Kunden har 5 forsøk per kode. Deretter må kunden be om en ny kode.
 */

import { KODE_LENGDE } from '@/data/sms-tekst';
import { besvarTilbud } from '@/server/kodelager';
import { json, lesTilbudId } from '@/server/svar-hjelp';

/** Lengste grunn kunden kan skrive når tilbudet avslås */
const MAKS_GRUNN = 300;

export async function POST(request: Request, params?: Record<string, string>): Promise<Response> {
  const tilbudId = lesTilbudId(request, params);
  if (!tilbudId) return json({ feil: 'Ugyldig tilbud.' }, 400);

  const data = (await request.json().catch(() => null)) as {
    kode?: unknown;
    svar?: unknown;
    grunn?: unknown;
  } | null;
  const kode = typeof data?.kode === 'string' ? data.kode.trim() : '';
  const svar = data?.svar;
  const grunn = typeof data?.grunn === 'string' ? data.grunn.trim().slice(0, MAKS_GRUNN) : undefined;

  if (!new RegExp(`^\\d{${KODE_LENGDE}}$`).test(kode)) {
    return json({ feil: `Koden skal være ${KODE_LENGDE} sifre.` }, 400);
  }
  if (svar !== 'godta' && svar !== 'avsla') {
    return json({ feil: 'Svaret må være «godta» eller «avsla».' }, 400);
  }

  const resultat = await besvarTilbud(tilbudId, kode, svar, grunn || undefined);
  if (resultat.resultat === 'godtatt' || resultat.resultat === 'avslatt') {
    console.log(`[Tilbud] Kunden har ${resultat.resultat === 'godtatt' ? 'godtatt' : 'avslått'} tilbud ${tilbudId}.`);
  }
  return json(resultat);
}
