/**
 * Nullstilling av testdataene (bare under utvikling).
 *
 * Sletter alt appen har lagret på telefonen: befaringer (notat, bilder og
 * telefonnummer), tilbud, varsler, innboksen (lest, svar og bookede befaringer)
 * og innstillingene på Meg. Da blir oppdragene som i testdataene igjen, og for
 * eksempel Hansen er tilbake på «I dag» etter at kunden har svart på tilbudet.
 *
 * Knappen ligger nederst på Meg og vises bare under utvikling (`__DEV__`).
 *
 * Svarene som ligger på serveren slettes ikke. Et nytt tilbud får alltid en ny id
 * (se src/server/kode.ts), så gamle svar blandes ikke inn i nye tilbud.
 */

import { slettBefaring } from '@/data/befaringer';
import { slettInnboks } from '@/data/innboks';
import { tilbakestillInnstillinger } from '@/data/innstillinger';
import { oppdrag } from '@/data/oppdrag';
import { slettTilbud } from '@/data/tilbud';
import { slettAlleVarsler } from '@/data/varsler';

export async function nullstillTestdata(): Promise<void> {
  await Promise.all(oppdrag.flatMap((o) => [slettBefaring(o.id), slettTilbud(o.id)]));
  await Promise.all([slettAlleVarsler(), slettInnboks(), tilbakestillInnstillinger()]);
}
