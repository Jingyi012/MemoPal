import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

// Wallet and checkout screens can change both the available balance and the server quote.
export function useRefreshCourseCredits() {
  const client = useQueryClient();
  const visited = useRef(false);
  useFocusEffect(useCallback(() => {
    if (visited.current) {
      for (const key of ['ai-credits', 'word-import-generation-estimate', 'education-course-ai-estimate']) {
        void client.invalidateQueries({ queryKey: [key] });
      }
    }
    visited.current = true;
  }, [client]));
}
