import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Momo } from '@/components/ui/Momo';
import { MemoHero } from '@/components/ui/MemoHero';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useMilestones } from '../../shared/hooks/useMilestones';
import { getMilestoneCopy, milestoneAccountProgress } from '../../shared/utils/milestoneDisplay';
import { MemoAchievementBadge } from '../components/MemoAchievementBadge';

export default function MemoAchievementsScreen() {
  const { t } = useTranslation('achievements');
  const { user, isLoading } = useAuth();
  if (isLoading) return <MemoPage title={t('achievementsTitle')} eyebrow={t('achievementsEyebrow')}><MemoStatus loading message={t('achievementsLoading')} /></MemoPage>;
  return user ? <AchievementsGrid key={user.id} /> : <Redirect href="/login" />;
}

function AchievementsGrid() {
  const { theme, styles } = useStyles();
  const router = useRouter();
  const { language, t } = useTranslation('achievements');
  const zh = language === 'zh';
  const { milestones, query, refetch } = useMilestones();
  const { user, query: account, refetch: refetchUser } = useCurrentUser();
  const [selectedId, setSelectedId] = useState<string>();
  const refresh = useCallback(() => {
    void refetch({ cancelRefetch: false });
    void refetchUser({ cancelRefetch: false });
  }, [refetch, refetchUser]);
  useFocusEffect(refresh);

  const list = milestones.filter(milestone => !milestone.isDeleted)
    .sort((left, right) => Number(Boolean(right.achievedAt)) - Number(Boolean(left.achievedAt)));
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const earnedCount = list.filter(item => item.achievedAt).length;
  const visible = list.filter(item => filter === 'all' || Boolean(item.achievedAt) === (filter === 'earned'));
  const selected = list.find(milestone => milestone.id === selectedId);
  const selectedCopy = selected ? getMilestoneCopy(selected, t) : undefined;
  const progress = selected ? milestoneAccountProgress(selected, user) : null;
  const status = (earned: boolean) => earned ? t('achievementEarned') : t('achievementLocked');
  const date = selected?.achievedAt && Number.isFinite(Date.parse(selected.achievedAt)) ?
    new Intl.DateTimeFormat(zh ? 'zh-CN' : undefined, { dateStyle: 'medium' }).format(new Date(selected.achievedAt)) : null;
  const close = () => setSelectedId(undefined);

  return <MemoPage title={t('achievementsTitle')} eyebrow={t('achievementsEyebrow')}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/achievements')}>
    <QueryNotice sources={[query, account]} loading={t('achievementsLoading')} error={t('achievementsRefreshError')} />
    {query.isSuccess && !list.length ? <MemoStatus message={t('achievementsEmpty')} /> : null}
    {list.length ? <>
      <MemoHero colors={[theme.mintTint, theme.sunTint]} style={styles.summary}>
        <Text style={[appTextStyles.sectionTitle, styles.label]}>{t('achievementEarned')} · {earnedCount} / {list.length}</Text>
        <View style={styles.track}><View style={[styles.fill, { width: `${earnedCount / list.length * 100}%` }]} /></View>
      </MemoHero>
      <MemoTabs selected={filter} onChange={setFilter} labels={{ all: t('allBadges'), earned: status(true), locked: status(false) }} />
      {!visible.length && (filter === 'locked' && earnedCount === list.length
        ? <View style={styles.detail}>
            <Momo mood="excited" size={114} />
            <Text style={[appTextStyles.figmaHeading, styles.heading, styles.center]}>{t('allBadgesEarned')}</Text>
          </View>
        : <MemoStatus message={t('noMatchingBadges')} />)}
    </> : null}
    <View style={styles.grid}>{visible.map(milestone => {
      const earned = Boolean(milestone.achievedAt);
      const goal = !earned && milestoneAccountProgress(milestone, user);
      const { title } = getMilestoneCopy(milestone, t);
      return <Pressable key={milestone.id} accessibilityRole="button" accessibilityLabel={`${title}, ${status(earned)}`}
        onPress={() => setSelectedId(milestone.id)} style={[styles.card, earned && styles.earned]}>
        <MemoAchievementBadge milestone={milestone} earned={earned} />
        <Text style={[appTextStyles.figmaLabel, styles.label, styles.center]}>{title}</Text>
        <Text style={[appTextStyles.figmaCaption, styles.caption]}>{goal ? `${goal.current} / ${goal.target}` : status(earned)}</Text>
        {goal ? <View style={[styles.track, { width: '80%' }]}><View style={[styles.fill, { width: `${goal.current / goal.target * 100}%` }]} /></View> : null}
      </Pressable>;
    })}</View>
    <AppBottomSheet visible={!!selected} onClose={close}>
      {selected && selectedCopy ? <ScrollView contentContainerStyle={styles.detail}>
        <MemoAchievementBadge milestone={selected} earned={Boolean(selected.achievedAt)} size={106} />
        <Text accessibilityRole="header" style={[appTextStyles.figmaHeading, styles.heading, styles.center]}>{selectedCopy.title}</Text>
        <Text style={[appTextStyles.figmaLabel, styles.label, styles.center]}>{status(Boolean(selected.achievedAt))}{date ? ` · ${date}` : ''}</Text>
        {selectedCopy.description ? <Text style={[appTextStyles.figmaBody, styles.body, styles.center]}>{selectedCopy.description}</Text> : null}
        {!selected.achievedAt && progress ? <View style={styles.progress}>
          <Text style={[appTextStyles.figmaLabel, styles.label, styles.center]}>{progress.current} / {progress.target}</Text>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, now: progress.current, max: progress.target }} style={styles.track}>
            <View style={[styles.fill, { width: `${progress.current / progress.target * 100}%` }]} />
          </View>
        </View> : null}
        <View style={styles.close}><MemoButton label={t('close')} onPress={close} /></View>
      </ScrollView> : null}
    </AppBottomSheet>
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  heading: { color: theme.ink },
  label: { color: theme.ink },
  body: { color: theme.inkSoft },
  caption: { color: theme.inkMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: appSpacing.compact },
  card: { width: '48%', borderWidth: 1.5, borderColor: theme.line, minHeight: 188, borderRadius: appRadii.r21, backgroundColor: theme.paper, padding: appSpacing.compact, alignItems: 'center', justifyContent: 'center', gap: appSpacing.fine },
  earned: { backgroundColor: theme.paper, borderColor: theme.sun },
  summary: { padding: appSpacing.lg, borderRadius: appRadii.card, gap: appSpacing.md, backgroundColor: theme.paper },
  center: { textAlign: 'center' },
  detail: { alignItems: 'center', gap: appSpacing.compact, paddingBottom: appSpacing.sm },
  progress: { alignSelf: 'stretch', gap: appSpacing.tight },
  track: { height: 8, borderRadius: appRadii.r4, backgroundColor: theme.line, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: theme.violetDeep },
  close: { alignSelf: 'stretch', marginTop: appSpacing.xs },
}));
