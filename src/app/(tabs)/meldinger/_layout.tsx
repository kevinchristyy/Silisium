import { Stack } from 'expo-router';

/**
 * Stack inne i fanen «Meldinger»: innboksen, og meldingen som åpnes oppå den.
 * Fanelinjen blir stående mens meldingen er åpen, slik som på «I dag».
 * Skjermene tegner sin egen overskrift og tilbakeknapp, så den innebygde er skjult.
 */
/**
 * Innboksen ligger alltid under en åpen melding, også når meldingen åpnes rett
 * fra Kalender eller en lenke. Da går «← Meldinger» tilbake til innboksen.
 */
export const unstable_settings = {
  anchor: 'index',
};

export default function MeldingerLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
