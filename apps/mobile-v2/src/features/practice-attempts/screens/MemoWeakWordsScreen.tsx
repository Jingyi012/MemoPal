import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoVocabularyArt, vocabularyArtwork } from '@/features/education/components/MemoVocabularyArt';
import { useMemorySet } from '@/features/memory-sets';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { BookOpen, RotateCw, Square, Volume2 } from '@/core/icons/lucide';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReviewDashboard } from '../hooks/useReviewDashboard';
import { useVocabularyAudio } from '../hooks/useVocabularyAudio';
import type { DueMemoryReview } from '../types/practiceAttempt.types';
import { groupMemoryReviews } from '../utils/reviewGrouping';
import { reviewLearningRoute } from '../utils/reviewLearningRoute';

export default function MemoWeakWordsScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  return <WeakWords key={user.id} />;
}

function WeakWords() {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('weakWords');
  const router = useRouter();
  const { due, upcoming, summary, refresh } = useReviewDashboard();
  const [selectedId, setSelectedId] = useState<string>();
  const weak = summary?.weak ?? [];
  const groups = groupMemoryReviews(weak);
  const selected = groups.find(({ review }) => review.memorySetId === selectedId) ?? groups[0];
  const back = () => router.canGoBack() ? router.back() : router.replace('/(tabs)/review');
  const failed = due.isError || upcoming.isError;
  const paused = due.isPaused || upcoming.isPaused;

  return <MemoPage title={t('title')} eyebrow={t('eyebrow')} onBack={back}>
    {failed ? <MemoStatus message={t('loadError')} retry={refresh} />
      : !summary ? <MemoStatus message={paused ? t('offline') : t('loading')} loading={!paused} />
        : !weak.length ? <MemoStatus message={t('empty')} />
          : <>
            <View style={styles.insight}>
              <RotateCw size={30} color={theme.violetDeep} />
              <View style={styles.copy}>
                <Text accessibilityRole="header" style={styles.insightTitle}>{weak.length === 1 ? t('oneNeedsBoost') : t('manyNeedBoost', { count: weak.length })}</Text>
                <Text style={styles.insightCaption}>{t('savedMemoryHint')}</Text>
              </View>
            </View>
            {groups.map(({ review, itemCount }) => {
              const id = review.memorySetId;
              const expanded = selected?.review.memorySetId === id;
              return <View key={id} style={styles.group}>
                {groups.length > 1 ? <MemoMenuRow icon={RotateCw} title={review.memorySetTitle}
                  subtitle={t('groupCount', { count: itemCount })} tone={theme.peachTint}
                  expanded={expanded} onPress={() => setSelectedId(id)} /> : null}
                {expanded ? <WeakWordRound reviews={weak.filter(item => item.memorySetId === id)} memorySetId={id}
                  onStart={() => router.push(reviewLearningRoute(review))} /> : null}
              </View>;
            })}
          </>}
  </MemoPage>;
}

function WeakWordRound({ reviews, memorySetId, onStart }: {
  reviews: readonly DueMemoryReview[];
  memorySetId: string;
  onStart: () => void;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('weakWords');
  const memory = useMemorySet(memorySetId);
  const audio = useVocabularyAudio();
  const reviewIds = new Set(reviews.map(item => item.memoryItemId));
  const words = memory.data?.items.filter(item => reviewIds.has(item.id)) ?? [];

  if (memory.isError) return <MemoStatus message={t('memoryLoadError')} retry={() => void memory.refetch()} />;
  if (memory.isPaused && !memory.data) return <MemoStatus message={t('memoryOffline')} />;
  if (memory.isPending || memory.isPlaceholderData) return <MemoStatus message={t('memoryLoading')} loading />;
  if (!words.length) return <MemoStatus message={t('noLongerSaved')} />;
  return <>
    {words.map(item => {
      const state = audio.playback?.id === item.id ? audio.playback.state : undefined;
      const playing = state === 'loading' || state === 'speaking';
      const prompt = item.prompt.trim();
      return <View key={item.id} style={styles.wordRow}>
        <View style={styles.art}>{vocabularyArtwork(item.answer)
          ? <MemoVocabularyArt word={item.answer} size={56} />
          : <BookOpen size={appIconSizes.xlarge} color={theme.violetDeep} />}</View>
        <View style={styles.copy}>
          <Text style={styles.label}>{item.answer}</Text>
          {prompt && prompt !== item.answer && !/^Recall locus \d+$/u.test(prompt) ? <Text style={styles.caption}>{prompt}</Text> : null}
          {state === 'error' ? <Text accessibilityRole="alert" style={styles.caption}>{t('audioUnavailable')}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? t('stopReading', { word: item.answer }) : t('listenTo', { word: item.answer })}
          accessibilityState={{ busy: state === 'loading' }} style={styles.audio}
          onPress={() => audio.toggle({ id: item.id, word: item.answer, audioUrl: item.pronunciationAudioUrl })}>
          {playing ? <Square size={appIconSizes.mediumPlus} color={theme.violetDeep} /> : <Volume2 size={appIconSizes.large} color={theme.violetDeep} />}
        </Pressable>
      </View>;
    })}
    <MemoButton label={t('practice')} onPress={onStart} />
  </>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  insight: { minHeight: 63, padding: appSpacing.mdPlus, gap: appSpacing.mdTight, borderRadius: appRadii.button, backgroundColor: theme.sunTint, flexDirection: 'row', alignItems: 'center' },
  insightTitle: { ...appTextStyles.insightTitle, color: theme.ink },
  insightCaption: { ...appTextStyles.insightCaption, color: theme.inkSoft },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  copy: { flex: 1, gap: appSpacing.microPlus },
  group: { gap: appSpacing.sm },
  wordRow: { minHeight: 82, padding: appSpacing.compact, gap: appSpacing.sm, borderRadius: appRadii.button, backgroundColor: theme.paper, flexDirection: 'row', alignItems: 'center' },
  art: { width: 56, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  audio: { width: 44, height: 44, borderRadius: appRadii.r15, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
}));
