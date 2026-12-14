import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { type Avtale, hentAlleTilbud, oppdragMedAvtaler } from '@/data/avtaler';
import { bookedeBefaringer, useInnboks } from '@/data/innboks';
import { oppdrag as alleOppdrag, type Oppdrag } from '@/data/oppdrag';
import type { Tilbud } from '@/data/tilbud';
import { useVarsler } from '@/data/varsler';

export type Oppdragsliste = {
  oppdrag: Oppdrag[];
  avtaler: Avtale[];
  /** Alle tilbud som er påbegynt eller sendt, for eksempel til tallene på Meg */
  tilbud: Tilbud[];
};

type MedLesPåNytt = Oppdragsliste & {
  /** Leser tilbudene på nytt, for eksempel etter «Nullstill testdata» */
  lesPåNytt: () => void;
};

/**
 * Alle oppdrag med status fra tilbudene, pluss de avtalte jobbene (epic 8) og
 * befaringene som er booket fra henvendelser i Meldinger.
 *
 * Leser tilbudene på nytt hver gang skjermen vises, og når et nytt kundesvar kommer.
 * Før tilbudene er lest, brukes oppdragene slik de står i testdataene.
 */
export function useOppdragsliste(): MedLesPåNytt {
  const [data, setData] = useState<Oppdragsliste>({
    oppdrag: alleOppdrag,
    avtaler: [],
    tilbud: [],
  });
  const antallVarsler = useVarsler().length;
  const innboks = useInnboks();

  const les = useCallback(() => {
    let avbrutt = false;
    hentAlleTilbud()
      .then((tilbud) => {
        if (!avbrutt) setData({ ...oppdragMedAvtaler(tilbud), tilbud });
      })
      .catch(() => {});
    return () => {
      avbrutt = true;
    };
  }, []);

  // Les hver gang skjermen vises, og når et nytt kundesvar kommer.
  useFocusEffect(les);
  useEffect(() => les(), [antallVarsler, les]);

  const lesPåNytt = useCallback(() => {
    les();
  }, [les]);

  return { ...data, oppdrag: [...data.oppdrag, ...bookedeBefaringer(innboks)], lesPåNytt };
}
