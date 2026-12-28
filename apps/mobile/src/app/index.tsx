import { useAuth } from '@/contexts/AuthProvider';
import LoadingView from '@/components/LoadingView';
import MemoWelcomeScreen from '@/features/onboarding/screens/MemoWelcomeScreen';
import { Redirect } from 'expo-router';
import React from 'react';
import { isLocalPreviewEnabled } from '@/core/dev/localPreviewMode';

export default function RootIndex() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingView />;

  if (!isAuthenticated && !isLocalPreviewEnabled) return <MemoWelcomeScreen />;

  return <Redirect href="/(tabs)" />;
}
