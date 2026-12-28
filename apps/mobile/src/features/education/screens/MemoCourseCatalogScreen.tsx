import { QueryNotice } from '@/components/ui/QueryNotice';
import { useEducationLearningPreferences } from '../hooks/useEducationLearningPreferences';
import { CourseCover } from '../components/CourseCover';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useDebouncedValue } from '@/core/hooks/useDebouncedValue';
import { courseProgressValue } from '../utils/courseLessonProgress';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { Search } from '@/core/icons/lucide';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useEducationGuidedCourseProgress, useEducationPublicCourses } from '../hooks/useEducationPracticeItems';
import type { EducationPublicCourseSummary } from '../types/educationPractice.types';
import { courseAudienceLabels } from '../utils/educationCourseAudience';
import { isCurrentLearningCourse, recommendFirstCourse } from '../utils/educationLearningPreferences';

const categories = ['All', 'English', 'Chinese', 'Malay'] as const;
type Category = typeof categories[number];
const categoryTranslationKeys = {
  All: 'all', English: 'english', Chinese: 'chinese', Malay: 'malay',
} as const;
function inCategory(course: EducationPublicCourseSummary, category: Category) {
  switch (category) {
    case 'All': return true;
    case 'English': return course.subjectCode === 'english';
    case 'Chinese': return course.subjectCode === 'chinese';
    case 'Malay': return course.subjectCode === 'malay' || course.languageCode === 'ms';
  }
}

export default function MemoCourseCatalogScreen() {
  const { user } = useAuth();
  return user?.accountMode === 'RestrictedLearner' ? <Redirect href="/education/assignments" /> : <CourseCatalog />;
}

