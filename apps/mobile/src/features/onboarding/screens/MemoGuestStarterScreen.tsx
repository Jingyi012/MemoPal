import { useTrialRules } from '../utils/useTrialRules';
import LoadingView from '@/components/LoadingView';
import { useIsFocused } from '@react-navigation/native';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight } from '@/core/icons/lucide';
import { useCallback, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import starterRooms from '../assets/starter-rooms.json';
import { GuestWordArt } from '../components/GuestStarterArt';
import { GuestStarterFrame } from '../components/GuestStarterFrame';
import { guestTrialLesson, type TrialGoal } from '../utils/guestTrialLesson';
import { GuestStarterTrial } from '../components/GuestStarterTrial';
import { guestGoals, type GuestStarter } from '../utils/guestStarter';
import { GUEST_LESSON_SAVE_KEY, GUEST_LESSON_SAVE_PATH, type GuestStarterSave } from '../utils/guestStarterSave';

const levels = [
  { id: 'beginner', titleKey: 'guestBeginner', subtitleKey: 'guestBeginnerDescription' },
  { id: 'some', titleKey: 'guestSome', subtitleKey: 'guestSomeDescription' },
  { id: 'confident', titleKey: 'guestConfident', subtitleKey: 'guestConfidentDescription' },
] as const;
const goalCopy = { english: 'guestGoalEnglish', chinese: 'guestGoalChinese', malay: 'guestGoalMalay' } as const;
const catalog = starterRooms;

export default function MemoGuestStarterScreen() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const focused = useIsFocused();
  if (isLoading) return <LoadingView />;

  return isAuthenticated && replay !== '1' && focused ? <Redirect href="/" /> :
    <GuestStarterOnboarding signedIn={isAuthenticated} canSave={user?.accountMode !== 'RestrictedLearner'} />;
}

