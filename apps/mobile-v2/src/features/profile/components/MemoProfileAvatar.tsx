import { PreviewImage } from '@/components/ui/PreviewImage';
import { AppText as Text } from '@/components/ui/AppText';
import {appRadii, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { StyleSheet, View } from 'react-native';
import type { User } from '../types/users';

export function profilePhoto(user: User) {
  return user.avatarSource === 'companion' ? undefined : user.avatarUrl ?? undefined;
}

export function MemoProfileAvatar({ name, photo, large = false }: { name: string; photo?: string; large?: boolean }) {
  const { styles } = useStyles();
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() ?? '';
  const fallback = <Text style={styles.initial} accessibilityElementsHidden importantForAccessibility="no">{initial}</Text>;
  return <View style={[styles.avatar, large && styles.large]}>
    {photo ? <PreviewImage key={photo} imageUrl={photo} accessibilityLabel="Profile photo"
      accessibilityRole="image" fallback={fallback} /> : fallback}
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  avatar: { width: 60, height: 60, borderRadius: appRadii.card, overflow: 'hidden', backgroundColor: theme.violetDeep, alignItems: 'center', justifyContent: 'center' },
  large: { width: 88, height: 88, borderRadius: 29 },
  initial: { ...appTextStyles.sectionTitle, color: theme.onAccent },
}));
