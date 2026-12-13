/** App-wide presentation tokens. Colors live in memopalTheme.ts. */
export const fontFamilies = {
  body: 'Nunito_400Regular',
  bodyMedium: 'Nunito_500Medium',
  bodySemibold: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyExtraBold: 'Nunito_800ExtraBold',
  display: 'Nunito_600SemiBold',
  displayExtraBold: 'Nunito_900Black',
} as const;

export const appFontWeightValues = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extraBold: '800',
  black: '900',
} as const;

/** Also supplies the matching system fallback weight for Chinese and other scripts. */
export const appFontWeights = {
  [fontFamilies.body]: appFontWeightValues.regular,
  [fontFamilies.bodyMedium]: appFontWeightValues.medium,
  [fontFamilies.bodySemibold]: appFontWeightValues.semibold,
  [fontFamilies.bodyBold]: appFontWeightValues.bold,
  [fontFamilies.bodyExtraBold]: appFontWeightValues.extraBold,
  [fontFamilies.displayExtraBold]: appFontWeightValues.black,
} as const;

export function isAppFontFamily(fontFamily: string): fontFamily is keyof typeof appFontWeights {
  return Object.prototype.hasOwnProperty.call(appFontWeights, fontFamily);
}

/** Shared text catalog. Figma-specific roles retain their measured metrics. */
export const appTextStyles = {
  figmaHeading: { fontFamily: fontFamilies.displayExtraBold, fontSize: 20, lineHeight: 25 },
  figmaLabel: { fontFamily: fontFamilies.displayExtraBold, fontSize: 15, lineHeight: 20 },
  vocabularyWord: { fontFamily: fontFamilies.displayExtraBold, fontSize: 14, lineHeight: 21 },
  roomCardTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 13, lineHeight: 17 },
  roomCardCaption: { fontFamily: fontFamilies.body, fontSize: 8, lineHeight: 11 },
  figmaBody: { fontFamily: fontFamilies.bodySemibold, fontSize: 13, lineHeight: 18 },
  figmaCaption: { fontFamily: fontFamilies.bodyBold, fontSize: 11, lineHeight: 15 },
  eyebrow: { fontFamily: fontFamilies.displayExtraBold, fontSize: 9, lineHeight: 13, letterSpacing: 1 },
  welcomeEyebrow: { fontFamily: fontFamilies.displayExtraBold, fontSize: 11, lineHeight: 16 },
  figmaTab: { fontFamily: fontFamilies.bodyExtraBold, fontSize: 10, lineHeight: 14 },
  button: { fontFamily: fontFamilies.displayExtraBold, fontSize: 16, lineHeight: 21 },
  lessonTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 23, lineHeight: 27 },
  progressNumber: { fontFamily: fontFamilies.displayExtraBold, fontSize: 40, lineHeight: 45 },
  reviewNumber: { fontFamily: fontFamilies.displayExtraBold, fontSize: 43, lineHeight: 48 },
  celebrationTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 43, lineHeight: 48 },
  celebrationMetric: { fontFamily: fontFamilies.displayExtraBold, fontSize: 25, lineHeight: 30 },
  welcomeTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 34, lineHeight: 36.72, letterSpacing: -1.19 },
  welcomeBrand: { fontFamily: fontFamilies.displayExtraBold, fontSize: 24, lineHeight: 28, letterSpacing: -0.96 },
  welcomeSubtitle: { fontFamily: fontFamilies.bodySemibold, fontSize: 16, lineHeight: 24 },
  guestHeroSubtitle: { fontFamily: fontFamilies.body, fontSize: 16, lineHeight: 24 },
  buttonLabel: { fontFamily: fontFamilies.bodyMedium, fontSize: 13, lineHeight: 18 },
  insightTitle: { fontFamily: fontFamilies.bodyBold, fontSize: 12, lineHeight: 18 },
  insightCaption: { fontFamily: fontFamilies.body, fontSize: 9, lineHeight: 13 },
  title: { fontFamily: fontFamilies.displayExtraBold, fontSize: 28, lineHeight: 31, letterSpacing: -0.98 },
  display: { fontFamily: fontFamilies.displayExtraBold, fontSize: 28, lineHeight: 36 },
  pageTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 24, lineHeight: 32 },
  screenTitle: { fontFamily: fontFamilies.display, fontSize: 20, lineHeight: 26 },
  compactTitle: { fontFamily: fontFamilies.display, fontSize: 17, lineHeight: 24 },
  sectionTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 20, lineHeight: 26 },
  cardTitle: { fontFamily: fontFamilies.bodySemibold, fontSize: 17, lineHeight: 24 },
  menuTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 14, lineHeight: 18 },
  menuSubtitle: { fontFamily: fontFamilies.bodySemibold, fontSize: 12, lineHeight: 17 },
  tutorialStepTitle: { fontFamily: fontFamilies.displayExtraBold, fontSize: 13, lineHeight: 17 },
  tutorialStepCaption: { fontFamily: fontFamilies.body, fontSize: 9, lineHeight: 13 },
  tutorialStepNumber: { fontFamily: fontFamilies.displayExtraBold, fontSize: 14, lineHeight: 18 },
  bodyLarge: { fontFamily: fontFamilies.body, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamilies.body, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: fontFamilies.bodySemibold, fontSize: 14, lineHeight: 20 },
  relaxedBody: { fontFamily: fontFamilies.bodySemibold, fontSize: 13, lineHeight: 24 },
  small: { fontFamily: fontFamilies.body, fontSize: 13, lineHeight: 20 },
  label: { fontFamily: fontFamilies.bodyMedium, fontSize: 12, lineHeight: 16 },
  labelStrong: { fontFamily: fontFamilies.bodySemibold, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fontFamilies.body, fontSize: 11, lineHeight: 16 },
  captionStrong: { fontFamily: fontFamilies.bodySemibold, fontSize: 11, lineHeight: 16 },
  buttonCompact: { fontFamily: fontFamilies.bodyExtraBold, fontSize: 14, lineHeight: 19 },
  tabLabel: { fontFamily: fontFamilies.bodySemibold, fontSize: 11, lineHeight: 16 },
  prompt: { fontFamily: fontFamilies.displayExtraBold, fontSize: 20, lineHeight: 26 },
  stat: { fontFamily: fontFamilies.displayExtraBold, fontSize: 20, lineHeight: 26 },
  statCompact: { fontFamily: fontFamilies.displayExtraBold, fontSize: 18, lineHeight: 22 },
  statCardValue: { fontFamily: fontFamilies.displayExtraBold, fontSize: 24, lineHeight: 29 },
  statCardLabel: { fontFamily: fontFamilies.bodyExtraBold, fontSize: 10, lineHeight: 14, letterSpacing: 0.3 },
  statLabel: { fontFamily: fontFamilies.bodyExtraBold, fontSize: 9, lineHeight: 12, letterSpacing: 0.45 },
  phrase: { fontFamily: fontFamilies.displayExtraBold, fontSize: 24, lineHeight: 32 },
  word: { fontFamily: fontFamilies.displayExtraBold, fontSize: 28, lineHeight: 36 },
} as const;

