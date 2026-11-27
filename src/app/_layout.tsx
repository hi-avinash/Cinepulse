import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppSplashScreen } from '../components/AppSplashScreen';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider, useAppTheme } from '../context/ThemeContext';
import { WatchlistProvider } from '../context/WatchlistContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { user, initializing } = useAuth();
  const { isDark, theme } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinSplashDone(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const appReady = !initializing && minSplashDone;

  useEffect(() => {
    if (!appReady) return;
    SplashScreen.hideAsync().catch(() => {});

    const inAuthGroup = segments[0] === '(auth)';
    const onSplashRoute = segments[0] === 'splash';

    if (onSplashRoute) return;

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [appReady, user, segments, router]);

  if (!appReady) {
    return (
      <>
        <StatusBar style="light" />
        <AppSplashScreen />
      </>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.onSurface,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="show/[id]" options={{ title: 'Show Details' }} />
        <Stack.Screen name="splash" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

function ThemedProviders() {
  const { theme } = useAppTheme();
  return (
    <PaperProvider theme={theme}>
      <AuthProvider>
        <WatchlistProvider>
          <RootNavigator />
        </WatchlistProvider>
      </AuthProvider>
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedProviders />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
