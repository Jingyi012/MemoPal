import { AppText as Text } from '@/components/ui/AppText';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { LearningChoiceMenu } from '@/features/education/components/LearningChoiceMenu';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { Sparkles } from '@/core/icons/lucide';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoAchievementBadge } from '../../achievements/components/MemoAchievementBadge';
import { useMilestones } from '../../shared/hooks/useMilestones';
import { useXpEvents } from '../../shared/hooks/useXpEvents';
import { getMilestoneCopy } from '../../shared/utils/milestoneDisplay';

type RewardFilter = 'all' | 'xp' | 'milestone';
type TimelineEntry = { id: string; type: Exclude<RewardFilter, 'all'>; title: string; subtitle?: string; points?: number; occurredAt: string };

export default function RewardsHistoryScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  return user ? <RewardTimeline key={user.id} /> : <Redirect href="/login" />;
}

function RewardTimeline() {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const { t, language } = useTranslation('rewards');
  const zh = language === 'zh';
  const { events, isLoading: isLoadingXp, isError: xpError, refetch: refetchXp } = useXpEvents({ recentDays: 30 });
  const { milestones, isLoading: isLoadingMilestones, isError: milestonesError, refetch: refetchMilestones } = useMilestones();
  const [filter, setFilter] = useState<RewardFilter>('all');

  const timeline = useMemo<TimelineEntry[]>(() => {
    const xpEntries: TimelineEntry[] = events.filter(event => !event.isDeleted).map(event => ({
      id: 'xp-' + event.id,
      type: 'xp',
      title: event.sourceType === 'memory_learned' ? t('memoryLearned') : event.sourceType === 'due_review_completed' ? t('reviewCompleted')
        : event.sourceType === 'extra_practice_completed' ? t('extraPractice') : t('xpEarned'),
      points: event.xpAmount,
      occurredAt: event.createdAt,
    }));
    const badgeEntries: TimelineEntry[] = milestones.flatMap(milestone => {
      if (!milestone.achievedAt || milestone.isDeleted) return [];
      const { title, description } = getMilestoneCopy(milestone, t);
      return [{ id: 'milestone-' + milestone.id, type: 'milestone', title, subtitle: description ?? t('milestoneAchieved'), occurredAt: milestone.achievedAt }];
    });
    return [...xpEntries, ...badgeEntries].sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt));
  }, [events, milestones, t]);

  const groups = new Map<string, TimelineEntry[]>();
  for (const entry of timeline) {
    if (filter !== 'all' && entry.type !== filter) continue;
    const day = dayLabel(entry.occurredAt, t('today'), t('yesterday'));
    const entries = groups.get(day);
    if (entries) entries.push(entry);
    else groups.set(day, [entry]);
  }
  const loading = (filter !== 'milestone' && isLoadingXp) || (filter !== 'xp' && isLoadingMilestones);
  const hasError = (filter !== 'milestone' && xpError) || (filter !== 'xp' && milestonesError);
  const filters = [{ value: 'all', label: t('all') }, { value: 'xp', label: 'XP' }, { value: 'milestone', label: t('milestones') }];

  return <MemoPage title={t('title')} eyebrow={zh ? '你的记忆里程碑' : 'YOUR MEMORY MILESTONES'}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/progress')}>
    <LearningChoiceMenu value={filter} onChange={value => setFilter(value as RewardFilter)}
      title={zh ? '奖励类型' : 'Reward type'} options={filters} />
    <Text style={styles.caption}>{zh ? 'XP：最近 30 天 · 里程碑：全部已达成' : 'XP: last 30 days · Milestones: all achieved'}</Text>
    {hasError ? <MemoStatus message={zh ? '部分记录暂时无法加载' : 'Some rewards could not load'}
      retry={() => void Promise.all([refetchXp(), refetchMilestones()])} /> : null}
    {loading ? <MemoStatus loading message={zh ? '正在加载奖励…' : 'Loading rewards…'} /> : null}
    {!loading && !hasError && groups.size === 0 ? <MemoStatus message={t('emptyBody')} /> : null}
    {[...groups].map(([day, entries]) => <View key={day} style={styles.group}>
      <Text accessibilityRole="header" style={styles.eyebrow}>{day}</Text>
      {entries.map(entry => <View key={entry.id} style={styles.rewardCard}>
        <View style={styles.icon}>{entry.type === 'milestone' ? <MemoAchievementBadge earned size={37} /> : <Sparkles size={appIconSizes.xlarge} color={theme.violetDeep} />}</View>
        <View style={styles.copy}>
          <Text style={styles.label}>{entry.title}</Text>
          {entry.subtitle ? <Text style={styles.body}>{entry.subtitle}</Text> : null}
          <Text style={styles.caption}>{new Date(entry.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
        {entry.points != null ? <Text style={styles.points}>{entry.points > 0 ? '+' : ''}{entry.points} XP</Text> : null}
      </View>)}
    </View>)}
  </MemoPage>;
}

function dayLabel(iso: string, todayLabel: string, yesterdayLabel: string) {
  const date = new Date(iso);
  const today = new Date();
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  if (day === new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) return todayLabel;
  if (day === new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1).getTime()) return yesterdayLabel;
  return date.toLocaleDateString();
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  group: { gap: appSpacing.sm },
  rewardCard: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight, borderRadius: appRadii.button, backgroundColor: theme.paper, padding: appSpacing.md },
  icon: { width: 44, height: 44, borderRadius: appRadii.control, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: appSpacing.microPlus },
  points: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  eyebrow: { ...appTextStyles.eyebrow, color: theme.violetDeep },
}));

