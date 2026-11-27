import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { getUserProfile, saveUserProfile, upsertWatchlistItem } from '../services/firestoreService';
import type { UserProfile } from '../types/show';

const DEMO_ACCOUNTS_KEY = 'cinepulse_demo_accounts';
const DEMO_SESSION_KEY = 'cinepulse_demo_session';

interface DemoAccountRecord {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  favoriteGenre: string;
}

interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
  favoriteGenre: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  initializing: boolean;
  isLiveFirebase: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  loginDemoUser: () => Promise<void>;
  updateUserDetails: (updates: Partial<Pick<UserProfile, 'displayName' | 'favoriteGenre' | 'bio'>>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: string }).code) : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in Firebase Console. Enable it under Authentication -> Sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'permission-denied':
      return 'Firestore permission denied. Check your Cloud Firestore Security Rules allow authenticated writes to users/{userId}.';
    case 'not-found':
      return 'Cloud Firestore database not found. Create the Firestore database in Firebase Console first.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const registeringRef = useRef(false);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          setInitializing(false);
          return;
        }
        // Let register() write the full profile (name + favoriteGenre) before syncing
        if (registeringRef.current) {
          setInitializing(false);
          return;
        }
        try {
          const existing = await getUserProfile(fbUser.uid);
          if (existing) {
            setUser(existing);
          } else {
            const fallbackProfile: UserProfile = {
              uid: fbUser.uid,
              displayName: fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'CinePulse Viewer',
              email: fbUser.email ?? '',
              favoriteGenre: 'Drama',
              bio: 'Exploring great series on CinePulse.',
              createdAt: new Date().toISOString(),
            };
            await saveUserProfile(fallbackProfile);
            setUser(fallbackProfile);
          }
        } catch (err) {
          console.warn('Firestore profile sync warning:', err);
          setUser({
            uid: fbUser.uid,
            displayName: fbUser.displayName ?? 'CinePulse Viewer',
            email: fbUser.email ?? '',
            favoriteGenre: 'Drama',
            bio: 'Exploring great series on CinePulse.',
            createdAt: new Date().toISOString(),
          });
        } finally {
          setInitializing(false);
        }
      });
      return unsubscribe;
    }

    // Demo local session restore when Firebase .env keys are not yet supplied
    AsyncStorage.getItem(DEMO_SESSION_KEY)
      .then(async (uid) => {
        if (!uid) return;
        const profile = await getUserProfile(uid);
        if (profile) setUser(profile);
      })
      .finally(() => setInitializing(false));
  }, []);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        return;
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    }

    const raw = await AsyncStorage.getItem(DEMO_ACCOUNTS_KEY);
    const accounts: DemoAccountRecord[] = raw ? JSON.parse(raw) : [];
    const match = accounts.find((acc) => acc.email === cleanEmail && acc.password === password);
    if (!match) {
      throw new Error('Invalid email or password. Register a new account or tap "Continue as Demo User".');
    }
    const profile = (await getUserProfile(match.uid)) ?? {
      uid: match.uid,
      displayName: match.displayName,
      email: match.email,
      favoriteGenre: match.favoriteGenre,
      bio: 'Exploring great series on CinePulse.',
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(DEMO_SESSION_KEY, match.uid);
    setUser(profile);
  };

  const register = async ({ displayName, email, password, favoriteGenre }: RegisterInput) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();

    if (isFirebaseConfigured && auth) {
      registeringRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        const profile: UserProfile = {
          uid: cred.user.uid,
          displayName: cleanName,
          email: cleanEmail,
          favoriteGenre,
          bio: 'Tracking must-watch series and writing reviews.',
          createdAt: new Date().toISOString(),
        };
        await saveUserProfile(profile);
        setUser(profile);
        return;
      } catch (err) {
        throw new Error(formatAuthError(err));
      } finally {
        registeringRef.current = false;
      }
    }

    const raw = await AsyncStorage.getItem(DEMO_ACCOUNTS_KEY);
    const accounts: DemoAccountRecord[] = raw ? JSON.parse(raw) : [];
    if (accounts.some((acc) => acc.email === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const uid = `demo_${Date.now()}`;
    accounts.push({ uid, email: cleanEmail, password, displayName: cleanName, favoriteGenre });
    await AsyncStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts));

    const profile: UserProfile = {
      uid,
      displayName: cleanName,
      email: cleanEmail,
      favoriteGenre,
      bio: 'Tracking must-watch series and writing reviews.',
      createdAt: new Date().toISOString(),
    };
    await saveUserProfile(profile);
    await AsyncStorage.setItem(DEMO_SESSION_KEY, uid);
    setUser(profile);
  };

  const loginDemoUser = async () => {
    if (isFirebaseConfigured) {
      throw new Error('Live Firebase is enabled. Please sign in or create an account.');
    }
    const demoUid = 'demo_guest_cinepulse';
    let profile = await getUserProfile(demoUid);
    if (!profile) {
      profile = {
        uid: demoUid,
        displayName: 'Alex Mercer',
        email: 'alex.demo@cinepulse.app',
        favoriteGenre: 'Science-Fiction',
        bio: 'Binge-watching sci-fi thrillers and crime dramas.',
        createdAt: new Date().toISOString(),
      };
      await saveUserProfile(profile);
      // Seed two starter shows so the Watchlist screen is immediately rich to explore
      await upsertWatchlistItem(demoUid, {
        showId: 169,
        title: 'Breaking Bad',
        posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/501/1253519.jpg',
        genres: ['Drama', 'Crime', 'Thriller'],
        premiered: '2008-01-20',
        apiRating: 9.2,
        status: 'completed',
        userRating: 5,
        notes: 'Masterpiece character arc from start to finish.',
        updatedAt: new Date().toISOString(),
      });
      await upsertWatchlistItem(demoUid, {
        showId: 82,
        title: 'Game of Thrones',
        posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/498/1245274.jpg',
        genres: ['Drama', 'Adventure', 'Fantasy'],
        premiered: '2011-04-17',
        apiRating: 8.9,
        status: 'watching',
        userRating: 4,
        notes: 'Currently rewatching Season 4!',
        updatedAt: new Date(Date.now() - 60_000).toISOString(),
      });
    }
    await AsyncStorage.setItem(DEMO_SESSION_KEY, demoUid);
    setUser(profile);
  };

  const updateUserDetails = useCallback(
    async (updates: Partial<Pick<UserProfile, 'displayName' | 'favoriteGenre' | 'bio'>>) => {
      if (!user) return;
      const nextProfile: UserProfile = {
        ...user,
        ...updates,
      };
      if (isFirebaseConfigured && auth?.currentUser && updates.displayName) {
        await updateProfile(auth.currentUser, { displayName: updates.displayName });
      }
      await saveUserProfile(nextProfile);
      setUser(nextProfile);
    },
    [user]
  );

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      setUser(null);
      return;
    }
    await AsyncStorage.removeItem(DEMO_SESSION_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      isLiveFirebase: isFirebaseConfigured,
      login,
      register,
      loginDemoUser,
      updateUserDetails,
      logout,
    }),
    [user, initializing, updateUserDetails, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
