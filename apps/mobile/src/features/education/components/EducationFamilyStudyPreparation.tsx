import { AppText as Text } from '@/components/ui/AppText';
import { appSpacing } from '@/theme/designSystem';
import { useState } from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useAuth } from '@/contexts/AuthProvider';
import { educationAssignmentApi } from '../api/educationAssignment.api';
import { LearningStudySession, type LearningReadingPosition } from './LearningStudySession';
import { CommonHeader } from '@/components/CommonHeader';
import { useEducationCopy } from '../i18n';
import { useLearningStyles } from './LearningUi';

export function EducationFamilyStudyPreparation({ assignmentId, disabled }: { assignmentId: string; disabled: boolean }) {
  const { user } = useAuth();
  const copy = useEducationCopy();
  const { styles: s, theme } = useLearningStyles();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const reduceMotion = useMemoReducedMotion();
  const [open, setOpen] = useState(false);
  const [objectiveIndex, setObjectiveIndex] = useState(0);
  const [reading, setReading] = useState<LearningReadingPosition>({ position: 0, finished: false });
  const content = useQuery({
    queryKey: ['education', 'family-study', user?.id, assignmentId],
    queryFn: () => educationAssignmentApi.getFamilyStudyItems(assignmentId),
    enabled: !!user?.id && focused && !disabled,
    retry: false,
  });
  const objectives = content.data ?? [];
  const objective = objectives[objectiveIndex];
  if (disabled) return null;
  if (content.isPending) return <View style={s.row}><ActivityIndicator color={theme.violetDeep} /><Text style={s.small}>{copy.familyStudyLoading}</Text></View>;
  if (content.isError) return <View style={{ gap: appSpacing.sm }}><Text accessibilityRole="alert" style={s.small}>{copy.familyStudyLoadError}</Text>
    <AnimatedPressable accessibilityRole="button" onPress={() => void content.refetch()} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={[s.small, { color: theme.violetDeep }]}>{copy.familyStudyRetry}</Text></AnimatedPressable></View>;
  if (!objectives.length) return null;
  return <>
    <AnimatedPressable accessibilityRole="button" onPress={() => setOpen(true)} style={[s.card, { backgroundColor: theme.violetTint, gap: appSpacing.sm }]}>
      <Text style={[s.heading, { color: theme.violetDeep }]}>{copy.familyStudyOpenTitle}</Text>
      <Text style={s.body}>{copy.familyStudyCardCount(objectives.length)}</Text>
      <Text style={s.small}>{copy.familyStudyNoTimer}</Text>
    </AnimatedPressable>
    <Modal visible={open && focused} animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: theme.paper, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <CommonHeader title={objective?.title ?? copy.familyStudyHeader} backAction={() => setOpen(false)} />
        {open && focused && objective && <LearningStudySession objective={{ ...objective, recommendedMemorySet: null }}
          reading={reading} onReadingChange={setReading} onMemory={() => {}}
          finishLabel={objectiveIndex + 1 < objectives.length ? copy.familyStudyNextPoint : copy.familyStudyReady}
          onFinish={() => {
            setReading({ position: 0, finished: false });
            if (objectiveIndex + 1 < objectives.length) setObjectiveIndex(objectiveIndex + 1);
            else { setObjectiveIndex(0); setOpen(false); }
          }} />}
      </View>
    </Modal>
  </>;
}