function GuestStarterOnboarding({ signedIn, canSave }: { signedIn: boolean; canSave: boolean }) {
  const { theme, styles } = useStyles();
  const { t, language } = useTranslation('onboarding');
  const router = useRouter();
  const client = useQueryClient();
  const zh = language === 'zh';
  const rules = useTrialRules();
  const [goal, setGoal] = useState<TrialGoal>();
  const [trial, setTrial] = useState<GuestStarter>();
  const [trialId, setTrialId] = useState('');
  const trialBack = useRef<() => void>(undefined);
  const registerBack = useCallback((callback: () => void) => { trialBack.current = callback; }, []);
  const leave = () => router.canGoBack() ? router.back() : router.replace('/');
  const back = () => { if (goal) setGoal(undefined); else leave(); };
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (trial && trialBack.current) { trialBack.current(); return true; }
      if (goal) { setGoal(undefined); return true; }
      return false;
    });
    return () => subscription.remove();
  }, [goal, trial]));

  if (trial) return <GuestStarterTrial starter={trial} signedIn={signedIn} canSave={canSave}
    registerBack={registerBack} onBack={() => setTrial(undefined)} onHome={() => {
      if (signedIn) router.replace('/(tabs)');
      else { client.removeQueries({ queryKey: GUEST_LESSON_SAVE_KEY, exact: true }); leave(); }
    }} onAccount={(placements, recall, route) => {
      client.setQueryData<GuestStarterSave>(GUEST_LESSON_SAVE_KEY, {
        starter: trial,
        placements,
        clientCreateId: trialId,
        recall: { ...recall, clientAttemptId: Crypto.randomUUID() },
      });
      if (signedIn) router.push(GUEST_LESSON_SAVE_PATH);
      else router.push({ pathname: route, params: { returnTo: GUEST_LESSON_SAVE_PATH } });
    }} />;

  if (!rules) return <LoadingView />;
  const colors = [theme.mintTint, theme.sunTint, theme.skyTint];
  return <GuestStarterFrame onBack={back} onboardingStep={goal ? 2 : 1}
    footer={!goal && <Pressable accessibilityRole="button" style={styles.customWords}
      onPress={() => signedIn ? router.push('/education/word-list-import') : router.push({ pathname: '/register', params: { returnTo: '/education/word-list-import' } })}>
      <Text style={[appTextStyles.figmaLabel, styles.link]}>{t('guestOwnWords')}</Text>
    </Pressable>}>
    <View style={styles.heading}>
      <View style={styles.copy}>
        <Text style={[appTextStyles.eyebrow, styles.link]}>{goal ? t(goalCopy[goal]) : t('guestGreeting')}</Text>
        <Text accessibilityRole="header" style={[appTextStyles.title, styles.title]}>{goal ? t('guestHowMuchKnow') : t('guestWhatLearn')}</Text>
      </View>
      <Momo size={86} mood="excited" />
    </View>
    {!goal ? guestGoals.map((id, index) => {
      const sample = guestTrialLesson(catalog, id, 'beginner', zh, rules);
      if (!sample) return null;
      const word = sample.lesson.words[index];
      return <Pressable key={id} accessibilityRole="button" style={styles.choice} onPress={() => setGoal(id)}>
        <View style={[styles.art, { backgroundColor: colors[index] }]}>
          <GuestWordArt word={word} language={sample.course.language} size={58} />
        </View>
        <View style={styles.copy}>
          <Text style={[appTextStyles.figmaHeading, styles.title]}>{t(goalCopy[id])}</Text>
          <Text style={[appTextStyles.figmaBody, styles.body]}>{sample.lesson.words.map(entry => entry.name).join(' · ')}</Text>
        </View>
        <ChevronRight size={appIconSizes.xlarge} color={theme.violetDeep} />
      </Pressable>;
    }) : levels.map(({ id, titleKey, subtitleKey }, index) => {
      const sample = guestTrialLesson(catalog, goal, id, zh, rules);
      if (!sample) return <Text key={id} style={styles.body}>{t('guestLessonUnavailable')}</Text>;
      return <Pressable key={id} accessibilityRole="button" accessibilityHint={zh ? '开始体验课' : 'Start trial lesson'}
        style={styles.choice} onPress={() => { setTrialId(Crypto.randomUUID()); setTrial(sample); }}>
        <View style={styles.copy}>
          <View style={styles.row}>
            <Text style={[appTextStyles.figmaHeading, styles.title]}>{t(titleKey)}</Text>
            <Text style={[appTextStyles.figmaCaption, styles.link]}>{t(subtitleKey, { count: sample.lesson.words.length })}</Text>
          </View>
          <View style={styles.row}>
            {sample.lesson.words.map(word => <View key={word.id} style={[styles.sample, { backgroundColor: colors[index] }]}>
              <GuestWordArt word={word} language={sample.course.language} size={43} />
            </View>)}
          </View>
          <Text style={[appTextStyles.figmaBody, styles.body]}>{sample.lesson.title}</Text>
        </View>
        <ChevronRight size={appIconSizes.xlarge} color={theme.violetDeep} />
      </Pressable>;
    })}
    {goal ? <Text style={[appTextStyles.figmaBody, styles.note]}>{t('guestNoWrongAnswer')}</Text> : null}
  </GuestStarterFrame>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  title: { color: theme.ink },
  body: { color: theme.inkSoft },
  link: { color: theme.violetDeep },
  note: { color: theme.inkSoft, textAlign: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', minHeight: 105 },
  choice: { backgroundColor: theme.paper, padding: appSpacing.md, borderRadius: appRadii.card, alignItems: 'center',
    flexDirection: 'row', gap: appSpacing.md, borderWidth: 1, borderColor: theme.line, borderBottomWidth: 3 },
  copy: { flex: 1, gap: appSpacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: appSpacing.sm },
  sample: { flexShrink: 1, width: 49, height: 49, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control },
  art: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.button },
  customWords: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
}));
