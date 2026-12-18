import LoadingView from '@/components/LoadingView';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { CourseCover } from '../components/CourseCover';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoPage } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen } from '@/core/icons/lucide';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePersonalStudyCourses } from '../hooks/usePersonalStudy';
import type { PersonalStudySummary } from '../api/personalStudy.api';

export default function MemoWordListsScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') {
    return <Redirect href="/education/assignments" />;
  }
  return <WordLists />;
}

function WordLists() {
  const { styles: appearance } = useWordListsStyles();
  const { styles, theme, text } = appearance;
  const router = useRouter();
  const { t } = useTranslation('wordLists');
  const { roomId } = useLocalSearchParams<{ roomId?: string }>();
  const lists = usePersonalStudyCourses();
  const openList = (list: PersonalStudySummary) => {
    if (list.readyToLearn) {
      router.push({ pathname: '/education/my-courses/[courseId]', params: { courseId: list.id, ...(roomId ? { roomId } : {}) } });
      return;
    }
    router.push({ pathname: '/education/create-course', params: { draftId: list.id } });
  };

  let listContent: ReactNode;
  if (!lists.data) {
    listContent = null;
  } else if (lists.data?.length) {
    listContent = lists.data.map((list) => (
      <MemoMenuRow
        key={list.id}
        title={list.title}
        subtitle={`${t('wordCount', { count: list.studyItemCount, wordLabel: t(list.studyItemCount === 1 ? 'singularWord' : 'pluralWords') })} · ${t(list.readyToLearn ? 'ready' : 'draft')}`}
        leading={<CourseCover title={list.title} path={list.coverImagePath} size={62} />}
        icon={BookOpen}
        tone={theme.sunTint}
        onPress={() => openList(list)}
      />
    ));
  } else {
    listContent = (
      <View style={styles.empty}>
        <Momo size={80} mood="curious" />
        <Text style={text.heading}>{t('emptyTitle')}</Text>
        <Text style={[text.body, styles.center]}>{t('emptyBody')}</Text>
      </View>
    );
  }

  return (
    <MemoPage
      title={t('title')}
      eyebrow={t('eyebrow')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}>
      <MemoButton label={t('create')} onPress={() => router.push({ pathname: '/education/word-list-import', params: roomId ? { roomId } : {} })} />
      <QueryNotice sources={[lists]} loading={t('loading')} error={t('loadError')} />
    {listContent}
    </MemoPage>
  );
}

const useWordListsStyles = createThemedStyles((theme) => ({
  theme,
  text: {
    heading: [{ ...appTextStyles.figmaHeading, color: theme.ink }],
    body: [{ ...appTextStyles.figmaBody, color: theme.inkSoft }],
  },
  styles: StyleSheet.create({
    empty: { padding: appSpacing.xlPlus, gap: appSpacing.smPlus, alignItems: 'center', backgroundColor: theme.paper, borderRadius: appRadii.r25 },
    center: { textAlign: 'center' },
  }),
}));
