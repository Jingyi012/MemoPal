import { Pressable, View } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useLearningStyles } from './LearningUi';

export const courseLanguages = [{ code: 'en', label: 'English' }, { code: 'zh-Hans', label: '中文' }, { code: 'ms', label: 'Bahasa Melayu' }];

export function CourseLanguagePicker({ language, onChange }: { language: string; onChange: (code: string) => void }) {
  const { theme } = useLearningStyles();
  return <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.xs,
    backgroundColor: theme.mintTint, padding: appSpacing.xs, borderRadius: appRadii.largeControl }}>
    {courseLanguages.map(({ code, label }) => {
      const selected = language === code;
      return <Pressable key={code} accessibilityRole="radio" accessibilityState={{ checked: selected }}
        onPress={() => { if (!selected) onChange(code); }}
        style={{ flexGrow: 1, paddingHorizontal: appSpacing.sm, minHeight: 44, borderRadius: appRadii.filterChip,
          backgroundColor: selected ? theme.violetDeep : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[appTextStyles.figmaLabel, { color: selected ? theme.onAccent : theme.ink }]}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}
