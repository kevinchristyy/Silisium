/**
 * Felles hjelp for API-rutene under /api/tilbud/[id] (epic 7).
 */

import type { TilbudForKunde } from '@/data/kundesvar';
import { FIRMANAVN, MAKS_KODEFORSØK } from '@/data/sms-tekst';
import { MAKS_NYE_KODER, type SendtTilbud, statusFor } from '@/server/kodelager';

/** Svar som aldri skal mellomlagres, fordi statusen kan endre seg når som helst. */
export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** Henter og sjekker tilbudets id fra adressen. */
export function lesTilbudId(request: Request, params?: Record<string, string | string[]>): string | undefined {
  const fraParams = params?.id;
  let id = typeof fraParams === 'string' ? fraParams : undefined;
  if (!id) {
    // Reserve: les id-en fra adressen, for eksempel /api/tilbud/o3-…/svar
    const deler = new URL(request.url).pathname.split('/');
    id = deler[deler.indexOf('tilbud') + 1];
  }
  return id && /^[a-z0-9-]{1,80}$/i.test(id) ? id : undefined;
}

/**
 * Det kunden og håndverkerens app får se av et sendt tilbud.
 * Ingen telefonnummer, kode eller hash.
 */
export function offentligTilbud(sendt: SendtTilbud, nå = new Date()): TilbudForKunde {
  return {
    tilbudId: sendt.tilbudId,
    firmanavn: FIRMANAVN,
    kundeNavn: sendt.kundeNavn,
    tilbud: sendt.tilbud,
    status: statusFor(sendt, nå),
    gyldigTil: sendt.utloper,
    forsokIgjen: Math.max(0, MAKS_KODEFORSØK - sendt.feilForsok),
    kanBeOmNyKode: !sendt.svar && sendt.nyeKoder < MAKS_NYE_KODER,
    svar: sendt.svar ?? null,
  };
}
