import { File } from 'expo-file-system';
import { getContentUriAsync, EncodingType, StorageAccessFramework } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { NativeModules, Platform, Share } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import type { AchievementImageOptions } from './achievementShareImage.types';

export async function shareAchievementText(title: string, message: string) {
  await Share.share({ title, message });
  return false;
}

export async function exportAchievementImage({ view, width, height, action, title, caption }: AchievementImageOptions & { caption?: string }) {
  const uri = await captureRef(view, {
    width: 1080, height: Math.round(height / width * 1080), format: 'png', quality: 1,
    result: 'tmpfile',
  });
  if (action === 'save' && Platform.OS === 'android') {
    try {
      const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) return undefined;
      const data = await new File(uri).base64();
      const destination = await StorageAccessFramework.createFileAsync(permissions.directoryUri, 'memopal-achievement', 'image/png');
      try { await StorageAccessFramework.writeAsStringAsync(destination, data, { encoding: EncodingType.Base64 }); }
      catch (error) {
        await StorageAccessFramework.deleteAsync(destination, { idempotent: true }).catch(() => undefined);
        throw error;
      }
      return 'saved';
    } finally {
      releaseCapture(uri);
    }
  }
  if (!await Sharing.isAvailableAsync()) {
    releaseCapture(uri);
    throw new Error('Image sharing unavailable');
  }
  // Leave the temporary image available to the recipient app after the sheet closes.
  try {
    if (Platform.OS === 'android' && caption) {
      await NativeModules.CourseShare.send(await getContentUriAsync(uri), caption, title);
      return;
    }
    await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: title });
  } catch (error) {
    releaseCapture(uri);
    throw error;
  }
}
