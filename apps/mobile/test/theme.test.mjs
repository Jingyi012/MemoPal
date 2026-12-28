import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { memopalThemes } from '../src/theme/memopalTheme.ts';
import { appFontWeights, appIconSizes, appLayout, appRadii, appShadows, appSpacing, appTextStyles, fontFamilies, getWelcomePageGutter, getWelcomeTitleMetrics, isAppFontFamily } from '../src/theme/designSystem.ts';
import { learningColors } from '../src/features/education/theme/learningTokens.ts';

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:ts|tsx|js|jsx|css)$/.test(entry.name) ? [path] : [];
  });
}

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('V2 typography uses the Figma Nunito family and matching extra-bold weights', () => {
  assert.ok(Object.values(fontFamilies).every((family) => family.startsWith('Nunito_')));
  assert.equal(fontFamilies.bodyExtraBold, 'Nunito_800ExtraBold');
  assert.equal(fontFamilies.displayExtraBold, 'Nunito_900Black');
  assert.equal(appFontWeights[fontFamilies.bodyExtraBold], '800');
  assert.equal(appFontWeights[fontFamilies.displayExtraBold], '900');
  assert.equal(appTextStyles.menuTitle.fontFamily, fontFamilies.displayExtraBold);
  assert.ok(Object.values(appTextStyles).every((style) => style.fontFamily.startsWith('Nunito_')));
  assert.equal(appTextStyles.welcomeBrand.fontSize, 24);
  assert.equal(appTextStyles.welcomeBrand.lineHeight, 28);
  assert.equal(appTextStyles.welcomeBrand.fontFamily, fontFamilies.displayExtraBold);
  assert.equal(appTextStyles.figmaHeading.fontSize, 20);
  assert.equal(appTextStyles.figmaBody.fontSize, 13);
  assert.equal(appTextStyles.figmaTab.fontSize, 10);
  assert.equal(appTextStyles.menuTitle.fontSize, 14);
  assert.equal(appTextStyles.menuSubtitle.fontSize, 12);
  assert.equal(appTextStyles.menuSubtitle.lineHeight, 17);
  assert.equal(appTextStyles.sectionTitle.fontFamily, appTextStyles.figmaHeading.fontFamily);
  assert.equal(appTextStyles.buttonCompact.fontFamily, fontFamilies.bodyExtraBold);
  assert.equal(appTextStyles.vocabularyWord.fontFamily, fontFamilies.displayExtraBold);
  assert.equal(appTextStyles.vocabularyWord.fontSize, 14);
  assert.equal(appTextStyles.vocabularyWord.lineHeight, 21);
  assert.equal(appTextStyles.buttonLabel.fontFamily, fontFamilies.bodyMedium);
  assert.equal(appTextStyles.buttonLabel.fontSize, 13);
  assert.equal(appTextStyles.buttonLabel.lineHeight, 18);
  assert.equal(appTextStyles.insightTitle.fontFamily, fontFamilies.bodyBold);
  assert.equal(appTextStyles.insightTitle.fontSize, 12);
  assert.equal(appTextStyles.insightTitle.lineHeight, 18);
  assert.equal(appTextStyles.insightCaption.fontFamily, fontFamilies.body);
  assert.equal(appTextStyles.insightCaption.fontSize, 9);
  assert.equal(appTextStyles.insightCaption.lineHeight, 13);
  assert.equal(appTextStyles.relaxedBody.fontFamily, fontFamilies.bodySemibold);
  assert.equal(appTextStyles.relaxedBody.fontSize, 13);
  assert.equal(appTextStyles.relaxedBody.lineHeight, 24);
  assert.equal(appLayout.pageGutter, 22);
  assert.equal(appTextStyles.title.fontSize, 28);
  assert.equal(appTextStyles.statCardValue.fontSize, 24);
  assert.equal(appTextStyles.statCardLabel.fontSize, 10);
  assert.equal(appTextStyles.statCardLabel.lineHeight, 14);
  assert.equal(appLayout.statCardHeight, 82);
  assert.equal(appSpacing.microTight, 1);
  assert.equal(appSpacing.micro, 2);
  assert.equal(appSpacing.microPlus, 3);
  assert.equal(appSpacing.comfortable, 14);
  assert.equal(appSpacing.fine, 5);
  assert.equal(appSpacing.tight, 6);
  assert.equal(appSpacing.smTight, 7);
  assert.equal(appSpacing.smPlus, 9);
  assert.equal(appSpacing.mdTight, 11);
  assert.equal(appSpacing.mdPlus, 13);
  assert.equal(appSpacing.lgTight, 15);
  assert.equal(appSpacing.lgMedium, 17);
  assert.equal(appSpacing.lgPlus, 18);
  assert.equal(appSpacing.xlPlus, 22);
  assert.equal(appRadii.compact, 10);
  assert.equal(appRadii.largeControl, 16);
  assert.deepEqual(
    [appRadii.r4, appRadii.r9, appRadii.r11, appRadii.r15, appRadii.r19, appRadii.r21, appRadii.r22, appRadii.r23, appRadii.r25, appRadii.r28, appRadii.r30],
    [4, 9, 11, 15, 19, 21, 22, 23, 25, 28, 30],
  );
  assert.equal(appRadii.filterChip, 12);
  assert.equal(appRadii.pill, 999);
  assert.deepEqual(
    [appIconSizes.micro, appIconSizes.tiny, appIconSizes.tinyPlus, appIconSizes.small, appIconSizes.smallPlus, appIconSizes.medium, appIconSizes.mediumPlus, appIconSizes.large, appIconSizes.largePlus, appIconSizes.xlarge, appIconSizes.xlargePlus, appIconSizes.xxlarge, appIconSizes.display, appIconSizes.hero],
    [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 28],
  );
  assert.equal(appLayout.filterChipHeight + 2 * appLayout.filterChipHitSlop, appLayout.touchTarget);
  assert.equal(appLayout.heroButtonFace + 2 * appLayout.heroButtonHitSlop, appLayout.touchTarget);
});

