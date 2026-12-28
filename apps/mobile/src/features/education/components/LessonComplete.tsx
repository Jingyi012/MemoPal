import { WordPicture, useWordPictures } from './WordPicture';
import { AppText as Text } from '@/components/ui/AppText';
import { MomoLevelUp } from './MomoLevelUp';
import { GardenResult } from './GardenResult';
import { LearningRewards } from './LearningRewards';
import { Momo } from '@/components/ui/Momo';
import { useRouter } from 'expo-router';
import { Trophy } from '@/core/icons';
import { Check, RotateCcw, DoorOpen } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { MemoAchievementShareButton } from '@/features/gamification/shared/components/MemoAchievementShareButton';
import type { AchievementShare } from '@/features/gamification/shared/utils/achievementShare';
import { GuestStarterFrame } from '@/features/onboarding/components/GuestStarterFrame';
import { GuestWordArt } from '@/features/onboarding/components/GuestStarterArt';
import { GuestResultConfetti } from '@/features/onboarding/components/GuestResultConfetti';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { RecallPlace } from '../utils/recallPlaces';

type Props = {
  publicCourseId?: string;
  reward?: import('../services/submitRoomRecall').RecallReward;
  title: string;
  eyebrow: string;
  message?: string;
  stats: readonly { value: string | number; label: string }[];
  places?: readonly RecallPlace[];
  share?: AchievementShare;
  onBack: () => void;
  replay?: () => void;
  room?: { sceneId: string; memorySetId: string };
  footer: ReactNode;
  children?: ReactNode;
};

