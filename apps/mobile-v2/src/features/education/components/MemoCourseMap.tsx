import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { BookOpen, Check } from '@/core/icons/lucide';
import { appSpacing } from '@/theme/designSystem';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useEducationCopy } from '../i18n';
import { useLearningStyles } from './LearningUi';

export type CourseMapUnit = { id: string; title: string; summary: string; complete?: boolean; content: ReactNode };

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
      return <View key={unit.id} style={{ gap: appSpacing.sm }}>
        <MemoMenuRow title={copy.courseUnitTitle(index + 1, unit.title || copy.courseUnitFallback)} subtitle={unit.summary}
          icon={unit.complete ? Check : BookOpen} tone={[theme.mintTint, theme.goldStatTint, theme.skyTint][index % 3]}
          expanded={expanded} onPress={() => onToggleUnit ? onToggleUnit(unit.id) : setCollapsed(expanded)} />
        {expanded ? <View style={{ gap: appSpacing.md, paddingTop: appSpacing.xs }}>{unit.content}</View> : null}
      </View>;
    })}
  </>;
}
