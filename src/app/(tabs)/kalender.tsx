import { Plassholder, Skjerm } from '@/components/skjerm';
import { formaterUkeOgMåned, idag } from '@/utils/dato';

/**
 * Fanen «Kalender».
 * Featuren Avtale til håndverkeren viser godkjente avtaler her.
 */
export default function KalenderSkjerm() {
  return (
    <Skjerm tittel="Kalender" ingress={formaterUkeOgMåned(idag())}>
      <Plassholder
        tittel="Ukeplan"
        tekst="Dagene mandag–fredag med oppdragene for valgt dag, og en liste over senere oppdrag. Godkjente tilbud vises her med adresse og startdato."
      />
    </Skjerm>
  );
}
