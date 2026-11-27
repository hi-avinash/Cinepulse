import { Link } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Banner,
  Button,
  HelperText,
  Surface,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';

export default function LoginScreen() {
  const theme = useTheme();
  const { login, loginDemoUser, isLiveFirebase } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginDemoUser();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <View style={styles.brandHeader}>
            <Image
              source={require('../../../assets/icon.png')}
              style={styles.logo}
              resizeMode="cover"
            />
            <Text variant="headlineMedium" style={styles.title}>
              Welcome to CinePulse
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
              Sign in to explore live TV shows and sync your personal watchlist.
            </Text>
          </View>

          {!isLiveFirebase && (
            <Banner
              visible
              icon="firebase"
              style={[styles.banner, { backgroundColor: theme.colors.surfaceVariant }]}
            >
              Demo Mode active (Firebase `.env` keys not set). Local auth & watchlist storage work right away, or tap Demo Sign-In below.
            </Banner>
          )}

          <Surface style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <TextInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              left={<TextInput.Icon icon="email-outline" />}
              style={styles.input}
            />

            <TextInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              left={<TextInput.Icon icon="lock-outline" />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword((prev) => !prev)}
                />
              }
              style={styles.input}
              onSubmitEditing={handleLogin}
            />

            {errorMsg ? (
              <HelperText type="error" visible style={styles.errorText}>
                {errorMsg}
              </HelperText>
            ) : null}

            <Button
              mode="contained"
              onPress={handleLogin}
              loading={submitting}
              disabled={submitting}
              style={styles.primaryBtn}
              contentStyle={styles.btnContent}
            >
              Sign In
            </Button>

            {!isLiveFirebase && (
              <Button
                mode="outlined"
                icon="rocket-launch-outline"
                onPress={handleDemoLogin}
                disabled={submitting}
                style={styles.demoBtn}
                contentStyle={styles.btnContent}
              >
                Continue as Demo User
              </Button>
            )}

            <View style={styles.footerRow}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                New to CinePulse?{' '}
              </Text>
              <Link href="/(auth)/register" asChild>
                <Button mode="text" compact>
                  Create Account
                </Button>
              </Link>
            </View>
          </Surface>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 22,
    marginBottom: 4,
  },
  title: {
    fontWeight: '800',
  },
  banner: {
    borderRadius: 12,
    marginBottom: 16,
  },
  card: {
    padding: 20,
    borderRadius: 20,
  },
  input: {
    marginBottom: 12,
  },
  errorText: {
    marginBottom: 8,
    fontSize: 13,
  },
  primaryBtn: {
    marginTop: 4,
    borderRadius: 12,
  },
  demoBtn: {
    marginTop: 10,
    borderRadius: 12,
  },
  btnContent: {
    paddingVertical: 6,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
});
