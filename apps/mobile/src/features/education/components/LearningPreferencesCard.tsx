import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles, appShadows} from '@/theme/designSystem';
import { View } from 'react-native';
import { LearningChoiceMenu } from './LearningChoiceMenu';
import Ionicons from '@/core/icons/ionicons';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useEducationLearningPreferences } from '../hooks/useEducationLearningPreferences';
import { defaultLearningPreferences, learningPreferenceChoices, type LearningPreferences } from '../utils/educationLearningPreferences';
import { courseAudienceLabels } from '../utils/educationCourseAudience';
import { LearningButton, useLearningCopy, useLearningStyles } from './LearningUi';
import { useEducationCopy } from '../i18n';

export function LearningPreferencesCard({ userId }: { userId: string }) {
  const { query, save } = useEducationLearningPreferences(userId);
  const { styles: s, theme } = useLearningStyles();
  const { zh, all } = useLearningCopy();
  const copy = useEducationCopy();
  const current = query.data ?? defaultLearningPreferences;
  const languages = { all, 'zh-Hans': '中文', en: 'English', ms: 'Bahasa Melayu' };
  const stages = learningPreferenceChoices.stage.map(value => ({
    value, label: value === 'all' ? all : courseAudienceLabels({ learningStage: value }, zh)[0],
  }));
  const change = (patch: Partial<LearningPreferences>) => {
    if (!save.isPending) save.mutate({ userId, preferences: { ...current, subject: 'all', ...patch } });
  };
  if (query.isError) return <LearningButton secondary label={copy.learningPreferencesLoadError} onPress={() => void query.refetch()} />;
  if (query.isLoading) return <Text style={s.small}>{copy.learningUiLoadingPreferences}</Text>;
  return <View style={{ ...appShadows.panel, backgroundColor: theme.paper,
    borderRadius: appRadii.card, paddingHorizontal: appSpacing.comfortable, paddingTop: appSpacing.md, paddingBottom: appSpacing.xs, gap: appSpacing.sm }}>
    <Text style={[appTextStyles.menuTitle, { color: theme.ink }]}>{zh ? '想学哪种语言？' : 'Which language?'}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm }}>
      {learningPreferenceChoices.language.map(language => {
        const selected = current.language === language;
        return <AnimatedPressable key={language} accessibilityRole="radio" accessibilityState={{ checked: selected }}
          disabled={save.isPending} onPress={() => change({ language })}
          style={{ flexBasis: '45%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44,
            paddingHorizontal: appSpacing.sm, gap: appSpacing.xs, borderWidth: 1, borderRadius: appRadii.control,
            borderColor: selected ? theme.violetDeep : theme.line, backgroundColor: selected ? theme.violetTint : theme.paper }}>
          <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={appIconSizes.large} color={selected ? theme.violetDeep : theme.line} />
          <Text style={[appTextStyles.menuSubtitle, { flex: 1, color: selected ? theme.violetDeep : theme.ink }]}>{languages[language]}</Text>
        </AnimatedPressable>;
      })}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, borderTopWidth: 1, borderColor: theme.line }}>
      <Text style={[appTextStyles.menuTitle, { flex: 1, color: theme.ink }]}>{copy.learningPreferencesStagePrompt}</Text>
      <LearningChoiceMenu title={copy.learningPreferencesStagePrompt} value={current.stage} options={stages}
        onChange={value => change({ stage: stages.find(item => item.value === value)?.value ?? current.stage })} />
    </View>
    {save.isError ? <Text accessibilityRole="alert" style={s.small}>{copy.learningPreferencesSaveError}</Text> : null}
  </View>;
}
