import { Plassholder, Skjerm } from '@/components/skjerm';
import { hentDagensOppdrag } from '@/data/oppdrag';
import { formaterDato, idag } from '@/utils/dato';

/**
 * Fanen «I dag».
 * Featurene Dagsoversikt og Oppdrag på kart bygges her.
 */
export default function IdagSkjerm() {
  const dagensOppdrag = hentDagensOppdrag();
  const antallPrioritert = dagensOppdrag.filter((o) => o.prioritert).length;

  return (
    <Skjerm tittel="I dag" undertittel={formaterDato(idag())}>
      <Plassholder
        tittel="Kart over dagens oppdrag"
        tekst="Kommer i featuren «Oppdrag på kart»."
      />
      <Plassholder
        tittel={`${dagensOppdrag.length} oppdrag i dag · ${antallPrioritert} prioritert (★)`}
        tekst="Listen over dagens oppdrag kommer i featuren «Dagsoversikt». Data ligger i src/data/oppdrag.ts."
      />
    </Skjerm>
  );
}
