import { type Befaring, hentBefaring, lagreBefaring, tomBefaring } from '@/data/befaringer';
import { useAutolagring } from '@/hooks/use-autolagring';

export type { Lagrestatus } from '@/hooks/use-autolagring';

/**
 * Henter befaringen for et oppdrag og lagrer endringer automatisk
 * (se src/hooks/use-autolagring.ts).
 */
export function useBefaring(oppdragId: string) {
  const { data, oppdater, lagreNå, lastet, status } = useAutolagring<Befaring>({
    nøkkel: oppdragId,
    tom: () => tomBefaring(oppdragId),
    hent: () => hentBefaring(oppdragId),
    lagre: lagreBefaring,
  });

  return { befaring: data, oppdater, lagreNå, lastet, status };
}