test('feature code imports icon libraries through the shared icon boundary', () => {
  const sourceRoot = fileURLToPath(new URL('../src', import.meta.url));
  const packageBoundaryFiles = [join(sourceRoot, 'core', 'icons', 'lucide.ts'), join(sourceRoot, 'core', 'icons', 'ionicons.ts')];
  const directPackageImports = sourceFiles(sourceRoot).filter((path) => {
    if (packageBoundaryFiles.includes(path)) return false;
    const source = readFileSync(path, 'utf8');
    return /from ['"](?:lucide-react-native|@expo\/vector-icons(?:\/[^'"]+)?)['"]/.test(source);
  });

  assert.deepEqual(directPackageImports, []);
});

test('shared AppIcon aliases render Lucide glyphs and use the display size token', () => {
  const iconSource = readFileSync(fileURLToPath(new URL('../src/core/icons/index.tsx', import.meta.url)), 'utf8');

  assert.match(iconSource, /import \* as LucideIcons from '\.\/lucide'/);
  assert.match(iconSource, /size = appIconSizes\.display/);
  assert.doesNotMatch(iconSource, /@\/core\/icons\/ionicons/);
});

test('V2 components do not hardcode font families outside the design-system token', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const tokenFile = fileURLToPath(new URL('../src/theme/designSystem.ts', import.meta.url));
  const files = sourceFiles(sourceRoot);
  const hardcodedFamilies = files
    .filter((file) => file !== tokenFile)
    .flatMap((file) => {
      const contents = readFileSync(file, 'utf8');
      return [...contents.matchAll(/(?:fontFamily|font-family)\s*:\s*(['"])(.*?)\1/g)]
        .map((match) => `${relative(sourceRoot, file)}: ${match[0]}`);
    });

  assert.deepEqual(hardcodedFamilies, []);
});

test('V2 shared text primitives only resolve fallback weights for registered fonts', () => {
  assert.equal(isAppFontFamily(fontFamilies.bodySemibold), true);
  assert.equal(isAppFontFamily('AnotherFont_Regular'), false);
  assert.equal(isAppFontFamily('__proto__'), false);
});

test('V2 components use shared font-size and weight tokens', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const tokenFile = fileURLToPath(new URL('../src/theme/designSystem.ts', import.meta.url));
  const literalTypography = /(?:fontSize|fontWeight)\s*:\s*(?:\d+(?:\.\d+)?|['"](?:normal|bold|[1-9]00)['"])/g;
  const matches = sourceFiles(sourceRoot)
    .filter((file) => file !== tokenFile)
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(literalTypography)]
      .map((match) => `${relative(sourceRoot, file)}: ${match[0]}`));

  assert.deepEqual(matches, []);
});

test('V2 components use shared spacing-scale tokens', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const tokenFile = fileURLToPath(new URL('../src/theme/designSystem.ts', import.meta.url));
  assert.equal(appSpacing.xxlPlus, 28);
  assert.equal(appSpacing.pageBottomTight, 30);
  assert.equal(appSpacing.pageBottom, 36);
  assert.equal(appSpacing.spaciousPlus, 48);
  assert.equal(appLayout.bottomDockContentInset, 126);
  const literalCommonSpacing = /\b(?:padding|paddingHorizontal|paddingVertical|paddingTop|paddingBottom|margin|marginHorizontal|marginVertical|marginTop|marginBottom|gap|rowGap|columnGap)\s*:\s*(?:1|2|3|4|5|6|7|8|9|10|11|12|13|14|15|16|17|18|20|22|28|30|36|48|126)\b/g;
  const matches = sourceFiles(sourceRoot)
    .filter((file) => file !== tokenFile && /\.tsx?$/.test(file))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(literalCommonSpacing)]
      .map((match) => `${relative(sourceRoot, file)}: ${match[0]}`));

  assert.deepEqual(matches, []);
});

