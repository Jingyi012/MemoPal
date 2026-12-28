import { useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton } from '@/components/ui/MemoPage';
import { wordImages } from '../../../../../../shared/assets/wordArt/images';
import { ChevronRight } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { MemoHero } from '@/components/ui/MemoHero';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { CurrentCommunityLeaderboard } from '../api/communityLeaderboard.api';
import { CommunityLeaderboardShareButton } from './CommunityLeaderboardShareButton';
import { LeaderboardRewardPanel } from './LeaderboardRewardPanel';
import { LeaderboardStandings } from './LeaderboardStandings';
import { LeaderboardTaskChecklist } from './LeaderboardTaskChecklist';
import { getLeaderboardMomentum } from '../utils/leaderboardMomentum';

type Props = { data: CurrentCommunityLeaderboard; updatedAt: number; stale: boolean; busy: boolean; onParticipation: () => void };

export function WeeklyBoard({ data, updatedAt, stale, busy, onParticipation }: Props) {
  const { t, language } = useTranslation('library');
  const connected = useOnline();
  const { t: home } = useTranslation('home');
  const { theme, styles } = useStyles();
  const { width, fontScale } = useWindowDimensions();
  const router = useRouter();
  const [section, setSection] = useState<'ranks' | 'tasks' | 'rewards'>('ranks');
  const { board, optedIn, eligibleParticipants: players, todayTasks = [] } = data;
  const points = optedIn ? data.myScore ?? data.personalGoalScore : data.personalGoalScore;
  const rank = optedIn ? data.myRank : null;
  const zh = language === 'zh';
  const completed = todayTasks.filter(task => task.isCompleted).length;
  const done = optedIn && todayTasks.length > 0 && completed === todayTasks.length;
  const rewards = board.rewards?.enabled ? board.rewards : null;
  const activeDays = data.myActiveDays;
  const firstPrize = rewards?.tiers.find(tier => tier.rankFrom === 1)?.creditsPerWinner;
  const momentum = optedIn && players > 1 ? getLeaderboardMomentum(data.entries, data.myScore, rank) : null;
  const date = (value: string) => new Date(value).toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US',
    { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const hasRewards = !!board.rewards || !!(data.latestReward && Date.parse(data.latestReward.weekStartsAtUtc) < Date.parse(data.weekStartsAtUtc));
  const active = section === 'rewards' && !hasRewards ? 'ranks' : section;
  const tabs = { ranks: t('boardRanks'), tasks: t('leaderboardTaskButton'), rewards: t('boardRewards') };
  return <>
    <MemoHero colors={[theme.sunTint, theme.mintTint]} style={styles.hero}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.date}>{t('leaderboardWeekDates', { start: date(data.weekStartsAtUtc), end: date(data.weekEndsAtUtc) })}</Text>
          <Text style={styles.heading}>{zh ? board.titleZh : board.titleEn}</Text>
          <Text style={styles.score}>{rank != null ? '#' + rank + '  ·  ' : ''}{points} {t('leaderboardScoreUnit')}</Text>
          <Text style={styles.body}>{!optedIn ? t('leaderboardPrivateScoreHint')
            : momentum?.kind === 'gap' ? home('leaderboardProgressGap', { points: momentum.pointsToMoveAhead })
            : momentum?.kind === 'leading' ? home('leaderboardProgressTop')
            : t('leaderboardHeroSubtitle')}</Text>
        </View>
        {width / fontScale > 310 && <Image accessible={false} source={wordImages['1f3c6']()} style={{ width: 82, height: 82 }} />}
      </View>
      {rewards && <Pressable accessibilityRole="button" style={styles.prize} onPress={() => setSection('rewards')}>
        <Image accessible={false} source={wordImages['1f451']()} style={{ width: 38, height: 38 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{firstPrize ? (zh ? '冠军最高 ' + firstPrize + ' AI 积分' : '1st place · up to ' + firstPrize + ' AI credits') : t('leaderboardRewardsTitle')}</Text>
          {optedIn && activeDays != null && <Text style={styles.body}>{t('leaderboardRewardsActiveDays', { current: activeDays, target: rewards.minimumActiveDays })}</Text>}
        </View>
        <ChevronRight size={appIconSizes.large} color={theme.violetDeep} />
      </Pressable>}
    </MemoHero>
    {done ? <View style={styles.row}>
      <Text style={[styles.label, { color: theme.violetDeep, flex: 1 }]}>{zh ? '今日任务全部完成！' : 'All daily tasks complete!'}</Text>
      <Text style={styles.date}>{completed}/{todayTasks.length}</Text>
    </View> : <MemoButton disabled={busy || !connected} label={!connected ? (zh ? '联网后继续' : 'Connect to continue') : t(busy ? 'leaderboardSaving' : optedIn ? 'leaderboardPracticeAction' : 'leaderboardJoin')}
      onPress={optedIn ? () => router.push('/(tabs)/review') : onParticipation} />}
    <View accessibilityRole="tablist" style={styles.tabs}>
      {(['ranks', 'tasks', 'rewards'] as const).map(key => key === 'rewards' && !hasRewards ? null :
        <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: key === active }}
          onPress={() => setSection(key)} style={[styles.tab, key === active && styles.selected]}>
          <Text style={[styles.tabText, key === active && styles.selectedText]}>{tabs[key]}</Text>
        </Pressable>)}
    </View>
    {active === 'ranks' ? <>
      {optedIn ? <LeaderboardStandings entries={data.entries} points={points} rank={rank} participants={players} />
        : <Text style={styles.body}>{t('leaderboardPrivacyCompact')}</Text>}
      {optedIn && <View style={styles.actions}>
        {points > 0 && <CommunityLeaderboardShareButton points={points} rank={rank} />}
        <Pressable accessibilityRole="button" disabled={busy || !connected} style={styles.leave} onPress={onParticipation}>
          <Text style={styles.body}>{t('leaderboardLeave')}</Text>
        </Pressable>
      </View>}
    </> : active === 'tasks' ? <>
      <LeaderboardTaskChecklist tasks={todayTasks} />
      <View style={styles.note}>
        <Text style={styles.label}>{t('leaderboardHowWorks')}</Text>
        {!!board.tasks?.length && <Text style={styles.date}>{t('leaderboardDailyCap', { points: board.tasks.reduce((sum, task) => sum + task.points, 0) })}</Text>}
        <Text style={styles.body}>{t('leaderboardScoreExplainer')}</Text>
      </View>
    </> : <LeaderboardRewardPanel rewards={board.rewards} currentWeekStartsAtUtc={data.weekStartsAtUtc}
      latestReward={data.latestReward} isStale={stale} lastUpdatedAt={updatedAt} />}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  score: { ...appTextStyles.progressNumber, color: theme.violetDeep },
  prize: { flexDirection: 'row', alignItems: 'center', padding: appSpacing.md, gap: appSpacing.sm, backgroundColor: theme.paper, borderRadius: appRadii.r19 },
  hero: { padding: appSpacing.lg, gap: appSpacing.md, borderRadius: appRadii.hero },
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  copy: { flex: 1, gap: appSpacing.sm },
  date: { ...appTextStyles.eyebrow, color: theme.violetDeep },
  heading: { ...appTextStyles.figmaHeading, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  tabs: { flexDirection: 'row', backgroundColor: theme.paper, padding: appSpacing.xs, borderRadius: appRadii.r19 },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: appRadii.r15 },
  tabText: { ...appTextStyles.figmaLabel, color: theme.inkSoft, textAlign: 'center' },
  selected: { backgroundColor: theme.violetDeep },
  selectedText: { color: theme.onAccent },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm, alignItems: 'center', justifyContent: 'space-between' },
  leave: { minHeight: 44, justifyContent: 'center' },
  note: { gap: appSpacing.sm, padding: appSpacing.lg, backgroundColor: theme.sunTint, borderRadius: appRadii.r19 },
}));
