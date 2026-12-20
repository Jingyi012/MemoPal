import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Crown } from '@/core/icons/lucide';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { AppText as Text } from '@/components/ui/AppText';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import type { PremiumSubscriptionConfig } from '../types/premiumSubscriptionConfig';

export function PremiumBenefits({ config }: { config: PremiumSubscriptionConfig }) {
  const { t } = useTranslation('subscription');
  const { styles, theme } = useStyles();
  const [show, setShow] = useState(false);
  const { features, sections, hero } = config;
  if (!features.length) return null;
  return <>
    <MemoShortcutGroup>
      <MemoShortcut icon={Crown} tone={theme.sunTint} title={t('benefits') + ' · ' + features.length}
        subtitle={features.slice(0, 2).map(item => item.title).join(' · ')} onPress={() => setShow(true)} />
    </MemoShortcutGroup>
    {show && <MemoActionSheet title={sections.includedTitle || t('benefits')} onClose={() => setShow(false)}>
      {!!hero.subtitle && <Text style={styles.body}>{hero.subtitle}</Text>}
      {features.map(item => <View key={item.key} style={styles.copy}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.body}>{item.description}</Text>
      </View>)}
    </MemoActionSheet>}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  copy: { gap: appSpacing.xs },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));
