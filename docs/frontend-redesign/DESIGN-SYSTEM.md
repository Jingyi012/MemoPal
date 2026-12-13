# MemoPal 2.0 design system

The source values come from `src/index.css` in the Figma export. Shared runtime colors live in `apps/mobile-v2/src/theme/memopalTheme.ts`; layout and typography tokens live in `apps/mobile-v2/src/theme/designSystem.ts`. Existing feature components therefore use the same teal, canvas, surface, ink, and border values. Supporting text and interactive deep teal are darkened slightly from the reference values to pass the project's AA contrast checks. Dark mode keeps a corresponding dark palette.

Success surfaces use shared `successSurface`, `successTint`, `successLine`, and `successText` tokens. Gold review badges use `goldText` against `goldStatTint` so their labels remain readable in both themes. OCR review keeps the Figma-matched light values while all success feedback follows the dark palette when enabled.

Palace and Number Peg recall headers, questions, hints, and results use the active semantic palette while retaining the reference Light-mode type metrics and surface colors.

Palace room cards and marker boards share the app palette. `roomArtTint` preserves the Figma warm placeholder color in Light mode and uses a warm dark surface when Dark mode is selected.

Course results use theme-aware hero halo, gold statistic, sky statistic, mint room confirmation, and peach reinforcement surfaces. The compact result stat measurements stay shared in `MemoStat`.

Welcome retains its Figma cream gradient, mint halo and bubbles in light mode, with matching dark surfaces and status-bar icons when the app switches to dark mode.

| Role | Figma value |
| --- | --- |
| Cream and page canvases | `#F8F7F2`, `#F7F7F3`, Learn `#F6F7F3` |
| Primary teal | `#20B8A7` |
| Deep teal | `#15998F` |
| Ink and muted copy | `#263C45`, `#5E6E74` accessible copy (source `#718187`) |
| Accessible action teal | `#0F756D` for white action labels |
| Accent tones | Gold `#F4C95D`, peach `#F4A08B`, mint `#E6F5F2`, sky `#E7F3FA` |
| Home header | `#DFF5F0` to `#F5F7E9`, 170px minimum height |
| Product header | `#E4F6F2` to `#F8F4E7`, 126px minimum height, lower 28px corners |
| Continue card | `#20B8A7` to `#159A92`, 139px height, 24px radius, 19px padding |
| Primary button | Figma teal face, 56px minimum, 18px radius, 6px deep-teal raised edge and soft teal shadow; accessible dark-ink label in Nunito 900 |
| Product menu row | 78px minimum, 20px radius, 52px tone tile, 14px Nunito 900 title, 10px Nunito 400 subtitle, soft gray shadow |
| Tutorial step row | 72px minimum, 18px radius, 38px teal number tile, 13px Nunito 900 title and 9px Nunito 400 subtitle |
| Compact result stat | 75px minimum, 18px radius, 18px Nunito 900 value and 9px uppercase Nunito 800 label |
| Navigation | 82px dock, 22px icons, 800-weight label, teal selection and gray inactive icons |

Nunito is the single V2 typeface, matching the Figma source's `Nunito, ui-rounded, system-ui, sans-serif` stack. Expo loads Nunito assets for weights 400, 500, 600, 700, 800 and 900; `AppText` and `AppTextInput` use the shared family and weight tokens, with the system fallback covering glyphs Nunito does not contain. Shared extra-bold aliases now resolve to the actual Nunito 800 and 900 assets instead of silently falling back to 700. A theme regression test checks the global family and those mappings.

`fontFamilies` in `apps/mobile-v2/src/theme/designSystem.ts` is the sole source for typeface aliases. Semantic text roles reference those aliases, so changing a loaded family mapping updates the roles together. Weight values are centralized beside the family map. Do not set a font family directly in screen styles.

The V2 ESLint config rejects literal screen-level `fontFamily`, `fontWeight`, and `fontSize` values. A typography regression test also rejects NativeWind font-size, line-height, and weight utilities in app source. Use `fontFamilies`, `appFontWeightValues`, and `appTextStyles`/`appArtworkSizes` respectively so the whole app stays editable from the shared design system.

Shared `core/icons` aliases render Lucide glyphs through one theme-aware wrapper and use `appIconSizes.display` by default. Feature imports are routed through `core/icons/lucide` or `core/icons/ionicons`; the Ionicons facade remains for existing Education and Profile visuals pending screen-by-screen Figma comparison. The source uses inline SVG paths with rounded strokes, so do not treat package centralization alone as proof of icon fidelity.

The shared spacing catalog includes a 6 px `heroActionOffset`, measured between the Figma Review hero and its primary action. `MemoButton` accepts an optional outer style so feature screens can apply measured placement without changing its shared face, label, or hit target.

The Weak Words insight uses shared `insightTitle` (12/18 px, Nunito 700) and `insightCaption` (9/13 px, Nunito 400) roles to match the Figma banner. Its 63 px minimum height and 30 px icon are measured in the feature against the source frame.

Vocabulary word names use the shared `vocabularyWord` role (Nunito 900, 14/21 px), measured from the Figma word-list row. Live meaning and source captions retain the shared 11/15 px caption so translated details remain legible.

Vocabulary filter chips use shared 34 px height, 12 px corner radius, 13 px padding, and the 10/14 px Nunito 800 tab label. Their 5 px vertical hit slop keeps the press target at the shared 44 px touch target while matching Figma's visible chip size.

Headings use 900 with roughly 1.08 line height and tighter tracking. Main titles use 28px, section headings 20px, and the welcome headline follows the source CSS clamp from 34px to 43px at 10vw. Body, button, and label weights use the source's 400–900 scale through shared semantic roles. The 22px mobile gutter is defined by `appLayout.pageGutter` in `designSystem.ts`; gaps are 9–14px, and surface radii range from 17px to 30px. CSS has a separate narrow-screen rule below 370px and a 390px phone frame on wider web viewports.

The source uses a 320ms horizontal fade-in, 3.5s mascot float, 400ms progress fill, 280ms feedback slide-up, and pulsing hotspot and success effects. `prefers-reduced-motion` disables repeated animation. In V2, Welcome animates the Figma-matched `MemoFishMascot` SVG using Reanimated with reduced-motion support. Root pages use native safe-area padding and scroll; small interactive controls target at least 44 points when layout permits. The product page header uses the measured 126px gradient variant, round back action and 22px gutter.

Current shared pieces include `CommonHeader`, `MemoFishMascot`, `Momo`, `MemoPage`, `MemoMenuRow`, `MemoButton`, `MemoStat`, and `MemoStatus`. The Memory Techniques list and Palace tutorial geometry have been captured against the Figma reference. The tutorial continues to use the published Palace scene image and the accessible dark action label; these differ from the prototype's sample room art and white button label. Player, reward, and other room-specific visual elements still need visual regression against their references.
