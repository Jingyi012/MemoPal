import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing} from '@/theme/designSystem';
import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@/core/icons/ionicons';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useEducationLearningPreferences } from '../hooks/useEducationLearningPreferences';
import { defaultLearningPreferences, learningPreferenceChoices, type LearningPreferences } from '../utils/educationLearningPreferences';
import { courseAudienceLabels } from '../utils/educationCourseAudience';
import { LearningButton, useLearningCopy, useLearningStyles } from './LearningUi';
import { useEducationCopy } from '../i18n';

export function LearningPreferencesCard({ userId, compact = false, inline = false }: { userId: string; compact?: boolean; inline?: boolean }) {
  const { query, save } = useEducationLearningPreferences(userId);
  const { styles: s, theme } = useLearningStyles();
  const ui = useLearningCopy();
  const copy = useEducationCopy();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<LearningPreferences>(defaultLearningPreferences);
  const title = copy.learningPreferencesTitle;
  const label = (field: keyof LearningPreferences, value: string) => value === 'all' ? ui.all
    : field === 'subject' ? ui[value as 'chinese' | 'english' | 'math' | 'science']
      : courseAudienceLabels(field === 'stage' ? { learningStage: value } : { languageCode: value }, ui.zh)[0];
  const summary = query.data ? (Object.keys(learningPreferenceChoices) as (keyof LearningPreferences)[])
    .filter(field => query.data![field] !== 'all').map(field => label(field, query.data![field])).join(' · ') : '';
  return <>
    <AnimatedPressable accessibilityRole="button" disabled={query.isLoading} accessibilityState={{ expanded: open, disabled: query.isLoading }}
      onPress={() => { save.reset(); setDraft(query.data ?? defaultLearningPreferences); setOpen(true); }}
      style={inline ? { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, paddingHorizontal: appSpacing.xs } : compact ? [s.card, { flex: 1, minHeight: 108, padding: appSpacing.comfortable, gap: appSpacing.tight, justifyContent: 'center' }] : { minHeight: 52, flexDirection: 'row', gap: appSpacing.compact, alignItems: 'center', padding: appSpacing.md, borderRadius: appRadii.card, backgroundColor: theme.violetTint }}>
      {inline ? <><Ionicons name="options-outline" size={appIconSizes.large} color={theme.violetDeep} /><Text style={[s.small, { color: theme.violetDeep }]}>{copy.learningPreferencesInline}</Text><Text numberOfLines={1} style={[s.small, { flex: 1 }]}>{summary}</Text><Ionicons name="chevron-forward" size={appIconSizes.medium} color={theme.violetDeep} /></> : compact ? <><Text style={[s.small, { color: theme.violetDeep, fontFamily: s.heading.fontFamily }]}>{copy.learningPreferencesCompact}</Text><Text style={s.small}>{copy.learningPreferencesCompactDetail}</Text></> : <>
      <Ionicons name="compass-outline" size={appIconSizes.display} color={theme.violetDeep} />
      <View style={{ flex: 1, gap: appSpacing.microPlus }}><Text style={[s.small, { color: theme.violetDeep }]}>{title}</Text>
        <Text style={s.small}>{query.isLoading ? copy.learningUiLoadingPreferences : summary || copy.learningPreferencesSummaryHint}</Text></View>
      <Ionicons name="chevron-forward" size={appIconSizes.xlarge} color={theme.violetDeep} /></>}
    </AnimatedPressable>
    <Modal transparent visible={open} animationType="none" onRequestClose={() => { if (!save.isPending) setOpen(false); }}>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top + 20, backgroundColor: theme.scrim }}>
        <View style={{ maxHeight: '95%', backgroundColor: theme.paper, borderTopLeftRadius: appRadii.r26, borderTopRightRadius: appRadii.r26, padding: appSpacing.xl, paddingBottom: Math.max(20, insets.bottom), gap: appSpacing.lg }}>
          <ScrollView contentContainerStyle={{ gap: appSpacing.lg }}>
            <Text accessibilityRole="header" style={s.title}>{title}</Text>
            <Text style={s.body}>{copy.learningPreferencesDescription}</Text>
            {query.isError ? <LearningButton secondary label={copy.learningPreferencesLoadError} onPress={() => void query.refetch()} /> : null}
            {(Object.keys(learningPreferenceChoices) as (keyof LearningPreferences)[]).map(field => <View key={field} style={{ gap: appSpacing.sm }}>
              <Text accessibilityRole="header" style={s.heading}>{field === 'subject' ? copy.learningPreferencesSubjectPrompt : field === 'stage' ? copy.learningPreferencesStagePrompt : copy.learningPreferencesLanguagePrompt}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm }}>{learningPreferenceChoices[field].map(value => <AnimatedPressable key={value} accessibilityRole="button" accessibilityState={{ selected: draft[field] === value }} disabled={save.isPending}
                onPress={() => setDraft({ ...draft, [field]: value })} style={{ minHeight: 44, justifyContent: 'center', borderRadius: appRadii.pill, paddingHorizontal: appSpacing.comfortable, borderWidth: 2, borderColor: theme.line, backgroundColor: draft[field] === value ? theme.violetDeep : theme.paper }}>
                <Text style={[s.small, { color: draft[field] === value ? theme.onAccent : theme.ink }]}>{label(field, value)}</Text>
              </AnimatedPressable>)}</View>
            </View>)}
            {save.isError ? <Text accessibilityRole="alert" style={s.body}>{copy.learningPreferencesSaveError}</Text> : null}
          </ScrollView>
          <LearningButton loading={save.isPending} disabled={query.isLoading || query.isError} label={copy.learningPreferencesSave} onPress={() => save.mutate({ userId, preferences: draft }, { onSuccess: () => setOpen(false) })} />
          <AnimatedPressable accessibilityRole="button" disabled={save.isPending} onPress={() => setOpen(false)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={[s.small, { color: theme.violetDeep }]}>{copy.learningPreferencesKeepExploring}</Text></AnimatedPressable>
        </View>
      </View>
    </Modal>
  </>;
}
