import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { MemoButton, MemoMenuRow } from '@/components/ui/MemoPage';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { Coins, Crown, Gift, Sparkles } from '@/core/icons/lucide';
import { useAiCredits } from '@/features/ai-credits/hooks/useAiCredits';
import { appSpacing } from '@/theme/designSystem';

export function CourseCreditOptions({ missing, zh, free, inlineFree = true }: {
  missing: number;
  zh: boolean;
  free: () => void;
  inlineFree?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { data } = useAiCredits();
  const title = zh ? `AI 还差 ${missing} 积分` : `AI needs ${missing} more credits`;
  function visit(path: '/ai-credits' | '/buy-ai-credits' | '/premium') {
    setOpen(false);
    router.push(path);
  }
  return <View style={{ gap: appSpacing.sm }}>
    <MemoMenuRow icon={Sparkles} title={title} subtitle={zh ? '查看积分选项' : 'See credit options'} onPress={() => setOpen(true)} />
    {inlineFree && <MemoButton label={zh ? '免费继续，稍后补词义' : 'Continue free without AI'} onPress={free} />}
    {open && <MemoActionSheet title={title} onClose={() => setOpen(false)}>
      <MemoMenuRow icon={Gift} title={zh ? '赚取积分' : 'Earn credits'} onPress={() => visit('/ai-credits')} />
      {data?.purchasesEnabled && <MemoMenuRow icon={Coins} title={zh ? '购买积分包' : 'Buy credits'}
        subtitle={zh ? '一次购买，无需订阅' : 'One-time purchase'} onPress={() => visit('/buy-ai-credits')} />}
      {data && !data.premiumActive && !!data.monthlyCredits && <MemoMenuRow icon={Crown}
        title={zh ? '了解 Premium' : 'Explore Premium'}
        subtitle={zh ? `每月 ${data.monthlyCredits} 积分` : `${data.monthlyCredits} credits a month`} onPress={() => visit('/premium')} />}
      <MemoButton secondary label={zh ? '继续免费制作' : 'Continue for free'} onPress={() => { setOpen(false); free(); }} />
    </MemoActionSheet>}
  </View>;
}
