/**
 * Kundens svar på tilbudet (epic 7: Godta eller avslå tilbud).
 *
 * Både kundens side (src/app/svar/[id].tsx) og håndverkerens app bruker disse
 * funksjonene. De snakker med serveren (src/app/api/tilbud/[id]/…), som lagrer
 * svaret. Slik får håndverkerens app vite at kunden har svart.
 *
 * Filen brukes også av serveren for typene, så den må ikke importere noe som bare
 * finnes på telefonen.
 */

/** Hvor langt tilbudet har kommet, sett fra serveren */
export type TilbudStatusServer = 'venter' | 'godtatt' | 'avslatt' | 'utlopt' | 'sperret';

export type KundeSvar = {
  type: 'godtatt' | 'avslatt';
  /** Når kunden svarte, ISO-tidspunkt */
  tidspunkt: string;
  /** Valgfri grunn når kunden takker nei */
  grunn?: string;
};

/** Det serveren viser om et sendt tilbud. Uten telefonnummer og kode. */
export type TilbudForKunde = {
  tilbudId: string;
  firmanavn: string;
  kundeNavn: string;
  tilbud: { jobb: string; beskrivelse: string; pris: number; oppstart: string };
  status: TilbudStatusServer;
  /** Når koden slutter å gjelde, ISO-tidspunkt */
  gyldigTil: string;
  forsokIgjen: number;
  kanBeOmNyKode: boolean;
  svar: KundeSvar | null;
};

export type SvarResultat =
  | 'godtatt'
  | 'avslatt'
  | 'feil'
  | 'utlopt'
  | 'sperret'
  | 'ukjent'
  | 'allerede-besvart';

const TIDSFRIST_MS = 15_000;

/** fetch med tidsfrist og feilmeldinger på norsk */
async function hent(adresse: string, valg?: RequestInit): Promise<{ status: number; data: unknown }> {
  const avbryt = new AbortController();
  const tidtaker = setTimeout(() => avbryt.abort(), TIDSFRIST_MS);
  try {
    const svar = await fetch(adresse, {
      ...valg,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      signal: avbryt.signal,
    });
    const data = await svar.json().catch(() => null);
    return { status: svar.status, data };
  } catch {
    throw new Error('Fikk ikke kontakt med serveren. Sjekk nettet og prøv igjen.');
  } finally {
    clearTimeout(tidtaker);
  }
}

function feilmelding(data: unknown, reserve: string): string {
  const feil = (data as { feil?: unknown } | null)?.feil;
  return typeof feil === 'string' ? feil : reserve;
}

/** Henter tilbudet og statusen. Svarer `null` hvis tilbudet ikke finnes. */
export async function hentTilbudForKunde(tilbudId: string): Promise<TilbudForKunde | null> {
  const { status, data } = await hent(`/api/tilbud/${encodeURIComponent(tilbudId)}`);
  if (status === 404 || status === 400) return null;
  if (status !== 200 || !data || typeof data !== 'object') {
    throw new Error(feilmelding(data, 'Kunne ikke hente tilbudet. Prøv igjen.'));
  }
  return data as TilbudForKunde;
}

/** Kunden godtar eller avslår tilbudet med koden fra SMS-en. */
export async function sendSvar(
  tilbudId: string,
  kode: string,
  svar: 'godta' | 'avsla',
  grunn?: string,
): Promise<{ resultat: SvarResultat; forsokIgjen: number }> {
  const { status, data } = await hent(`/api/tilbud/${encodeURIComponent(tilbudId)}/svar`, {
    method: 'POST',
    body: JSON.stringify({ kode, svar, grunn }),
  });
  if (status !== 200) throw new Error(feilmelding(data, 'Kunne ikke sende svaret. Prøv igjen.'));
  return data as { resultat: SvarResultat; forsokIgjen: number };
}

/** Kunden ber om en ny kode på SMS. */
export async function beOmNyKode(tilbudId: string): Promise<{ ok: true } | { ok: false; feil: string }> {
  const { status, data } = await hent(`/api/tilbud/${encodeURIComponent(tilbudId)}/ny-kode`, {
    method: 'POST',
    body: '{}',
  });
  if (status === 200) return { ok: true };
  return { ok: false, feil: feilmelding(data, 'Kunne ikke sende ny kode. Prøv igjen.') };
}
