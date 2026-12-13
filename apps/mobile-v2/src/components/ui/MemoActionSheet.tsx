import { AppText as Text } from '@/components/ui/AppText';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { X } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function MemoActionSheet({ title, onClose, children, busy }: {
  title: string; onClose: () => void; children: ReactNode; busy?: boolean;
}) {
  const { t } = useTranslation('achievements');
  const { styles, theme } = useStyles();
  const insets = useSafeAreaInsets();
  const close = () => { if (!busy) onClose(); };
  return <Modal visible transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.screen}>
      <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
      <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, appSpacing.lg) }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <HeaderIconButton accessibilityLabel={t('close')} onPress={close}>
            <X size={appIconSizes.xlarge} color={theme.ink} />
          </HeaderIconButton>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,37,44,0.38)' },
  sheet: { maxHeight: '85%', backgroundColor: theme.paper, borderTopLeftRadius: appRadii.hero, borderTopRightRadius: appRadii.hero, padding: appSpacing.lg, paddingTop: appSpacing.sm, gap: appSpacing.md },
  handle: { width: 38, height: 4, borderRadius: appRadii.pill, backgroundColor: theme.line, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  title: { flex: 1, ...appTextStyles.figmaHeading, color: theme.ink },
  content: { gap: appSpacing.md },
}));
