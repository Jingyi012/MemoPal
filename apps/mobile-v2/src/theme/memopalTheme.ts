export type MemoPalTheme = Readonly<{
  ink: string;
  inkSoft: string;
  inkMuted: string;
  onSun: string;
  onAccent: string;
  onPrimary: string;
  link: string;
  successText: string;
  successSurface: string;
  successTint: string;
  successLine: string;
  goldText: string;
  tutorialTipHeading: string;
  tutorialTipBody: string;
  lavenderDeep: string;
  heroHalo: string;
  pageHeaderGradientStart: string;
  pageHeaderGradientEnd: string;
  welcomeGradientEnd: string;
  welcomeBubbleLine: string;
  welcomeAction: string;
  welcomeActionDepth: string;
  goldStatTint: string;
  disabled: string;
  controlPressed: string;
  paper: string;
  canvas: string;
  line: string;
  sand: string;
  berryTint: string;
  berryLine: string;
  violetTint: string;
  lavenderTint: string;
  violetLine: string;
  sunTint: string;
  sunLine: string;
  mintTint: string;
  mintLine: string;
  roomArtTint: string;
  skyTint: string;
  skyLine: string;
  peachTint: string;
  peachLine: string;
  sun: string;
  sunDeep: string;
  berry: string;
  berryDeep: string;
  violet: string;
  violetDeep: string;
  grass: string;
  sky: string;
  skyDeep: string;
  night: string;
  nightDeep: string;
}>;

const lightTheme: MemoPalTheme = {
  ink: '#263C45',
  inkSoft: '#5E6E74',
  inkMuted: '#8B9B9F',
  onSun: '#263C45',
  onAccent: '#FFFFFF',
  onPrimary: '#263C45',
  link: '#0F756D',
  successText: '#267A55',
  successSurface: '#F1FBF6',
  successTint: '#DDF6E9',
  successLine: '#BCE8D4',
  goldText: '#886313',
  tutorialTipHeading: '#247B67',
  tutorialTipBody: '#3B6F60',
  lavenderDeep: '#7968BC',
  heroHalo: '#E2F5F1',
  pageHeaderGradientStart: '#E4F6F2',
  pageHeaderGradientEnd: '#F8F4E7',
  welcomeGradientEnd: '#F0F8F5',
  welcomeBubbleLine: '#B9E9E2',
  welcomeAction: '#55C9BC',
  welcomeActionDepth: '#2BA99D',
  goldStatTint: '#FFF2CC',
  disabled: '#B8CECA',
  controlPressed: '#E6F5F2',
  paper: '#FFFFFF',
  canvas: '#F7F7F3',
  line: '#DBE6E3',
  sand: '#F8F7F2',
  berryTint: '#FFF0F4',
  berryLine: '#FFD9E2',
  violetTint: '#E6F5F2',
  lavenderTint: '#F0EDFC',
  violetLine: '#DBE6E3',
  sunTint: '#FFF7DD',
  sunLine: '#FFE6A3',
  mintTint: '#E6F5F2',
  mintLine: '#DBE6E3',
  roomArtTint: '#F3E6D3',
  skyTint: '#E7F3FA',
  skyLine: '#DBE6E3',
  peachTint: '#FFF1E6',
  peachLine: '#F4D8B8',
  sun: '#F4C95D',
  sunDeep: '#F2A900',
  berry: '#F4A08B',
  berryDeep: '#C73565',
  violet: '#20B8A7',
  violetDeep: '#0F756D',
  grass: '#3FB87F',
  sky: '#E7F3FA',
  skyDeep: '#567798',
  night: '#2B2641',
  nightDeep: '#1E1A30',
};

const darkTheme: MemoPalTheme = {
  ink: '#F8F7F2',
  inkSoft: '#C7D4D6',
  inkMuted: '#9AAEB0',
  onSun: '#263C45',
  onAccent: '#263C45',
  onPrimary: '#263C45',
  link: '#55D3C4',
  successText: '#75D8A6',
  successSurface: '#253F3F',
  successTint: '#253F3F',
  successLine: '#3C625F',
  goldText: '#FFE08B',
  tutorialTipHeading: '#75D8A6',
  tutorialTipBody: '#B0D6C6',
  lavenderDeep: '#B8A9FF',
  heroHalo: '#253F3F',
  pageHeaderGradientStart: '#253F3F',
  pageHeaderGradientEnd: '#37484A',
  welcomeGradientEnd: '#263C45',
  welcomeBubbleLine: '#3C625F',
  welcomeAction: '#15998F',
  welcomeActionDepth: '#0F756D',
  goldStatTint: '#5C4B1A',
  disabled: '#465E63',
  controlPressed: '#30484D',
  paper: '#263C45',
  canvas: '#1D3036',
  line: '#40565C',
  sand: '#37484A',
  berryTint: '#4A2936',
  berryLine: '#704052',
  violetTint: '#30484D',
  lavenderTint: '#3C3558',
  violetLine: '#40565C',
  sunTint: '#5C4B1A',
  sunLine: '#806923',
  mintTint: '#253F3F',
  mintLine: '#3C625F',
  roomArtTint: '#5C4B1A',
  skyTint: '#253D45',
  skyLine: '#3E6570',
  peachTint: '#463226',
  peachLine: '#6D4C35',
  sun: '#F4C95D',
  sunDeep: '#FFD86A',
  berry: '#F4A08B',
  berryDeep: '#FF9D8A',
  violet: '#55D3C4',
  violetDeep: '#55D3C4',
  grass: '#5FD09A',
  sky: '#6DD2F2',
  skyDeep: '#6DD2F2',
  night: '#263C45',
  nightDeep: '#15272C',
};

export const memopalThemes = {
  light: lightTheme,
  dark: darkTheme,
} as const;

/** Static StyleSheet consumers currently use the light palette. */
export const memopalTheme = memopalThemes.light;

/**
 * UI color roles. Screens should prefer these roles over literal colors so the
 * product can be recolored without editing feature files.
 */
export const createMemopalColorRoles = (theme: MemoPalTheme) => ({
  page: theme.canvas,
  surface: theme.paper,
  surfaceSubtle: theme.peachTint,
  border: theme.line,
  text: theme.ink,
  textSecondary: theme.inkSoft,
  textMuted: theme.inkMuted,
  action: theme.violetDeep,
  actionOn: theme.onAccent,
  actionSurface: theme.violetTint,
  actionOnSurface: theme.violetDeep,
  actionOutline: theme.violetLine,
  actionPressed: theme.violetDeep,
  actionDisabled: theme.disabled,
  actionOnDisabled: theme.inkSoft,
  destructive: theme.berryDeep,
  destructiveOn: theme.onAccent,
  reward: theme.sun,
  palace: theme.violetDeep,
  palaceTint: theme.violetTint,
  numberPeg: theme.berryDeep,
  numberPegTint: theme.berryTint,
  success: theme.grass,
  successTint: theme.successTint,
  information: theme.sky,
  informationTint: theme.skyTint,
});

export const memopalColorRoles = createMemopalColorRoles(memopalTheme);

