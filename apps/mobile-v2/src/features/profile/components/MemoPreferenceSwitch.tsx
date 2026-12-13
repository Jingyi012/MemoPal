import { AppText as Text } from '@/components/ui/AppText';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { StyleSheet, Switch, View } from 'react-native';

export function MemoPreferenceSwitch({ label, detail, value, disabled, onChange }: {
  label: string;
  detail: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  const { styles, theme } = useStyles();
  return <View style={styles.row}>
    <View style={styles.copy}><Text style={[appTextStyles.figmaLabel, styles.label]}>{label}</Text><Text style={[appTextStyles.figmaCaption, styles.caption]}>{detail}</Text></View>
    <Switch accessibilityLabel={label} accessibilityHint={detail} disabled={disabled} value={value} onValueChange={onChange}
      trackColor={{ true: theme.link, false: theme.line }} />
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { padding: appSpacing.comfortable, gap: appSpacing.compact, minHeight: 66, backgroundColor: theme.paper, borderRadius: appRadii.button, alignItems: 'center', flexDirection: 'row' },
  copy: { flex: 1, gap: appSpacing.xs },
  label: { color: theme.ink },
  caption: { color: theme.inkSoft },
}));
