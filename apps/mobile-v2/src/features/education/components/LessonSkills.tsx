import { AppText as Text } from '@/components/ui/AppText';
import { Gamepad2 } from '@/core/icons/lucide';
import type { Activity } from '@/features/onboarding/types/guestStarter.types';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useEducationCopy } from '../i18n';
import type { EducationCourseContentType } from '../api/educationCourseDraft.api';
import { PracticeRulesBoundary } from './PracticeRulesBoundary';
import type { PracticeRules } from '../../../../../../shared/learning/practiceRules.ts';
import { DraftPracticePlayer } from './DraftPracticePlayer';
import { personalWordPractice } from '../utils/personalWordPractice';
import { useLearningStyles } from './LearningUi';
import { vocabularyArtwork } from './MemoVocabularyArt';

export function lessonSkills(activities: readonly Activity[], zh: boolean, reading: boolean) {
  const skills = zh
    ? { listen: '听音', speak: '跟读', spell: '拼词', write: '书写', picture: '认图', meaning: '辨义' }
    : { listen: 'Listen', speak: 'Speak', spell: 'Spell', write: 'Write', picture: 'Match', meaning: 'Meaning' };
  const stages = [...new Set(activities.map(activity => skills[activity.kind]))];
  return [...(reading ? [zh ? '读词' : 'Read'] : []), ...stages].join(' → ');
}

type Entry = { imagePath?: string; text: string; meaning?: string | null };

type DraftProps = { groups: readonly (readonly Entry[])[]; language: string; contentType?: EducationCourseContentType };

export function DraftSkills(props: DraftProps) {
  return <PracticeRulesBoundary>{rules => <DraftActivities {...props} rules={rules} />}</PracticeRulesBoundary>;
}

function DraftActivities({ groups, language, contentType = 'LanguageItem', rules }: DraftProps & { rules: PracticeRules }) {
  const { theme } = useLearningStyles();
  const copy = useEducationCopy();
  const [selected, select] = useState<number | null>(null);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm }}>{groups.map((words, index) => {
    const studyItems = words.map((word, position) => ({
      id: String(position), position: position + 1, primary: word.text.trim(), secondary: word.meaning?.trim() || null,
      imagePath: word.imagePath, languageCode: language, kind: contentType, phonetic: null, extra: null, contentVersion: 1, reviewStatus: '', contentOrigin: '',
    }));
    const games = personalWordPractice(studyItems, language, (name, code) => !!vocabularyArtwork(name, code), studyItems.map(item => item.id), rules);
    if (!games?.activities.length) return null;
    const title = copy.draftPreviewTry + (groups.length > 1 ? ' ' + (index + 1) : '');
    return <View key={index}>
      <Pressable accessibilityRole="button" accessibilityHint={copy.draftPreviewNoProgress}
        onPress={() => select(index)} android_ripple={{ color: theme.line }} style={{
          flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, minHeight: 44,
          backgroundColor: theme.mintTint, paddingHorizontal: appSpacing.md, borderRadius: appRadii.pill,
        }}>
        <Gamepad2 size={appIconSizes.large} color={theme.violetDeep} />
        <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{title}</Text>
      </Pressable>
      {selected === index ? <DraftPracticePlayer games={games} close={() => select(null)}
        objective={{ id: String(index), title, recommendedMemorySet: null, studyItems }} /> : null}
    </View>;
  })}</View>;
}
