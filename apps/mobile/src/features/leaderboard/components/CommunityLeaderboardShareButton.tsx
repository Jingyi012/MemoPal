import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useTranslation } from '@/core/i18n/useTranslation';
import { buildLeaderboardShareSummary } from '@/features/leaderboard/utils/leaderboardShareSummary';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import * as Linking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { Share2, X } from '@/core/icons/lucide';
import { useState } from 'react';
import { Modal, Platform, Share, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

type CommunityLeaderboardShareButtonProps = Readonly<{
  points: number;
  rank: number | null;
}>;

export function CommunityLeaderboardShareButton({ points, rank }: CommunityLeaderboardShareButtonProps) {
  const { t } = useTranslation('library');
  const { styles, theme } = useStyles();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const share = async () => {
    setSharing(true);
    const message = buildLeaderboardShareSummary(points, rank, Linking.createURL('community/leaderboard'), {
      summary: value => t('leaderboardShareSummary', { points: value }),
      rank: value => t('leaderboardShareRank', { rank: value }),
      destination: url => t('leaderboardShareLink', { url }),
      privacyNote: t('leaderboardSharePrivacy'),
    });
    try {
      await Share.share({ message, title: t('leaderboardShareTitle') });
      setPreviewOpen(false);
    } catch {
      Toast.show({ type: 'error', text1: t('leaderboardShareError') });
    } finally {
      setSharing(false);
    }
  };

  return <>
    <AnimatedPressable accessibilityRole="button" onPress={() => setPreviewOpen(true)} style={styles.button}>
      <View style={styles.content}>
        <Share2 size={appIconSizes.medium} color={theme.violetDeep} />
        <Text style={styles.label}>{t('leaderboardShareAction')}</Text>
      </View>
    </AnimatedPressable>
    <Modal visible={previewOpen} transparent animationType="fade" accessibilityViewIsModal onRequestClose={() => setPreviewOpen(false)}>
      <View style={styles.scrim}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('leaderboardSharePreview')}</Text>
            <AnimatedPressable accessibilityRole="button" accessibilityLabel={t('leaderboardShareClose')} onPress={() => setPreviewOpen(false)} style={styles.close}>
              <X size={appIconSizes.largePlus} color={theme.inkSoft} />
            </AnimatedPressable>
          </View>
          <LinearGradient colors={[theme.mintTint, theme.sunTint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
              <Text style={styles.brand}>{t('leaderboardShareBrand')}</Text>
              <Text style={styles.cardTitle}>{t('leaderboardShareCardTitle')}</Text>
              <View style={styles.metrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>{points}</Text>
                  <Text style={styles.metricLabel}>{t('leaderboardSharePoints')}</Text>
                </View>
                {rank != null ? <View style={styles.metric}>
                  <Text style={styles.metricValue}>#{rank}</Text>
                  <Text style={styles.metricLabel}>{t('leaderboardShareRankLabel')}</Text>
                </View> : null}
              </View>
              <Text style={styles.privacy}>{t('leaderboardSharePrivacy')}</Text>
          </LinearGradient>
          <AnimatedPressable accessibilityRole="button" disabled={sharing} onPress={() => void share()} style={[styles.shareButton, sharing && styles.disabled]}>
            <Share2 size={appIconSizes.mediumPlus} color={theme.onAccent} />
            <Text style={styles.shareButtonText}>{sharing ? '…' : t('leaderboardShareText')}</Text>
          </AnimatedPressable>
          {Platform.OS === 'web' ? <Text style={styles.webNote}>{buildLeaderboardShareSummary(points, rank, Linking.createURL('community/leaderboard'), {
            summary: value => t('leaderboardShareSummary', { points: value }),
            rank: value => t('leaderboardShareRank', { rank: value }),
            destination: url => t('leaderboardShareLink', { url }),
            privacyNote: t('leaderboardSharePrivacy'),
          })}</Text> : null}
        </View>
      </View>
    </Modal>
  </>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  button: { alignItems: 'center', backgroundColor: theme.violetTint, borderColor: theme.violetLine, borderRadius: appRadii.control, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: appSpacing.comfortable },
  content: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.smTight },
  label: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  scrim: { alignItems: 'center', backgroundColor: 'rgba(21,16,38,0.62)', flex: 1, justifyContent: 'center', padding: appSpacing.xl },
  modal: { backgroundColor: theme.paper, borderRadius: appRadii.card, gap: appSpacing.comfortable, maxWidth: 460, padding: appSpacing.lg, width: '100%' },
  modalHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  modalTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize },
  close: { alignItems: 'center', borderRadius: appRadii.control, height: 44, justifyContent: 'center', width: 44 },
  card: { borderRadius: appRadii.card, gap: appSpacing.comfortable, minHeight: 250, overflow: 'hidden', padding: appSpacing.xlPlus },
  brand: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 1.1 },
  cardTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.stat.fontSize, lineHeight: appTextStyles.stat.lineHeight, marginTop: appSpacing.fine },
  metrics: { flexDirection: 'row', gap: appSpacing.sm, marginTop: appSpacing.micro },
  metric: { backgroundColor: theme.paper, borderColor: theme.violetLine, borderRadius: appRadii.control, borderWidth: 1, flex: 1, gap: appSpacing.fine, minHeight: 74, justifyContent: 'center', paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.compact },
  metricValue: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.stat.fontSize },
  metricLabel: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  privacy: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: 'auto' },
  shareButton: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: theme.violetDeep, borderRadius: appRadii.control, flexDirection: 'row', gap: appSpacing.sm, justifyContent: 'center', minHeight: 48 },
  shareButtonText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  disabled: { opacity: 0.55 },
  webNote: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
}));
