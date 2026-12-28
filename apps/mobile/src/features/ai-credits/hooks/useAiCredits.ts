import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from '@react-navigation/native';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthProvider';
import { aiCreditsApi } from '../api/aiCredits.api';

export function useAiCredits(watchBalance = false) {
  const { user } = useAuth();
  const focused = useIsFocused();
  return useQuery({
    queryKey: ['ai-credits', user?.id, 'balance'], queryFn: aiCreditsApi.balance,
    enabled: Boolean(user), staleTime: 0,
    refetchInterval: focused ? (watchBalance ? 15_000 : 60_000) : false,
    refetchIntervalInBackground: false,
  });
}

// Background polling shouldn't show the pull-to-refresh indicator.
export function useWalletScreen() {
  const balance = useAiCredits(true);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try { await balance.refetch(); }
    finally { setRefreshing(false); }
  };
  return { balance, refreshing, onRefresh };
}

export function useAiGenerations(enabled = true) {
  const { user } = useAuth();
  const client = useQueryClient();
  return useQuery({
    queryKey: ['ai-credits', user?.id, 'generations'], enabled: Boolean(user) && enabled,
    queryFn: async () => {
      const result = await aiCreditsApi.generations();
      void client.invalidateQueries({ queryKey: ['ai-credits', user?.id, 'balance'] });
      return result;
    },
    staleTime: 0,
    refetchInterval: (query) => query.state.data?.some((x) => ['reserved', 'processing'].includes(x.status)) ? 3000 : false,
  });
}
