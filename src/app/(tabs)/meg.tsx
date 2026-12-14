import Constants from 'expo-constants';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Skjerm } from '@/components/skjerm';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  BRANSJER,
  endreInnstillinger,
  PÅMINNELSE_MINUTTER,
  SPRÅK,
  useInnstillinger,
  YRKE,
} from '@/data/innstillinger';
import { innloggetHandverker } from '@/data/oppdrag';
import { ukestatistikk } from '@/data/statistikk';
import { useOppdragsliste } from '@/hooks/use-oppdrag';
import { useTheme } from '@/hooks/use-theme';
import { idag } from '@/utils/dato';

/**
 * Fanen «Meg».
 *
 * Profil, tallene for denne uka og innstillinger, slik som i prototypen.
 * Tallene regnes ut fra oppdragene og tilbudene på telefonen (src/data/statistikk.ts),
 * og innstillingene lagres på telefonen (src/data/innstillinger.ts).
 */
export default function MegSkjerm() {
  const theme = useTheme();
  const { navn, initialer, firma } = innloggetHandverker;
  const { oppdrag, tilbud } = useOppdragsliste();
  const innstillinger = useInnstillinger();
  const tall = ukestatistikk(oppdrag, tilbud, idag());
  const versjon = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Skjerm>
      <View style={styles.profil}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <ThemedText type="smallBold" style={[styles.initialer, { color: theme.onPrimary }]}>
            {initialer}
          </ThemedText>
        </View>
        <View>
          <ThemedText type="default" style={styles.navn} accessibilityRole="header">
            {navn}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {YRKE[innstillinger.bransje]} · {firma}
          </ThemedText>
        </View>
      </View>

      <View style={styles.seksjon}>
        <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
          Denne uka · uke {tall.uke}
        </ThemedText>
        <View style={styles.tallrad}>
          <Tall verdi={tall.befaringer} etikett="Befaringer" />
          <Tall verdi={tall.sendteTilbud} etikett="Sendte tilbud" />
          <Tall verdi={tall.godtatteTilbud} etikett="Godtatte tilbud" />
        </View>
      </View>

      <View style={styles.seksjon}>
        <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
          Innstillinger
        </ThemedText>
        <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
          <View style={styles.bryterrad}>
            <View style={styles.fyll}>
              <ThemedText type="smallBold" nativeID="paaminnelse-etikett">
                Påminnelse før neste oppdrag
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {innstillinger.påminnelse ? `${PÅMINNELSE_MINUTTER} minutter før` : 'Av'}
              </ThemedText>
            </View>
            <Switch
              value={innstillinger.påminnelse}
              onValueChange={(påminnelse) => void endreInnstillinger({ påminnelse })}
              trackColor={{ true: theme.primary, false: theme.border }}
              thumbColor={theme.background}
              accessibilityLabel="Påminnelse før neste oppdrag"
            />
          </View>

          <View style={[styles.skille, { backgroundColor: theme.border }]} />

          <Valg
            tittel="Bransje"
            hjelpetekst="Appen kan tilpasses andre bransjer enn bygg, for eksempel renhold."
            valg={BRANSJER}
            valgt={innstillinger.bransje}
            onVelg={(bransje) => void endreInnstillinger({ bransje })}
          />

          <View style={[styles.skille, { backgroundColor: theme.border }]} />

          <Valg
            tittel="Språk"
            hjelpetekst={
              innstillinger.språk === 'Norsk'
                ? undefined
                : `${innstillinger.språk} kommer i en senere versjon. Til da vises appen på norsk.`
            }
            valg={SPRÅK}
            valgt={innstillinger.språk}
            onVelg={(språk) => void endreInnstillinger({ språk })}
          />
        </View>
      </View>

      <View style={styles.seksjon}>
        <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
          Om appen
        </ThemedText>
        <View style={[styles.kort, { backgroundColor: theme.backgroundRow, borderColor: theme.border }]}>
          <ThemedText type="smallBold">OneDev feltapp · versjon {versjon}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Laget av gruppe Silisium i PRO203 Smidig prosjekt, Høyskolen Kristiania, høsten 2026. Kunder, oppdrag
            og meldinger er testdata.
          </ThemedText>
        </View>
      </View>
    </Skjerm>
  );
}

function Tall({ verdi, etikett }: { verdi: number; etikett: string }) {
  const theme = useTheme();
  return (
    <View
      style={[styles.tall, { backgroundColor: theme.backgroundElement }]}
      accessible
      accessibilityLabel={`${etikett}: ${verdi}`}>
      <ThemedText style={styles.tallVerdi}>{verdi}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.midtstilt}>
        {etikett}
      </ThemedText>
    </View>
  );
}

type ValgProps<T extends string> = {
  tittel: string;
  hjelpetekst?: string;
  valg: readonly T[];
  valgt: T;
  onVelg: (verdi: T) => void;
};

/** En rad med knapper der én kan være valgt, for eksempel bransje og språk. */
function Valg<T extends string>({ tittel, hjelpetekst, valg, valgt, onVelg }: ValgProps<T>) {
  const theme = useTheme();
  return (
    <View style={styles.valg}>
      <ThemedText type="smallBold">{tittel}</ThemedText>
      <View style={styles.knapper} accessibilityRole="radiogroup" accessibilityLabel={tittel}>
        {valg.map((v) => {
          const erValgt = v === valgt;
          return (
            <Pressable
              key={v}
              onPress={() => onVelg(v)}
              accessibilityRole="radio"
              aria-checked={erValgt}
              style={({ pressed }) => [
                styles.valgknapp,
                erValgt
                  ? { backgroundColor: theme.primary, borderColor: theme.primary }
                  : { backgroundColor: theme.background, borderColor: theme.border },
                pressed && styles.trykket,
              ]}>
              <ThemedText type="smallBold" style={{ color: erValgt ? theme.onPrimary : theme.text }}>
                {v}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {hjelpetekst ? (
        <ThemedText type="small" themeColor="textSecondary" aria-live="polite">
          {hjelpetekst}
        </ThemedText>
      ) : null}
    </View>
  );
}

const AVATAR = 56;

const styles = StyleSheet.create({
  profil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.half,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialer: {
    fontSize: 20,
    lineHeight: 24,
  },
  navn: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: 700,
  },
  seksjon: {
    gap: Spacing.two,
  },
  tallrad: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tall: {
    flex: 1,
    alignItems: 'center',
    borderRadius: Radius.card,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.one,
    gap: Spacing.half,
  },
  tallVerdi: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: 700,
  },
  midtstilt: {
    textAlign: 'center',
  },
  kort: {
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  bryterrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  fyll: {
    flex: 1,
  },
  skille: {
    height: 1,
  },
  valg: {
    gap: Spacing.two,
  },
  knapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  valgknapp: {
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  trykket: {
    opacity: 0.7,
  },
});
