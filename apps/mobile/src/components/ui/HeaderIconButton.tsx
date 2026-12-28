import { useTranslation } from '@/core/i18n/useTranslation';
import { ArrowLeft } from '@/core/icons/lucide';
import type { LucideIcon } from '@/core/icons';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appLayout, appRadii} from '@/theme/designSystem';

type Props = {
  icon?: LucideIcon;
  accessibilityLabel: string;
  onPress?: () => void;
  children?: ReactNode;
  disabled?: boolean;
  selected?: boolean;
  iconSize?: number;
  appearance?: 'default' | 'hero';
};

export function HeaderIconButton({ icon: Icon, accessibilityLabel, onPress, children, disabled = false, selected = false, iconSize = appIconSizes.xlargePlus, appearance = 'default' }: Props) {
  const { theme, styles } = useStyles();
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress} pressedStyle={{ backgroundColor: theme.controlPressed }} hitSlop={appearance === 'hero' ? appLayout.heroButtonHitSlop : undefined} containerStyle={appearance === 'hero' ? styles.heroButtonSlot : undefined} style={[styles.button, appearance === 'hero' && styles.heroButton, disabled && { opacity: 0.45 }]}>
      {Icon ? <Icon size={iconSize} strokeWidth={2} color={theme.violetDeep} fill={selected ? theme.violetDeep : 'none'} /> : null}
      {children}
    </AnimatedPressable>
  );
}

export function BackButton({ accessibilityLabel, ...props }: Pick<Props, 'onPress' | 'disabled'> & { accessibilityLabel?: string }) {
  const { t } = useTranslation('common');
  const { theme } = useStyles();
  return <HeaderIconButton {...props} accessibilityLabel={accessibilityLabel ?? t('back')} appearance="hero">
    <ArrowLeft size={appIconSizes.xxlarge} strokeWidth={2.4} color={theme.ink} />
  </HeaderIconButton>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  button: {
    width: appLayout.touchTarget,
    height: appLayout.touchTarget,
    borderRadius: appRadii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroButton: {
    width: appLayout.heroButtonFace,
    height: appLayout.heroButtonFace,
    borderRadius: appRadii.pill,
    backgroundColor: theme.paper,
    borderWidth: 1, borderColor: theme.line,
    boxShadow: '0px 2px 0px rgba(38,60,69,0.10), 0px 4px 9px rgba(38,60,69,0.08)',
  },
  heroButtonSlot: {
    width: appLayout.touchTarget,
    height: appLayout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
