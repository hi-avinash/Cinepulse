import React, { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';

interface AppSplashScreenProps {
  subtitle?: string;
}

export function AppSplashScreen({ subtitle = 'Discover • Track • Review' }: AppSplashScreenProps) {
  const [scaleAnim] = useState(() => new Animated.Value(0.86));
  const [opacityAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 48,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [opacityAnim, scaleAnim]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoCard,
          {
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.iconFrame}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.iconImage}
            resizeMode="cover"
            accessibilityLabel="CinePulse App Icon"
          />
        </View>
        <Text variant="displaySmall" style={styles.brandTitle}>
          CinePulse
        </Text>
        <Text variant="titleMedium" style={styles.tagline}>
          {subtitle}
        </Text>
      </Animated.View>

      <View style={styles.footer}>
        <ActivityIndicator animating color="#38BDF8" size="small" />
        <Text variant="labelMedium" style={styles.loadingText}>
          Loading your cinema pulse...
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoCard: {
    alignItems: 'center',
  },
  iconFrame: {
    width: 148,
    height: 148,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    backgroundColor: '#111827',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
    marginBottom: 22,
  },
  iconImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    color: '#F8FAFC',
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  tagline: {
    color: '#94A3B8',
    marginTop: 6,
    letterSpacing: 0.8,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#64748B',
    letterSpacing: 0.5,
  },
});
