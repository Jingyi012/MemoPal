import { AppText as Text } from '@/components/ui/AppText';
import {appShadows, appTextStyles, fontFamilies} from '@/theme/designSystem';
import { BaseCard } from '@/components/BaseCard';
import { StepNavigationFooter } from '@/components/StepNavigationFooter';
import { GradientColors } from '@/core/types/colors';
import { useColorScheme } from 'nativewind';
import { memopalThemes, type MemoPalTheme } from '@/theme/memopalTheme';
import { LinearGradient } from 'expo-linear-gradient';
import { BackButton } from '@/components/ui/HeaderIconButton';
import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from '@/core/i18n/useTranslation';

interface TutorialStepVisual {
  icon: string;
  colors: GradientColors;
}

const tutorialStepCopy = [
  { title: 'step1Title', content: 'step1Content', example: 'step1Example' },
  { title: 'step2Title', content: 'step2Content', example: 'step2Example' },
  { title: 'step3Title', content: 'step3Content', example: 'step3Example' },
  { title: 'step4Title', content: 'step4Content', example: 'step4Example' },
  { title: 'step5Title', content: 'step5Content', example: 'step5Example' },
] as const;

const tutorialTips = ['tipExaggerated', 'tipUnusualColors', 'tipMovement', 'tipEmotions'] as const;

const createTutorialSteps = (theme: MemoPalTheme): TutorialStepVisual[] => [
  {
    icon: '🧠',
    colors: [theme.violetDeep, theme.berryDeep],
  },
  {
    icon: '👁️',
    colors: [theme.sky, theme.violetDeep],
  },
  {
    icon: '▶️',
    colors: [theme.berry, theme.berryDeep],
  },
  {
    icon: '🔁',
    colors: [theme.grass, theme.tutorialTipHeading],
  },
  {
    icon: '🏆',
    colors: [theme.sun, theme.sunDeep],
  },
];

interface TutorialScreenProps {
  onBack: () => void;
  onFinish: () => void;
}

export function TutorialScreen({ onBack, onFinish }: TutorialScreenProps) {
  const { t } = useTranslation('tutorial');
  const { colorScheme } = useColorScheme();
  const theme = memopalThemes[colorScheme ?? 'light'];
  const [currentStep, setCurrentStep] = useState(0);
  const tutorialSteps = createTutorialSteps(theme);
  const step = tutorialSteps[currentStep];
  const stepCopy = tutorialStepCopy[currentStep];
  const localizedStep = {
    title: t(stepCopy.title),
    content: t(stepCopy.content),
    example: t(stepCopy.example),
  };
  const isLastStep = currentStep === tutorialSteps.length - 1;

  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);

  const animateStepChange = (direction: 'next' | 'prev', onChange: () => void) => {
    const exitOffset = direction === 'next' ? -40 : 40;
    const enterOffset = direction === 'next' ? 40 : -40;

    translateX.value = withTiming(
      exitOffset,
      { duration: 160, easing: Easing.out(Easing.ease) },
      () => {
        runOnJS(onChange)();

        translateX.value = enterOffset;
        opacity.value = 0;

        translateX.value = withTiming(0, {
          duration: 220,
          easing: Easing.out(Easing.ease),
        });
        opacity.value = withTiming(1, { duration: 220 });
      }
    );

    opacity.value = withTiming(0, { duration: 140 });
  };

  const handleNext = () => {
    if (isLastStep) {
      onFinish();
    } else {
      animateStepChange('next', () => setCurrentStep((prev) => prev + 1));
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      animateStepChange('prev', () => setCurrentStep((prev) => prev - 1));
    }
  };

  const animatedContentStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View className="flex-1">
      <LinearGradient
        colors={step.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="rounded-b-[40px] p-4 pb-8"
        style={appShadows.surfaceElevated}>
        <View className="mb-6 mt-2 flex-row items-center">
          <BackButton onPress={onBack} />
          <Text className="ml-4 text-white" style={[appTextStyles.sectionTitle, { fontFamily: fontFamilies.bodyBold }]}>{t('title')}</Text>
        </View>

        <View className="mb-6 flex-row items-center justify-center gap-2">
          {tutorialSteps.map((_, index) => (
            <View
              key={index}
              className={`h-2 rounded-full ${
                index === currentStep
                  ? 'w-8 bg-surface'
                  : index < currentStep
                    ? 'w-2 bg-surface/60'
                    : 'w-2 bg-surface/30'
              }`}
            />
          ))}
        </View>

        <View className="mb-4 items-center">
          <View className="h-24 w-24 items-center justify-center rounded-full bg-surface" style={{ boxShadow: '0px 4px 14px rgba(43, 42, 61, 0.18)' }}>
            <Text style={appTextStyles.word}>{step.icon}</Text>
          </View>
        </View>

        <Text className="text-center text-white" style={[appTextStyles.screenTitle, { fontFamily: fontFamilies.bodyBold }]}>
          {t('step')} {currentStep + 1}: {localizedStep.title}
        </Text>
      </LinearGradient>

      <Animated.ScrollView
        className="flex-1 px-6 pt-6"
        showsVerticalScrollIndicator={false}
        style={animatedContentStyle}>
        <View className="space-y-6 pb-10">
          <BaseCard className="border-2 border-line bg-surface" radius="3xl" padding="lg" shadow="sm">
            <Text className="text-ink-soft" style={appTextStyles.relaxedBody}>{localizedStep.content}</Text>
          </BaseCard>

          <BaseCard
            className="mt-3 flex-row border-2 border-line-violet bg-tint-violet"
            radius="3xl"
            padding="lg"
            shadow="none">
            <View className="mr-4 h-10 w-10 items-center justify-center rounded-full bg-surface" style={{ boxShadow: '0px 2px 8px rgba(43, 42, 61, 0.08)' }}>
              <Text style={appTextStyles.sectionTitle}>i</Text>
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-primary" style={{ fontFamily: fontFamilies.bodyBold }}>{t('example')}</Text>
              <Text className="text-ink-soft" style={appTextStyles.figmaLabel}>{localizedStep.example}</Text>
            </View>
          </BaseCard>

          {currentStep === 1 && (
            <BaseCard
              className="mt-3 border-2 border-line-mint bg-tint-mint"
              radius="3xl"
              padding="lg"
              shadow="none">
              <Text className="mb-3" style={{ color: theme.tutorialTipHeading, fontFamily: fontFamilies.bodyBold }}>{t('tips')}</Text>
              {tutorialTips.map((tip) => (
                <Text key={tip} style={[appTextStyles.figmaLabel, { color: theme.tutorialTipBody }]}>
                  - {t(tip)}
                </Text>
              ))}
            </BaseCard>
          )}

          {currentStep === 3 && (
            <BaseCard
              className="mt-3 border-2 border-line-sun bg-tint-sun"
              radius="3xl"
              padding="lg"
              shadow="none">
              <Text className="mb-2" style={{ color: theme.sunDeep, fontFamily: fontFamilies.bodyBold }}>{t('forgettingCurveTitle')}</Text>
              <Text className="text-ink-soft" style={appTextStyles.figmaLabel}>- {t('afterOneDay')}</Text>
              <Text className="text-ink-soft" style={appTextStyles.figmaLabel}>- {t('afterSevenDays')}</Text>
            </BaseCard>
          )}
        </View>
      </Animated.ScrollView>

      <StepNavigationFooter
        onPrevious={currentStep > 0 ? handlePrev : undefined}
        onNext={handleNext}
        previousLabel={t('previous')}
        nextLabel={isLastStep ? t('getStarted') : t('next')}
      />
    </View>
  );
}
