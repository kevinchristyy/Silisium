import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dagIMåned, formaterDato, formaterUkedagKort, leggTilDager, ukenummer } from '@/utils/dato';

type UkevelgerProps = {
  /** Mandag til fredag i uka som vises, som «ÅÅÅÅ-MM-DD» */
  dager: string[];
  /** Dagen som er valgt */
  valgt: string;
  /** Dagens dato. Markeres med en ring. */
  iDag: string;
  /** Antall oppdrag per dag, vises som prikker under datoen */
  antallPerDag: Record<string, number>;
  /** true når uka som vises er denne uka */
  erDenneUka: boolean;
  onVelgDag: (dato: string) => void;
  /** -1 for forrige uke, 1 for neste uke */
  onByttUke: (retning: -1 | 1) => void;
  onTilIdag: () => void;
};

/** Så mange prikker vises under en dag. Har dagen flere oppdrag, vises tallet i stedet. */
const MAKS_PRIKKER = 3;

/**
 * Ukeplanen øverst i Kalender: pilene for forrige og neste uke, og dagene
 * mandag–fredag. Trykk på en dag viser oppdragene den dagen, slik som i prototypen.
 */
export function Ukevelger({
  dager,
  valgt,
  iDag,
  antallPerDag,
  erDenneUka,
  onVelgDag,
  onByttUke,
  onTilIdag,
}: UkevelgerProps) {
  const theme = useTheme();
  const uke = ukenummer(dager[0]);
  const forrigeUke = ukenummer(leggTilDager(dager[0], -7));
  const nesteUke = ukenummer(leggTilDager(dager[0], 7));

  return (
    <View style={styles.ramme}>
      <View style={styles.ukerad}>
        <UkePil tegn="‹" etikett={`Forrige uke, uke ${forrigeUke}`} onPress={() => onByttUke(-1)} />
        <View style={styles.ukeMidt}>
          <ThemedText type="smallBold">{erDenneUka ? `Denne uka · uke ${uke}` : `Uke ${uke}`}</ThemedText>
          {!erDenneUka ? (
            <Pressable onPress={onTilIdag} accessibilityRole="button" hitSlop={8}>
              <ThemedText type="small" style={{ color: theme.accent }}>
                Til i dag
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        <UkePil tegn="›" etikett={`Neste uke, uke ${nesteUke}`} onPress={() => onByttUke(1)} />
      </View>

      <View style={styles.dager} accessibilityRole="tablist">
        {dager.map((dato) => {
          const erValgt = dato === valgt;
          const erIdag = dato === iDag;
          const antall = antallPerDag[dato] ?? 0;
          const tekstfarge = erValgt ? theme.onPrimary : theme.text;
          return (
            <Pressable
              key={dato}
              onPress={() => onVelgDag(dato)}
              accessibilityRole="tab"
              aria-selected={erValgt}
              accessibilityLabel={`${formaterDato(dato)}${erIdag ? ', i dag' : ''}, ${
                antall === 0 ? 'ingen oppdrag' : antall === 1 ? '1 oppdrag' : `${antall} oppdrag`
              }`}
              style={({ pressed }) => [
                styles.dag,
                { backgroundColor: erValgt ? theme.primary : theme.backgroundRow, borderColor: theme.border },
                erIdag && !erValgt && { borderColor: theme.primary, borderWidth: 2 },
                pressed && styles.trykket,
              ]}>
              <ThemedText type="small" style={{ color: erValgt ? theme.onPrimary : theme.textSecondary }}>
                {formaterUkedagKort(dato)}
              </ThemedText>
              <ThemedText style={[styles.dato, { color: tekstfarge }]}>{dagIMåned(dato)}</ThemedText>
              <View style={styles.prikker}>
                {antall > MAKS_PRIKKER ? (
                  <ThemedText type="smallBold" style={[styles.antall, { color: tekstfarge }]}>
                    {antall}
                  </ThemedText>
                ) : (
                  Array.from({ length: antall }, (_, i) => (
                    <View
                      key={i}
                      style={[styles.prikk, { backgroundColor: erValgt ? theme.onPrimary : theme.primary }]}
                    />
                  ))
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function UkePil({ tegn, etikett, onPress }: { tegn: string; etikett: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etikett}
      hitSlop={8}
      style={({ pressed }) => [
        styles.pil,
        { backgroundColor: theme.backgroundElement },
        pressed && styles.trykket,
      ]}>
      <ThemedText style={styles.pilTegn}>{tegn}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ramme: {
    gap: Spacing.two,
  },
  ukerad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ukeMidt: {
    alignItems: 'center',
  },
  pil: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilTegn: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: 700,
  },
  dager: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  dag: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  dato: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: 700,
  },
  prikker: {
    flexDirection: 'row',
    gap: 3,
    height: 14,
    alignItems: 'center',
  },
  prikk: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  antall: {
    fontSize: 12,
    lineHeight: 14,
  },
  trykket: {
    opacity: 0.7,
  },
});
