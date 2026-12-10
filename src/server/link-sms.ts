/**
 * Utsending av SMS gjennom LINK Mobility (epic 6: «Utvikle predefinert SMS-utsendelse»).
 *
 * Bruker LINK sitt «SMS Messaging API»:
 * https://developer.linkmobility.eu/sms-api/rest-api
 *
 * Innstillingene ligger i miljøvariabler (Codespaces-hemmeligheter), aldri i koden:
 *   LINK_API_TOKEN   Access token fra LINK-portalen (API administration → API access data)
 *   SMS_MODUS        «ekte» sender SMS på ordentlig. Alt annet gir testmodus.
 *   SMS_TESTNUMMER   Nummeret ekte SMS sendes til, for eksempel «4791234567»
 *   SMS_AVSENDER     Valgfritt. Avsendernavnet, standard «Nordbygg AS».
 *
 * Tre moduser:
 *   lokal  Ingen LINK_API_TOKEN. Ingenting sendes. SMS-ene skrives ut i terminalen.
 *   test   LINK tar imot SMS-ene og sjekker dem («test: true»), men sender dem ikke.
 *   ekte   SMS-ene sendes, men alltid til SMS_TESTNUMMER og aldri til kunden.
 *
 * Hvorfor aldri til kunden ennå? Appen har ingen innlogging før sprint 3. Uten
 * innlogging kunne hvem som helst med adressen til serveren sendt SMS på vår regning.
 */

import { FIRMANAVN } from '@/data/sms-tekst';
import { formaterMobilnummer, tilSmsNummer } from '@/utils/telefon';

export type SmsModus = 'lokal' | 'test' | 'ekte';

export type SmsResultat = {
  modus: SmsModus;
  /** Nummeret SMS-en faktisk gikk til, «47xxxxxxxx» */
  mottaker: string;
  /** true hvis SMS-en ble sendt til testnummeret i stedet for til kunden */
  tilTestnummer: boolean;
  /** Antall SMS-deler LINK brukte (lange meldinger deles opp) */
  smsAntall: number;
};

export class SmsFeil extends Error {
  constructor(
    melding: string,
    readonly statusKode?: number,
  ) {
    super(melding);
    this.name = 'SmsFeil';
  }
}

const STANDARD_ADRESSE = 'https://api.linkmobility.eu';
/** Øvre grense for SMS-deler per melding, så en lang tekst ikke bruker opp prøveperioden */
const MAKS_SMS_DELER = 4;

/** Feilkodene fra LINK vi kan forklare bedre for håndverkeren og utviklerne */
const FEILTEKSTER: Record<number, string> = {
  4001: 'LINK godtok ikke innloggingen. Sjekk LINK_API_TOKEN.',
  4002: 'Telefonnummeret har feil format.',
  4013: 'Grensen for antall SMS er nådd. Prøveperioden kan være brukt opp.',
  4014: 'LINK godtar ikke IP-adressen til serveren. Skru av «IP restriction» i LINK-portalen.',
  4022: 'LINK nektet tilgang til API-et.',
  4026: 'Meldingen er for lang.',
  4029: 'LINK tillater ikke å sende til dette nummeret.',
  4035: 'Kontoen har ikke lov til å sende SMS.',
};

export function smsModus(): SmsModus {
  if (!process.env.LINK_API_TOKEN) return 'lokal';
  return process.env.SMS_MODUS === 'ekte' ? 'ekte' : 'test';
}

/** Sender én SMS. Kaster SmsFeil hvis det ikke gikk. */
export async function sendSms(kundensNummer: string, tekst: string): Promise<SmsResultat> {
  const modus = smsModus();
  const visTekst = process.env.NODE_ENV !== 'production';

  let mottaker = kundensNummer;
  let tilTestnummer = false;
  if (modus === 'ekte') {
    const testnummer = tilSmsNummer(process.env.SMS_TESTNUMMER ?? '');
    if (!testnummer) {
      throw new SmsFeil('SMS_MODUS=ekte krever et gyldig SMS_TESTNUMMER, for eksempel 4791234567.');
    }
    mottaker = testnummer;
    tilTestnummer = true;
  }

  if (modus === 'lokal') {
    if (visTekst) {
      console.log(`\n[SMS lokal – ingenting sendt] til ${formaterMobilnummer(mottaker)}:\n${tekst}\n`);
    }
    return { modus, mottaker, tilTestnummer, smsAntall: 0 };
  }

  const avsender = process.env.SMS_AVSENDER ?? FIRMANAVN;
  let svar = await kallLink(mottaker, tekst, modus === 'test', avsender);
  if (svar.statusCode === 4003) {
    // Avsendernavnet er ikke godkjent på kontoen. Prøv igjen med kontoens standardavsender.
    console.warn(`[SMS] LINK godtok ikke avsendernavnet «${avsender}». Bruker standardavsender.`);
    svar = await kallLink(mottaker, tekst, modus === 'test', undefined);
  }
  if (svar.statusCode !== 2000 && svar.statusCode !== 2001) {
    const forklaring = FEILTEKSTER[svar.statusCode] ?? svar.statusMessage ?? 'Ukjent feil';
    throw new SmsFeil(`SMS-en ble ikke sendt (LINK ${svar.statusCode}): ${forklaring}`, svar.statusCode);
  }

  if (modus === 'test' && visTekst) {
    console.log(`\n[SMS testmodus – godtatt av LINK, ikke sendt] til ${formaterMobilnummer(mottaker)}:\n${tekst}\n`);
  } else if (modus === 'ekte') {
    // Ikke skriv ut teksten: den kan inneholde en ekte kode.
    console.log(`[SMS] Sendt til testnummeret (${svar.smsCount ?? 1} SMS).`);
  }

  return { modus, mottaker, tilTestnummer, smsAntall: svar.smsCount ?? 1 };
}

type LinkSvar = { statusCode: number; statusMessage?: string; smsCount?: number };

async function kallLink(mottaker: string, tekst: string, test: boolean, avsender: string | undefined) {
  const adresse = (process.env.LINK_API_URL ?? STANDARD_ADRESSE).replace(/\/$/, '');
  let svar: Response;
  try {
    svar = await fetch(`${adresse}/rest/smsmessaging/text`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.LINK_API_TOKEN}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        recipientAddressList: [mottaker],
        messageContent: tekst,
        contentCategory: 'informational',
        maxSmsPerMessage: MAKS_SMS_DELER,
        test,
        ...(avsender ? { senderAddress: avsender, senderAddressType: 'alphanumeric' } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new SmsFeil('Fikk ikke kontakt med LINK Mobility. Prøv igjen om litt.');
  }
  if (svar.status === 401) {
    throw new SmsFeil(FEILTEKSTER[4001], 4001);
  }
  try {
    return (await svar.json()) as LinkSvar;
  } catch {
    throw new SmsFeil(`Uventet svar fra LINK Mobility (HTTP ${svar.status}).`);
  }
}
