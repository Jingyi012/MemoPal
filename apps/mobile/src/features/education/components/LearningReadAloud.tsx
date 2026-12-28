import { Volume2, Square } from '@/core/icons/lucide';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { AppText as Text } from '@/components/ui/AppText';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useLearningVoice } from '../hooks/useLearningVoice';
import { LearningIconButton } from './LearningIconButton';
import { useLearningCopy, useLearningStyles } from './LearningUi';

export function LearningReadAloud({ text, language, memo = false, autoPlay = false, requiredPrompt = false, prominent = false }: { text: string; language: string; memo?: boolean; autoPlay?: boolean; requiredPrompt?: boolean; prominent?: boolean }) {
  const { styles: s, theme } = useLearningStyles();
  const { zh } = useLearningCopy();
  const { state, playing, focused, play } = useLearningVoice(text, language, autoPlay, requiredPrompt);
  const label = playing ? (zh ? '停止朗读' : 'Stop reading') : (zh ? '听一听' : 'Listen');
  const Icon = playing ? Square : Volume2;
  return <View style={{ gap: appSpacing.tight, alignItems: 'center', flexShrink: 1 }}>
    {prominent ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={play} disabled={!focused}
      style={{ flexDirection: 'row', gap: appSpacing.sm, minHeight: 48, paddingHorizontal: appSpacing.lg,
        alignItems: 'center', backgroundColor: playing ? theme.violetDeep : theme.paper, borderRadius: appRadii.pill }}>
      {state === 'loading' ? <ActivityIndicator color={theme.onAccent} /> :
        <Icon size={appIconSizes.xlarge} color={playing ? theme.onAccent : theme.violetDeep} />}
      <Text style={[appTextStyles.figmaLabel, { color: playing ? theme.onAccent : theme.violetDeep }]}>{label}</Text>
    </Pressable> : <LearningIconButton icon={playing ? 'stop-circle-outline' : 'volume-high-outline'} label={label}
      disabled={!focused} busy={state === 'loading'} variant={memo ? 'memo' : 'plain'} onPress={play} />}
    {state === 'error' ? <Text accessibilityRole="alert" style={[s.small, { color: theme.ink, backgroundColor: theme.paper, borderRadius: appRadii.control, padding: appSpacing.compact, maxWidth: 220 }]}>{zh ? '暂时无法朗读，请检查设备语音设置后重试。' : 'Reading is unavailable. Check your device’s speech settings and retry.'}</Text> : null}
  </View>;
}
