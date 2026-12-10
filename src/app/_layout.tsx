import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Colors } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

const navigasjonsTema = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.primary,
    background: Colors.light.background,
    card: Colors.light.background,
    text: Colors.light.text,
    border: Colors.light.border,
  },
};

/**
 * Øverste nivå i appen. To deler:
 *   (tabs)     håndverkerens app med fanelinjen (se src/app/(tabs)/_layout.tsx)
 *   svar/[id]  kundens nettside fra lenken i SMS-en, uten fanelinje (epic 7)
 */
export default function RotLayout() {
  return (
    <ThemeProvider value={navigasjonsTema}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="svar/[id]" options={{ title: `Tilbud fra Nordbygg AS` }} />
      </Stack>
    </ThemeProvider>
  );
}
