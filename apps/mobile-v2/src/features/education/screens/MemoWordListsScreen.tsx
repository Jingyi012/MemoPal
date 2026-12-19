import LoadingView from '@/components/LoadingView';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { CourseCover } from '../components/CourseCover';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoPage } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen, Search, X } from '@/core/icons/lucide';
import { useState, type ReactNode } from 'react';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { Keyboard, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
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
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState(false);
  const courses = lists.data ?? [];
  const draftCount = courses.filter(item => !item.readyToLearn).length;
  const hasBoth = draftCount > 0 && draftCount < courses.length;
  const showDrafts = hasBoth && drafts;
  const query = search.trim().normalize('NFKC').toLowerCase();
  const visible = courses.filter(item => (!showDrafts || !item.readyToLearn)
    && item.title.normalize('NFKC').toLowerCase().includes(query));
  const openList = (list: PersonalStudySummary) => {
    Keyboard.dismiss();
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
    listContent = visible.length ? visible.map((list) => (
      <MemoMenuRow
        key={list.id}
        title={list.title}
        subtitle={`${t('wordCount', { count: list.studyItemCount, wordLabel: t(list.studyItemCount === 1 ? 'singularWord' : 'pluralWords') })} · ${list.readyToLearn ? list.languageCode?.split('-')[0].toUpperCase() || t('ready') : t('draft')}`}
        leading={<CourseCover title={list.title} path={list.coverImagePath} size={62} />}
        icon={BookOpen}
        tone={theme.sunTint}
        onPress={() => openList(list)}
      />
    )) : <Text style={[text.body, styles.center]}>{t('notFound')}</Text>;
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
      refreshControl={<RefreshControl refreshing={lists.isRefetching} onRefresh={() => void lists.refetch()} />}
      footer={!searching && <MemoButton label={t('create')} onPress={() => router.push({ pathname: '/education/word-list-import', params: roomId ? { roomId } : {} })} />}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}>
      <QueryNotice sources={[lists]} loading={t('loading')} error={t('loadError')} />
      {courses.length > 4 || search ? <View style={styles.search}>
        <Search size={appIconSizes.large} color={theme.inkSoft} />
        <AppTextInput accessibilityLabel={t('search')} placeholder={t('search')} autoCapitalize="none"
          onFocus={() => setSearching(true)} onBlur={() => setSearching(false)} submitBehavior="blurAndSubmit"
          value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" style={{ flex: 1, minHeight: 48 }} />
        {(!!search || searching) && <Pressable accessibilityRole="button" accessibilityLabel={t('clear')} onPress={() => { setSearch(''); Keyboard.dismiss(); }}
          style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}>
          <X size={appIconSizes.large} color={theme.violetDeep} />
        </Pressable>}
      </View> : null}
      {hasBoth && <View style={{ flexDirection: 'row', gap: appSpacing.sm }}>
        {[false, true].map(onlyDrafts => <Pressable key={String(onlyDrafts)} accessibilityRole="button"
          accessibilityState={{ selected: showDrafts === onlyDrafts }} onPress={() => setDrafts(onlyDrafts)}
          style={[styles.filter, { backgroundColor: showDrafts === onlyDrafts ? theme.violetDeep : theme.paper }]}>
          <Text style={[appTextStyles.figmaLabel, { color: showDrafts === onlyDrafts ? theme.onAccent : theme.ink }]}>
            {onlyDrafts ? t('drafts') + ' · ' + draftCount : t('all')}
          </Text>
        </Pressable>)}
      </View>}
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
    search: { backgroundColor: theme.paper, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm,
      borderRadius: appRadii.control, paddingLeft: appSpacing.lg, paddingRight: appSpacing.sm },
    filter: { minHeight: 44, paddingHorizontal: appSpacing.md, borderRadius: appRadii.pill, justifyContent: 'center' },
    empty: { padding: appSpacing.xlPlus, gap: appSpacing.smPlus, alignItems: 'center', backgroundColor: theme.paper, borderRadius: appRadii.r25 },
    center: { textAlign: 'center' },
  }),
}));
