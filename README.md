# CinePulse — Expo & React Native Web Mini Project

CinePulse is a cross-platform TV series discovery, watchlist tracking, and review application built with **Expo (SDK 58)**, **React Native Web**, **Expo Router**, **React Native Paper (Material Design 3)**, **Firebase Authentication & Cloud Firestore**, and the **TVMaze REST API**.

## Features & Requirements Checklist

- **Authentication (Login / Registration)**: Email & password sign-in/sign-up via Firebase Auth (`src/context/AuthContext.tsx`), plus seamless local Demo Mode when Firebase `.env` keys are not yet configured.
- **Firebase Firestore Integration**: Real-time `onSnapshot` listener and CRUD operations (`users/{uid}` profiles and `users/{uid}/watchlist/{showId}` items) in `src/services/firestoreService.ts`.
- **Navigation Between Screens**: File-based stack and bottom-tab navigation powered by **Expo Router** (`src/app/`).
- **UI Library**: **React Native Paper** (`PaperProvider`, `Card`, `TextInput`, `Searchbar`, `Chip`, `SegmentedButtons`, `Avatar`, `Dialog`, `Snackbar`, `Switch`, `Banner`, `Surface`).
- **External API Call**: Live data fetched from **TVMaze API** (`https://api.tvmaze.com`) for show catalogs, search queries, cast lists, and episode guides (`src/services/tvmazeApi.ts`).
- **Splash Screen with App Icon**: Custom app icon (`assets/icon.png`) configured in `app.json` via `expo-splash-screen` and rendered in an animated startup splash view (`src/components/AppSplashScreen.tsx` and `/splash`).
- **8 Screens**:
  1. **Splash Screen** (`src/components/AppSplashScreen.tsx` & `src/app/splash.tsx`)
  2. **Login Screen** (`src/app/(auth)/login.tsx`)
  3. **Register Screen** (`src/app/(auth)/register.tsx`)
  4. **Discover Screen** (`src/app/(tabs)/index.tsx`)
  5. **Search Screen** (`src/app/(tabs)/search.tsx`)
  6. **Watchlist Screen** (`src/app/(tabs)/watchlist.tsx`)
  7. **Profile & Settings Screen** (`src/app/(tabs)/profile.tsx`)
  8. **Show Details & Review Screen** (`src/app/show/[id].tsx`)

## Running on Web

```bash
npm install
npx expo start --web
```

## Enabling Live Firebase Cloud Auth & Firestore

1. Create a Firebase project in the Firebase Console and enable **Email/Password Authentication** and **Cloud Firestore**.
2. Copy `.env.example` to `.env` and fill in your Firebase Web App credentials (`EXPO_PUBLIC_FIREBASE_*`).
3. Restart Expo (`npx expo start --web --clear`). When valid credentials are detected, CinePulse automatically switches from Demo Storage to live Firebase Auth & Cloud Firestore.
