/**
 * POST /api/tilbud/sjekk-kode (epic 6: «Implementere bekreftelseskode»)
 *
 * Sjekker koden kunden skriver inn. Kundens side (epic 7) bruker denne.
 *
 * Forespørsel: { "tilbudId": "o3-…", "kode": "4827" }
 * Svar:        { "resultat": "riktig" | "feil" | "utlopt" | "sperret" | "ukjent" | "allerede-bekreftet",
 *                "forsokIgjen": 4 }
 *
 * Kunden har 5 forsøk. Deretter sperres tilbudet, og håndverkeren må sende det på nytt.
 */

import { KODE_LENGDE } from '@/data/sms-tekst';
import { sjekkKode } from '@/server/kodelager';

export async function POST(request: Request): Promise<Response> {
  const data = (await request.json().catch(() => null)) as { tilbudId?: unknown; kode?: unknown } | null;
  const tilbudId = typeof data?.tilbudId === 'string' ? data.tilbudId : '';
  const kode = typeof data?.kode === 'string' ? data.kode.trim() : '';

  if (!/^[a-z0-9-]{1,80}$/i.test(tilbudId)) {
    return Response.json({ feil: 'Ugyldig tilbud.' }, { status: 400 });
  }
  if (!new RegExp(`^\\d{${KODE_LENGDE}}$`).test(kode)) {
    return Response.json({ feil: `Koden skal være ${KODE_LENGDE} sifre.` }, { status: 400 });
  }

  return Response.json(await sjekkKode(tilbudId, kode));
}
