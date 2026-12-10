import { type ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  formaterDatoKort,
  formaterKlokkeslett,
  formaterOppstart,
  fraLokaltTidspunkt,
  nesteHverdager,
  tilIsoDato,
  tilLokaltTidspunkt,
} from '@/utils/dato';

/** Hvor mange hverdager man kan velge mellom (tre uker) */
const ANTALL_DAGER = 15;
const KLOKKESLETT = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00'];

type Props = {
  /** Valgt oppstart som «ÅÅÅÅ-MM-DDTTT:MM» */
  verdi: string;
  onEndre: (verdi: string) => void;
  redigerbar?: boolean;
};

/**
 * «Oppstart» i tilbudet. Ser ut som nedtrekkslisten i prototypen.
 *
 * Trykker man på feltet, vises de neste hverdagene og noen klokkeslett å velge mellom.
 * Vi lager velgeren selv i stedet for å bruke en egen pakke, slik at den ser lik ut
 * på iPhone, Android og web.
 */
export function OppstartVelger({ verdi, onEndre, redigerbar = true }: Props) {
  const theme = useTheme();
  const [åpen, setÅpen] = useState(false);
  const dager = useMemo(() => nesteHverdager(ANTALL_DAGER), []);

  const valgt = fraLokaltTidspunkt(verdi);
  const valgtDag = valgt ? tilIsoDato(valgt) : undefined;
  const valgtKlokkeslett = valgt ? formaterKlokkeslett(valgt) : undefined;
  const tekst = formaterOppstart(verdi);

  const velgDag = (dag: string) => onEndre(tilLokaltTidspunkt(dag, valgtKlokkeslett ?? '08:00'));
  const velgKlokkeslett = (klokkeslett: string) =>
    onEndre(tilLokaltTidspunkt(valgtDag ?? dager[0], klokkeslett));

  return (
    <View style={styles.seksjon}>
      <ThemedText type="small" themeColor="textSecondary">
        Oppstart
      </ThemedText>
      <Pressable
        onPress={() => setÅpen((forrige) => !forrige)}
        disabled={!redigerbar}
        accessibilityRole="button"
        accessibilityLabel={`Oppstart: ${tekst}`}
        accessibilityHint={åpen ? 'Skjuler valgene' : 'Viser dager og klokkeslett du kan velge'}
        accessibilityState={{ expanded: åpen, disabled: !redigerbar }}
        style={({ pressed }) => [
          styles.felt,
          { borderColor: åpen ? theme.accent : theme.inputBorder, backgroundColor: theme.background },
          pressed && styles.trykket,
        ]}>
        <ThemedText style={styles.feltTekst}>{tekst}</ThemedText>
        {redigerbar ? (
          <View style={[styles.pil, { borderColor: theme.text }, åpen && styles.pilOpp]} />
        ) : null}
      </Pressable>

      {åpen && redigerbar ? (
        <View style={[styles.panel, { borderColor: theme.border, backgroundColor: theme.backgroundRow }]}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Dag
          </ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rad}>
            {dager.map((dag) => {
              const [ukedag, ...resten] = formaterDatoKort(dag).split(' ');
              const erValgt = dag === valgtDag;
              return (
                <Valg
                  key={dag}
                  valgt={erValgt}
                  onPress={() => velgDag(dag)}
                  accessibilityLabel={formaterDatoKort(dag)}>
                  <ThemedText type="smallBold" style={{ color: erValgt ? theme.onPrimary : theme.text }}>
                    {ukedag}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: erValgt ? theme.onPrimary : theme.textSecondary }}>
                    {resten.join(' ')}
                  </ThemedText>
                </Valg>
              );
            })}
          </ScrollView>

          <ThemedText type="smallBold" themeColor="textSecondary">
            Klokkeslett
          </ThemedText>
          <View style={[styles.rad, styles.bryt]}>
            {KLOKKESLETT.map((klokkeslett) => {
              const erValgt = klokkeslett === valgtKlokkeslett;
              return (
                <Valg
                  key={klokkeslett}
                  valgt={erValgt}
                  onPress={() => velgKlokkeslett(klokkeslett)}
                  accessibilityLabel={`Kl. ${klokkeslett}`}>
                  <ThemedText type="smallBold" style={{ color: erValgt ? theme.onPrimary : theme.text }}>
                    {klokkeslett}
                  </ThemedText>
                </Valg>
              );
            })}
          </View>

          <Pressable
            onPress={() => setÅpen(false)}
            accessibilityRole="button"
            hitSlop={8}
            style={styles.ferdig}>
            <ThemedText type="smallBold" style={{ color: theme.accent }}>
              Ferdig
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function Valg({
  valgt,
  onPress,
  accessibilityLabel,
  children,
}: {
  valgt: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: valgt }}
      style={({ pressed }) => [
        styles.valg,
        valgt
          ? { backgroundColor: theme.primary, borderColor: theme.primary }
          : { backgroundColor: theme.background, borderColor: theme.inputBorder },
        pressed && styles.trykket,
      ]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seksjon: {
    gap: Spacing.two,
  },
  felt: {
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  feltTekst: {
    fontSize: 17,
  },
  pil: {
    width: 10,
    height: 10,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
    marginTop: -4,
    marginRight: Spacing.one,
  },
  pilOpp: {
    transform: [{ rotate: '-135deg' }],
    marginTop: 4,
  },
  panel: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  rad: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  bryt: {
    flexWrap: 'wrap',
  },
  valg: {
    minWidth: 64,
    minHeight: 44,
    paddingHorizontal: Spacing.two + Spacing.half,
    paddingVertical: Spacing.one,
    borderWidth: 1,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ferdig: {
    alignSelf: 'flex-end',
    paddingTop: Spacing.one,
  },
  trykket: {
    opacity: 0.7,
  },
});
