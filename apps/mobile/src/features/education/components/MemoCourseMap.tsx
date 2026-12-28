import { CourseArtwork, type ArtworkWord } from './CourseArtwork';
import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { BookOpen, Check } from '@/core/icons/lucide';
import { appSpacing, appRadii, appShadows, appTextStyles } from '@/theme/designSystem';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useEducationCopy } from '../i18n';
import { Momo } from '@/components/ui/Momo';
import { AppText as Text } from '@/components/ui/AppText';
import { useLearningStyles } from './LearningUi';

export type CourseMapUnit = { nextStep?: number; steps: boolean[]; words: ArtworkWord[]; id: string; title: string; summary: string; complete?: boolean; content: ReactNode };

export function MemoCourseMap({ units, expandedUnit, onToggleUnit }: {
  units: CourseMapUnit[];
  expandedUnit?: string;
  onToggleUnit?: (id: string) => void;
}) {
  const copy = useEducationCopy();
  const { theme } = useLearningStyles();
  const [collapsed, setCollapsed] = useState(false);
  const active = onToggleUnit ? expandedUnit : collapsed ? undefined : units[0]?.id;
  const next = units.find(unit => unit.nextStep !== undefined);
  const zh = copy.locale === 'zh-CN';
  return <>
    <MemoSectionHeading eyebrow={copy.courseMapEyebrow} title={copy.courseUnitsHeading} />
    {units.map((unit, index) => {
      const expanded = active === unit.id;
      const toggle = () => onToggleUnit ? onToggleUnit(unit.id) : setCollapsed(expanded);
      const current = unit === next;
      const finished = unit.steps.filter(Boolean).length;
      const position = unit.nextStep;
      return <View key={unit.id} style={{ backgroundColor: theme.paper, borderRadius: appRadii.card, ...appShadows.menu,
        borderWidth: current ? 2 : 1, borderColor: current ? theme.violetDeep : theme.line }}>
        <MemoMenuRow embedded title={copy.courseUnitTitle(index + 1, unit.title || copy.courseUnitFallback)} subtitle={unit.summary}
          leading={<CourseArtwork title={unit.title} words={unit.words} index={index} complete={unit.complete} />}
          icon={unit.complete ? Check : BookOpen} tone={[theme.mintTint, theme.goldStatTint, theme.skyTint][index % 3]}
          expanded={expanded} onPress={toggle} />
        {(unit.steps.length > 1 || (current && units.length > 1)) &&
          <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={toggle}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: appSpacing.sm,
            paddingHorizontal: appSpacing.md, paddingBottom: appSpacing.sm }}>
            {current && <Momo size={38} mood="hello" />}
            <View style={{ flex: 1, gap: appSpacing.xs }}>
              <Text style={[appTextStyles.figmaCaption, { color: current ? theme.violetDeep : theme.inkSoft }]}>
                {position ? (zh ? '下一站 · ' : 'Up next · ') + copy.draftLessonNumber(position)
                  : (zh ? '已完成 ' : 'Completed ') + finished + ' / ' + unit.steps.length}
              </Text>
              {unit.steps.length > 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.tight }}>
                {unit.steps.map((done, i) => <View key={i} style={{ flexGrow: 1, minWidth: 5, height: 6, borderRadius: appRadii.pill,
                  backgroundColor: done ? theme.violetDeep : theme.line }} />)}
              </View>}
            </View>
          </Pressable>}
        {expanded ? <View style={{ borderTopWidth: 1, borderColor: theme.line, marginHorizontal: appSpacing.sm, paddingVertical: appSpacing.xs }}>{unit.content}</View> : null}
      </View>;
    })}
  </>;
}
