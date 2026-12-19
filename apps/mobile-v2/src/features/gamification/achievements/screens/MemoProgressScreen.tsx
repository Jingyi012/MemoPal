import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { MomoGrowthCard } from '../components/MomoGrowthCard';
import { useWeeklyRace } from '@/features/leaderboard/hooks/useCommunityLeaderboard';
import { MemoPage } from '@/components/ui/MemoPage';
import { usePalaceRoomSummaries } from '@/features/memory-sets/hooks/useMemorySets';
import { usePracticeStats } from '@/features/practice-attempts';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useRouter } from 'expo-router';
import { History, Trophy, Medal, CalendarDays, BookOpen, ChartNoAxesColumnIncreasing } from '@/core/icons/lucide';
import { StyleSheet, View } from 'react-native';

export default function MemoProgressScreen() {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('achievements');
  const router = useRouter();
  const account = useCurrentUser();
  const stats = usePracticeStats();
  const sets = usePalaceRoomSummaries(false);
  const { t: board } = useTranslation('library');
  const race = useWeeklyRace();
  const { t: home } = useTranslation('home');
  const roomCount = sets.data?.length;

  return <MemoPage title={t('progressTitle')} eyebrow={t('progressEyebrow')}>
    <QueryNotice sources={[account.query, stats, sets]} loading={t('loading')} error={t('progressDetailsError')} />
    {account.user && <MomoGrowthCard level={account.user.level} xp={account.user.totalXp} />}
    <View style={styles.stats}>
      {[
        [t('progressLessons'), stats.data?.sessionsCompleted],
        [t('progressWords'), stats.data?.wordsLearned],
        [t('progressRecall'), stats.data && String(stats.data.firstAttemptRecallPercent) + '%'],
        [t('progressRooms'), roomCount],
      ].map(([label, value]) => <View key={label} style={styles.stat}>
        <Text style={styles.value}>{value ?? '—'}</Text>
        <Text style={styles.caption}>{label}</Text>
      </View>)}
    </View>
    <MemoShortcutGroup>
      {race.enabled && <MemoShortcut icon={Trophy} title={board('leaderboardTitle')} tone={theme.sunTint} onPress={() => router.push('/community/leaderboard')} />}
      <MemoShortcut icon={Medal} title={t('progressAchievementsTitle')} tone={theme.peachTint} onPress={() => router.push('/badge-gallery')} />
      <MemoShortcut icon={History} title={t('achievementRewardHistory')} tone={theme.mintTint} onPress={() => router.push('/rewards-history')} />
    </MemoShortcutGroup>
    <MemoShortcutGroup>
      <MemoShortcut icon={BookOpen} title={home('dashboardLearningPath')} tone={theme.mintTint} onPress={() => router.push('/education/learning-path')} />
      <MemoShortcut icon={CalendarDays} title={t('progressCalendarTitle')} tone={theme.skyTint} onPress={() => router.push('/learning-calendar')} />
      <MemoShortcut icon={ChartNoAxesColumnIncreasing} title={t('progressStatisticsTitle')} tone={theme.peachTint} onPress={() => router.push('/detailed-statistics')} />
    </MemoShortcutGroup>
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', padding: appSpacing.md, rowGap: appSpacing.sm, backgroundColor: theme.paper, borderRadius: appRadii.card },
  stat: { flexGrow: 1, flexBasis: '25%', minWidth: 64, alignItems: 'center' },
  value: { ...appTextStyles.figmaHeading, color: theme.ink },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft, textAlign: 'center' },
}));
