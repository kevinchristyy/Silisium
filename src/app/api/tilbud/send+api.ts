/**
 * POST /api/tilbud/send (epic 6: SMS-bekreftelse fra kunden)
 *
 * Appen kaller denne når håndverkeren trykker «Send til … på SMS». Serveren:
 *   1. sjekker tilbudet på nytt (stoler ikke bare på appen)
 *   2. lager en bekreftelseskode og lagrer den som hash (se src/server/kode.ts)
 *   3. sender to SMS gjennom LINK Mobility: tilbudet med lenke, og koden for seg
 *
 * Koden sendes aldri tilbake til appen. Bare kunden skal kjenne den.
 * Lenken i SMS-en går til kundens side (src/app/svar/[id].tsx, epic 7).
 *
 * Dette er en API-rute i Expo Router. Den kjører på serveren (Expo-serveren i
 * codespacet), ikke på telefonen. Derfor kan den bruke hemmeligheter som
 * LINK_API_TOKEN uten at de havner i appen.
 */

import { KODE_GYLDIG_DAGER, lagKodeSms, lagTilbudSms } from '@/data/sms-tekst';
import { MAKS_BESKRIVELSE, MAKS_JOBB, MAKS_PRIS, mangler } from '@/data/tilbud-regler';
import { hashKode, lagKode, lagSalt, lagTilbudId } from '@/server/kode';
import { lagreSendtTilbud } from '@/server/kodelager';
import { SmsFeil, sendSms } from '@/server/link-sms';
import { formaterMobilnummer, tilSmsNummer } from '@/utils/telefon';

type Forespørsel = {
  oppdragId: string;
  jobb: string;
  beskrivelse: string;
  pris: number;
  oppstart: string;
  kunde: { navn: string; telefon: string };
};

export async function POST(request: Request): Promise<Response> {
  const data = await request.json().catch(() => null);
  const lest = lesForespørsel(data);
  if ('feil' in lest) {
    return Response.json({ feil: lest.feil }, { status: 400 });
  }
  const { forespørsel, nummer } = lest;

  const nå = new Date();
  const tilbudId = lagTilbudId(forespørsel.oppdragId);
  const kode = lagKode();
  const salt = lagSalt();
  const utloper = new Date(nå.getTime() + KODE_GYLDIG_DAGER * 24 * 60 * 60 * 1000);
  const lenke = `${offentligAdresse(request)}/svar/${tilbudId}`;
  const tilbud = {
    jobb: forespørsel.jobb.trim(),
    beskrivelse: forespørsel.beskrivelse.trim(),
    pris: forespørsel.pris,
    oppstart: forespørsel.oppstart,
  };

  try {
    // Lagre først, så koden alltid kan sjekkes hvis SMS-en kommer frem.
    await lagreSendtTilbud({
      tilbudId,
      oppdragId: forespørsel.oppdragId,
      kundeNavn: forespørsel.kunde.navn.trim(),
      mottaker: nummer,
      tilbud,
      kodeHash: await hashKode(kode, salt),
      salt,
      opprettet: nå.toISOString(),
      utloper: utloper.toISOString(),
      feilForsok: 0,
      nyeKoder: 0,
      sistKodeSendt: nå.toISOString(),
    });

    const tilbudSms = await sendSms(nummer, lagTilbudSms(tilbud, lenke));
    await sendSms(nummer, lagKodeSms(kode));

    return Response.json({
      tilbudId,
      modus: tilbudSms.modus,
      tilTestnummer: tilbudSms.tilTestnummer,
      mottaker: tilbudSms.tilTestnummer
        ? `testnummeret som slutter på ${tilbudSms.mottaker.slice(-3)}`
        : formaterMobilnummer(tilbudSms.mottaker),
      gyldigTil: utloper.toISOString(),
      lenke,
    });
  } catch (feil) {
    if (feil instanceof SmsFeil) {
      return Response.json({ feil: feil.message }, { status: 502 });
    }
    console.error('[SMS] Uventet feil ved sending av tilbud:', feil);
    return Response.json({ feil: 'Noe gikk galt på serveren. Prøv igjen.' }, { status: 500 });
  }
}

/** Sjekker at forespørselen fra appen er gyldig. */
function lesForespørsel(
  data: unknown,
): { forespørsel: Forespørsel; nummer: string } | { feil: string } {
  if (!data || typeof data !== 'object') return { feil: 'Mangler tilbud.' };
  const f = data as Partial<Forespørsel>;
  const kunde = f.kunde && typeof f.kunde === 'object' ? f.kunde : undefined;

  if (typeof f.oppdragId !== 'string' || !/^[a-z0-9-]{1,40}$/i.test(f.oppdragId)) {
    return { feil: 'Ugyldig oppdrag.' };
  }
  if (
    typeof f.jobb !== 'string' ||
    typeof f.beskrivelse !== 'string' ||
    typeof f.oppstart !== 'string' ||
    typeof f.pris !== 'number' ||
    !Number.isInteger(f.pris)
  ) {
    return { feil: 'Tilbudet mangler felt.' };
  }
  if (f.jobb.length > MAKS_JOBB || f.beskrivelse.length > MAKS_BESKRIVELSE || f.pris > MAKS_PRIS) {
    return { feil: 'Tilbudet har for lange tekster eller for høy pris.' };
  }
  const regler = mangler({ jobb: f.jobb, pris: f.pris, oppstart: f.oppstart });
  if (regler.length > 0) return { feil: regler.join(' ') };

  if (!kunde || typeof kunde.navn !== 'string' || kunde.navn.trim() === '' || kunde.navn.length > 60) {
    return { feil: 'Mangler kundens navn.' };
  }
  const nummer = typeof kunde.telefon === 'string' ? tilSmsNummer(kunde.telefon) : undefined;
  if (!nummer) return { feil: 'Kunden har ikke et gyldig norsk mobilnummer.' };

  return {
    forespørsel: {
      oppdragId: f.oppdragId,
      jobb: f.jobb,
      beskrivelse: f.beskrivelse,
      pris: f.pris,
      oppstart: f.oppstart,
      kunde: { navn: kunde.navn, telefon: kunde.telefon as string },
    },
    nummer,
  };
}

/**
 * Adressen kunden kan åpne lenken på, for eksempel tunnel-adressen til codespacet.
 * Kan overstyres med miljøvariabelen KUNDE_LENKE_ADRESSE.
 */
function offentligAdresse(request: Request): string {
  const fast = process.env.KUNDE_LENKE_ADRESSE;
  if (fast) return fast.replace(/\/$/, '');
  const url = new URL(request.url);
  const vert = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
  if (!/^[a-z0-9.:[\]-]+$/i.test(vert)) return url.origin;
  const lokal = /^(localhost|127\.|\d+\.\d+\.\d+\.\d+|\[)/.test(vert);
  const protokoll = request.headers.get('x-forwarded-proto') ?? (lokal ? 'http' : 'https');
  return `${protokoll === 'http' ? 'http' : 'https'}://${vert}`;
}
