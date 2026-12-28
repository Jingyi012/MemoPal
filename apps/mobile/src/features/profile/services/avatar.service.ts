import { authApi } from '@/features/auth/api/auth';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export async function uploadAvatar(fileUri: string): Promise<string> {
  const fileName = fileUri.split('/').pop() || 'avatar.jpg';
  return authApi.uploadAvatar(fileUri, fileName);
}

export async function pickAvatarPhoto(): Promise<ImagePicker.ImagePickerAsset | null> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new Error('Allow photo access to select an avatar.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsEditing: true,
    aspect: [1, 1],
  });
  return result.canceled ? null : result.assets[0] ?? null;
}

export function uploadAvatarPhoto(photo: ImagePicker.ImagePickerAsset) {
  // Native cropping can transcode the source image, so use the cropped URI's name.
  const name = photo.file?.name || photo.uri.split('/').pop() || photo.fileName || 'avatar.jpg';
  return authApi.uploadAvatar(photo.uri, name, photo.file);
}
