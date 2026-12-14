import { router } from 'expo-router';

import { avtaleIdFraOppdrag } from '@/data/avtaler';
import { samtaleIdFraOppdrag } from '@/data/innboks';
import type { Oppdrag } from '@/data/oppdrag';

/**
 * Åpner et oppdrag fra en liste, for eksempel på «I dag» eller i Kalender.
 * Er oppdraget en avtalt jobb, åpnes avtalen (epic 8). Er det en befaring booket
 * fra en henvendelse, åpnes e-posten med henvendelsen i Meldinger. Ellers åpnes befaringen.
 */
export function åpneOppdrag(oppdrag: Oppdrag) {
  const avtaleId = avtaleIdFraOppdrag(oppdrag.id);
  const samtaleId = samtaleIdFraOppdrag(oppdrag.id);
  if (avtaleId) router.push({ pathname: '/avtale/[id]', params: { id: avtaleId } });
  else if (samtaleId) router.push({ pathname: '/meldinger/samtale/[id]', params: { id: samtaleId } });
  else router.push({ pathname: '/befaring/[id]', params: { id: oppdrag.id } });
}
