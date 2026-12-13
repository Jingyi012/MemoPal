import { AppText as Text } from '@/components/ui/AppText';
import AnimatedPressable from '@/components/AnimatedPressable';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

type MemoryActionRowProps = {
  label: string;
  icon: ReactNode;
  iconBackground: string;
  destructive?: boolean;
  disabled: boolean;
  onPress: () => void;
};

export function MemoryActionRow({
  label,
  icon,
  iconBackground,
  destructive = false,
  disabled,
  onPress,
}: MemoryActionRowProps) {
  const { styles } = useStyles();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.actionRow, disabled && styles.disabled]}>
      <View style={[styles.actionIcon, { backgroundColor: iconBackground }]}>{icon}</View>
      <Text style={[styles.actionLabel, destructive && styles.destructiveLabel]}>{label}</Text>
    </AnimatedPressable>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  actionRow: {
    alignItems: 'center',
    backgroundColor: theme.paper,
    borderRadius: appRadii.control,
    flexDirection: 'row',
    minHeight: 64,
    paddingHorizontal: appSpacing.comfortable,
  },
  actionIcon: {
    alignItems: 'center',
    borderRadius: appRadii.control,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  actionLabel: {
    color: theme.ink,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaBody.fontSize,
    marginLeft: appSpacing.md,
  },
  destructiveLabel: { color: theme.berryDeep },
  disabled: { opacity: 0.55 },
}));
