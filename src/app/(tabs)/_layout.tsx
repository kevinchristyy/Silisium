import { StyleSheet, View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { Tilbudsvarsel } from '@/components/tilbudsvarsel';
import { useTilbudsvakt } from '@/hooks/use-tilbudsvakt';

/**
 * Håndverkerens app: fanelinjen (src/components/app-tabs.tsx), og varselet øverst
 * når en kunde har svart på et tilbud (epic 8).
 */
export default function FaneLayout() {
  useTilbudsvakt();

  return (
    <View style={styles.fyll}>
      <AppTabs />
      <Tilbudsvarsel />
    </View>
  );
}

const styles = StyleSheet.create({
  fyll: {
    flex: 1,
  },
});
