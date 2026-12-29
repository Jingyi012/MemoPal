import * as Clipboard from 'expo-clipboard';
import { achievementInvite } from '../utils/courseInvite';
import { CourseQR } from './CourseQR';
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

type LessonCard = { artwork?: import('react').ReactNode; heading: string; title?: string; courseId?: string; xp?: number; recall: boolean };
export function MemoAchievementShareButton({ result, label, lesson, compact = false }: { lesson?: LessonCard; result: AchievementShare; label: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { theme, styles } = useStyles();
  return <>
    {lesson ? <Pressable accessibilityRole="button" onPress={() => setOpen(true)}
      style={styles.shareButton} android_ripple={{ color: theme.line }}>
      <Share2 size={appIconSizes.xlarge} color={theme.violetDeep} /><Text style={styles.resultAction}>{label}</Text>
    </Pressable> : compact ? <HeaderIconButton accessibilityLabel={label} onPress={() => setOpen(true)}>
      <Share2 size={appIconSizes.xlarge} color={theme.ink} />
    </HeaderIconButton> : <MemoButton secondary label={label} onPress={() => setOpen(true)} />}
    {open ? <AchievementSharePreview lesson={lesson} result={result} onClose={() => setOpen(false)} /> : null}
  </>;
}

function AchievementSharePreview({ lesson, result, onClose }: { lesson?: LessonCard; result: AchievementShare; onClose: () => void }) {
  const { t, language } = useTranslation('achievements');
  const zh = language === 'zh';
  const [story, setStory] = useState(false);
  const [measured, setMeasured] = useState(false);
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
  const inviteOrigin = process.env.EXPO_PUBLIC_BUILD_ENV === 'uat'
    ? 'https://memopal-uat.resplendenthinny8.chatgpt.site'
    : process.env.EXPO_PUBLIC_INVITE_URL || process.env.EXPO_PUBLIC_ADMIN_PORTAL_URL;
  const invite = achievementInvite(inviteOrigin, lesson?.courseId, copy.ratio, zh);
  const mascot = momoReactionForLevel(useMomoLevel(), 'celebrate');
  const title = t('achievementShareTitle');
  const ready = mascotReady && (lesson ? measured : roomReady) && size.width > 0 && size.height > 0;
  const close = () => { if (!locked.current) onClose(); };

  async function perform(action: 'share' | 'save') {
    const view = card.current;
    if (!view || !ready || locked.current) return;
    locked.current = true;
    setBusy(true);
    setStatus('');
    try {
      if (action === 'share' && Platform.OS === 'web') {
        if (await shareAchievementText(title, invite?.caption ?? copy.summary)) setStatus(t('achievementShareCopied'));
      } else if (await exportAchievementImage({
        view, width: size.width, height: lesson ? size.width * (story ? 16 / 9 : 1) : size.height, action, title, copy, caption: invite?.caption,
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
        {lesson && <View style={styles.actionRow}>
          {[false,true].map(value=><Pressable key={String(value)} accessibilityRole="button" accessibilityState={{selected:story===value}}
            disabled={busy} style={[styles.format,story===value && styles.selected]} onPress={()=>{
              if(story!==value) { setMeasured(false); setStory(value); }
            }}><Text style={styles.shareLabel}>{value ? (zh?'动态 9:16':'Story 9:16') : (zh?'方形 1:1':'Square 1:1')}</Text></Pressable>)}
        </View>}
        {lesson ? <View ref={card} collapsable={false} onLayout={e=>{setSize(e.nativeEvent.layout);setMeasured(true);}}
          style={[styles.card,{width:'100%',aspectRatio:story ? 9/16 : 1,justifyContent:'center',gap:story?appSpacing.md:appSpacing.xs,padding:appSpacing.sm}]}>
          <LinearGradient colors={[achievementShareTheme.gradientEnd,achievementShareTheme.paper,achievementShareTheme.badge]} style={StyleSheet.absoluteFillObject}/>
          <View style={styles.ribbon}><Star size={appIconSizes.medium} color={achievementShareTheme.badgeInk} fill={achievementShareTheme.gold}/>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.footer}>{lesson.heading}</Text></View>
          <Image source={mascot} onLoadEnd={()=>setMascotReady(true)} resizeMode="contain" accessible={false}
            style={{width:'45%',height:story?'26%':invite?'14%':'18%'}}/>
          {lesson.title && <Text style={styles.cardTitle} numberOfLines={1} adjustsFontSizeToFit>{lesson.title}</Text>}
          <Text style={[styles.number,story ? achievementShareTheme.text.celebrationTitle : achievementShareTheme.text.celebrationMetric]} numberOfLines={1} adjustsFontSizeToFit>{copy.ratio}</Text>
          <Text style={styles.metricLabel} numberOfLines={1} adjustsFontSizeToFit>{lesson.recall?(zh?'回忆正确':'Words recalled'):copy.metricLabel}{lesson.xp ? '  ·  +'+lesson.xp+' XP':''}</Text>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:appSpacing.md}}>
            <View style={{alignItems:'center',flexShrink:1}}>
              {lesson.artwork}
              <Text style={styles.footer}>{copy.madeWith}</Text>
            </View>
            {invite && <CourseQR url={invite.url} size={Math.round((size.width || 320) * (story ? 0.29 : 0.235))} />}
          </View>
        </View> : <View ref={card} collapsable={false} onLayout={event => setSize(event.nativeEvent.layout)}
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
          {invite && <CourseQR url={invite.url} size={80} />}
          <Text style={styles.footer}>{copy.madeWith}</Text>
        </View>}
        {invite ? <View style={styles.invite}>
          <Text style={styles.shareLabel}>{invite.publicCourse
            ? (zh ? '分享图片和课程链接' : 'Image + course link')
            : (zh ? '分享图片和 MemoPal 邀请链接' : 'Image + MemoPal invite')}</Text>
          <Text selectable style={styles.privacy}>{invite.url}</Text>
          <View style={styles.actionRow}>
            <Pressable accessibilityRole="button" disabled={busy} style={styles.linkAction}
              onPress={() => void shareAchievementText(title, invite.caption)
                .catch(() => setStatus(t('achievementShareExportError')))}>
              <Text style={styles.shareLabel}>{zh ? '邀请朋友' : 'Invite a friend'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} style={styles.linkAction}
              onPress={() => void Clipboard.setStringAsync(invite.url)
                .then(() => setStatus(zh ? '链接已复制' : 'Link copied'))
                .catch(() => setStatus(t('achievementShareExportError')))}>
              <Text style={styles.shareLabel}>{zh ? '复制链接' : 'Copy link'}</Text>
            </Pressable>
          </View>
        </View> : null}
        <Text style={styles.privacy}>{invite?.publicCourse ? (zh?'仅分享公开课程内容和成绩，不包含个人资料。':'Includes public lesson details and your result. Your profile stays private.') : t('achievementSharePrivacy')}</Text>
      </ScrollView>
      <View style={styles.actions}>
        {status ? <Text accessibilityLiveRegion="polite" style={styles.privacy}>{status}</Text> : null}
        <View style={styles.actionRow}>
          <View style={styles.action}><MemoButton label={busy ? t('achievementSharePreparing') : invite && Platform.OS === 'android' ? (zh ? '分享图片和链接' : 'Share + link') : t('achievementShareAction')} disabled={!ready || busy} onPress={() => void perform('share')} /></View>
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
  invite: { backgroundColor:achievementShareTheme.paper, borderRadius:appRadii.r15, padding:appSpacing.md, gap:appSpacing.sm },
  linkAction: { flex:1, minHeight:44, alignItems:'center', justifyContent:'center', backgroundColor:theme.mintTint, borderRadius:appRadii.r15 },
  shareButton: {alignSelf:'stretch',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:appSpacing.sm,
    minHeight:48,borderRadius:appRadii.r15,overflow:'hidden',backgroundColor:theme.mintTint,paddingHorizontal:appSpacing.sm},
  resultAction: {...achievementShareTheme.text.figmaLabel,color:theme.violetDeep,textAlign:'center',flexShrink:1},
  shareLabel: {...achievementShareTheme.text.label,color:theme.violetDeep,textAlign:'center',flexShrink:1},
  format: {flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:appRadii.r22},
  selected:{backgroundColor:theme.mintTint,borderWidth:1,borderColor:theme.violetDeep},
  ribbon:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:appSpacing.compact,backgroundColor:achievementShareTheme.badge,borderRadius:appRadii.r22,paddingHorizontal:appSpacing.md,paddingVertical:appSpacing.xs},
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
