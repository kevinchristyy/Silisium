import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { type Avtale, hentAlleTilbud, oppdragMedAvtaler } from '@/data/avtaler';
import { bookedeBefaringer, useInnboks } from '@/data/innboks';
import { oppdrag as alleOppdrag, type Oppdrag } from '@/data/oppdrag';
import { useVarsler } from '@/data/varsler';

/**
 * Alle oppdrag med status fra tilbudene, pluss de avtalte jobbene (epic 8) og
 * befaringene som er booket fra henvendelser i Meldinger.
 *
 * Leser tilbudene på nytt hver gang skjermen vises, og når et nytt kundesvar kommer.
 * Før tilbudene er lest, brukes oppdragene slik de står i testdataene.
 */
export function useOppdragsliste(): { oppdrag: Oppdrag[]; avtaler: Avtale[] } {
  const [data, setData] = useState<{ oppdrag: Oppdrag[]; avtaler: Avtale[] }>({
    oppdrag: alleOppdrag,
    avtaler: [],
  });
  const antallVarsler = useVarsler().length;
  const innboks = useInnboks();

  const les = useCallback(() => {
    let avbrutt = false;
    hentAlleTilbud()
      .then((tilbud) => {
        if (!avbrutt) setData(oppdragMedAvtaler(tilbud));
      })
      .catch(() => {});
    return () => {
      avbrutt = true;
    };
  }, []);

  // Les hver gang skjermen vises, og når et nytt kundesvar kommer.
  useFocusEffect(les);
  useEffect(() => les(), [antallVarsler, les]);

  return { oppdrag: [...data.oppdrag, ...bookedeBefaringer(innboks)], avtaler: data.avtaler };
}
