import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from 'react-native-paper';
import { AppSplashScreen } from '../components/AppSplashScreen';
import { useAuth } from '../context/AuthContext';

export default function SplashPreviewScreen() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(user ? '/(tabs)' : '/(auth)/login');
      }
    }, 2200);
    return () => clearTimeout(timer);
  }, [router, user]);

  return (
    <Pressable
      style={styles.wrapper}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(user ? '/(tabs)' : '/(auth)/login'))}
    >
      <AppSplashScreen subtitle="App Icon & Splash Experience" />
      <View style={styles.skipWrap}>
        <Button mode="text" textColor="#38BDF8" onPress={() => router.back()}>
          Continue
        </Button>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  skipWrap: {
    position: 'absolute',
    top: 48,
    right: 20,
  },
});
