import {
  TabList,
  TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { antallUleste, useInnboks } from '@/data/innboks';
import { antallNyeVarsler, useVarsler } from '@/data/varsler';
import { useTheme } from '@/hooks/use-theme';

/**
 * Fanelinjen i nettleseren (web-lenken fra `npx expo start`).
 * Samme faner som på telefonen, se app-tabs.tsx.
 */
export default function AppTabs() {
  // Uleste meldinger og nye varsler om kundesvar (epic 8)
  const uleste = antallUleste(useInnboks()) + antallNyeVarsler(useVarsler());

  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <Fanelinje>
          <TabTrigger name="(idag)" href="/" asChild>
            <FaneKnapp>I dag</FaneKnapp>
          </TabTrigger>
          <TabTrigger name="kalender" href="/kalender" asChild>
            <FaneKnapp>Kalender</FaneKnapp>
          </TabTrigger>
          <TabTrigger name="meldinger" href="/meldinger" asChild>
            <FaneKnapp merke={uleste}>Meldinger</FaneKnapp>
          </TabTrigger>
          <TabTrigger name="meg" href="/meg" asChild>
            <FaneKnapp>Meg</FaneKnapp>
          </TabTrigger>
        </Fanelinje>
      </TabList>
    </Tabs>
  );
}

type FaneKnappProps = TabTriggerSlotProps & {
  /** Antall som vises i et rødt merke, for eksempel uleste meldinger */
  merke?: number;
};

function FaneKnapp({ children, isFocused, merke, ...props }: FaneKnappProps) {
  const theme = useTheme();

  return (
    <Pressable
      {...(props as PressableProps)}
      style={({ pressed }) => [styles.knapp, pressed && styles.trykket]}>
      <View
        style={[
          styles.markering,
          isFocused && { backgroundColor: theme.backgroundSelected },
        ]}>
        <ThemedText
          type={isFocused ? 'smallBold' : 'small'}
          style={{ color: isFocused ? theme.primary : theme.tabInactive }}>
          {children}
        </ThemedText>
        {merke ? (
          <View style={[styles.merke, { backgroundColor: theme.badge }]}>
            <ThemedText type="smallBold" style={[styles.merkeTekst, { color: theme.onPrimary }]}>
              {merke}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function Fanelinje(props: TabListProps) {
  const theme = useTheme();

  return (
    <View
      {...props}
      style={[
        styles.fanelinje,
        { backgroundColor: theme.tabBar, borderTopColor: theme.tabBarBorder },
      ]}>
      <View style={styles.indre}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fanelinje: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    borderTopWidth: 1,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  indre: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: MaxContentWidth,
    justifyContent: 'space-around',
  },
  knapp: {
    flex: 1,
    alignItems: 'center',
  },
  markering: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  merke: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  merkeTekst: {
    fontSize: 11,
    lineHeight: 14,
  },
  trykket: {
    opacity: 0.7,
  },
});
