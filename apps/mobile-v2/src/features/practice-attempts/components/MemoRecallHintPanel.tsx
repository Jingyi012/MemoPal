import { AppText as Text } from '@/components/ui/AppText';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ChevronDown, ChevronUp, Lightbulb } from '@/core/icons';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function MemoRecallHintPanel({ children, disabled, revealOnOpen, resetKey, showAfterAnswer }: {
  children: ReactNode; disabled: boolean; revealOnOpen?: () => void; resetKey: string; showAfterAnswer?: boolean;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('review');
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { setExpanded(false); }, [resetKey]);
  if (showAfterAnswer) return <View>{children}</View>;
  return <View style={styles.container}>
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={t(expanded ? 'hideHint' : 'showHint')}
      accessibilityState={{ disabled, expanded }} disabled={disabled} style={styles.trigger}
      onPress={() => { if (!expanded) revealOnOpen?.(); setExpanded(value => !value); }}>
      <View style={styles.icon}><Lightbulb size={appIconSizes.smallPlus} color={theme.sunDeep} /></View>
      <Text style={styles.label}>{t(expanded ? 'hideHint' : 'showHint')}</Text>
      {expanded ? <ChevronUp size={appIconSizes.small} color={theme.inkSoft} /> : <ChevronDown size={appIconSizes.small} color={theme.inkSoft} />}
    </AnimatedPressable>
    {expanded ? children : null}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  container: { alignSelf: 'stretch', gap: appSpacing.xs },
  trigger: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: appSpacing.sm },
  icon: { width: 28, height: 28, borderRadius: appRadii.compact, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.sunTint },
  label: { ...appTextStyles.figmaCaption, color: theme.violetDeep },
}));
