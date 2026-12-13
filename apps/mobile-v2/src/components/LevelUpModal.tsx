import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useTranslation } from '@/core/i18n/useTranslation';
import { typography } from '@/theme/typography';
import { memopalThemes } from '@/theme/memopalTheme';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Sparkles } from '@/core/icons';
import { CompanionActor } from '@/features/profile/companion/CompanionActor';
import { getCompanionStage } from '@/features/profile/companion/growth';
import { AppButton } from '@/components/ui/AppButton';
import React, { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useColorScheme } from 'nativewind';

type LevelUpModalProps = {
  level: number;
  visible: boolean;
  onClose: () => void;
};

/** A short, celebratory confirmation shown only after the server confirms a level-up. */
export function LevelUpModal({ level, visible, onClose }: LevelUpModalProps) {
  const { t, language } = useTranslation('achievements');
  const { colorScheme } = useColorScheme();
  const activeTheme = memopalThemes[colorScheme ?? 'light'];
  const growthStage = getCompanionStage(level);
  const [dismissed, setDismissed] = useState(false);

  React.useEffect(() => {
    if (visible) setDismissed(false);
  }, [visible, level]);

  const close = () => {
    setDismissed(true);
    onClose();
  };

  return (
    <Modal
      visible={visible && !dismissed}
      transparent
      animationType="fade"
      onRequestClose={close}
      accessibilityViewIsModal>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: activeTheme.paper }]}>
          <LinearGradient colors={['#302849', '#1E1A30']} style={styles.hero}>
            <View style={styles.sparkleOne}><Sparkles size={appIconSizes.largePlus} color="#FFC93C" /></View>
            <View style={styles.sparkleTwo}><Sparkles size={appIconSizes.small} color="#FF9AB4" /></View>
            {visible && !dismissed ? <CompanionActor size={200} stage={level} cue={{ action: 'celebrate', sequence: level }} label={language === 'zh' ? '沫沫为你的成长庆祝' : 'Momo celebrates your growth'} /> : null}
            <Text style={styles.eyebrow}>{t('levelUpEyebrow')}</Text>
            <Text style={styles.title}>{t('levelUpTitle')}</Text>
            <Text style={styles.level}>{t('level')} {level}</Text>
            {level <= 10 ? <Text style={styles.growth}>{language === 'zh' ? `新形态解锁 · ${growthStage.zh}` : `New stage unlocked · ${growthStage.en}`}</Text> : null}
          </LinearGradient>
          <View style={styles.body}>
            <Text style={[styles.bodyText, { color: activeTheme.inkSoft }]}>{t('levelUpBody')}</Text>
            <View style={[styles.rewardRow, { backgroundColor: activeTheme.successSurface }]}>
              <View style={[styles.rewardIcon, { backgroundColor: activeTheme.successTint }]}><Check size={appIconSizes.medium} color={activeTheme.successText} strokeWidth={3} /></View>
              <Text style={[styles.rewardText, { color: activeTheme.successText }]}>{t('levelUpReward')}</Text>
            </View>
            <AppButton label={t('levelUpContinue')} onPress={close} fullWidth style={styles.button} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,26,48,0.64)', padding: appSpacing.xxl },
  dialog: { width: '100%', maxWidth: 360, overflow: 'hidden', borderRadius: appRadii.hero, boxShadow: '0px 18px 40px rgba(30,26,48,0.35)' },
  hero: { minHeight: 216, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: appSpacing.xlPlus },
  sparkleOne: { position: 'absolute', top: 31, left: 48, transform: [{ rotate: '-18deg' }] },
  sparkleTwo: { position: 'absolute', top: 55, right: 52, transform: [{ rotate: '20deg' }] },
  growth: { color: '#FFE4B9', fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, textAlign: 'center', marginTop: appSpacing.compact },
  eyebrow: { color: '#FFC93C', fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 1.1, textTransform: 'uppercase' },
  title: { color: '#FFFFFF', fontFamily: typography.displayExtraBold, fontSize: appTextStyles.pageTitle.fontSize, marginTop: appSpacing.microPlus },
  level: { color: '#D7D2EE', fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, marginTop: appSpacing.microPlus },
  body: { alignItems: 'center', padding: appSpacing.xl },
  bodyText: { fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, textAlign: 'center' },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, marginTop: appSpacing.comfortable, borderRadius: appRadii.pill, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.sm },
  rewardIcon: { width: 21, height: 21, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.r11 },
  rewardText: { fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  button: { marginTop: appSpacing.lgPlus },
});
