import { BookOpen, Layers, Target } from '@/core/icons/lucide';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoStat } from '@/components/ui/MemoPage';
import { CourseCover } from './CourseCover';
import { appRadii, appShadows, appSpacing, appTextStyles } from '@/theme/designSystem';
import { MemoHero } from '@/components/ui/MemoHero';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLearningStyles } from './LearningUi';

const statIcons = [BookOpen, Layers, Target];

export function MemoCourseSummary({ title, eyebrow, description, stats = [], coverImagePath }: {
  title: string;
  coverImagePath?: string | null;
  eyebrow?: string;
  description?: string;
  stats?: { label: string; value: string | number }[];
}) {
  const { theme } = useLearningStyles();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 360;
  const tones = [undefined, theme.goldStatTint, theme.skyTint];
  return <>
    <MemoHero colors={theme.courseHeroGradient} style={styles.hero}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={[appTextStyles.eyebrow, { color: theme.violetDeep }]}>{eyebrow}</Text> : null}
        <Text style={[appTextStyles.lessonTitle, { color: theme.ink }]}>{title}</Text>
        {description ? <Text style={[appTextStyles.figmaBody, { color: theme.inkSoft }]}>{description}</Text> : null}
      </View>
      <View style={[styles.frame, { backgroundColor: theme.paper }]}>
        <CourseCover path={coverImagePath} title={title} size={compact ? 68 : 104} />
      </View>
    </MemoHero>
    {stats.length > 0 && <View style={[styles.stats, compact && styles.wrapped]}>
      {stats.map((stat, index) => <MemoStat icon={compact || width / fontScale >= 390 ? statIcons[index] : undefined} key={stat.label} {...stat} tone={tones[index % tones.length]}
        style={compact && (stats.length % 2 === 1 && index === stats.length - 1 ? styles.full : styles.half)} />)}
    </View>}
  </>;
}

const styles = StyleSheet.create({
  hero: { minHeight: 170, padding: appSpacing.lgPlus, flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs },
  frame: { padding: appSpacing.xs, borderRadius: appRadii.r28, ...appShadows.panel },
  copy: { flex: 1, gap: appSpacing.tight },
  stats: { flexDirection: 'row', gap: appSpacing.sm },
  wrapped: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  full: { flexBasis: '100%' },
});