/** Matches the responsive welcome headline scale in the Figma Make reference. */
export function getWelcomeTitleMetrics(viewportWidth: number) {
  const fontSize = Math.max(34, Math.min(43, viewportWidth * 0.1));
  return { fontSize, lineHeight: fontSize * 1.08, letterSpacing: fontSize * -0.035 };
}

/** The reference widens narrow-screen content below its 370px breakpoint. */
export function getWelcomePageGutter(viewportWidth: number) {
  return viewportWidth < 370 ? 17 : 22;
}

export const appSpacing = { microTight: 1, micro: 2, microPlus: 3, xs: 4, fine: 5, tight: 6, smTight: 7, sm: 8, smPlus: 9, compact: 10, mdTight: 11, md: 12, mdPlus: 13, comfortable: 14, lgTight: 15, lg: 16, lgMedium: 17, lgPlus: 18, xl: 20, xlPlus: 22, xxl: 24, xxlPlus: 28, section: 32, pageBottomTight: 30, pageBottom: 36, spacious: 40, spaciousPlus: 48 } as const;
export const appRadii = { r2: 2, r3: 3, r4: 4, small: 8, r5: 5, r6: 6, r7: 7, r9: 9, compact: 10, r11: 11, filterChip: 12, r13: 13, control: 14, r15: 15, largeControl: 16, r17: 17, button: 18, stat: 18, r19: 19, card: 20, r21: 21, r22: 22, r23: 23, hero: 24, r25: 25, r26: 26, r27: 27, r28: 28, r30: 30, pill: 999 } as const;
export const appLayout = {
  pageGutter: 22,
  pagePadding: appSpacing.lg,
  cardPadding: appSpacing.lg,
  gap: appSpacing.md,
  sectionGap: appSpacing.xxl,
  bottomDockContentInset: 126,
  statCardHeight: 82,
  touchTarget: 44,
  heroButtonFace: 40,
  heroButtonHitSlop: 2,
  controlHeight: 56,
  compactControlHeight: 44,
  filterChipHeight: 34,
  filterChipHitSlop: 5,
  inputHeight: 48,
  borderWidth: 1,
  cardDepth: 2,
  optionDepth: 4,
} as const;

