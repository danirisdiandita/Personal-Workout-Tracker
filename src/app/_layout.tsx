import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { PaletteProvider, usePalette } from '@/providers/palette-provider';
import { QueryProvider } from '@/providers/query-provider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryProvider>
      <PaletteProvider>
        <ThemedStack />
      </PaletteProvider>
    </QueryProvider>
  );
}

function ThemedStack() {
  const { colors, navigation, statusBar } = usePalette();
  return (
    <ThemeProvider value={navigation}>
      <StatusBar style={statusBar} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="session/[week]/[day]" />
      </Stack>
    </ThemeProvider>
  );
}
