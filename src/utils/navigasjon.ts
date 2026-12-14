import { router } from 'expo-router';

import { avtaleIdFraOppdrag } from '@/data/avtaler';
import type { Oppdrag } from '@/data/oppdrag';

/**
 * Åpner et oppdrag fra en liste, for eksempel på «I dag» eller i Kalender.
 * Er oppdraget en avtalt jobb, åpnes avtalen (epic 8). Ellers åpnes befaringen.
 */
export function åpneOppdrag(oppdrag: Oppdrag) {
  const avtaleId = avtaleIdFraOppdrag(oppdrag.id);
  if (avtaleId) router.push({ pathname: '/avtale/[id]', params: { id: avtaleId } });
  else router.push({ pathname: '/befaring/[id]', params: { id: oppdrag.id } });
}