/** Decorative glyphs are artwork, rather than reading text. */
export const appArtworkSizes = { tiny: 18, small: 24, medium: 32, large: 40, hero: 48, feature: 64, display: 80, countdown: 96 } as const;
export const appIconSizes = { micro: 11, tiny: 12, tinyPlus: 13, small: 14, smallPlus: 15, medium: 16, mediumPlus: 17, large: 18, largePlus: 19, xlarge: 20, xlargePlus: 21, xxlarge: 22, display: 24, hero: 28 } as const;
export const appArtworkTextStyles = {
  tiny: { fontSize: appArtworkSizes.tiny, lineHeight: 25 },
  small: { fontSize: appArtworkSizes.small, lineHeight: 30 },
  medium: { fontSize: appArtworkSizes.medium, lineHeight: 38 },
  large: { fontSize: appArtworkSizes.large, lineHeight: 48 },
  hero: { fontSize: appArtworkSizes.hero, lineHeight: 56 },
  feature: { fontSize: appArtworkSizes.feature, lineHeight: 72 },
  display: { fontSize: appArtworkSizes.display, lineHeight: 88 },
  countdown: { fontSize: appArtworkSizes.countdown, lineHeight: 112 },
} as const;

export const appShadows = {
  panel: { boxShadow: '0px 3px 0px rgba(38,60,69,0.09), 0px 7px 14px rgba(38,60,69,0.07)' },
  insetCard: { boxShadow: '0px 2px 0px rgba(38,60,69,0.10), 0px 3px 8px rgba(38,60,69,0.04)' },
  card: { boxShadow: '0px 2px 0px rgba(105,80,204,0.08)' },
  menu: { boxShadow: '0px 4px 16px rgba(38,60,69,0.055)' },
  raised: { boxShadow: '0px 4px 0px rgba(105,80,204,0.10)' },
  primaryButton: { boxShadow: '0px 4px 9px rgba(15,117,109,0.18)' },
  primaryButtonPressed: { boxShadow: '0px 1px 3px rgba(15,117,109,0.12)' },
  surfaceElevated: { boxShadow: '0px 4px 12px rgba(43, 42, 61, 0.16)' },
  memoryCard: { boxShadow: '0px 4px 14px rgba(122,104,224,0.09)' },
  mapMarker: { boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.18)' },
  learningCard: { boxShadow: '0px 4px 12px rgba(43, 42, 61, 0.08)' },
} as const;