export function LessonComplete({ publicCourseId, reward, title, eyebrow, message, stats, places = [], share, onBack, replay, room, footer, children }: Props) {
  const { styles, theme } = useStyles();
  const { t, language } = useTranslation('onboarding');
  const router = useRouter();
  const [cheers, setCheers] = useState(0);
  const missed = places.filter(place => place.missed);
  const rows = missed.length ? missed : places;
  const findPicture = useWordPictures();
  const samples = publicCourseId ? places.filter(({word})=>findPicture(word.name,word.id)).slice(0,4) : [];
  const perfect = !!share && share.total > 0 && ('solved' in share ? share.solved : share.recalled) === share.total;
  const zh = language === 'zh';
  const success = perfect ? (places.length ? (zh ? '全部记住了！' : 'Perfect recall!') : (zh ? '全对了！' : 'Perfect score!')) : eyebrow;
  return <GuestStarterFrame onBack={onBack} celebration footer={footer}>
    {reward && reward.currentLevel > reward.previousLevel
      ? <MomoLevelUp before={reward.previousLevel} after={reward.currentLevel} />
      : <Pressable style={styles.celebrate} accessibilityRole="button"
      accessibilityLabel={language === 'zh' ? '和 Momo 一起庆祝' : 'Celebrate with Momo'}
      onPress={() => setCheers(value => value + 1)}>
      <View style={styles.halo} />
      <Momo size={124} mood={cheers % 2 ? 'hello' : 'excited'} level={reward?.currentLevel} />
      <View style={styles.check}>{reward?.xpSourceType === 'due_review_completed'
        ? <Trophy color={theme.ink} size={26} /> : <Check color={theme.onAccent} size={26} />}</View>
      <GuestResultConfetti key={cheers} />
    </Pressable>}
      <View style={styles.guestHeading}>
        <Text style={styles.resultLabel}>{success}</Text>
        <Text accessibilityRole="header" style={styles.guestTitle}>{title}</Text>
      </View>

    {message ? <Text style={styles.guestLabel}>{message}</Text> : null}
    <View style={styles.resultCard}>
      <View style={styles.guestStats}>
        {stats.map(({ value, label }, index) => <View key={label} style={[styles.guestMetric, index > 0 && styles.divider]}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.guestValue, places.length > 0 && index === 1 && styles.recallValue]}>{value}</Text>
          <Text style={styles.guestLabel}>{label}</Text>
        </View>)}
      </View>
      {share && <View style={styles.shareRow}>
        <MemoAchievementShareButton label={zh ? '分享成绩' : 'Share result'} result={share}
          lesson={{ heading: success,
            artwork: samples.length ? <View style={styles.samples}>
              {samples.map(({word})=><WordPicture key={word.id} name={word.name} id={word.id} size={36}/>)}
            </View> : undefined, xp: reward?.xpEarned, courseId: publicCourseId,
            title: publicCourseId ? title : undefined, recall: places.length > 0 }} />
      </View>}
    </View>
    {reward && <LearningRewards reward={reward} />}
    {(rows.length > 0 || replay || room) && <View style={styles.missed}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{rows.length ? t(missed.length ? 'guestMissedPlaces' : 'guestWordPlaces') : null}</Text>
        {room && <Pressable accessibilityRole="button" style={styles.replay} onPress={() =>
          router.push({ pathname: '/palaces/rooms/[sceneId]', params: { fromCourse: '1', sceneId: room.sceneId, memorySetId: room.memorySetId } })}>
          <DoorOpen size={appIconSizes.medium} color={theme.violetDeep} />
          <Text style={styles.replayText}>{language === 'zh' ? '查看房间' : 'View room'}</Text>
        </Pressable>}
        {replay && <Pressable accessibilityRole="button" style={styles.replay} onPress={replay}>
          <RotateCcw size={appIconSizes.medium} color={theme.violetDeep} />
          <Text style={styles.replayText}>{t('guestPlayAgain')}</Text>
        </Pressable>}
      </View>
      {room && <GardenResult memorySetId={room.memorySetId} />}
      {rows.map(({ word, language, place }) => <View key={word.id} style={styles.missedRow}>
        <GuestWordArt word={word} language={language} size={44} fallback={<View style={{ width: 44, height: 44, backgroundColor: theme.mintTint,
          borderRadius: appRadii.r15, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={styles.replayText}>{Array.from(word.name.trim())[0]?.toUpperCase()}</Text>
        </View>} />
        <Text style={styles.missedCopy}>{word.name} · {place}</Text>
      </View>)}
    </View>}
    {children}
  </GuestStarterFrame>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  section: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: appSpacing.sm },
  sectionTitle: { ...appTextStyles.figmaLabel, color: theme.ink, flexGrow: 1 },
  replay: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs, minHeight: 44 },
  replayText: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  missed: { padding: appSpacing.md, backgroundColor: theme.paper, borderRadius: appRadii.card, gap: appSpacing.sm },
  missedRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  missedCopy: { ...appTextStyles.figmaBody, flex: 1, color: theme.ink },
  celebrate: { alignItems: 'center', justifyContent: 'center', minHeight: 172 },
  halo: { position: 'absolute', width: 185, height: 185, borderRadius: appRadii.pill, backgroundColor: theme.mintTint },
  check: { position: 'absolute', top: 22, transform: [{ translateX: 73 }, { rotate: '7deg' }], borderRadius: appRadii.r15, width: 45, height: 45, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.sun },
  guestHeading: { alignItems: 'center', gap: appSpacing.xs },
  guestTitle: { ...appTextStyles.celebrationTitle, color: theme.ink, textAlign: 'center' },
  samples: {flexDirection:'row', alignItems:'center', justifyContent:'center',gap:appSpacing.sm},
  resultCard: { padding: appSpacing.md, borderRadius: appRadii.r22, backgroundColor: theme.paper },
  guestStats: { flexDirection: 'row', alignItems: 'stretch' },
  shareRow: { marginTop: appSpacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line, paddingTop: appSpacing.md },
  guestMetric: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingVertical: appSpacing.xs, paddingHorizontal: appSpacing.tight, gap: appSpacing.micro },
  divider: { borderLeftWidth: 1, borderColor: theme.line },
  recallValue: { ...appTextStyles.welcomeTitle },
  guestValue: { ...appTextStyles.celebrationMetric, color: theme.violetDeep, textAlign: 'center' },
  guestLabel: { ...appTextStyles.figmaCaption, color: theme.inkSoft, textAlign: 'center' },
  resultLabel: { ...appTextStyles.eyebrow, color: theme.violetDeep },
}));
