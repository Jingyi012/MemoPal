import { BackButton, HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton } from '@/components/ui/MemoPage';
import { useMomoLevel } from '@/components/ui/Momo';
import { momoReactionForLevel } from '@/features/avatars/momoPortraits';
import {appIconSizes, appRadii, appSpacing} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { LinearGradient } from 'expo-linear-gradient';
import { Share2, Star } from '@/core/icons/lucide';
import { useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppImage } from '@/components/AppImage';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { exportAchievementImage, shareAchievementText } from '../services/achievementShareImage';
import { achievementShareCopy, type AchievementShare } from '../utils/achievementShare';
import { achievementShareTheme } from '../achievementShareTheme';
import { useTranslation } from '@/core/i18n/useTranslation';

export function MemoAchievementShareButton({ result, label, compact = false }: { result: AchievementShare; label: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { theme } = useStyles();
  return <>
    {compact ? <HeaderIconButton accessibilityLabel={label} onPress={() => setOpen(true)}>
      <Share2 size={appIconSizes.xlarge} color={theme.ink} />
    </HeaderIconButton> : <MemoButton secondary label={label} onPress={() => setOpen(true)} />}
    {open ? <AchievementSharePreview result={result} onClose={() => setOpen(false)} /> : null}
  </>;
}

function AchievementSharePreview({ result, onClose }: { result: AchievementShare; onClose: () => void }) {
  const { t } = useTranslation('achievements');
  const { styles } = useStyles();
  const card = useRef<View>(null);
  const locked = useRef(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [mascotReady, setMascotReady] = useState(false);
  const [roomReady, setRoomReady] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const { top, bottom } = useSafeAreaInsets();
  const reducedMotion = useMemoReducedMotion();
  const copy = achievementShareCopy(result, t);
  const mascot = momoReactionForLevel(useMomoLevel(), 'celebrate');
  const title = t('achievementShareTitle');
  const ready = mascotReady && roomReady && size.width > 0 && size.height > 0;
  const close = () => { if (!locked.current) onClose(); };

  async function perform(action: 'share' | 'save') {
    const view = card.current;
    if (!view || !ready || locked.current) return;
    locked.current = true;
    setBusy(true);
    setStatus('');
    try {
      if (action === 'share' && Platform.OS === 'web') {
        if (await shareAchievementText(title, copy.summary)) setStatus(t('achievementShareCopied'));
      } else if (await exportAchievementImage({
        view, width: size.width, height: size.height, action, title, copy,
      }) === 'saved') {
        setStatus(t('achievementShareImageSaved'));
      }
    } catch {
      setStatus(t('achievementShareExportError'));
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  return <Modal presentationStyle="fullScreen" animationType={reducedMotion ? 'none' : 'slide'} onRequestClose={close}>
    <View style={[styles.page, { paddingTop: Math.max(top, 22), paddingBottom: Math.max(bottom, 16) }]}>
      <View style={styles.top}>
        <BackButton accessibilityLabel={t('achievementShareBack')} onPress={close} disabled={busy} />
        <Text accessibilityRole="header" style={styles.headerTitle}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View ref={card} collapsable={false} onLayout={event => setSize(event.nativeEvent.layout)}
          style={[styles.card, size.width ? { minHeight: size.width * 1.25 } : undefined]}>
          <LinearGradient colors={[achievementShareTheme.paper, achievementShareTheme.gradientEnd]} style={StyleSheet.absoluteFillObject} />
          <View style={styles.brand}>
            <Image source={mascot} onLoadEnd={() => setMascotReady(true)}
              resizeMode="contain" style={styles.mascot} accessible={false} />
          </View>
          <View accessible={false} style={styles.art}>
            <AppImage imageUrl="/assets/palace-scenes/cozy-living-room.webp" onLoadEnd={() => setRoomReady(true)}
              contentFit="contain" accessible={false} />
          </View>
          <Text style={styles.cardTitle}>{copy.heading}</Text>
          <View style={styles.metrics}>
            <View style={styles.metric}><Text style={styles.number}>{copy.ratio}</Text><Text style={styles.metricLabel}>{copy.metricLabel}</Text></View>
            {copy.xp === undefined ? null : <View style={styles.metric}><Text style={styles.number}>{copy.xp}</Text><Text style={styles.metricLabel}>XP</Text></View>}
          </View>
          <View style={styles.badge}><Star size={appIconSizes.display} color={achievementShareTheme.badgeInk} fill={achievementShareTheme.gold} /></View>
          <Text style={styles.footer}>{copy.madeWith}</Text>
        </View>
        <Text style={styles.privacy}>{t('achievementSharePrivacy')}</Text>
      </ScrollView>
      <View style={styles.actions}>
        {status ? <Text accessibilityLiveRegion="polite" style={styles.privacy}>{status}</Text> : null}
        <View style={styles.actionRow}>
          <View style={styles.action}><MemoButton label={busy ? t('achievementSharePreparing') : t('achievementShareAction')} disabled={!ready || busy} onPress={() => void perform('share')} /></View>
          <View style={styles.action}><MemoButton secondary label={t('achievementShareSaveImage')} disabled={!ready || busy} onPress={() => void perform('save')} /></View>
        </View>
        <Pressable accessibilityRole="button" disabled={busy} style={styles.continue} onPress={close}>
          <Text style={styles.continueLabel}>{t('achievementShareContinue')}</Text>
        </Pressable>
      </View>
    </View>
  </Modal>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.canvas },
  top: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.comfortable, paddingHorizontal: appSpacing.xxl },
  headerTitle: { ...achievementShareTheme.text.eyebrow, color: theme.inkSoft, textTransform: 'uppercase' },
  content: { padding: appSpacing.xxl, gap: appSpacing.smPlus, width: '100%', maxWidth: 480, alignSelf: 'center' },
  card: { overflow: 'hidden', backgroundColor: achievementShareTheme.paper, borderRadius: appRadii.r25, borderWidth: 1, borderColor: achievementShareTheme.paper, alignItems: 'center', justifyContent: 'space-between', padding: appSpacing.lgTight, gap: appSpacing.fine },
  brand: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mascot: { width: 65, height: 57 },
  art: { width: '100%', height: 181 },
  cardTitle: { ...achievementShareTheme.text.title, color: achievementShareTheme.ink, textAlign: 'center' },
  metrics: { flexDirection: 'row', gap: 25, justifyContent: 'center', marginVertical: appSpacing.xs },
  metric: { minWidth: 72, alignItems: 'center', paddingHorizontal: appSpacing.sm },
  number: { ...achievementShareTheme.text.figmaHeading, color: achievementShareTheme.action },
  metricLabel: { ...achievementShareTheme.text.caption, color: achievementShareTheme.muted, textTransform: 'uppercase' },
  badge: { width: 43, height: 43, borderRadius: appRadii.r22, justifyContent: 'center', alignItems: 'center', backgroundColor: achievementShareTheme.badge },
  footer: { ...achievementShareTheme.text.caption, color: achievementShareTheme.badgeInk, textAlign: 'center' },
  privacy: { ...achievementShareTheme.text.caption, color: theme.inkSoft, textAlign: 'center', marginVertical: appSpacing.xs },
  actions: { paddingHorizontal: appSpacing.xxl, width: '100%', maxWidth: 480, alignSelf: 'center' },
  actionRow: { flexDirection: 'row', gap: appSpacing.compact },
  action: { flex: 1 },
  continue: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  continueLabel: { ...achievementShareTheme.text.label, color: theme.ink },
}));
