import { UNLIMITED_ROOMS } from '@/core/settings/roomLimits';
import { StyleSheet, View } from 'react-native';
import { Crown, Check } from '@/core/icons/lucide';
import { AppText as Text } from '@/components/ui/AppText';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useFeatureLimits } from '../hooks/useFeatureLimits';
import type { PremiumSubscriptionConfig } from '../types/premiumSubscriptionConfig';

export function PremiumBenefits({ config }: { config: PremiumSubscriptionConfig }) {
  const { language, t } = useTranslation('subscription');
  const { styles, theme } = useStyles();
  const { query } = useFeatureLimits();
  const rooms = query.data?.roomAllowance;
  const rules = query.data?.courseRules;
  const zh = language === 'zh';
  const value = (count: number) => count.toLocaleString(zh ? 'zh-CN' : 'en-MY');
  const rows: [string, string, string][] = [];
  if (config.monthlyAiCredits) rows.push([zh ? '每月赠送 AI 积分' : 'Monthly AI credits', '—', value(config.monthlyAiCredits)]);
  if (rooms) {
    rows.push([zh ? '自建房间' : 'Custom rooms', value(rooms.freeRooms), rooms.premiumRooms === UNLIMITED_ROOMS ? (zh ? '不限' : 'Unlimited') : value(rooms.premiumRooms)]);
    if (rooms.premiumRooms) rows.push([zh ? '每间房的记忆点' : 'Landmarks per room',
      rooms.freeRooms ? value(rooms.freeLandmarks) : '—', value(rooms.premiumLandmarks)]);
  }
  if (rules?.multiLessonPremiumOnly) rows.push([zh ? '创建多课节课程' : 'Multi-lesson courses', '—', '✓']);
  if (rules?.wordPhotosPremiumOnly) rows.push([zh ? '上传词图' : 'Upload word photos', '—', '✓']);
  if (rules?.customCoverPremiumOnly) rows.push([zh ? '上传封面' : 'Upload covers', '—', '✓']);

  return <View style={styles.card}>
    <View style={styles.heading}>
      <Crown size={appIconSizes.xlarge} color={theme.violetDeep} />
      <Text accessibilityRole="header" style={styles.title}>{t('benefits')}</Text>
    </View>
    <QueryNotice sources={[query]} />
    {!!rows.length && <View style={styles.table}>
      <View style={styles.row}>
        <Text style={styles.label}>{zh ? '方案对比' : 'Compare plans'}</Text>
        <Text style={styles.free}>{zh ? '免费' : 'Free'}</Text>
        <Text style={styles.paid}>Premium</Text>
      </View>
      {rows.map(([label, free, paid]) => <View key={label} style={[styles.row, styles.divider]}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.free}>{free}</Text>
        <Text style={styles.paid}>{paid}</Text>
      </View>)}
    </View>}
    <View style={styles.note}>
      <Check size={appIconSizes.medium} color={theme.violetDeep} />
      <Text style={styles.caption}>{zh ? '免费也能学习、复习、手动制课和使用基础房间。' : 'Learn, review, build lessons manually and use starter rooms for free.'}</Text>
    </View>
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  card: { padding: appSpacing.lg, borderRadius: appRadii.card, backgroundColor: theme.paper, gap: appSpacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  title: { ...appTextStyles.menuTitle, color: theme.ink, flex: 1 },
  table: { overflow: 'hidden', borderRadius: appRadii.filterChip },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { borderTopColor: theme.line, borderTopWidth: StyleSheet.hairlineWidth },
  label: { ...appTextStyles.figmaLabel, color: theme.ink, flex: 1, paddingVertical: appSpacing.sm },
  free: { ...appTextStyles.figmaLabel, textAlign: 'center', color: theme.inkSoft, width: '21%' },
  paid: { ...appTextStyles.figmaLabel, textAlign: 'center', color: theme.violetDeep, backgroundColor: theme.mintTint,
    paddingVertical: appSpacing.sm, width: '32%', alignSelf: 'stretch', textAlignVertical: 'center' },
  note: { flexDirection: 'row', gap: appSpacing.xs },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft, flex: 1 },
}));
