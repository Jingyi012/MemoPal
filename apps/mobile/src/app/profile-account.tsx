import { AccountScreen } from '@/features/profile';
import { useAuth } from '@/contexts/AuthProvider';
import { Redirect } from 'expo-router';

export default function ProfileAccountRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  return user ? <AccountScreen /> : <Redirect href="/login" />;
}
