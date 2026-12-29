import { UNLIMITED_ROOMS } from '@/core/settings/roomLimits';
import { useRouter } from 'expo-router';
import { MemoButton, MemoPage } from '@/components/ui/MemoPage';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ShopHero } from '@/features/subscription/components/ShopOffer';
import type { useFeatureLimits } from '@/features/subscription/hooks/useFeatureLimits';

type Access = ReturnType<typeof useFeatureLimits>;

export function canAddRoom({ query }: Access) {
  const limits = query.data;
  return !!limits && (limits.roomAllowance?.used ?? 0) < limits.customPalaces;
}

export function RoomQuota({ access, back }: { access: Access; back: () => void }) {
  const { t, language } = useTranslation('palace');
  const router = useRouter();
  const zh = language === 'zh';
  const { query } = access;
  const count = query.data?.customPalaces ?? 0;
  const rooms = query.data?.roomAllowance;
  const upgrade = !query.data?.isPremium && rooms && rooms.premiumRooms > Math.max(count, rooms.used);
  return <MemoPage title={t('roomCreatorTitle')} onBack={back}>
    <QueryNotice sources={[query]} />
    {query.data && <>
      <ShopHero premium eyebrow={zh ? '自建房间' : 'CUSTOM ROOMS'}
        title={count ? (zh ? '自建房间已满' : 'All room slots used') : (zh ? '使用基础房间' : 'Use a starter room')}
        body={zh ? '已有房间和基础模板都可以继续学习。' : 'Keep learning in your existing rooms or use a starter room.'} />
      <MemoButton label={zh ? '查看我的房间' : 'My rooms'} onPress={() => router.push('/education/memory-collection')} />
      {upgrade && <MemoButton secondary label={rooms.premiumRooms === UNLIMITED_ROOMS
        ? (zh ? 'Premium 自建房间不限量' : 'Unlimited rooms with Premium')
        : zh ? `Premium 可建 ${rooms.premiumRooms} 间房` : `Explore Premium · ${rooms.premiumRooms} rooms`}
        onPress={() => router.push('/premium')} />}
    </>}
  </MemoPage>;
}
