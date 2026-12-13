import { MemoShortcut } from '@/components/ui/MemoShortcut';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { MemoMenuRow, MemoPage, MemoStat, MemoStatus } from '@/components/ui/MemoPage';
import { usePalaceRoomSummaries } from '@/features/memory-sets/hooks/useMemorySets';
import { usePracticeStats } from '@/features/practice-attempts';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import {appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoHero } from '@/components/ui/MemoHero';
import { useRouter } from 'expo-router';
import { BookOpen, Medal, CalendarDays, ChartNoAxesColumnIncreasing, Trophy } from '@/core/icons/lucide';
import { StyleSheet, View } from 'react-native';

export default function MemoProgressScreen() {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('achievements');
  const router = useRouter();
  const account = useCurrentUser();
  const stats = usePracticeStats();
  const sets = usePalaceRoomSummaries(false);
  const { t: board } = useTranslation('library');
  const { t: catalog } = useTranslation('courseCatalog');
  const { t: home } = useTranslation('home');
  const roomCount = sets.data?.length;

  return <MemoPage title={t('progressTitle')} eyebrow={t('progressEyebrow')}>
    <MemoHero colors={[theme.heroHalo, theme.skyTint]} style={styles.hero}>
      <View style={styles.copy}><Text style={styles.eyebrow}>{t('progressTotalXp')}</Text>
        <Text style={styles.number}>{account.user?.totalXp ?? '—'}</Text>
        {account.user ? <Text style={styles.level}>{t('progressLevel', { level: account.user.level })}</Text> : null}
      </View><Momo size={90} mood="excited" />
    </MemoHero>
    {account.isLoading ? <MemoStatus loading message={t('loading')} /> : !account.user ? <MemoStatus message={t('progressAccountLoadError')} retry={() => void account.refetch()} /> : null}
    <View style={styles.stats}>
      <View style={styles.row}>
        <MemoShortcut icon={BookOpen} title={home('dashboardLearningPath')} tone={theme.mintTint} onPress={() => router.push('/education/learning-path')} />
        <MemoShortcut icon={CalendarDays} title={t('progressCalendarTitle')} tone={theme.skyTint} onPress={() => router.push('/learning-calendar')} />
      </View>
      <View style={styles.row}>
        <MemoShortcut icon={Medal} title={t('progressAchievementsTitle')} tone={theme.sunTint} onPress={() => router.push('/badge-gallery')} />
        <MemoShortcut icon={ChartNoAxesColumnIncreasing} title={t('progressStatisticsTitle')} tone={theme.peachTint} onPress={() => router.push('/detailed-statistics')} />
      </View>
    </View>
    <View style={styles.stats}>
      <View style={styles.row}>
        <MemoStat variant="progress" label={t('progressLessons')} value={account.user?.stats?.lessonsCompleted ?? '—'} />
        <MemoStat variant="progress" label={t('progressWords')} value={stats.data?.wordsLearned ?? '—'} tone={theme.sunTint} />
      </View>
      <View style={styles.row}>
        <MemoStat variant="progress" label={t('progressRecall')} value={stats.data ? `${stats.data.firstAttemptRecallPercent}%` : '—'} tone={theme.skyTint} />
        <MemoStat variant="progress" label={t('progressRooms')} value={roomCount ?? '—'} tone={theme.peachTint} />
      </View>
    </View>
    {stats.isError || sets.isError ? <MemoStatus message={t('progressDetailsError')} retry={() => void Promise.allSettled([stats.refetch(), sets.refetch()])} /> : null}
    <MemoMenuRow icon={Trophy} title={catalog('leaderboard')} subtitle={board('leaderboardMenuHint')} tone={theme.mintTint} onPress={() => router.push('/community/leaderboard')} />
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  hero: { minHeight: 150, padding: appSpacing.lgPlus, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  copy: { flex: 1, gap: appSpacing.xs },
  eyebrow: { ...appTextStyles.eyebrow, color: theme.violetDeep },
  number: { ...appTextStyles.progressNumber, color: theme.ink },
  level: { ...appTextStyles.figmaLabel, color: theme.ink },
  stats: { gap: appSpacing.compact, marginVertical: appSpacing.tight },
  row: { flexDirection: 'row', gap: appSpacing.compact },
}));
