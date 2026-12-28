import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { PalaceMemorySessionMode } from '../utils/resolvePalaceSessionRestore';
import { StyleSheet, View } from 'react-native';

type Props = Readonly<{
  mode: PalaceMemorySessionMode;
  recallComplete: boolean;
  browseOnly: boolean;
  onRehearse: () => void;
  onRecall: () => void;
}>;

export function PalaceSessionModeControls({
  mode,
  recallComplete,
  browseOnly,
  onRehearse,
  onRecall,
}: Props) {
  const { styles } = useStyles();
  const { t } = useTranslation('palace');
  const isRehearsing = mode !== 'recall';
  const canReturnToRehearsal = isRehearsing || recallComplete;

  return (
    <View style={styles.modeRail}>
        <AnimatedPressable
          accessibilityRole="tab"
          accessibilityLabel={`${t('rehearseMode')}. ${t('rehearseModeBody')}`}
          accessibilityState={{ selected: isRehearsing, disabled: !canReturnToRehearsal }}
          disabled={!canReturnToRehearsal}
          onPress={onRehearse}
          style={[styles.modeCard, isRehearsing && styles.modeCardActive]}>
          <Text style={styles.modeEmoji}>🚶</Text>
          <Text style={[styles.modeTabText, isRehearsing && styles.modeTabTextActive]}>{t('rehearseMode')}</Text>
        </AnimatedPressable>
        {!browseOnly ? <AnimatedPressable
          accessibilityRole="tab"
          accessibilityLabel={`${t('recallMode')}. ${t('recallModeBody')}`}
          accessibilityState={{ selected: mode === 'recall', disabled: mode === 'recall' && !recallComplete }}
          disabled={mode === 'recall' && !recallComplete}
          onPress={onRecall}
          style={[styles.modeCard, mode === 'recall' && styles.modeCardActive]}>
          <Text style={styles.modeEmoji}>🧠</Text>
          <Text style={[styles.modeTabText, mode === 'recall' && styles.modeTabTextActive]}>{t('recallMode')}</Text>
        </AnimatedPressable> : null}
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  modeRail: {
    flexDirection: 'row',
    gap: appSpacing.xs,
    padding: appSpacing.xs,
    borderRadius: appRadii.control,
    backgroundColor: theme.violetTint,
    marginBottom: appSpacing.md,
  },
  modeCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    borderRadius: appRadii.control,
    borderWidth: 0,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: appSpacing.tight,
    paddingHorizontal: appSpacing.sm,
  },
  modeCardActive: {
    backgroundColor: theme.paper,
    boxShadow: '0px 2px 6px rgba(43, 42, 61, 0.06)',
  },
  modeEmoji: { fontSize: appTextStyles.figmaLabel.fontSize },
  modeTabText: {
    color: theme.inkSoft,
    flexShrink: 1,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.tabLabel.fontSize,
    textAlign: 'center',
  },
  modeTabTextActive: { color: theme.violetDeep },
}));
