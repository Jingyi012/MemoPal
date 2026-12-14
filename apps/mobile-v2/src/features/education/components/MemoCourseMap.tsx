import { CourseCover } from './CourseCover';
import { MemoVocabularyArt, vocabularyArtwork } from './MemoVocabularyArt';
import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { BookOpen, Check } from '@/core/icons/lucide';
import { appSpacing, appRadii, appIconSizes } from '@/theme/designSystem';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useEducationCopy } from '../i18n';
import { useLearningStyles } from './LearningUi';

type UnitWord = { primary: string; imagePath?: string | null; languageCode?: string | null };
export type CourseMapUnit = { words: UnitWord[]; id: string; title: string; summary: string; complete?: boolean; content: ReactNode };

export function MemoCourseMap({ units, expandedUnit, onToggleUnit }: {
  units: CourseMapUnit[];
  expandedUnit?: string;
  onToggleUnit?: (id: string) => void;
}) {
  const copy = useEducationCopy();
  const { theme } = useLearningStyles();
  const [collapsed, setCollapsed] = useState(false);
  const active = onToggleUnit ? expandedUnit : collapsed ? undefined : units[0]?.id;
  return <>
    <MemoSectionHeading eyebrow={copy.courseMapEyebrow} title={copy.courseUnitsHeading} />
    {units.map((unit, index) => {
      const expanded = active === unit.id;
      const photo = unit.words.find(word => word.imagePath);
      const art = unit.words.find(word => vocabularyArtwork(word.primary, word.languageCode));
      return <View key={unit.id} style={{ gap: appSpacing.sm }}>
        <MemoMenuRow title={copy.courseUnitTitle(index + 1, unit.title || copy.courseUnitFallback)} subtitle={unit.summary}
          leading={<View style={{ borderRadius: appRadii.r15, backgroundColor: [theme.mintTint, theme.goldStatTint, theme.skyTint][index % 3] }}>
            {!photo && art ? <MemoVocabularyArt word={art.primary} language={art.languageCode} size={58} />
              : <CourseCover title={unit.title} path={photo?.imagePath} size={58} />}
            {unit.complete && <View style={{ position: 'absolute', bottom: -3, right: -3, padding: appSpacing.xs, borderRadius: appRadii.filterChip, backgroundColor: theme.violetDeep, borderWidth: 2, borderColor: theme.paper }}>
              <Check size={appIconSizes.tinyPlus} color={theme.onAccent} />
            </View>}
          </View>}
          icon={unit.complete ? Check : BookOpen} tone={[theme.mintTint, theme.goldStatTint, theme.skyTint][index % 3]}
          expanded={expanded} onPress={() => onToggleUnit ? onToggleUnit(unit.id) : setCollapsed(expanded)} />
        {expanded ? <View style={{ gap: appSpacing.md, paddingTop: appSpacing.xs }}>{unit.content}</View> : null}
      </View>;
    })}
  </>;
}
