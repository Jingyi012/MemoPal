import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { type LucideIcon } from '@/core/icons/lucide';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appShadows, appSpacing } from '@/theme/designSystem';
import { MemoMenuRow } from './MemoPage';

export function MemoShortcutGroup({ children }: { children: ReactNode }) {
  const { styles } = useStyles();
  return <View style={styles.group}>
    {Children.toArray(children).map((child, index) => <View key={index}>
      {index > 0 && <View style={styles.divider} />}
      {child}
    </View>)}
  </View>;
}

type Props = { icon: LucideIcon; title: string; tone: string; expanded?: boolean; subtitle?: string; onPress: () => void };

export function MemoShortcut({ icon: Icon, title, tone, onPress, expanded, subtitle }: Props) {
  const { styles, theme } = useStyles();
  return <MemoMenuRow embedded expanded={expanded} subtitle={subtitle} icon={Icon} title={title} onPress={onPress}
    leading={<View style={[styles.icon, { backgroundColor: tone }]}>
      <Icon size={appIconSizes.xlarge} color={theme.violetDeep} />
    </View>} />;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  group: { ...appShadows.menu, backgroundColor: theme.paper, borderRadius: appRadii.card, paddingHorizontal: appSpacing.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: theme.line, marginLeft: 62, marginRight: appSpacing.md },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control },
}));
