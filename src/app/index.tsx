import { Redirect } from 'expo-router';
import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function IndexScreen() {
  const { user } = useAuth();
  return <Redirect href={user ? '/(tabs)' : '/(auth)/login'} />;
}
