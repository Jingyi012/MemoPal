import { useAuth } from '@/contexts/AuthProvider';
import { updateProfile } from '@/features/profile/services/profile.service';
import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';

export function useUpdateProfile() {
  const { user, updateAuthenticatedUser } = useAuth();
  const activeId = useRef(user?.id);
  activeId.current = user?.id;

  return useMutation({
    mutationFn: updateProfile,
    onSuccess: async (profile) => {
      if (activeId.current === profile.id) await updateAuthenticatedUser(profile);
    },
  });
}
