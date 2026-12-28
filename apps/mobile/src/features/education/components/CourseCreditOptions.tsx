import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { MemoButton, MemoMenuRow } from '@/components/ui/MemoPage';
import { Sparkles } from '@/core/icons/lucide';
import { appSpacing } from '@/theme/designSystem';

export function CourseCreditOptions({ missing, zh, free }: {
  missing: number;
  zh: boolean;
  free?: () => void;
}) {
  const router = useRouter();
  return <View style={{ gap: appSpacing.sm }}>
    <MemoMenuRow icon={Sparkles} title={zh ? `AI 补词义还差 ${missing} 积分` : `AI needs ${missing} more credits`}
      subtitle={zh ? '赚取积分、购买积分包或查看 Premium' : 'Earn credits, top up or explore Premium'}
      onPress={() => router.push('/ai-credits')} />
    {free && <MemoButton label={zh ? '免费继续，稍后补词义' : 'Continue free without AI'} onPress={free} />}
  </View>;
}
