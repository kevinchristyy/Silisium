import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SkjermProps = {
  /** Stor overskrift øverst, for eksempel «I dag». Utelates på Meg, som starter med profilen. */
  tittel?: string;
  /** Tekst på samme linje som overskriften, for eksempel datoen på I dag */
  undertittel?: string;
  /** Tekst på linjen under overskriften, for eksempel ukenummeret i Kalender */
  ingress?: string;
  children?: ReactNode;
};

/**
 * Felles ramme for skjermene bak fanene: overskrift øverst og innhold som kan rulles.
 * Bruk denne på alle fane-skjermer, så ser de like ut.
 */
export function Skjerm({ tittel, undertittel, ingress, children }: SkjermProps) {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.innhold}>
        {tittel ? (
          <View>
            <View style={styles.tittelrad}>
              <ThemedText style={styles.tittel} accessibilityRole="header">
                {tittel}
              </ThemedText>
              {undertittel ? (
                <ThemedText type="default" themeColor="textSecondary">
                  {undertittel}
                </ThemedText>
              ) : null}
            </View>
            {ingress ? (
              <ThemedText type="small" themeColor="textSecondary">
                {ingress}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  innhold: {
    paddingHorizontal: Spacing.four - Spacing.one,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  tittelrad: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  tittel: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: 700,
  },
});
