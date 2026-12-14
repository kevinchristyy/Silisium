import { useInnboks } from '@/data/innboks';
import { byggSamtaler, type Samtale } from '@/data/samtaler';
import { useOppdragsliste } from '@/hooks/use-oppdrag';

/**
 * Alle e-postsamtaler med kundene, nyeste aktivitet først: testdataene, nye samtaler
 * og tilbudene som er sendt. Oppdateres når håndverkeren svarer og når kunden svarer på et tilbud.
 */
export function useSamtaler(): Samtale[] {
  const innboks = useInnboks();
  const { tilbud } = useOppdragsliste();
  return byggSamtaler(innboks, tilbud);
}
