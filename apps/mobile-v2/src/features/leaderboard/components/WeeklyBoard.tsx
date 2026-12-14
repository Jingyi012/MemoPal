import { useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoStat } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { MemoHero } from '@/components/ui/MemoHero';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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
  const rank = optedIn ? data.myRank ?? (players === 1 ? 1 : null) : null;
  const momentum = optedIn && players > 1 ? getLeaderboardMomentum(data.entries, data.myScore, rank) : null;
  const date = (value: string) => new Date(value).toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US',
    { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const hasRewards = !!board.rewards || !!(data.latestReward && Date.parse(data.latestReward.weekStartsAtUtc) < Date.parse(data.weekStartsAtUtc));
  const active = section === 'rewards' && !hasRewards ? 'ranks' : section;
  const tabs = { ranks: t('boardRanks'), tasks: t('leaderboardTaskButton'), rewards: t('boardRewards') };
  return <>
    <MemoHero colors={[theme.mintTint, theme.sunTint]} style={styles.hero}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.date}>{t('leaderboardWeekDates', { start: date(data.weekStartsAtUtc), end: date(data.weekEndsAtUtc) })}</Text>
          <Text style={styles.heading}>{language === 'zh' ? board.titleZh : board.titleEn}</Text>
          <Text style={styles.body}>{optedIn ? language === 'zh' ? board.descriptionZh : board.descriptionEn : t('leaderboardPrivateScoreHint')}</Text>
        </View>
        {width / fontScale > 310 && <Momo mood="excited" size={86} />}
      </View>
      <View style={styles.row}>
        <MemoStat tone={theme.paper} variant="progress" label={t(optedIn ? 'leaderboardPreviewPoints' : 'leaderboardPersonalGoal')} value={points} />
        <MemoStat tone={theme.paper} variant="progress" label={t('leaderboardRankShort')} value={optedIn ? rank ? '#' + rank : '—' : t('leaderboardPrivateBadge')} />
      </View>
    </MemoHero>
    <MemoButton disabled={busy || !connected} label={!connected ? (language === 'zh' ? '联网后继续' : 'Connect to continue') : t(busy ? 'leaderboardSaving' : optedIn ? 'leaderboardPracticeAction' : 'leaderboardJoin')}
      onPress={optedIn ? () => router.push('/(tabs)/review') : onParticipation} />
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
      {momentum && <Text style={styles.body}>{momentum.kind === 'gap'
        ? home('leaderboardProgressGap', { points: momentum.pointsToMoveAhead }) : home('leaderboardProgressTop')}</Text>}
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
