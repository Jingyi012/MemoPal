import LoadingView from '@/components/LoadingView';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoMenuRow, MemoPage } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { MemoHero } from '@/components/ui/MemoHero';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { usePreventRemove } from '@react-navigation/native';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Redirect, useRouter } from 'expo-router';
import { Image, LockKeyhole, Sparkles } from '@/core/icons/lucide';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { MemoProfileAvatar, profilePhoto } from '../components/MemoProfileAvatar';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useUpdateProfile } from '../hooks/useProfile';
import { pickAvatarPhoto, uploadAvatarPhoto } from '../services/avatar.service';
import type { User } from '../types/users';
import { useTranslation } from '@/core/i18n/useTranslation';

export default function MemoEditProfileScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/(tabs)/profile" />;
  return <EditProfileAccount key={user.id} sessionUser={user} />;
}

function EditProfileAccount({ sessionUser }: { sessionUser: User }) {
  const { t } = useTranslation('profile');
  const account = useCurrentUser();

  const router = useRouter();
  if (account.query.isLoading) return <MemoPage title={t('editTitle')} eyebrow={t('editEyebrow')} onBack={() => router.back()}>
    <QueryNotice sources={[account.query]} loading={t('overviewLoading')} />
  </MemoPage>;
  const user = account.user?.id === sessionUser.id ? account.user : sessionUser;
  return <EditProfile user={user} status={<QueryNotice sources={[account.query]} loading={t('overviewLoading')} />} />;
}

function EditProfile({ user, status }: { user: User; status: React.ReactNode }) {
  const { t } = useTranslation('profile');
  const { styles, theme } = useStyles();
  const router = useRouter();
  const connected = useOnline();
  const update = useUpdateProfile();
  const [name, setName] = useState(user.displayName);
  const [photo, setPhoto] = useState<ImagePickerAsset>();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const uploaded = useRef<{ photo: ImagePickerAsset; url: string } | undefined>(undefined);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const trimmed = name.trim();
  const dirty = trimmed !== user.displayName || !!photo;
  usePreventRemove(busy, () => {});

  const back = () => {
    if (!busyRef.current) {
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/profile');
    }
  };

  async function choosePhoto() {
    if (busyRef.current) return;
    try {
      const selected = await pickAvatarPhoto();
      if (selected) {
        uploaded.current = undefined;
        setPhoto(selected);
        setNotice(undefined);
      }
    } catch {
      setNotice({ text: t('editPhotoFailed'), error: true });
    }
  }

  async function save() {
    if (!connected || !trimmed || !dirty || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(undefined);
    Keyboard.dismiss();
    try {
      if (photo && uploaded.current?.photo !== photo) {
        uploaded.current = { photo, url: await uploadAvatarPhoto(photo) };
      }
      const updated = await update.mutateAsync({ id: user.id, displayName: trimmed, avatarUrl: uploaded.current?.url });
      uploaded.current = undefined;
      setPhoto(undefined);
      setName(updated.displayName);
      setNotice({ text: t('editSaved') });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : t('editSaveFailed'), error: true });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return <MemoPage title={t('editTitle')} eyebrow={t('editEyebrow')} onBack={back}>
    {status}
    <MemoHero colors={[theme.heroHalo, theme.sunTint]} style={styles.avatarPicker}>
      <MemoProfileAvatar name={name} photo={photo?.uri ?? profilePhoto(user)} large />
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} style={styles.change}
        onPress={() => void choosePhoto()}>
        <Image color={theme.violetDeep} size={appIconSizes.large} />
        <Text style={styles.changeText}>{t('changeAvatar')}</Text>
      </Pressable>
      {photo ? <Pressable accessibilityRole="button" disabled={busy} style={styles.change}
        onPress={() => { uploaded.current = undefined; setPhoto(undefined); setNotice(undefined); }}>
        <Text style={styles.discardText}>{t('editDiscardPhoto')}</Text>
      </Pressable> : null}
    </MemoHero>
    <View style={styles.form}>
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{t('editDisplayName')}</Text>
      <AppTextInput accessibilityLabel={t('editDisplayName')} value={name} maxLength={80} editable={!busy}
        autoCapitalize="words" returnKeyType="done" style={styles.input}
        onChangeText={value => { setName(value); setNotice(undefined); }} />
    </View>
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{t('editEmail')}</Text>
      <View style={styles.email}><LockKeyhole size={appIconSizes.mediumPlus} color={theme.inkSoft} /><Text style={styles.emailText}>{user.email}</Text></View>
    </View>
    </View>
    {notice ? <Text accessibilityRole={notice.error ? 'alert' : undefined} accessibilityLiveRegion="polite"
      style={[styles.body, notice.error && styles.error]}>{notice.text}</Text> : null}
    <MemoButton label={busy ? t('editSaving') : t('editSave')} disabled={!connected || !trimmed || !dirty || busy} onPress={() => void save()} />
    {!busy ? <>
      <MemoMenuRow title={t('customizeCompanion')} icon={Sparkles} onPress={() => router.push('/companion-closet')} />
    </> : null}
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  form: { borderRadius: appRadii.r21, padding: appSpacing.md, backgroundColor: theme.paper, gap: appSpacing.md },
  avatarPicker: { padding: appSpacing.lg, alignItems: 'center', gap: appSpacing.fine, marginTop: appSpacing.sm, marginBottom: appSpacing.sm },
  change: { borderRadius: appRadii.pill, backgroundColor: theme.paper, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: appSpacing.smTight, paddingHorizontal: appSpacing.md },
  changeText: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  discardText: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  field: { gap: appSpacing.tight },
  fieldLabel: { ...appTextStyles.figmaLabel, color: theme.ink },
  input: { ...appTextStyles.figmaBody, color: theme.ink, minHeight: 53, paddingHorizontal: appSpacing.comfortable, paddingVertical: appSpacing.smPlus,
    borderRadius: appRadii.largeControl, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper },
  email: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  emailText: { ...appTextStyles.figmaBody, color: theme.inkSoft, flex: 1 },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  error: { color: theme.berryDeep },
}));
