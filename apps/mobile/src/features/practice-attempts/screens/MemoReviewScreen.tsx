import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { formatReviewTime } from '../utils/reviewDate';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { CourseCover } from '@/features/education/components/CourseCover';
import { usePersonalStudyCourses } from '@/features/education/hooks/usePersonalStudy';
import { useEducationPublicCourses } from '@/features/education/hooks/useEducationPracticeItems';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { AppButton } from '@/components/ui/AppButton';
import { MemoMenuRow, MemoPage } from '@/components/ui/MemoPage';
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
import { groupCourseReviews, groupMemoryReviews } from '../utils/reviewGrouping';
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
  const { t: words } = useTranslation('wordLists');
  const [courseKey, setCourseKey] = useState<string>();
  const personal = usePersonalStudyCourses();
  const catalog = useEducationPublicCourses('');
  const courseFor = (review: DueMemoryReview) =>
    (review.courseIsPublic ? catalog.data : personal.data)?.find(item => item.id === review.courseId);
  const lessonTitle = (review: DueMemoryReview) => {
    const title = review.memorySetTitle;
    const unit = /^(?:unit|单元)\s*(\d+)$/i.exec(title);
    const lesson = /^(?:lesson\s*(\d+)|第\s*(\d+)\s*课)$/i.exec(title);
    if (unit) return t('unit', { number: unit[1] });
    if (lesson) return t('lesson', { number: lesson[1] ?? lesson[2] });
    return title;
  };
  const reviewTitle = (review: DueMemoryReview) => {
    const title = courseFor(review)?.title;
    const lesson = lessonTitle(review);
    return title && title !== lesson ? `${title} · ${lesson}` : lesson;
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
  const courses = groupCourseReviews(rounds, planned);
  const next = planned[0]?.review;
  const courseTitle = (review: DueMemoryReview) => courseFor(review)?.title || lessonTitle(review);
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
      <MemoShortcut icon={Layers} title={words('title')} tone={theme.mintTint} onPress={() => router.push('/education/word-lists')} />
      <MemoShortcut icon={BookOpen} title={t('vocabulary')} tone={theme.skyTint} onPress={() => router.push('/vocabulary')} />
    </MemoShortcutGroup>
    {weakCount ? <MemoMenuRow icon={RotateCw} title={t('weakWords')} subtitle={t('weakCount', { count: weakCount })}
      tone={theme.peachTint} onPress={() => router.push('/weak-words')} /> : null}
    {courses.length > 1 || courses[0]?.lessons.length > 1 ? <View style={styles.memoryReviewItems}>
      <MemoSectionHeading title={t('byCourse')} />
      {courses.map(({ key, lessons, dueCount }) => {
        const { review } = lessons[0];
        const timing = dueCount ? t('wordsDue', { count: dueCount }) : formatTime(review.dueAt);
        const multiple = lessons.length > 1;
        const expanded = multiple && courseKey === key;
        const action = dueCount ? t('startReview') : t('early');
        return <MemoShortcutGroup key={key}>
          <MemoMenuRow embedded disabled={reviewUnavailable} icon={RotateCw} leading={cover(review)}
            expanded={multiple ? expanded : undefined} title={courseTitle(review)}
            subtitle={`${multiple ? t('roundCount', { count: lessons.length }) : action} · ${timing}`}
            onPress={() => multiple ? setCourseKey(expanded ? undefined : key) : start(review)} />
          {expanded && lessons.map(({ review: lesson, itemCount }, index) => (
            <MemoMenuRow embedded key={lesson.memorySetId} disabled={reviewUnavailable}
              icon={RotateCw} tone={theme.mintTint} title={`${index + 1}. ${lessonTitle(lesson)}`}
              subtitle={dueIds.has(lesson.memorySetId) ? t('wordsDue', { count: itemCount })
                : t('early') + ' · ' + formatTime(lesson.dueAt)}
              onPress={() => start(lesson)} />
          ))}
        </MemoShortcutGroup>;
      })}
    </View> : null}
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
