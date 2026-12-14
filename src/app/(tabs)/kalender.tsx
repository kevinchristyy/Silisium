import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { OppdragRad } from '@/components/oppdrag-rad';
import { Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Ukevelger } from '@/components/ukevelger';
import { Radius, Spacing } from '@/constants/theme';
import { avtaleSomOppdrag } from '@/data/avtaler';
import { hentKunde, type Oppdrag } from '@/data/oppdrag';
import { useOppdragsliste } from '@/hooks/use-oppdrag';
import { useTheme } from '@/hooks/use-theme';
import {
  erHelg,
  formaterDato,
  formaterDatoKort,
  formaterUkeOgMåned,
  hverdagerIUka,
  idag,
  leggTilDager,
  mandagIUka,
} from '@/utils/dato';
import { åpneOppdrag } from '@/utils/navigasjon';

/** Så mange oppdrag vises under «Senere». */
const MAKS_SENERE = 8;

/**
 * Fanen «Kalender».
 *
 * Øverst ligger avtalte jobber, altså tilbud kunden har godtatt (epic 8).
 * Under er ukeplanen fra prototypen: dagene mandag–fredag, og oppdragene for dagen
 * som er valgt. Dagen i dag er valgt når fanen åpnes. På lørdag og søndag vises
 * neste uke. Nederst står oppdragene etter uka som vises.
 *
 * Kalenderen viser alle oppdrag, også de kunden har svart på, med status i raden.
 * Trykk på et oppdrag åpner befaringen, eller avtalen hvis det er en avtalt jobb.
 */
export default function KalenderSkjerm() {
  const theme = useTheme();
  const { oppdrag, avtaler } = useOppdragsliste();
  const iDag = idag();

  // På lørdag og søndag starter kalenderen på neste uke.
  const denneUka = mandagIUka(erHelg(iDag) ? leggTilDager(iDag, 2) : iDag);
  const standardDag = erHelg(iDag) ? denneUka : iDag;
  const [mandag, setMandag] = useState(denneUka);
  const [valgt, setValgt] = useState(standardDag);

  const dager = hverdagerIUka(mandag);
  const fredag = dager[4];
  const sortert = [...oppdrag].sort(
    (a, b) => a.dato.localeCompare(b.dato) || a.tid.localeCompare(b.tid),
  );
  const antallPerDag: Record<string, number> = {};
  for (const o of sortert) antallPerDag[o.dato] = (antallPerDag[o.dato] ?? 0) + 1;

  const valgteOppdrag = sortert.filter((o) => o.dato === valgt);
  const senere = sortert.filter((o) => o.dato > fredag).slice(0, MAKS_SENERE);
  const kommendeAvtaler = avtaler.filter((a) => a.oppstart.slice(0, 10) >= iDag);

  const byttUke = (retning: -1 | 1) => {
    const ny = leggTilDager(mandag, 7 * retning);
    setMandag(ny);
    setValgt(ny === denneUka ? standardDag : ny);
  };

  const tilIdag = () => {
    setMandag(denneUka);
    setValgt(standardDag);
  };

  return (
    <Skjerm tittel="Kalender" ingress={formaterUkeOgMåned(mandag)}>
      {kommendeAvtaler.length > 0 ? (
        <View style={styles.seksjon}>
          <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
            Avtalte jobber
          </ThemedText>
          <View style={styles.liste} accessibilityRole="list">
            {kommendeAvtaler.map((avtale) => {
              const jobb = avtaleSomOppdrag(avtale);
              return (
                <OppdragRad
                  key={jobb.id}
                  oppdrag={{ ...jobb, merknad: formaterDatoKort(jobb.dato) }}
                  kunde={avtale.kunde}
                  onPress={() => router.push({ pathname: '/avtale/[id]', params: { id: avtale.oppdragId } })}
                />
              );
            })}
          </View>
        </View>
      ) : null}

      <Ukevelger
        dager={dager}
        valgt={valgt}
        iDag={iDag}
        antallPerDag={antallPerDag}
        erDenneUka={mandag === denneUka}
        onVelgDag={setValgt}
        onByttUke={byttUke}
        onTilIdag={tilIdag}
      />

      <View style={styles.seksjon}>
        <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
          {storForbokstav(formaterDato(valgt))}
          {valgt === iDag ? ' · i dag' : ''}
        </ThemedText>
        {valgteOppdrag.length > 0 ? (
          <Oppdragsliste oppdrag={valgteOppdrag} />
        ) : (
          <View style={[styles.tom, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
            <ThemedText type="smallBold">Ingen oppdrag ennå</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Ledig kapasitet denne dagen.
            </ThemedText>
          </View>
        )}
      </View>

      {senere.length > 0 ? (
        <View style={styles.seksjon}>
          <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
            Senere
          </ThemedText>
          {grupperPåDato(senere).map(([dato, liste]) => (
            <View key={dato} style={styles.dag}>
              <ThemedText type="small" themeColor="textSecondary">
                {formaterDatoKort(dato)}
              </ThemedText>
              <Oppdragsliste oppdrag={liste} />
            </View>
          ))}
        </View>
      ) : null}
    </Skjerm>
  );
}

function Oppdragsliste({ oppdrag }: { oppdrag: Oppdrag[] }) {
  return (
    <View style={styles.liste} accessibilityRole="list">
      {oppdrag.map((o) => (
        <OppdragRad key={o.id} oppdrag={o} kunde={hentKunde(o.kundeId)} onPress={() => åpneOppdrag(o)} />
      ))}
    </View>
  );
}

/** Deler en sortert liste i én gruppe per dato, i samme rekkefølge. */
function grupperPåDato(oppdrag: Oppdrag[]): [string, Oppdrag[]][] {
  const grupper = new Map<string, Oppdrag[]>();
  for (const o of oppdrag) grupper.set(o.dato, [...(grupper.get(o.dato) ?? []), o]);
  return [...grupper.entries()];
}

function storForbokstav(tekst: string): string {
  return tekst.charAt(0).toUpperCase() + tekst.slice(1);
}

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
  dag: {
    gap: Spacing.one,
  },
  liste: {
    gap: Spacing.two,
  },
  tom: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.one,
  },
});
