import LoadingView from '@/components/LoadingView';
import { useAuth } from '@/contexts/AuthProvider';
import { useMemoryModuleAccess } from '@/core/memory';
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

export function MemoPalaceAccess({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const access = useMemoryModuleAccess('palace');
  if (isLoading || access.isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  if (!access.enabled) return <Redirect href="/memory-tools" />;
  return <>{children}</>;
}
