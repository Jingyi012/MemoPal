import { appShadows, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { StyleSheet } from 'react-native';
import { createLearningStyles, learningTypography as type } from '../theme/learningTheme';

export const useDraftStyles = createLearningStyles(t => StyleSheet.create({
  content: { paddingHorizontal: appSpacing.lg, paddingTop: appSpacing.sm, paddingBottom: appSpacing.xxl, gap: appSpacing.lg },
  card: { ...appShadows.menu, backgroundColor: t.paper, borderRadius: appRadii.card, borderColor: t.line, borderWidth: 1, padding: appSpacing.comfortable, gap: appSpacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  intro: { backgroundColor: t.violetTint, padding: appSpacing.comfortable, borderRadius: appRadii.card, flexDirection: 'row', alignItems: 'center', gap: appSpacing.md },
  tile: { ...appShadows.menu, flex: 1, paddingVertical: appSpacing.comfortable, paddingHorizontal: appSpacing.xs, alignItems: 'center', gap: appSpacing.sm, backgroundColor: t.paper, borderWidth: 1, borderColor: t.line, borderRadius: appRadii.control },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, borderTopWidth: 1, borderTopColor: t.line, minHeight: 52, paddingVertical: appSpacing.sm },
  title: { color: t.ink, fontFamily: type.displayExtraBold, fontSize: appTextStyles.prompt.fontSize, lineHeight: appTextStyles.prompt.lineHeight },
  heading: { color: t.ink, fontFamily: type.bodyExtraBold, fontSize: appTextStyles.cardTitle.fontSize, lineHeight: appTextStyles.cardTitle.lineHeight },
  body: { color: t.ink, fontFamily: type.bodyBold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
  small: { color: t.inkSoft, fontFamily: type.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  input: { minHeight: 48, borderRadius: appRadii.control, borderWidth: 1.5, borderColor: t.violetLine, backgroundColor: t.paper, color: t.ink, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.compact, fontFamily: type.bodySemibold, fontSize: appTextStyles.figmaBody.fontSize },
  chip: { minHeight: 44, borderRadius: appRadii.control, backgroundColor: t.violetTint, borderWidth: 1, borderColor: t.line, paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.compact, justifyContent: 'center', maxWidth: '100%' },
  selectedChip: { backgroundColor: t.violetDeep, borderColor: t.violetDeep },
  chipText: { color: t.violetDeep, fontFamily: type.bodyExtraBold, fontSize: appTextStyles.small.fontSize, flexShrink: 1 },
  selectedText: { color: t.onAccent },
  badge: { color: t.violetDeep, backgroundColor: t.violetTint, borderRadius: appRadii.compact, overflow: 'hidden', paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.fine, fontFamily: type.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  dashed: { minHeight: 48, borderRadius: appRadii.control, borderColor: t.violetDeep, borderStyle: 'dashed', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', padding: appSpacing.compact },
  error: { color: t.berryDeep, fontFamily: type.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  note: { backgroundColor: t.violetTint, borderRadius: appRadii.control, padding: appSpacing.md, gap: appSpacing.xs },
}));
