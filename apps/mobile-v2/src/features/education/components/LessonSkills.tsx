import { AppText as Text } from '@/components/ui/AppText';
import { Gamepad2 } from '@/core/icons/lucide';
import type { Activity } from '@/features/onboarding/types/guestStarter.types';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useEducationCopy } from '../i18n';
import type { EducationCourseContentType } from '../api/educationCourseDraft.api';
import { DraftPracticePlayer } from './DraftPracticePlayer';
import { personalWordPractice } from '../utils/personalWordPractice';
import { useLearningCopy, useLearningStyles } from './LearningUi';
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

export function DraftSkills({ groups, language, contentType = 'LanguageItem' }: DraftProps) {
  const { theme } = useLearningStyles();
  const { zh } = useLearningCopy();
  const copy = useEducationCopy();
  const [selected, select] = useState<number | null>(null);
  return <>{groups.map((words, index) => {
    const studyItems = words.map((word, position) => ({
      id: String(position), position: position + 1, primary: word.text.trim(), secondary: word.meaning?.trim() || null,
      imagePath: word.imagePath, languageCode: language, kind: contentType, phonetic: null, extra: null, contentVersion: 1, reviewStatus: '', contentOrigin: '',
    }));
    const games = personalWordPractice(studyItems, language, (name, code) => !!vocabularyArtwork(name, code), studyItems.map(item => item.id));
    if (!games?.activities.length) return null;
    const title = copy.draftPreviewTry + (groups.length > 1 ? ' ' + (index + 1) : '');
    return <View key={index}>
      <Pressable accessibilityRole="button" onPress={() => select(index)} android_ripple={{ color: theme.line }} style={{
        backgroundColor: theme.mintTint, padding: appSpacing.md, borderRadius: appRadii.control, gap: appSpacing.sm,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm }}>
          <Gamepad2 size={appIconSizes.xlarge} color={theme.violetDeep} />
          <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{title} · {copy.draftPreviewNoProgress}</Text>
        </View>
        <Text style={[appTextStyles.figmaBody, { color: theme.ink }]}>{lessonSkills(games.activities, zh, true)}</Text>
      </Pressable>
      {selected === index ? <DraftPracticePlayer games={games} close={() => select(null)}
        objective={{ id: String(index), title, recommendedMemorySet: null, studyItems }} /> : null}
    </View>;
  })}</>;
}
