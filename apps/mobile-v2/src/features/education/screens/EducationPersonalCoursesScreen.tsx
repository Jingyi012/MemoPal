import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import {appIconSizes, appRadii, appSpacing} from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { type ReactNode, useCallback, useState } from 'react';
import { FlatList, Keyboard, RefreshControl, View, useWindowDimensions } from 'react-native';
import { Href, Redirect, useFocusEffect, useRouter } from 'expo-router';
import Ionicons from '@/core/icons/ionicons';
import { useAuth } from '@/contexts/AuthProvider';
import { ConfirmModal } from '@/components/ConfirmModal';
import { CompanionActor } from '@/features/profile/companion/CompanionActor';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { CommonHeader } from '@/components/CommonHeader';
import { LearningIconButton } from '../components/LearningIconButton';
import { LearningButton, LearningSkeleton, useLearningStyles } from '../components/LearningUi';
import { useEducationCopy } from '../i18n';
import { LearningChoiceMenu } from '../components/LearningChoiceMenu';
import { LearningWorkspaceActions } from '../components/LearningWorkspaceActions';
import { LearningLibraryCard } from '../components/LearningLibraryCard';
import { usePersonalLibraryStyles } from '../components/personalStudyLibraryStyles';
import { usePersonalStudyCourses, useRemoveLearningLibraryItem } from '../hooks/usePersonalStudy';
import { useEducationSavedCourses } from '../hooks/useEducationPracticeItems';
import { learningResumeRoute } from '../utils/learningActivity';
import { filterStudyLibrary, studyLibraryItems, type StudyLibraryFilter, type StudyLibraryItem } from '../utils/educationStudyLibrary';

