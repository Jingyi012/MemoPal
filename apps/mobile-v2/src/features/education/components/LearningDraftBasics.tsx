import { CourseLanguagePicker } from './CourseLanguagePicker';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import {appIconSizes, appSpacing} from '@/theme/designSystem';
import { View } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import { ChevronDown, ChevronUp, Keyboard, ClipboardList, ScanLine } from '@/core/icons/lucide';
import { useDraftStyles } from './learningDraftStyles';
import { useEducationCopy } from '../i18n';
import type { DraftImportMode } from '../utils/educationDraftEditor';
import type { EducationCourseContentType } from '../api/educationCourseDraft.api';
import { useState } from 'react';

export function LearningDraftBasics({ adapting, title, language, mode, meaningLanguage, difficulty, contentType, onTitle, onLanguage, onMode, onMeaningLanguage, onDifficulty, onContentType }: {
  adapting?: boolean; title: string; language: string; mode: DraftImportMode; meaningLanguage: string; difficulty: 'basic' | 'advanced'; contentType: EducationCourseContentType;
  onTitle: (value: string) => void; onLanguage: (value: string) => void; onMode: (value: DraftImportMode) => void;
  onMeaningLanguage: (value: string) => void; onDifficulty: (value: 'basic' | 'advanced') => void; onContentType: (value: EducationCourseContentType) => void;
}) {
  const { styles: s, theme } = useDraftStyles();
  const copy = useEducationCopy();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const Chevron = advancedOpen ? ChevronUp : ChevronDown;
  const modes = [
    { key: 'manual', Icon: Keyboard, title: copy.draftBasicsTypeEntries, detail: copy.draftBasicsTypeEntriesHint },
    { key: 'paste', Icon: ClipboardList, title: copy.draftBasicsPasteList, detail: copy.draftBasicsPasteListHint },
    { key: 'scan', Icon: ScanLine, title: copy.draftBasicsScanPhoto, detail: copy.draftBasicsScanPhotoHint },
  ] as const;
  return <>
    <View style={s.card}>
    <Text style={s.heading}>{copy.draftBasicsName}</Text>
    <TextInput accessibilityLabel={copy.draftBasicsName} value={title} onChangeText={onTitle} maxLength={200}
      placeholder={copy.draftBasicsNamePlaceholder} placeholderTextColor={theme.inkSoft} selectionColor={theme.violetDeep} style={s.input} />
    <Text style={s.heading}>{copy.draftBasicsContentLanguage}</Text>
    <CourseLanguagePicker language={language} onChange={onLanguage} />
    <AnimatedPressable accessibilityRole="button" accessibilityState={{ expanded: advancedOpen }} onPress={() => setAdvancedOpen(value => !value)} style={[s.row, { minHeight: 44, justifyContent: 'space-between' }]}>
      <Text style={s.heading}>{copy.draftBasicsAdvanced}</Text><Chevron size={appIconSizes.xxlarge} color={theme.violetDeep} />
    </AnimatedPressable>
    {advancedOpen ? <View style={s.card}>
      <Text style={s.heading}>{copy.draftBasicsContentType}</Text>
      <View style={[s.row, { flexWrap: 'wrap' }]}>{([
        { code: 'VocabularyPair', label: copy.draftBasicsVocabularyPair },
        { code: 'ConceptUnderstanding', label: copy.draftBasicsConcept },
        { code: 'VerbatimText', label: copy.draftBasicsVerbatim },
      ] as const).map(item => {
        const selected = contentType === item.code || (item.code === 'VocabularyPair' && contentType === 'LanguageItem');
        return <AnimatedPressable key={item.code} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => onContentType(item.code)} style={[s.chip, selected && s.selectedChip]}>
          <Text style={[s.chipText, selected && s.selectedText]}>{item.label}</Text>
        </AnimatedPressable>;
      })}</View>
      <Text style={s.small}>{copy.draftBasicsContentTypeHint}</Text>
      <Text style={s.heading}>{copy.draftBasicsMeaningLanguage}</Text>
      <View style={[s.row, { flexWrap: 'wrap' }]}>{[{ code: 'zh-Hans', label: '中文' }, { code: 'en', label: 'English' }, { code: 'ms', label: 'Bahasa Melayu' }].map(item =>
        <AnimatedPressable key={`meaning-${item.code}`} accessibilityRole="radio" accessibilityState={{ checked: meaningLanguage === item.code }} onPress={() => onMeaningLanguage(item.code)} style={[s.chip, meaningLanguage === item.code && s.selectedChip]}>
          <Text style={[s.chipText, meaningLanguage === item.code && s.selectedText]}>{item.label}</Text>
        </AnimatedPressable>)}</View>
      <Text style={s.heading}>{copy.draftBasicsDifficulty}</Text>
      <View style={[s.row, { flexWrap: 'wrap' }]}>{([{ code: 'basic', label: copy.draftBasicsBasic }, { code: 'advanced', label: copy.draftBasicsAdvancedDifficulty }] as const).map(item =>
        <AnimatedPressable key={item.code} accessibilityRole="radio" accessibilityState={{ checked: difficulty === item.code }} onPress={() => onDifficulty(item.code)} style={[s.chip, difficulty === item.code && s.selectedChip]}>
          <Text style={[s.chipText, difficulty === item.code && s.selectedText]}>{item.label}</Text>
        </AnimatedPressable>)}</View>
    </View> : null}
    </View>
    {!adapting ? <View style={{ gap: appSpacing.md }}>
      <Text style={s.heading}>{copy.draftBasicsAddMode}</Text>
      <View style={[s.row, { alignItems: 'stretch' }]}>
        {modes.map(({ key, Icon, title: label }) => (
          <AnimatedPressable key={key} accessibilityRole="radio" accessibilityState={{ checked: mode === key }}
            onPress={() => onMode(key)} style={[s.tile, mode === key && s.selectedChip]}>
            <Icon size={appIconSizes.xxlarge} color={mode === key ? theme.onAccent : theme.violetDeep} />
            <Text style={[s.chipText, { textAlign: 'center' }, mode === key && s.selectedText]}>{label}</Text>
          </AnimatedPressable>
        ))}
      </View>
      <Text accessibilityLiveRegion="polite" style={s.small}>{modes.find(item => item.key === mode)?.detail}</Text>
    </View> : null}
  </>;
}
