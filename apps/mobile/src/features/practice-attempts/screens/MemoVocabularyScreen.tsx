import { MemoLoading } from '@/components/ui/MemoLoading';
import LoadingView from '@/components/LoadingView';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoVocabularyArt, vocabularyArtwork } from '@/features/education/components/MemoVocabularyArt';
import {appIconSizes, appLayout, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { BookOpen, Search, Square, Star, Volume2 } from '@/core/icons/lucide';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMemoVocabulary, VOCABULARY_LIST_PAGE } from '../hooks/useMemoVocabulary';
import { useVocabularyAudio } from '../hooks/useVocabularyAudio';
import { useVocabularyFavorites } from '../hooks/useVocabularyFavorites';
import { filterVocabulary, isFavoriteWord, type VocabularyFilter } from '../utils/memoVocabulary';

const filters = [
  { id: 'all' },
  { id: 'learning' },
  { id: 'strong' },
  { id: 'favorites' },
] as const;
const noFavorites = new Set<string>();
const rowsPerPage = 24;

export default function MemoVocabularyScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  return <Vocabulary key={user.id} userId={user.id} />;
}

function Vocabulary({ userId }: { userId: string }) {
  const { styles: appearance } = useStyles();
  const { styles, theme, text } = appearance;
  const { t } = useTranslation('vocabulary');
  const router = useRouter();
  const [filter, setFilter] = useState<VocabularyFilter>('all');
  const [search, setSearch] = useState('');
  const [visibleRows, setVisibleRows] = useState(rowsPerPage);
  const [listLimit, setListLimit] = useState(VOCABULARY_LIST_PAGE);
  const vocabulary = useMemoVocabulary(userId, filter, listLimit);
  const favorites = useVocabularyFavorites(userId);
  const audio = useVocabularyAudio();
  const favoriteIds = favorites.ids ?? noFavorites;
  const shown = filterVocabulary(vocabulary.words, search, filter, favoriteIds);
  const online = useOnline();
  const canLoadMore = vocabulary.hasMoreLists || vocabulary.memories.hasNextPage || vocabulary.courses.hasNextPage;
  const loadingMore = vocabulary.loading || vocabulary.memories.isFetchingNextPage || vocabulary.courses.isFetchingNextPage;
  let emptyMessage = t('noWords');
  if (search.trim()) emptyMessage = t('noSearchMatches');
  else if (filter === 'favorites') emptyMessage = t('noFavorites');
  else if (filter === 'strong') emptyMessage = t('noStrong');
  else if (filter === 'learning') emptyMessage = t('noLearning');

  return <MemoPage title={t('title')} eyebrow={vocabulary.words.length ? t('wordsExplored', { count: vocabulary.words.length }) : t('yourVocabulary')}
    paging={shown.length > visibleRows ? {
      cursor: JSON.stringify([search, filter, visibleRows]), next: () => setVisibleRows(count => count + rowsPerPage),
    } : online && canLoadMore && !loadingMore && !vocabulary.failed ? {
      cursor: JSON.stringify([listLimit, vocabulary.memories.data?.pages.length, vocabulary.courses.data?.pages.length]),
      next: () => {
        if (vocabulary.hasMoreLists) setListLimit(count => count + VOCABULARY_LIST_PAGE);
        if (vocabulary.memories.hasNextPage) void vocabulary.memories.fetchNextPage();
        if (vocabulary.courses.hasNextPage) void vocabulary.courses.fetchNextPage();
      },
    } : undefined}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/review')}>
    <View style={styles.search}>
      <Search size={appIconSizes.largePlus} color={theme.violetDeep} />
      <AppTextInput accessibilityLabel={t('searchLabel')} placeholder={t('searchPlaceholder')} placeholderTextColor={theme.inkMuted} returnKeyType="search" style={styles.input}
        autoCorrect={false} value={search} onChangeText={value => { setSearch(value); setVisibleRows(rowsPerPage); }} />
    </View>
    <View style={styles.filters}>{filters.map(item => <Pressable accessibilityRole="button" key={item.id}
      accessibilityState={{ selected: filter === item.id }} style={[styles.filter, filter === item.id && styles.selected]}
      hitSlop={appLayout.filterChipHitSlop}
      onPress={() => { setFilter(item.id); setVisibleRows(rowsPerPage); }}><Text style={filter === item.id ? text.selectedFilterLabel : text.filterLabel}>{t(item.id)}</Text></Pressable>)}</View>
    <QueryNotice sources={vocabulary.sources.filter(item => !('isFetchNextPageError' in item && item.isFetchNextPageError))}
      loading={t('loading')} error={t('loadError')} />
    {favorites.error ? <MemoStatus message={t('favoritesError')} retry={favorites.retry} /> : null}
    {filter === 'favorites' ? <Text style={text.caption}>{t('favoritesLocal')}</Text> : null}
    {filter === 'favorites' && !favorites.ids && !favorites.error ? <MemoStatus loading message={t('favoritesLoading')} /> : null}
    {!vocabulary.loading && !vocabulary.failed && (!canLoadMore || !online) && !shown.length && (filter !== 'favorites' || favorites.ids)
      ? <MemoStatus message={emptyMessage} /> : null}
    {shown.length ? <View style={styles.words}>{shown.slice(0, visibleRows).map(word => {
      const liked = isFavoriteWord(word, favoriteIds);
      const playback = audio.playback?.id === word.id ? audio.playback.state : undefined;
      const playing = playback === 'speaking' || playback === 'loading';
      const detail = [...word.meanings, ...word.sources].join(' · ');
      return <View key={word.id} style={styles.row}>
        <View style={styles.art}>{vocabularyArtwork(word.word, word.language)
          ? <MemoVocabularyArt word={word.word} language={word.language} size={56} />
          : <BookOpen size={appIconSizes.xlargePlus} color={theme.violetDeep} />}</View>
        <View style={styles.word}>
          <Text style={text.label}>{word.word}</Text>
          {detail ? <Text style={text.caption}>{detail}</Text> : null}
          {playback === 'error' ? <Text accessibilityRole="alert" style={text.caption}>{t('audioUnavailable')}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('stopReading', { word: word.word }) : t('listenTo', { word: word.word })}
          accessibilityState={{ busy: playback === 'loading' }} style={styles.audio} onPress={() => audio.toggle(word)}>
          {playing ? <Square size={appIconSizes.mediumPlus} color={theme.violetDeep} /> : <Volume2 size={appIconSizes.large} color={theme.violetDeep} />}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={liked ? t('removeFavorite', { word: word.word }) : t('addFavorite', { word: word.word })}
          accessibilityState={{ selected: liked, disabled: !favorites.ids || favorites.saving }}
          disabled={!favorites.ids || favorites.saving} style={styles.favorite} onPress={() => void favorites.toggle(word)}>
          <Star size={appIconSizes.xlarge} color={theme.sunDeep} fill={liked ? theme.sun : 'none'} />
        </Pressable>
      </View>;
    })}</View> : null}
    <QueryNotice sources={[vocabulary.memories, vocabulary.courses].filter(source => source.isFetchNextPageError)} />
    {loadingMore && !vocabulary.loading ? <MemoLoading compact message={t('loadingMore')} /> : null}
    {!vocabulary.loading && !vocabulary.failed && !vocabulary.words.length && !canLoadMore
      ? <MemoButton label={t('openOwnWords')} onPress={() => router.push('/education/word-lists')} /> : null}
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => ({
  theme,
  text: {
    label: [appTextStyles.vocabularyWord, { color: theme.ink }],
    caption: [appTextStyles.figmaCaption, { color: theme.inkSoft }],
    filterLabel: [appTextStyles.figmaTab, { color: theme.inkSoft }],
    selectedFilterLabel: [appTextStyles.figmaTab, { color: theme.onAccent }],
  },
  styles: StyleSheet.create({
    search: { minHeight: 52, borderRadius: appRadii.r17, paddingHorizontal: appSpacing.mdPlus, gap: appSpacing.smPlus, flexDirection: 'row', alignItems: 'center', backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line },
    input: { flex: 1, minHeight: 48, color: theme.ink },
    filters: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.smTight, paddingVertical: appSpacing.mdPlus, marginVertical: -appSpacing.compact },
    filter: { minHeight: appLayout.filterChipHeight, paddingHorizontal: appSpacing.mdPlus, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.filterChip, backgroundColor: theme.paper },
    selected: { backgroundColor: theme.ink },
    words: { gap: appSpacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, minHeight: 82, padding: appSpacing.compact, borderRadius: appRadii.button, backgroundColor: theme.paper },
    art: { width: 60, minHeight: 49, alignItems: 'center', justifyContent: 'center' },
    word: { flex: 1, gap: appSpacing.microPlus },
    audio: { width: 44, height: 44, borderRadius: appRadii.r15, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.violetTint },
    favorite: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  }),
}));