test('V2 components use shared radius tokens for common shapes', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const tokenFile = fileURLToPath(new URL('../src/theme/designSystem.ts', import.meta.url));
  const literalCommonRadius = /\b(?:borderRadius|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius)\s*:\s*(?:2|3|4|5|6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|30|100|999)\b/g;
  const matches = sourceFiles(sourceRoot)
    .filter((file) => file !== tokenFile && /\.tsx?$/.test(file))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(literalCommonRadius)]
      .map((match) => `${relative(sourceRoot, file)}: ${match[0]}`));

  assert.deepEqual(matches, []);
});

test('V2 functional icons use shared icon-size tokens', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const tokenFile = fileURLToPath(new URL('../src/theme/designSystem.ts', import.meta.url));
  const literalCommonIconSize = /\bsize\s*=\s*\{(?:11|12|13|14|15|16|17|18|19|20|21|22|24|28)\}/g;
  const matches = sourceFiles(sourceRoot)
    .filter((file) => file !== tokenFile && /\.tsx?$/.test(file))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(literalCommonIconSize)]
      .map((match) => `${relative(sourceRoot, file)}: ${match[0]}`));

  assert.deepEqual(matches, []);
});

test('V2 repeated shadow styles stay in the shared design system', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const tokenFile = fileURLToPath(new URL('../src/theme/designSystem.ts', import.meta.url));
  const repeatedShadows = [
    appShadows.surfaceElevated.boxShadow,
    appShadows.memoryCard.boxShadow,
    appShadows.mapMarker.boxShadow,
    appShadows.learningCard.boxShadow,
  ];
  const duplicateShadowLiterals = sourceFiles(sourceRoot)
    .filter((file) => file !== tokenFile && /\.tsx?$/.test(file))
    .flatMap((file) => {
      const contents = readFileSync(file, 'utf8');
      return repeatedShadows
        .filter((shadow) => contents.includes(shadow))
        .map((shadow) => `${relative(sourceRoot, file)}: ${shadow}`);
    });

  assert.deepEqual(duplicateShadowLiterals, []);
});

test('V2 components use shared text styles instead of NativeWind typography utilities', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const uncentralizedTextStyle = /\b(?:text-(?:xs|sm|base|lg|[2-9]xl)|leading-(?:none|tight|snug|normal|relaxed|loose|\d+)|font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black))\b/g;
  const matches = sourceFiles(sourceRoot).flatMap((file) => {
    const contents = readFileSync(file, 'utf8');
    return [...contents.matchAll(uncentralizedTextStyle)].map(
      (match) => `${relative(sourceRoot, file)}: ${match[0]}`,
    );
  });

  assert.deepEqual(matches, []);
});