export default function EducationPersonalCoursesScreen({ initialFilter = 'all', tabEntry = false, workspaceNavigation }: { initialFilter?: StudyLibraryFilter; tabEntry?: boolean; workspaceNavigation?: ReactNode }) {
  const { styles: common } = useLearningStyles(); const { styles: s, theme } = usePersonalLibraryStyles();
  const copy = useEducationCopy(); const router = useRouter(); const { user } = useAuth();
  const profile = useCurrentUser(); const personal = usePersonalStudyCourses(); const saved = useEducationSavedCourses();
  const remove = useRemoveLearningLibraryItem();
  const [pendingRemoval, setPendingRemoval] = useState<StudyLibraryItem | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const { width: windowWidth } = useWindowDimensions();
  const [listWidth, setListWidth] = useState(windowWidth);
  const grid = viewMode === 'grid';
  const [search, setSearch] = useState(''); const [filter, setFilter] = useState<StudyLibraryFilter>(initialFilter);
  const { refetch: refetchPersonal } = personal; const { refetch: refetchSaved } = saved;
  const refresh = useCallback(() => { void refetchPersonal(); void refetchSaved(); }, [refetchPersonal, refetchSaved]);
  useFocusEffect(useCallback(() => { if (user?.id && user.accountMode !== 'RestrictedLearner') refresh(); }, [refresh, user?.id, user?.accountMode]));
  const items = studyLibraryItems(personal.data ?? [], saved.data ?? []);
  const filtered = filterStudyLibrary(items, filter, search);
  const drafts = (personal.data ?? []).filter(item => !item.readyToLearn).length;
  const loading = filter === 'saved' ? saved.isLoading : filter === 'all' ? personal.isLoading || saved.isLoading : personal.isLoading;
  const filteredView = !!search.trim() || filter !== 'all';
  const create = () => { Keyboard.dismiss(); router.push('/education/create-course' as Href); };
  const askRemove = (item: StudyLibraryItem) => { Keyboard.dismiss(); remove.reset(); setPendingRemoval(item); };
  const confirmRemove = async () => {
    if (!pendingRemoval || remove.isPending) return;
    try { await remove.mutateAsync({ id: pendingRemoval.course.id, source: pendingRemoval.source }); setPendingRemoval(null); }
    catch { /* Keep the confirmation open with a safe, retryable error message. */ }
  };
  const personalRemoval = pendingRemoval?.source === 'personal';
  if (user?.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  return <View style={common.page}>
    <CommonHeader hideBackButton={tabEntry} additionalContent={workspaceNavigation} showAiCredits={false} title={tabEntry ? copy.myCoursesLearnTitle : copy.myCoursesLibraryTitle} actions={[{ component: <LearningWorkspaceActions /> }]} />
    <FlatList key={viewMode} numColumns={grid ? 2 : 1} columnWrapperStyle={grid ? s.gridColumns : undefined} onLayout={event => setListWidth(event.nativeEvent.layout.width)} data={filtered} keyExtractor={item => `${item.source}-${item.course.id}`} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl tintColor={theme.violetDeep} colors={[theme.violetDeep]} refreshing={personal.isRefetching || saved.isRefetching} onRefresh={refresh} />}
      ListHeaderComponent={<View style={{ gap: appSpacing.lg, marginBottom: appSpacing.micro }}>
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={copy.myCoursesBrowse} onPress={() => { Keyboard.dismiss(); router.push('/discover'); }} style={[s.row, { minHeight: 64, padding: appSpacing.comfortable, borderRadius: appRadii.card, backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line }]}>
          <Ionicons name="compass-outline" size={25} color={theme.violetDeep} />
          <View style={{ flex: 1, gap: appSpacing.microPlus }}><Text style={s.sectionTitle}>{copy.myCoursesBrowse}</Text><Text style={s.small}>{copy.myCoursesBrowseBody}</Text></View>
          <Ionicons name="arrow-forward" size={appIconSizes.xlarge} color={theme.violetDeep} />
        </AnimatedPressable>
        {tabEntry ? <AnimatedPressable accessibilityRole="button" onPress={() => router.push('/education/assignments')} style={[s.row, { minHeight: 52, paddingHorizontal: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line }]}><Ionicons name="checkbox-outline" size={appIconSizes.xxlarge} color={theme.successText} /><Text style={[s.small, { flex: 1, color: theme.successText }]}>{copy.myCoursesAssignments}</Text><Ionicons name="chevron-forward" size={appIconSizes.large} color={theme.successText} /></AnimatedPressable> : null}
        {!tabEntry ? <View style={s.hero}>
          <View style={s.heroCopy}>
            <View style={s.heroBadge}><Ionicons name="library-outline" size={appIconSizes.tiny} color={theme.heroInk} /><Text style={s.heroBadgeText}>{copy.myCoursesShelfEyebrow}</Text></View>
            <Text style={s.heroTitle}>{copy.myCoursesShelfTitle}</Text>
            <Text style={s.heroMeta}>{copy.myCoursesShelfCounts(personal.data?.length ?? '…', saved.data?.length ?? '…')}</Text>
          </View>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><CompanionActor stage={profile.user?.level ?? 1} size={94} cue={{ action: 'hello', sequence: 0 }} /></View>
        </View> : null}
        <View style={s.search}><Ionicons name="search-outline" size={appIconSizes.xlargePlus} color={theme.inkSoft} />
          <TextInput accessibilityLabel={copy.myCoursesSearchLabel} placeholder={copy.myCoursesSearchPlaceholder} value={search} onChangeText={setSearch}
            placeholderTextColor={theme.inkSoft} selectionColor={theme.violetDeep} style={s.searchInput} returnKeyType="search" onSubmitEditing={Keyboard.dismiss} />
          {search ? <LearningIconButton icon="close-circle-outline" variant="plain" label={copy.myCoursesClearSearch} onPress={() => setSearch('')} /> : <View style={{ width: 8 }} />}
        </View>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <LearningChoiceMenu value={filter} onChange={value => setFilter(value as StudyLibraryFilter)} title={copy.myCoursesFilterTitle} options={[
            { value: 'all', label: copy.myCoursesFilterAll, count: personal.data && saved.data ? items.length : '…' },
            { value: 'personal', label: copy.myCoursesFilterCreated, count: personal.data?.length ?? '…' },
            { value: 'saved', label: copy.myCoursesFilterSaved, count: saved.data?.length ?? '…' },
            { value: 'draft', label: copy.myCoursesFilterDrafts, count: personal.data ? drafts : '…' },
          ]} />
          <Text style={[s.small, { flex: 1 }]}>{copy.myCoursesItemCount(filtered.length)}</Text>
          <LearningIconButton icon={grid ? 'list-outline' : 'grid-outline'} label={grid ? copy.myCoursesListView : copy.myCoursesGridView} variant="plain"
            onPress={() => { Keyboard.dismiss(); setViewMode(grid ? 'list' : 'grid'); }} />
        </View>
        {([{ query: personal, label: copy.myCoursesCreatedErrorSource }, { query: saved, label: copy.myCoursesSavedErrorSource }]).map(({ query, label }) => query.isError ?
          <View key={label} style={s.card}><Text accessibilityRole="alert" style={s.small}>{copy.myCoursesRefreshError(label)}</Text><LearningButton secondary label={copy.myCoursesRetry} onPress={() => void query.refetch()} /></View> : null)}
      </View>}
      ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
      renderItem={({ item }) => <View style={{ width: grid ? Math.max(1, (listWidth - 44) / 2) : '100%' }}>
        <LearningLibraryCard item={item} grid={grid} onRemove={() => askRemove(item)} onStart={() => {
          Keyboard.dismiss();
          router.push((item.source === 'personal' && !item.course.readyToLearn ? `/education/create-course?draftId=${encodeURIComponent(item.course.id)}` : learningResumeRoute({ source: item.source === 'personal' ? 'personal' : 'public', courseId: item.course.id })) as Href);
        }} onPress={() => {
          Keyboard.dismiss();
          router.push((item.source === 'saved' ? `/community/education/${item.course.id}` : item.course.readyToLearn ? `/education/my-courses/${item.course.id}` : `/education/create-course?draftId=${item.course.id}`) as Href);
        }} />
      </View>}
      ListFooterComponent={loading && filtered.length ? <LearningSkeleton /> : null}
      ListEmptyComponent={loading ? <LearningSkeleton /> : personal.isError || saved.isError ? null : <View style={s.state}>
        <View style={s.stateIcon}><Ionicons name={filteredView ? 'search-outline' : 'library-outline'} size={30} color={theme.violetDeep} /></View>
        <Text style={s.sectionTitle}>{search.trim() ? copy.myCoursesNoMatch : filter === 'saved' ? copy.myCoursesSavedEmpty : filter === 'draft' ? copy.myCoursesDraftsEmpty : copy.myCoursesFirstEmpty}</Text>
        <Text style={[s.small, { textAlign: 'center' }]}>{filter === 'saved' && !search.trim() ? copy.myCoursesSavedHint : copy.myCoursesShelfHint}</Text>
        <LearningButton label={filter === 'saved' && !search.trim() ? copy.myCoursesExplore : filteredView ? copy.myCoursesViewAll : copy.myCoursesAddContent}
          onPress={filter === 'saved' && !search.trim() ? () => router.navigate('/discover' as Href) : filteredView ? () => { setFilter('all'); setSearch(''); Keyboard.dismiss(); } : create} />
      </View>}
    />
    <ConfirmModal visible={!!pendingRemoval} destructive subject={pendingRemoval?.course.title} isLoading={remove.isPending}
      title={personalRemoval ? copy.myCoursesDeleteTitle : copy.myCoursesRemoveSavedTitle}
      description={personalRemoval ? copy.myCoursesDeleteDescription : copy.myCoursesRemoveSavedDescription}
      confirmText={personalRemoval ? copy.myCoursesDelete : copy.myCoursesRemoveBookmark} cancelText={copy.myCoursesKeep}
      onConfirm={() => void confirmRemove()} onCancel={() => { if (!remove.isPending) setPendingRemoval(null); }}>
      {remove.isError ? <Text accessibilityRole="alert" style={[s.small, { color: theme.berryDeep }]}>{copy.myCoursesRemoveError}</Text> : null}
    </ConfirmModal>
  </View>;
}
