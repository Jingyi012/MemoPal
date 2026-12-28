import { Momo } from '@/components/ui/Momo';
import { appTextStyles } from '@/theme/designSystem';
import { AppText as Text } from '@/components/ui/AppText';
import { View } from 'react-native';

export function AuthIntro({ title, description }: { title: string; description: string }) {
  return <View className="mb-6 items-center gap-2">
    <Momo size={92} />
    <Text accessibilityRole="header" className="text-center text-ink" style={appTextStyles.figmaHeading}>{title}</Text>
    <Text className="text-center text-ink-soft" style={appTextStyles.figmaLabel}>{description}</Text>
  </View>;
}