test('shared icon defaults follow the active semantic theme', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const iconSource = readFileSync(join(sourceRoot, 'core/icons/index.tsx'), 'utf8');
  assert.match(iconSource, /useColorScheme\(\)/);
  assert.match(iconSource, /memopalThemes\[colorScheme \?\? 'light'\]/);
  assert.match(iconSource, /color \?\? theme\.ink/);
  assert.doesNotMatch(iconSource, /color\s*=\s*['"]#[0-9a-fA-F]{3,8}['"]/);
  assert.notEqual(memopalThemes.light.ink, memopalThemes.dark.ink);
});

test('welcome headline scales with viewport width using the Figma size limits', () => {
  assert.equal(getWelcomeTitleMetrics(320).fontSize, 34);
  const phoneMetrics = getWelcomeTitleMetrics(390);
  assert.equal(phoneMetrics.fontSize, 39);
  assert.ok(Math.abs(phoneMetrics.lineHeight - 42.12) < 0.001);
  assert.ok(Math.abs(phoneMetrics.letterSpacing + 1.365) < 0.001);
  assert.equal(getWelcomeTitleMetrics(500).fontSize, 43);
});

test('welcome page uses the reference gutter below 370 pixels', () => {
  assert.equal(getWelcomePageGutter(320), 17);
  assert.equal(getWelcomePageGutter(369), 17);
  assert.equal(getWelcomePageGutter(370), 22);
});

test('Welcome and guest lesson intro use Momo and vocabulary artwork', () => {
  const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));
  const welcomeScreen = readFileSync(join(sourceRoot, 'features/onboarding/screens/MemoWelcomeScreen.tsx'), 'utf8');
  const guestStarter = readFileSync(join(sourceRoot, 'features/onboarding/screens/MemoGuestStarterScreen.tsx'), 'utf8');
  for (const screen of [welcomeScreen, guestStarter]) {
    assert.match(screen, /components\/ui\/Momo/);
    assert.match(screen, /<Momo /);
    assert.match(screen, /<(MemoVocabularyArt|GuestWordArt) /);
  }
});

for (const [mode, theme] of Object.entries(memopalThemes)) {
  test(`${mode}: card titles and body copy meet normal-text contrast`, () => {
    for (const surface of ['canvas', 'paper', 'sunTint', 'violetTint', 'lavenderTint', 'berryTint', 'mintTint', 'skyTint', 'peachTint']) {
      for (const text of ['ink', 'inkSoft']) {
        const ratio = contrast(theme[text], theme[surface]);
        assert.ok(ratio >= 4.5, `${text} on ${surface}: ${ratio.toFixed(2)}:1`);
      }
    }
  });
  test(`${mode}: actions and status labels stay legible`, () => {
    for (const [text, surface] of [
      ['onSun', 'sun'], ['onSun', 'violet'], ['onSun', 'sunDeep'],
      ['onAccent', 'violetDeep'], ['onAccent', 'berryDeep'],
      ['onPrimary', 'violet'],
      ['ink', 'goldStatTint'],
      ['goldText', 'goldStatTint'],
      ['ink', 'welcomeGradientEnd'], ['inkSoft', 'welcomeGradientEnd'],
      ['violetDeep', 'violetTint'], ['violetDeep', 'mintTint'], ['violetDeep', 'roomArtTint'],
      ['berryDeep', 'berryTint'], ['berryDeep', 'peachTint'],
      ['successText', 'mintTint'], ['successText', 'successTint'], ['link', 'paper'],
    ]) {
      const ratio = contrast(theme[text], theme[surface]);
      assert.ok(ratio >= 4.5, `${text} on ${surface}: ${ratio.toFixed(2)}:1`);
    }
  });
  test(`${mode}: tutorial tips stay readable on the mint panel`, () => {
    for (const text of ['tutorialTipHeading', 'tutorialTipBody']) {
      assert.ok(contrast(theme[text], theme.mintTint) >= 4.5, `${text} on mintTint`);
    }
  });
}

for (const [mode, colors] of Object.entries(learningColors)) {
  const theme = { ...memopalThemes[mode], ...colors };
  test(`${mode}: learning text stays readable on cards, feedback and matching surfaces`, () => {
    for (const surface of ['canvas', 'paper', 'violetTint', 'mintTint', 'berryTint', 'pairOrangeTint', 'pairCyanTint']) {
      for (const text of ['ink', 'inkSoft']) {
        assert.ok(contrast(theme[text], theme[surface]) >= 4.5, `${text} on ${surface}`);
      }
    }
  });
  test(`${mode}: learning hero and action labels meet AA contrast`, () => {
    for (const [foreground, background] of [
      ...theme.hero.map(background => [theme.heroInk, background]),
      [theme.heroSurfaceInk, theme.heroSurface],
      [theme.onAccent, theme.violetDeep], [theme.onAccent, theme.berryDeep],
      [theme.onAccent, theme.successText], [theme.violetDeep, theme.violetTint],
      [theme.successText, theme.mintTint], [theme.berryDeep, theme.berryTint],
    ]) assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background}`);
  });
  test(`${mode}: course gradient copy and detail text meet AA contrast`, () => {
    for (const background of [...theme.courseHeroGradient, ...theme.coursePreviewGradient]) {
      for (const foreground of [theme.ink, theme.inkSoft]) {
        assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background}`);
      }
    }
  });
}
