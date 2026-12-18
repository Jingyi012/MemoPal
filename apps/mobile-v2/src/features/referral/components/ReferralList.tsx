import { AppText as Text } from '@/components/ui/AppText';
import { appTextStyles, fontFamilies } from '@/theme/designSystem';
import { BaseCard } from '@/components/BaseCard';
import { ReferralUser } from '@/features/referral/types/referral';
import { View } from 'react-native';

export function ReferralList({ referrals, zh }: { referrals: ReferralUser[]; zh: boolean }) {
  if (!referrals || referrals.length === 0) return null;

  return (
    <BaseCard className="mb-8 rounded-3xl p-2">
      <View className="flex-row p-3">
        <Text style={appTextStyles.screenTitle}>👥</Text>
        <Text className="ml-1 text-ink" style={[appTextStyles.sectionTitle, { fontFamily: fontFamilies.bodySemibold }]}>{zh ? '邀请的朋友' : 'Friends invited'}</Text>
      </View>
      {referrals.map((user, i) => {
        const isPremium = user.isPremium;
        const isLast = i === referrals.length - 1;

        return (
          <View
            key={user.referralId}
            className={`flex-row items-center justify-between p-3 ${
              !isLast ? 'border-b border-line' : ''
            }`}>
            <View className="flex-row items-center">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-tint-sky">
                <Text className="text-primary" style={{ fontFamily: fontFamilies.bodyBold }}>
                  {user.displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="ml-3">
                <Text className="text-ink" style={{ fontFamily: fontFamilies.bodySemibold }}>{user.displayName}</Text>
                <Text className="text-ink-soft" style={appTextStyles.figmaCaption}>{new Date(user.redeemedAt).toLocaleDateString()}</Text>
              </View>
            </View>

            <View
          className={`rounded-full px-2 py-1 ${isPremium ? 'bg-tint-sun' : 'bg-tint-mint'}`}>
              <Text
                className={`uppercase ${
                  isPremium ? 'text-ink' : 'text-ink-soft'
                }`}
                style={[appTextStyles.label, { fontFamily: fontFamilies.bodyBold }]}>
                {isPremium ? 'Premium' : zh ? '已加入' : 'Active'}
              </Text>
            </View>
          </View>
        );
      })}

    </BaseCard>
  );
};
