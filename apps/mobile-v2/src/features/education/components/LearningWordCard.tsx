import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@/core/icons/ionicons';
import AnimatedPressable from '@/components/AnimatedPressable';
import { createLearningStyles, learningTypography as typography } from '../theme/learningTheme';
import { LearningReadAloud } from './LearningReadAloud';
import { useLearningCopy } from './LearningUi';

export function LearningWordCard({ primary, secondary, phonetic, extra, language }: {
  primary: string; secondary?: string | null; phonetic?: string | null; extra?: string | null; language?: string | null;
}) {
  const { styles: s, theme } = useStyles();
  const { zh } = useLearningCopy();
  const [revealed, setRevealed] = useState(false);
  const meaning = secondary?.trim() && secondary.trim() !== primary.trim() ? secondary : null;
  const note = extra?.trim() && extra.trim() !== primary.trim() && extra.trim() !== meaning?.trim() ? extra : null;
  const wordStyle = primary.length <= 12 ? s.word : primary.length <= 28 ? s.phrase : s.longPhrase;
  const content = <>
    <Text accessibilityRole="header" style={wordStyle}>{primary}</Text>
    {phonetic ? <Text style={s.phonetic}>{phonetic}</Text> : null}
    {meaning && revealed ? <View style={s.meaning}><Text style={s.meaningText}>{meaning}</Text></View> : null}
    {meaning ? <View style={s.revealLabel}><Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={appIconSizes.medium} color={theme.violetDeep} /><Text style={s.hint}>{revealed ? (zh ? '收起释义' : 'Hide meaning') : (zh ? '轻点查看释义' : 'Tap to see the meaning')}</Text></View> : null}
  </>;
  return <View style={s.card}>
    <View style={s.topRow}>
      <View style={s.label}><Ionicons name="albums-outline" size={appIconSizes.mediumPlus} color={theme.violetDeep} /><Text style={s.labelText}>{zh ? '学习卡片' : 'STUDY CARD'}</Text></View>
      {language ? <LearningReadAloud text={primary} language={language} /> : null}
    </View>
    {meaning ? <AnimatedPressable accessibilityRole="button" accessibilityLabel={`${primary}${phonetic ? ` ${phonetic}` : ''}${revealed ? ` · ${meaning}` : ''} · ${zh ? (revealed ? '收起释义' : '查看释义') : (revealed ? 'Hide meaning' : 'Show meaning')}`}
      accessibilityState={{ expanded: revealed }} onPress={() => setRevealed(value => !value)} style={s.wordArea}>{content}</AnimatedPressable>
      : <View style={s.wordArea}>{content}</View>}
    {note ? <View style={s.note}><Text style={s.noteText}>{note}</Text></View> : null}
    <View style={s.bottomRow}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.soundBars}>{[10, 18, 26, 18, 10].map((height, index) => <View key={index} style={[s.bar, { height }]} />)}</View>
      <Text style={s.hint}>{language ? (zh ? '先听一听，再读一遍' : 'Listen, then say it aloud') : (zh ? '看一看，再读一遍' : 'Look, then say it aloud')}</Text>
    </View>
  </View>;
}

const useStyles = createLearningStyles(t => StyleSheet.create({
  card: { flexGrow: 1, minHeight: 300, borderWidth: 2, borderBottomWidth: 6, borderColor: t.line, backgroundColor: t.paper, borderRadius: appRadii.r28, padding: appSpacing.xl, gap: appSpacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: appSpacing.md },
  label: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.tight, backgroundColor: t.violetTint, paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.sm, borderRadius: appRadii.control, flexShrink: 1 },
  labelText: { color: t.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, flexShrink: 1 },
  wordArea: { flexGrow: 1, minHeight: 150, justifyContent: 'center', alignItems: 'center', gap: appSpacing.md, paddingVertical: appSpacing.xl },
  word: { color: t.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.word.fontSize, lineHeight: appTextStyles.word.lineHeight, textAlign: 'center' },
  phrase: { color: t.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.display.fontSize, lineHeight: appTextStyles.display.lineHeight, textAlign: 'center' },
  longPhrase: { color: t.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.pageTitle.fontSize, lineHeight: appTextStyles.pageTitle.lineHeight, textAlign: 'center' },
  phonetic: { color: t.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.sectionTitle.fontSize, lineHeight: appTextStyles.sectionTitle.lineHeight, textAlign: 'center' },
  meaning: { borderTopWidth: 1, borderTopColor: t.line, paddingTop: appSpacing.lg, width: '100%' },
  meaningText: { color: t.ink, fontFamily: typography.bodyBold, fontSize: appTextStyles.screenTitle.fontSize, lineHeight: appTextStyles.screenTitle.lineHeight, textAlign: 'center' },
  revealLabel: { flexDirection: 'row', gap: appSpacing.tight, alignItems: 'center', minHeight: 44 },
  hint: { color: t.violetDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, flexShrink: 1 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: appSpacing.compact, paddingTop: appSpacing.md, borderTopWidth: 1, borderTopColor: t.line },
  soundBars: { height: 28, flexDirection: 'row', gap: appSpacing.microPlus, alignItems: 'center' },
  bar: { width: 4, borderRadius: appRadii.r4, backgroundColor: t.violetDeep },
  note: { backgroundColor: t.violetTint, borderRadius: appRadii.control, padding: appSpacing.md },
  noteText: { color: t.ink, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
}));