function CourseCatalog() {
  const { user } = useAuth();
  const { query: preferences } = useEducationLearningPreferences(user?.id ?? '');
  const { t } = useTranslation('courseCatalog');
  const { styles: appearance } = useCourseCatalogStyles();
  const { styles, theme, text } = appearance;
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 280;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category>('All');
  const term = useDebouncedValue(search.trim(), 300);
  const courses = useEducationPublicCourses(term);
  const filtered = courses.data?.filter((course) => isCurrentLearningCourse(course.id) && inCategory(course, category)) ?? [];
  const featured = recommendFirstCourse(filtered, preferences.data ?? null).course;
  const open = (courseId: string) => router.push({ pathname: '/community/education/[courseId]', params: { courseId } });

  return <MemoPage title={t('title')} eyebrow={t('eyebrow')} onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
    <View style={styles.search}>
      <Search size={appIconSizes.largePlus} color={theme.violetDeep} />
      <TextInput accessibilityLabel={t('search')} placeholder={t('search')} placeholderTextColor={theme.inkMuted} value={search} onChangeText={setSearch} returnKeyType="search" style={styles.input} />
    </View>
    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {categories.map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: category === item }} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.selectedChip]}>
        <Text style={category === item ? text.selectedChip : text.caption}>{t(categoryTranslationKeys[item])}</Text>
      </Pressable>)}
    </ScrollView>
    <QueryNotice sources={[courses]} loading={t('loading')} error={t('loadError')} />
    {!courses.data ? null : !featured ? <MemoStatus message={t('noResults')} /> : <>
      <FeaturedCourse course={featured} onPress={() => open(featured.id)} />
      <View style={[styles.grid, stacked && styles.stackedGrid]}>
        {filtered.filter((course) => course.id !== featured.id).map((course) => (
          <Pressable key={course.id} accessibilityRole="button" onPress={() => open(course.id)} style={[styles.mini, stacked && styles.stackedMini, { backgroundColor: getCourseTone(course.subjectCode, theme) }]}>
            <CourseCover path={course.coverImagePath} title={course.title} size={92} wide />
            <View style={styles.miniCopy}>
              <Text style={text.label}>{course.title}</Text>
              <Text style={text.caption}>
                {t(course.assessmentCount === 1 ? 'lessonOne' : 'lessonMany', { count: course.assessmentCount })}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </>}
  </MemoPage>;
}

function FeaturedCourse({ course, onPress }: { course: EducationPublicCourseSummary; onPress: () => void }) {
  const { language, t } = useTranslation('courseCatalog');
  const { styles: appearance } = useCourseCatalogStyles();
  const { styles, theme, text } = appearance;
  const progress = useEducationGuidedCourseProgress(course.id);
  const lessons = progress.data?.lessons;
  const percent = lessons && courseProgressValue(lessons.map(lesson => lesson.assessmentId), lessons);
  const description = course.description?.trim();
  const audience = courseAudienceLabels(course, language === 'zh')[0];
  const lessonCount = t(course.assessmentCount === 1 ? 'lessonOne' : 'lessonMany', { count: course.assessmentCount });
  const courseSummary = [audience, lessonCount].filter(Boolean).join(' · ');
  return <LinearGradient colors={[theme.violetTint, theme.sand]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.feature}>
    <CourseCover path={course.coverImagePath} title={course.title} size={146} wide />
    <Text style={text.eyebrow}>{language === 'en' ? courseSummary.toLocaleUpperCase('en') : courseSummary}</Text>
    <Text accessibilityRole="header" style={text.featureTitle}>{course.title}</Text>
    {description ? <Text style={text.body}>{description}</Text> : null}
    {percent !== undefined ? <View style={styles.progress} accessible accessibilityRole="progressbar" accessibilityLabel={t('courseProgress')} accessibilityValue={{ min: 0, max: 100, now: percent }}>
      <View style={styles.track}>
          <LinearGradient colors={[theme.violet, theme.violetDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={text.caption}>{percent}%</Text>
    </View> : null}
    <MemoButton label={t('viewCourse')} onPress={onPress} />
  </LinearGradient>;
}

const useCourseCatalogStyles = createThemedStyles((theme) => ({
  theme,
  text: {
    eyebrow: [{ ...appTextStyles.eyebrow, color: theme.violetDeep }],
    body: [{ ...appTextStyles.figmaBody, color: theme.inkSoft }],
    label: [{ ...appTextStyles.figmaLabel, color: theme.ink }],
    caption: [{ ...appTextStyles.figmaCaption, color: theme.inkSoft }],
    selectedChip: [{ ...appTextStyles.figmaCaption, color: theme.onAccent }],
    featureTitle: [{ ...appTextStyles.lessonTitle, color: theme.ink }],
  },
  styles: StyleSheet.create({
    search: { minHeight: 49, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, paddingHorizontal: appSpacing.mdPlus, borderRadius: appRadii.largeControl, borderColor: theme.line, borderWidth: 1, backgroundColor: theme.paper },
    input: { ...appTextStyles.figmaBody, color: theme.ink, flex: 1, minHeight: 44 },
    chips: { gap: appSpacing.smTight },
    chip: { minHeight: 44, paddingHorizontal: appSpacing.mdPlus, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.filterChip, backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line },
    selectedChip: { backgroundColor: theme.violetDeep, borderColor: theme.violetDeep },
    feature: { ...appShadows.panel, padding: appSpacing.lgPlus, gap: appSpacing.smTight, borderRadius: appRadii.r25 },
    progress: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smPlus, marginVertical: appSpacing.tight },
    track: { flex: 1, height: 10, borderRadius: appRadii.r9, backgroundColor: theme.line, overflow: 'hidden' },
    fill: { height: '100%', borderRadius: appRadii.r9 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.compact },
    stackedGrid: { flexDirection: 'column', flexWrap: 'nowrap' },
    mini: { ...appShadows.panel, flexBasis: '46%', flexGrow: 1, maxWidth: '50%', minHeight: 124, borderRadius: appRadii.card, padding: appSpacing.comfortable, gap: appSpacing.smPlus },
    stackedMini: { flexBasis: 'auto', maxWidth: '100%', minHeight: 70, flexDirection: 'row', alignItems: 'center' },
    miniCopy: { flex: 1, gap: appSpacing.xs },
  }),
}));

function getCourseTone(subjectCode: string | null | undefined, theme: ReturnType<typeof useCourseCatalogStyles>['theme']) {
  switch (subjectCode) {
    case 'chinese': return theme.peachTint;
    case 'malay': return theme.skyTint;
    case 'memory': return theme.violetTint;
    case 'math':
    case 'science': return theme.sunTint;
    default: return theme.mintTint;
  }
}
