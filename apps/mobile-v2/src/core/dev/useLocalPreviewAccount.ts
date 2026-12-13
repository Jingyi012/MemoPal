import { useAuth } from '@/contexts/AuthProvider';
import { isLocalPreviewAccount, isLocalPreviewEnabled } from './localPreviewMode';

export function useLocalPreviewAccount() {
  const { user } = useAuth();
  return isLocalPreviewAccount(isLocalPreviewEnabled, user?.id);
}
