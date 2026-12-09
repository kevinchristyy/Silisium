import { Stack } from 'expo-router';

/**
 * Stack inne i fanen «I dag»: listen over dagens oppdrag, og befaringen som åpnes oppå den.
 * Fanelinjen blir stående mens befaringen er åpen, slik som i prototypen.
 * Skjermene tegner sin egen overskrift og tilbakeknapp, så den innebygde er skjult.
 */
export default function IdagLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
