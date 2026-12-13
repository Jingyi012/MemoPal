import { useTranslation } from '@/core/i18n/useTranslation';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { MemoVocabularyArt } from '@/features/education/components/MemoVocabularyArt';
import { MemoButton } from '@/components/ui/MemoPage';
import {appRadii, appSpacing, getWelcomePageGutter, getWelcomeTitleMetrics, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect } from 'react';
import { useColorScheme } from 'nativewind';

const WELCOME_ACTIONS_HEIGHT = 56 + 11 + 44;
const WELCOME_ACTIONS_BOTTOM_INSET = 28;

export default function MemoWelcomeScreen() {
  const { styles, theme } = useStyles();
  const { colorScheme } = useColorScheme();
  const { width } = useWindowDimensions();
  const pageGutter = getWelcomePageGutter(width);
  const zh = useTranslation('onboarding').language === 'zh';
  const titleMetrics = getWelcomeTitleMetrics(width);
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const reduceMotion = useMemoReducedMotion();
  const float = useSharedValue(2);
  useEffect(() => {
    if (reduceMotion) return;
    const options = { duration: 1750, easing: Easing.inOut(Easing.ease) };
    float.value = withRepeat(withSequence(withTiming(-9, options), withTiming(2, options)), -1);
    return () => cancelAnimation(float);
  }, [float, reduceMotion]);
  const mascotStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));

  return <LinearGradient colors={[theme.sand, theme.sand, theme.welcomeGradientEnd]} locations={[0, 0.65, 1]} style={styles.background}>
    <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
    <ScrollView contentContainerStyle={[styles.page, { paddingHorizontal: pageGutter, paddingTop: Math.max(top, 22) }]}>
      <View style={styles.welcomeTop}>
        <Text style={[appTextStyles.welcomeBrand, styles.brandText]}>MemoPal</Text>
      </View>
      <View style={styles.hero}>
        <View style={styles.stage}>
          <View style={styles.halo} />
          <Animated.View style={mascotStyle}><Momo size={194} mood="excited" /></Animated.View>
          {['cat', 'turtle', 'compass'].map((word, index) => <View key={word}
            style={[styles.tile, [styles.left, styles.right, styles.bottom][index]]}>
            <MemoVocabularyArt word={word} language="en" size={50} />
          </View>)}
        </View>
        <Text accessibilityRole="header" style={[appTextStyles.title, styles.title, titleMetrics]}>{zh ? '跟着 Momo' : 'Learn it. Picture it.'}{'\n'}<Text style={styles.accent}>{zh ? '把词藏进房间' : 'Remember it.'}</Text></Text>
        <Text style={[appTextStyles.figmaBody, styles.subtitle]}>{zh ? '看图学词，听音跟读，再从房间里找回它们。' : 'Try a free lesson. Listen, speak, spell, then find the words in a memory room.'}</Text>
      </View>
    </ScrollView>
    <View style={[styles.actions, { left: pageGutter, right: pageGutter }]}>
      <MemoButton label={zh ? '免费体验第一课' : 'Try a free lesson'} onPress={() => router.push('./guest-lesson')} />
      <Pressable accessibilityRole="button" onPress={() => router.push('/login')} style={styles.login}>
        <Text style={[appTextStyles.figmaLabel, styles.loginText]}>{zh ? '已有账号，登录' : 'I already have an account'}</Text>
      </Pressable>
    </View>
  </LinearGradient>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  background: { flex: 1 },
  page: {
    flexGrow: 1,
    paddingBottom: WELCOME_ACTIONS_HEIGHT + WELCOME_ACTIONS_BOTTOM_INSET,
  },
  welcomeTop: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: appSpacing.compact, minHeight: 28 },
  brandText: { color: theme.ink },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: appSpacing.md },
  stage: { height: 260, width: 260, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 220, height: 220, borderRadius: appRadii.pill, backgroundColor: theme.heroHalo },
  tile: { position: 'absolute', width: 68, height: 68, borderRadius: appRadii.card, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line, borderBottomWidth: 3 },
  left: { left: 4, top: 35, transform: [{ rotate: '-12deg' }] },
  right: { right: 8, top: 18, transform: [{ rotate: '12deg' }] },
  bottom: { right: 18, bottom: 18, transform: [{ rotate: '8deg' }] },
  title: {
    ...appTextStyles.welcomeTitle,
    color: theme.ink,
    textAlign: 'center',
    width: '100%',
    maxWidth: 390,
  },
  accent: { color: theme.violet },
  subtitle: { ...appTextStyles.welcomeSubtitle, color: theme.inkSoft, marginTop: appSpacing.lg, textAlign: 'center' },
  actions: {
    position: 'absolute',
    bottom: WELCOME_ACTIONS_BOTTOM_INSET,
    gap: appSpacing.mdTight,
  },
  login: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  loginText: { color: theme.inkSoft, textAlign: 'center' },
}));
