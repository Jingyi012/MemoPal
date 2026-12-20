import { AppText as Text } from '@/components/ui/AppText';
import { appTextStyles, fontFamilies } from '@/theme/designSystem';
import { MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ReferralUser } from '@/features/referral/types/referral';
import { View } from 'react-native';

export function ReferralList({ referrals, zh }: { referrals: ReferralUser[]; zh: boolean }) {
  const { t } = useTranslation('referral');
  if (!referrals || referrals.length === 0) return null;

  return (
    <MemoShortcutGroup>
      <View className="flex-row p-3">
        <Text className="ml-1 text-ink" style={[appTextStyles.sectionTitle, { fontFamily: fontFamilies.bodySemibold }]}>{t('friendsList')}</Text>
      </View>
      {referrals.map((user) => {
        const isPremium = user.isPremium;


        return (
          <View
            key={user.referralId}
            className="flex-row items-center justify-between p-3 gap-2">
            <View className="flex-1 flex-row items-center">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-tint-sky">
                <Text className="text-primary" style={{ fontFamily: fontFamilies.bodyBold }}>
                  {user.displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="flex-1 ml-3">
                <Text className="text-ink" style={{ fontFamily: fontFamilies.bodySemibold }}>{user.displayName}</Text>
                <Text className="text-ink-soft" style={appTextStyles.figmaCaption}>{new Date(user.redeemedAt).toLocaleDateString(zh ? 'zh-CN' : 'en-MY')}</Text>
              </View>
            </View>

            <View
          className={`rounded-full px-2 py-1 ${isPremium ? 'bg-tint-sun' : 'bg-tint-mint'}`}>
              <Text
                className={`uppercase ${
                  isPremium ? 'text-ink' : 'text-ink-soft'
                }`}
                style={[appTextStyles.label, { fontFamily: fontFamilies.bodyBold }]}>
                {isPremium ? 'Premium' : t('active')}
              </Text>
            </View>
          </View>
        );
      })}

    </MemoShortcutGroup>
  );
};
