import { CourseCover } from './CourseCover';
import { CourseCoverPicker } from './CourseCoverPicker';
import { MemoVocabularyArt } from './MemoVocabularyArt';
import { AppText as Text } from '@/components/ui/AppText';
import { AppSheetTextInput } from '@/components/AppSheetTextInput';
import { forwardRef, useState } from 'react';
import { View } from 'react-native';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CustomBottomSheetModal from '@/components/CustomBottomSheetModal';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppButton } from '@/components/ui/AppButton';
import { useEducationCopy } from '../i18n';
import { useDraftStyles } from './learningDraftStyles';
import type { DraftUnit } from '../utils/educationDraftEditor';
import type { EducationCourseContentType } from '../api/educationCourseDraft.api';

export type EditingDraftWord = { imagePath?: string; id: string; text: string; meaning: string; unitId: string };
export const LearningDraftWordSheet = forwardRef<BottomSheetModal, {
  language: string; onPicture: (id: string, imagePath?: string) => void;
  word: EditingDraftWord | null; units: DraftUnit[]; error: string; contentType?: EducationCourseContentType; onChange: (word: EditingDraftWord) => void;
  onNewUnit: () => void; onSave: () => void; onDelete: () => void;
}>(function LearningDraftWordSheet({ language, onPicture, word, units, error, contentType = 'LanguageItem', onChange, onNewUnit, onSave, onDelete }, ref) {
  const { styles: s, theme } = useDraftStyles();
  const copy = useEducationCopy();
  const [uploading, setUploading] = useState(false);
  const [pictureFor, setPictureFor] = useState<string | null>(null);
  const zh = copy.locale === 'zh-CN';
  const insets = useSafeAreaInsets();
  const entryLabel = contentType === 'ConceptUnderstanding' ? copy.draftWordConcept
    : contentType === 'VerbatimText' ? copy.draftWordSentence : copy.draftWordWord;
  const noteLabel = contentType === 'ConceptUnderstanding' ? copy.draftWordConceptNote
    : contentType === 'VerbatimText' ? copy.draftWordSentenceNote : copy.draftWordMeaningNote;
  const editLabel = copy.draftWordEditTitle(entryLabel);
  return <CustomBottomSheetModal onDismiss={() => setPictureFor(null)} ref={ref} enablePanDownToClose={!uploading} snapPoints={['75%', '95%']} enableDynamicSizing={false} keyboardBehavior="interactive" keyboardBlurBehavior="restore">
    <BottomSheetScrollView keyboardShouldPersistTaps="handled" accessibilityViewIsModal contentContainerStyle={[s.content, { paddingBottom: Math.max(20, insets.bottom) }]}>
      {word ? <>
        <View style={s.row}>
          {word.imagePath ? <CourseCover path={word.imagePath} title={word.text} size={54} /> :
            <MemoVocabularyArt language={language} word={word.text} size={54} />}
          <Text accessibilityRole="header" style={[s.title, { flex: 1 }]}>{editLabel}</Text>
          <AnimatedPressable accessibilityRole="button" disabled={uploading} style={s.chip}
            accessibilityState={{ expanded: pictureFor === word.id }}
            onPress={() => setPictureFor(pictureFor === word.id ? null : word.id)}>
            <Text style={s.chipText}>{pictureFor === word.id ? (zh ? '收起' : 'Close') : (zh ? '配图' : 'Picture')}</Text>
          </AnimatedPressable>
        </View>
        {pictureFor === word.id ? <CourseCoverPicker key={word.id} wordImage hideHeading value={word.imagePath} title={word.text}
          onBusy={setUploading} onChange={path => onPicture(word.id, path)} /> : null}
        <Text style={s.small}>{entryLabel}</Text>
        <AppSheetTextInput accessibilityLabel={entryLabel} value={word.text} onChangeText={text => onChange({ ...word, text })} maxLength={500} style={s.input} selectionColor={theme.violetDeep} />
        <Text style={s.small}>{noteLabel}</Text>
        <AppSheetTextInput accessibilityLabel={noteLabel} value={word.meaning} onChangeText={meaning => onChange({ ...word, meaning })} maxLength={500} style={s.input} selectionColor={theme.violetDeep} />
        <Text style={s.small}>{copy.draftWordMoveTo}</Text>
        <View style={[s.row, { flexWrap: 'wrap' }]}>{units.map((unit, index) => <AnimatedPressable key={unit.id} accessibilityRole="radio" accessibilityState={{ checked: word.unitId === unit.id }}
          onPress={() => onChange({ ...word, unitId: unit.id })} style={[s.chip, word.unitId === unit.id && s.selectedChip]}>
          <Text style={[s.chipText, word.unitId === unit.id && s.selectedText]}>{unit.title || copy.draftWordUnitName(index + 1)}</Text>
        </AnimatedPressable>)}
          <AppButton label={copy.draftWordNewUnit} variant="tertiary" size="compact" onPress={onNewUnit} />
        </View>
        {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
        <AppButton label={copy.draftWordSaveChanges} disabled={uploading || !word.text.trim()} onPress={onSave} />
        <AppButton disabled={uploading} label={copy.draftWordDeleteEntry(entryLabel)} variant="tertiary" labelStyle={{ color: theme.berryDeep }} onPress={onDelete} />
      </> : null}
    </BottomSheetScrollView>
  </CustomBottomSheetModal>;
});
