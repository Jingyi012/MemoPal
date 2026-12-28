import type { LucideIcon } from '@/core/icons/lucide';
import { AppText as Text } from '@/components/ui/AppText';
import {appRadii, appSpacing, appTextStyles, appIconSizes} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { StyleSheet, Switch, View } from 'react-native';

export function MemoPreferenceSwitch({ icon: Icon, label, detail, value, disabled, onChange }: {
  icon?: LucideIcon;
  label: string;
  detail: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  const { styles, theme } = useStyles();
  return <View style={Icon ? styles.groupRow : [styles.row, value && { borderColor: theme.violetDeep, backgroundColor: theme.mintTint }]}>
    {Icon && <View style={[styles.symbol, { backgroundColor: value ? theme.mintTint : theme.canvas }]}>
      <Icon color={value ? theme.violetDeep : theme.inkSoft} size={appIconSizes.large} /></View>}
    <View style={styles.copy}><Text style={[appTextStyles.menuTitle, styles.label]}>{label}</Text><Text style={[appTextStyles.menuSubtitle, styles.caption]}>{detail}</Text></View>
    <Switch accessibilityLabel={label} accessibilityHint={detail} disabled={disabled} value={value} onValueChange={onChange}
      trackColor={{ true: theme.link, false: theme.line }} />
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, paddingVertical: appSpacing.md, minHeight: 64 },
  symbol: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control },
  row: { borderWidth: 1, borderColor: theme.line, padding: appSpacing.comfortable, gap: appSpacing.compact, minHeight: 66, backgroundColor: theme.paper, borderRadius: appRadii.button, alignItems: 'center', flexDirection: 'row' },
  copy: { flex: 1, gap: appSpacing.xs },
  label: { color: theme.ink },
  caption: { color: theme.inkSoft },
}));
