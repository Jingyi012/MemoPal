import { useRouter } from 'expo-router';
import { useFeatureLimits } from '@/features/subscription/hooks/useFeatureLimits';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoStatus } from '@/components/ui/MemoPage';
import { mediaApi } from '@/core/api/media';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { coverNames, coverPath, uploadedCoverPath } from '../utils/courseCover';
import { CourseCover } from './CourseCover';

export function CourseCoverPicker({ wordImage, hideHeading, title, value, onChange, disabled, onBusy }: {
  wordImage?: boolean; hideHeading?: boolean; title: string; value?: string | null; onChange: (path?: string) => void; disabled?: boolean; onBusy: (busy: boolean) => void;
}) {
  const router = useRouter();
  const { limits } = useFeatureLimits();
  const { t, language } = useTranslation('wordImport');
  const { styles } = useStyles();
  const locked = wordImage ? limits.wordPhotosLocked : limits.customCoverLocked;
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    if (busy || disabled || locked) return;
    setError(false);
    setBusy(true);
    onBusy(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.72 });
      if (result.canceled) return;
      const file = result.assets[0];
      const extension = file.mimeType?.split('/')[1] ?? file.uri.split('.').pop()?.toLowerCase() ?? 'jpg';
      if (!['jpg', 'jpeg', 'png', 'webp'].includes(extension)) throw new Error('Unsupported format');
      onChange(uploadedCoverPath(await mediaApi.uploadImage(file.uri, 'cover.' + extension, 'course-cover')));
    } catch { setError(true); }
    finally { setBusy(false); onBusy(false); }
  };
  return <View style={styles.content}>
    {!hideHeading && <Text style={styles.heading}>{t('cover')}</Text>}
    {wordImage ? (value ? <MemoButton secondary label={language === 'zh' ? '移除图片' : 'Remove image'} onPress={() => onChange()} disabled={busy || disabled} /> : null) : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {[undefined, ...(value?.startsWith('/content/') ? [value] : []), ...coverNames.map(coverPath)].map((path, index) =>
        <Pressable key={path ?? 'auto'} accessibilityRole="button" accessibilityState={{ selected: path === (value ?? undefined) }}
          accessibilityLabel={path ? t('coverNumber', { number: index }) : t('autoCover')}
          disabled={busy || disabled} onPress={() => onChange(path)} style={[styles.tile, path === (value ?? undefined) && styles.selected]}>
          {path ? <CourseCover title={title} path={path} size={52} /> : <Text style={styles.auto}>{t('autoCover')}</Text>}
        </Pressable>)}
    </ScrollView>}
    {!locked && <Text style={styles.hint}>{t('coverHint')}</Text>}
    {locked ? <MemoButton secondary label={language === 'zh' ? '上传自选图片 · Premium' : 'Upload a photo · Premium'}
      disabled={disabled} onPress={() => router.push('/premium')} /> :
    <MemoButton secondary label={wordImage && !busy ? (language === 'zh' ? '选择词语图片' : 'Choose word image') : t(busy ? 'uploadingCover' : 'customCover')} disabled={busy || disabled} onPress={() => void pick()} />}
    {error && !locked ? <MemoStatus message={t('coverError')} retry={() => void pick()} /> : null}
  </View>;
}
const useStyles = createThemedStyles(theme => StyleSheet.create({
  content: { gap: appSpacing.sm },
  heading: { ...appTextStyles.figmaLabel, color: theme.ink },
  hint: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  auto: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  row: { gap: appSpacing.sm },
  tile: { alignItems: 'center', justifyContent: 'center', width: 62, height: 62, borderWidth: 2, borderColor: theme.line, borderRadius: appRadii.largeControl, backgroundColor: theme.paper },
  selected: { borderColor: theme.violetDeep, backgroundColor: theme.mintTint },
}));
