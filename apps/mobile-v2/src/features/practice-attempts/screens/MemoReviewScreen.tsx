import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { formatReviewTime } from '../utils/reviewDate';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { CourseCover } from '@/features/education/components/CourseCover';
import { usePersonalStudyCourses } from '@/features/education/hooks/usePersonalStudy';
import { useEducationPublicCourses } from '@/features/education/hooks/useEducationPracticeItems';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { AppButton } from '@/components/ui/AppButton';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import {appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { MemoHero } from '@/components/ui/MemoHero';
import { Redirect, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Layers, RotateCw } from '@/core/icons/lucide';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReviewDashboard } from '../hooks/useReviewDashboard';
import { groupMemoryReviews } from '../utils/reviewGrouping';
import type { DueMemoryReview } from '../types/practiceAttempt.types';
import { reviewLearningRoute } from '../utils/reviewLearningRoute';

export default function MemoReviewScreen() {
  const { user } = useAuth();
  return user?.accountMode === 'RestrictedLearner' ? <Redirect href="/education/assignments" /> : <ReviewDashboard />;
}

function ReviewDashboard() {
  const { styles, theme } = useStyles();
  const { t, language } = useTranslation('reviewDashboard');
  const router = useRouter();
  const { due, upcoming, summary } = useReviewDashboard();
  const [memoryQueuesOpen, setMemoryQueuesOpen] = useState(false);
  const personal = usePersonalStudyCourses();
  const catalog = useEducationPublicCourses('');
  const courseFor = (review: DueMemoryReview) =>
    (review.courseIsPublic ? catalog.data : personal.data)?.find(item => item.id === review.courseId);
  const reviewTitle = (review: DueMemoryReview) => {
    const title = courseFor(review)?.title;
    return title && title !== review.memorySetTitle ? `${title} · ${review.memorySetTitle}` : review.memorySetTitle;
  };
  const cover = (review: DueMemoryReview) => {
    const course = courseFor(review);
    return course ? <CourseCover title={course.title} path={course.coverImagePath} size={52} /> : undefined;
  };
  const rounds = groupMemoryReviews(due.data ?? []);
  const start = (review: DueMemoryReview) => router.push(reviewLearningRoute(review));
  const first = rounds[0];
  const planned = groupMemoryReviews([...(upcoming.data ?? [])].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt)));
  const dueIds = new Set(rounds.map(item => item.review.memorySetId));
  const later = planned.filter(item => !dueIds.has(item.review.memorySetId));
  const schedule = later.slice(first || !due.data ? 0 : 1, first ? 3 : 4);
  const next = planned[0]?.review;
  const hasChoice = rounds.length + later.length > 1;
  const formatTime = (value: string) => formatReviewTime(value, language === 'zh');
  const nextTime = next && formatTime(next.dueAt);
  const online = useOnline();
  const reviewUnavailable = !online || due.isError || (!first && upcoming.isError);
  const ready = !!first || !!(due.data && upcoming.data);
  const notice = <QueryNotice sources={[due, upcoming]} loading={t('loading')} error={t('loadError')} />;
  const weakCount = summary?.weak.length;

  return <MemoPage title={t('title')} eyebrow={t('eyebrow')}>
    {notice}
    {ready && <MemoHero colors={first ? [theme.sunTint, theme.sunLine] : [theme.mintTint, theme.skyTint]} style={styles.hero}>
      <View style={styles.heroCopy}>
        {first ? <>
          <Text style={styles.kicker}>{due.data?.length} {due.data?.length === 1 ? t('dueOne') : t('dueMany')}</Text>
          <Text style={styles.heroLabel}>{reviewTitle(first.review)}</Text>
          <Text style={styles.next}>{t('dueCount', { count: first.itemCount })}</Text>
        </> : next ? <>
          <Text style={styles.kicker}>{t('caughtUp')}</Text>
          <Text style={styles.heroLabel}>{reviewTitle(next)}</Text>
          {nextTime && <Text style={styles.next}>{t('nextAt', { time: nextTime })}</Text>}
        </> : <>
          <Text style={styles.heroLabel}>{t('firstReviewTitle')}</Text>
          <Text style={styles.next}>{t('firstLesson')}</Text>
        </>}
      </View>
      <Momo size={90} mood={first ? 'happy' : 'excited'} />
    </MemoHero>}
    {ready && reviewUnavailable && (first || next) ? <AppButton fullWidth disabled
      label={online ? (language === 'zh' ? '请先刷新复习计划' : 'Refresh your plan to start')
        : (language === 'zh' ? '联网后可开始复习' : 'Connect to start review')} onPress={() => undefined} /> : ready && (first ? (
      <AppButton
        fullWidth
        label={t('startReview')}
        trailingIcon={ArrowRight}
        onPress={() => start(first.review)}
        size="large"
      />
    ) : next ? <AppButton variant="secondary" fullWidth trailingIcon={ArrowRight} label={t('early')} onPress={() => start(next)} />
      : <AppButton fullWidth trailingIcon={ArrowRight} label={t('explore')} onPress={() => router.push('/discover')} />)}
    <MemoShortcutGroup>
      <MemoShortcut icon={BookOpen} title={t('vocabulary')} tone={theme.skyTint} onPress={() => router.push('/vocabulary')} />
      {hasChoice && <MemoShortcut icon={Layers} title={t('reviewByMemory')} tone={theme.mintTint} onPress={() => setMemoryQueuesOpen(true)} />}
    </MemoShortcutGroup>
    {weakCount ? <MemoMenuRow icon={RotateCw} title={t('weakWords')} subtitle={t('weakCount', { count: weakCount })}
      tone={theme.peachTint} onPress={() => router.push('/weak-words')} /> : null}
    {schedule.length ? <View style={styles.memoryReviewItems}>
      <MemoSectionHeading title={t('upcoming')} />
      {schedule.map(({ review }) => (
        <MemoMenuRow key={review.memorySetId} disabled={reviewUnavailable} icon={RotateCw} leading={cover(review)} title={reviewTitle(review)}
          subtitle={formatTime(review.dueAt)} onPress={() => start(review)} />
      ))}

    </View> : null}
    <AppBottomSheet scrollable visible={memoryQueuesOpen} onClose={() => setMemoryQueuesOpen(false)}>
      <View style={styles.memoryReviewItems}>
        <MemoSectionHeading title={t('reviewByMemory')} />
        {notice}
        {rounds.map(({ review, itemCount }) => <MemoMenuRow key={review.memorySetId} disabled={reviewUnavailable} icon={RotateCw}
          leading={cover(review)} title={reviewTitle(review)} subtitle={t('dueCount', { count: itemCount })}
          onPress={() => { setMemoryQueuesOpen(false); start(review); }} />)}
        {later.length ? <MemoSectionHeading title={t('early')} /> : null}
        {later.map(({ review }) => <MemoMenuRow key={review.memorySetId} disabled={reviewUnavailable} icon={RotateCw}
          leading={cover(review)} title={reviewTitle(review)} subtitle={formatTime(review.dueAt)}
          onPress={() => { setMemoryQueuesOpen(false); start(review); }} />)}
        {!rounds.length && !later.length && due.data && upcoming.data ? <>
          <MemoStatus message={t('firstLesson')} />
          <MemoButton label={t('explore')} onPress={() => { setMemoryQueuesOpen(false); router.push('/discover'); }} />
        </> : null}
      </View>
    </AppBottomSheet>
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  hero: { minHeight: 150, padding: appSpacing.lgPlus, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', gap: appSpacing.compact },
  heroCopy: { flex: 1 },
  kicker: { ...appTextStyles.eyebrow, color: theme.violetDeep, marginBottom: appSpacing.sm },
  next: { ...appTextStyles.figmaBody, color: theme.inkSoft, marginTop: appSpacing.sm },
  heroLabel: { ...appTextStyles.sectionTitle, color: theme.ink },
  memoryReviewItems: { gap: appSpacing.md },
}));
