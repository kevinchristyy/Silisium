/**
 * Norske mobilnumre.
 *
 * SMS-tjenesten vil ha numrene i internasjonalt format uten «+», for eksempel
 * «4791234567». I appen skrives de som «912 34 567».
 */

/**
 * Gjør et norsk mobilnummer om til «47xxxxxxxx».
 * Godtar «912 34 567», «+47 912 34 567», «0047...» og «47912 34 567».
 * Svarer `undefined` hvis det ikke er et norsk mobilnummer (8 sifre som begynner på 4 eller 9).
 */
export function tilSmsNummer(telefon: string): string | undefined {
  let sifre = telefon.replace(/[\s-]/g, '');
  if (sifre.startsWith('+')) sifre = sifre.slice(1);
  else if (sifre.startsWith('00')) sifre = sifre.slice(2);
  if (!/^\d+$/.test(sifre)) return undefined;
  if (sifre.length === 10 && sifre.startsWith('47')) sifre = sifre.slice(2);
  if (!/^[49]\d{7}$/.test(sifre)) return undefined;
  return `47${sifre}`;
}

/**
 * Rydder et mobilnummer som håndverkeren har skrevet: «91234567» → «912 34 567».
 * Svarer `undefined` hvis det ikke er et norsk mobilnummer.
 */
export function ryddMobilnummer(telefon: string): string | undefined {
  const nummer = tilSmsNummer(telefon);
  return nummer ? formaterMobilnummer(nummer) : undefined;
}

/** «4791234567» → «912 34 567» */
export function formaterMobilnummer(smsNummer: string): string {
  const sifre = smsNummer.startsWith('47') && smsNummer.length === 10 ? smsNummer.slice(2) : smsNummer;
  return sifre.length === 8 ? `${sifre.slice(0, 3)} ${sifre.slice(3, 5)} ${sifre.slice(5)}` : sifre;
}
