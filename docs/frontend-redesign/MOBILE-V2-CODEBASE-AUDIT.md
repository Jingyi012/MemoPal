# Mobile V2 codebase audit

**Status: initial inventory complete; code quality review remains in progress.** This records observed structure and actionable findings without treating filename matches or existing test coverage as proof that code is safe to delete.

## Current snapshot — 2026-11-30

- The last full `npm run check` passed: V1 typecheck/lint and 200 tests, Mobile V2 typecheck/lint and 345 tests, Admin production build/lint and 70 tests, plus all five deployment comparison tests. The latest `npm run check:mobile-v2` passes TypeScript, lint, and 345 tests. Existing advisories are six V1 lint warnings, the Admin 1.1 MB minified entry chunk, and test-runner/jsdom/Ant Design notices.

- `src` currently contains 746 TypeScript/TSX files across 22 feature folders. The typed shared localization catalogs live under `src/core/i18n/catalogs`; Education UI copy is split across authoring, classroom, courses, study, and practice modules behind `education.ts`. Shared cross-feature components remain in `src/components`; route adapters remain in `src/app`.
- Three active screen modules currently exceed 500 lines: `PalaceMemoryComposerScreen` (527), `NumberPegSessionScreen` (519), and `NumberPegComposerScreen` (507). `CompanionHubScreen` is now below the threshold; `NotificationScreen` is 427 lines after its row presentation moved to a feature-local component, and `PremiumScreen` is 393 lines after its member-state view moved to a feature-local component.
- A source scan for `zh ?` currently finds 119 locale branches across 35 TypeScript/TSX files. This includes conditional locale-dependent content that still needs classification; the count is a cleanup tracker, not a deletion target.
- A current radius scan finds three direct numeric `borderRadius` values across three files: a zero reset, the 32 px ActionSheet corner, and the 29 px large avatar corner. Migrated the repeated 26 px Education card corner to `appRadii.r26` and circular/elliptical decoration to `appRadii.pill`; the shared-radius regression now guards 26 px alongside the established scale.
- The light-only `memoPalV2` compatibility module and its direct imports have been removed. `designSystem.ts` is the shared typography/layout token source and `memopalTheme.ts` owns Light/Dark semantic colors. `AppText` is the only source import of React Native's native `Text`; lint rejects direct `Text`/`TextInput` use and screen-local literal font family, weight, or size declarations.
- The clean browser reload on 2026-11-30 rendered the authenticated Learn dashboard with populated content. Older Chrome HMR diagnostics did not reproduce after the clean reload and remain unconfirmed. That run was a runtime smoke check, not a matched Figma comparison.
- Memory Composer and photo-scan validation messages now share `features/memory-composer/components/ComposerMessageCard`; the duplicate local component and duplicate styles were removed without changing copy or interaction ownership.
- Historical entries below retain their dated observations. In particular, earlier notes saying the compatibility palette still had 23/40/other importers describe earlier snapshots and are superseded by the current state above.

### Typography source audit — 2026-11-30

- Re-scanned all Mobile V2 TS/TSX source. The only React Native `Text` import is the `NativeText` wrapped by `AppText`; no feature-level numeric font-size declaration or literal font-family value was found. Nunito family names and weights are editable in `theme/designSystem.ts`, while measured text roles live in `appTextStyles`.
- This source audit confirms the shared font implementation and lint/source-regression boundary. It does not establish screen-by-screen Figma metric parity; that requires rendered matched-frame checks and remains open.

### Screen-seam review — 2026-11-30

- Reviewed `CustomPalaceEditorScreen` as the largest current candidate. Editor state/draft restore, locus editing, persistence/upload, and keyboard focus already have focused feature hooks. The screen owns page-level step navigation and save routing; the photo picker is unique because web stores base64 and revokes temporary blob URLs while native uses a cropped file URI. No extraction would reduce the interface or remove repeated callers, so retain the current seams.
- The current V2 typography regression rejects NativeWind font-size, line-height, and weight utilities in addition to literal font declarations. The shared `buttonLabel` and `relaxedBody` token metrics are asserted directly. `npm run check:mobile-v2` passed typecheck, lint, and 305 tests on this snapshot.
- A fresh source scan found no numeric `fontSize`, literal `fontWeight`, or literal font-family declaration outside the centralized design-system module. `test/theme.test.mjs` now guards numeric font sizes and literal weights as well as font families and NativeWind typography utilities, keeping typography edits in the shared tokens.

### Follow-up source inventory — 2026-11-30

- A fresh source-only count confirms 749 `.ts`/`.tsx` files and 22 feature folders. No non-route TSX basename duplicates were found. Repeated route basenames are expected from Expo Router's nested paths.
- Shared components have distinct call sites; the sheet components are not interchangeable duplicates: `CustomBottomSheetModal` supplies the imperative gesture-aware base, `AppBottomSheet` adapts it to controlled visibility, `ActionMenuSheet` renders a list of actions, and `ActionSheet` is an async confirmation/action flow. Keep these seams unless a caller is migrated with equivalent dismissal, keyboard, safe-area, and Android-back behavior.
- The current line-count pass finds nine screens above 500 lines: `CustomPalaceEditorScreen` (609), `PalaceMemoryComposerScreen` (585), `LibraryScreen` (568), `NumberPegComposerScreen` (542), `NumberPegSessionScreen` (536), `NotificationScreen` (533), `MemoryComposerScreen` (530), `PremiumScreen` (514), and `CompanionHubScreen` (509). Existing hooks/components own OCR capture, Palace save/session lifecycle, Library action mutations, Number Peg result/session state, and composer keyboard focus. `NotificationScreen` keeps selection and undo orchestration local while API mutations remain in its hook; its row renderer has no second caller, so no extraction was justified by line count alone.
- Font families and text metrics are centralized in `theme/designSystem.ts`; `theme/typography.ts` re-exports the shared family map and loads the Nunito assets consumed by the root layout. `AppText` supplies the base family; the existing ESLint rules and `test/theme.test.mjs` reject literal family/weight/size declarations outside approved token and wrapper modules. Switching typeface still requires changing the asset imports and loaded-weight map in `theme/typography.ts` along with the family token, so the family choice is centrally editable while font asset registration remains an explicit companion change.
- The shared component import scan found no unreferenced source files under `src/components`. This is a static reference check; dynamic platform resolution and test-only imports still need review before any future deletion.
- The Expo Router screen adapters contain no files over 25 lines in the current scan; nested routes remain thin and leave feature behavior in their feature screen modules.

### Subscription configuration ownership follow-up — 2026-11-30

- `PremiumScreen` and `AiCreditPurchaseScreen` both had access to `usePremiumSubscriptionConfig`, but `PremiumScreen` bypassed the query hook with its own request and local loading/error state. It now consumes the shared hook, leaving one owner for the mobile Premium settings request.
- Removed fallback normalization that fabricated subscription prices, features, monthly credits, recurring-billing copy, and legal sections when server configuration was missing or incomplete. Active server plans now require a key, name, price, and billing label; absent plans produce an unavailable state. The subscribed-member page shows no monthly allowance or benefit claims when those fields are not configured.
- Added focused normalization tests for missing configuration and filtering inactive/incomplete server entries. `npm run check:mobile-v2` passes typecheck, lint without new warnings, and all 322 tests. Store purchase and receipt verification remain unimplemented.
- A fresh architecture scan found one Axios instance created in `src/core/api/apiClient.ts` and one shared TanStack `QueryClient` in `src/utils/queryClient.ts`. V2 has no Zustand/Redux store or SQLite/Realm-style local database dependency. AsyncStorage remains scoped to session/user state, preferences and drafts, recoverable learning sessions, and TanStack query persistence; no competing API or database layer was found. Expo lint rejects literal `fontSize`, `fontWeight`, and `fontFamily` values in app source outside the approved typography wrappers/token module; `test/theme.test.mjs` verifies the Nunito family and Figma text metrics.
- Rechecked the 535-line notifications screen. Its selection and undo state stays screen-owned while API mutations stay in `useNotificationMutations`; the inline list-row renderer has only this screen as a caller, so it was not split solely to lower the line count. The review did find screen-owned labels and remove/undo failure toasts hardcoded in English; those now use the existing bilingual notifications catalog and have translation/interpolation coverage.
- Shared-component theme follow-up: `CommonHeader` now has no redundant fixed Light defaults for values already supplied from the active theme. The level-up modal's dialog, body copy, and reward badge now use active Light/Dark semantic roles; its dark celebration hero retains fixed decorative colors by design.
- Shared-component usage follow-up: a fresh call-site scan found `LevelXpProgressBar` had no component callers; the Learn screen used only its XP progress calculation. Moved the pure calculation into `features/gamification/shared/utils/levelProgress.ts`, added boundary coverage, and removed the unused shared UI module.
- Shared-sheet theme follow-up: removed redundant static Light defaults and unused state styles from `CustomBottomSheetModal` and `PreferenceSelectionSheet`; rendered sheet colors continue to come from the selected semantic theme.
- Image primitive follow-up: removed `AppImage.fallbackSource`, which had no implementation or callers, and its fixed gray backing. Its default blurhash is unchanged; callers that pass `placeholder={null}` now expose the parent surface behind transparent artwork.
- Course-authoring copy follow-up: moved the screen's bilingual unit-delete and unsaved-exit confirmations into the Education catalog, keeping the action flow unchanged.
- Profile settings follow-up: moved the settings menu, guest-progress confirmation, and privacy disclosures/states into the typed Profile translation namespace. A regression checks the added keys in both supported locales; server-authored policy content remains server-owned.
- Reminder settings follow-up: localized all user-facing strings in the screen through the Profile catalog; source scan found no remaining inline `zh ?` branches. Notification and time-picker behavior is unchanged.
- Shared Education UI follow-up: consolidated the reusable Learning UI hook's bilingual labels and interpolation helpers in the existing typed Education catalog. The adapter retains its prior field names and behavior; V2 typecheck/lint/tests pass.
- Personal Courses follow-up: moved all screen-local bilingual UI strings to the typed Education catalog; source scan found no remaining inline locale branches in the screen.
- Personal Course detail follow-up: moved the screen's state copy and navigation/action labels into the same catalog; source scan found no remaining inline locale branches.
- Course authoring follow-up: moved user-facing copy for validation, draft/recovery, AI generation and pricing, suggestion review, and save/navigation states into the Education catalog. Language selection and the dedicated save-error utility remain in their existing owners; screen display copy no longer uses inline locale branches.
- Course authoring Basics follow-up: consolidated its prompts, accessibility label, advanced options, and entry-mode descriptions in the Education catalog; source scan found no remaining inline locale branches.

### Companion habitat seam review — 2026-11-30

- Reviewed `CompanionHubScreen` (509 lines) as a large-screen candidate. It owns the single habitat interaction loop: queued companion reactions, idle scheduling, greeting/progress feedback, photo mode, and play/growth drawer state. Animation, companion data, backdrop, swimmer, help, and progress ring already have feature-local owners. The remaining screen state has no independent reusable caller or safe presentation-only boundary, so keep it together pending a concrete behavior seam rather than extracting for line count.
- The current DevTools-attached Chrome session is not reliable runtime evidence: its page remained on the authenticated course route while the address field changed, and its console contains stale Metro resolution errors. The clean production web export remains the current source-resolution evidence. A fresh matched guest-route runtime and Figma comparison are still required.

## Structure

`src/app` contains Expo Router route files; `src/features/<feature>` holds screens and feature-specific code; `src/components` holds cross-feature UI; and `src/core` contains cross-feature infrastructure. The current inventory contains 749 TypeScript source files across 22 feature folders and 82 feature screen files. This organization is coherent overall. Duplicate basenames such as `index`, `[memorySetId]`, and `[sessionId]` are explained by route paths or feature entry points, so they are not evidence of duplicated implementations by themselves.

## Findings and actions

### Discovery control accessibility follow-up — 2026-11-30

- Both guest and signed-in starter discovery now pass the first-card state to the native pressable `disabled` prop as well as retaining the visible Previous arrow. The control no longer accepts a tap or emits press feedback at the first word. This aligns interaction state with the visual and screen-reader state without duplicating control components.
- `npm run check:mobile-v2` passes TypeScript, lint, and all 330 tests. TalkBack verification remains open.

### Education localization ownership — 2026-11-30

- Moved the 90 KB English/Simplified Chinese Education UI dictionary out of the feature hook into five domain catalogs under `src/core/i18n/catalogs/`, with a small `education.ts` aggregator registered as the shared `education` namespace. `useEducationCopy()` remains a thin adapter for existing consumers. Catalog keys now participate in the same locale parity check as the rest of V2.
- Updated the Education catalog source checks and added registry/interpolation assertions. This removes the separate feature-owned translation store without changing screen-facing copy or consumer APIs. The longest domain file is the 507-line courses catalog; further splits should follow actual ownership boundaries rather than an arbitrary line threshold.

### Guided learning summary copy — 2026-11-30

- Moved the guided lesson result labels and interpolated result messages into the shared Education study catalog, including quiz score, saved room, and memory action copy. Existing result navigation and session behavior are unchanged.
- Added English/Chinese interpolation assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 332 tests. `EducationGuidedLearningSummary` no longer contains inline locale branches.

### Learning library card copy — 2026-11-30

- Moved personal and saved course card source, progress, count, action, and accessibility labels into the shared Education courses catalog. Reused the existing personal course actions and kept language-code display localization intact.
- Added English/Chinese interpolation assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 333 tests. The locale-branch scan decreased from 289 to 269; the remaining branch in `LearningLibraryCard` selects the display language name.

### Memory library item card copy — 2026-11-30

- Moved memory card technique, visibility, status, review date, item count, and action labels into the existing Library catalog. The card now uses the shared namespace hook instead of borrowing Education's locale boolean; English and Chinese review date formatting remains locale-specific.
- Added bilingual catalog assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 334 tests. The source scan decreased from 269 to 253 branches across 45 files.

### Learning Path screen copy and status readability — 2026-11-30

- Moved route title, loading/error/empty copy, lesson numbers, and lesson progress statuses into the Education courses catalog. Replaced nested completion-status ternaries with explicit completed, started, and unstarted cases; path navigation and server-derived status rules are unchanged.
- Added bilingual interpolation assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 335 tests. The locale scan decreased from 253 to 240 branches across 44 files.

### Shared lesson discovery copy ownership — 2026-11-30

- Moved progress, action, summary, hint, and accessibility labels for guest and signed-in discovery cards into the shared Education study catalog. Existing lesson sequencing, reading-position updates, and session callbacks remain unchanged.
- Added bilingual progress/action assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 336 tests. `MemoLessonDiscovery` no longer contains inline locale branches; the global scan decreased from 240 to 227 branches across 43 files.

### Interactive study illustration copy — 2026-11-30

- Moved fraction and shape explorer instructional text, progress feedback, reset labels, and accessibility descriptions into the shared Education study catalog. Existing local selection state and geometry remain in the same feature components.
- Added bilingual interpolation assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 337 tests. `LearningStudyIllustration` no longer contains inline locale branches; the global scan decreased from 227 to 214 branches across 42 files.

### Draft word sheet copy ownership — 2026-11-30

- Moved the authoring sheet's content-type labels, edit/accessibility text, unit actions, and save/delete actions into the Education authoring catalog. Language-specific entry types and callback behavior remain unchanged; fallback unit names use a label-specific translation rather than a placeholder string.
- Added bilingual assertions across content types and interpolated labels. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 338 tests. The locale scan decreased from 214 to 200 branches across 41 files.

### AI Credit Purchase style ownership — 2026-11-30

- Moved the screen's 263-line themed style map into `features/ai-credits/styles/aiCreditPurchaseStyles.ts`, following feature-local style modules already used by Education and Number Peg. Purchase selection, price derivation, refresh state, and screen composition remain together.
- `AiCreditPurchaseScreen` decreased from 518 to 258 lines. The active screen scan now finds ten modules above 500 lines; this extraction follows a clear ownership boundary rather than using line count alone as the reason.

### Library action transition state — 2026-11-30

- Replaced three independent pending references for the Memory Library action sheet with a discriminated pending-action union (`delete`, `visibility`, or `move`). Dismissing the sheet now advances at most one recorded operation to its next dialog, matching the single-action UI.
- Existing mutation hooks and confirmation surfaces are unchanged. `npm run check:mobile-v2` passes TypeScript, lint, and all 338 tests.

### Repeated 13/17/27 px radius tokens — 2026-11-30

- Added exact `appRadii.r13`, `r17`, and `r27` tokens and migrated the nine uses across Education, Palace, Memory Hub, Practice, Onboarding, and Companion Studio. Extended the theme source regression so these direct radius literals cannot return.
- The source scan now finds 55 direct numeric `borderRadius` values across 34 files; the earlier scan found 64 values. `npm run check:mobile-v2` passes TypeScript, lint, and all 338 tests.

### Repeated 2/3/5/6/7 px radius tokens — 2026-11-30

- Added exact `appRadii.r2`, `r3`, `r5`, `r6`, and `r7` value tokens and migrated 30 direct radii, including the statistics chart corner radii. Extended the theme regression to reject these values.
- The direct `borderRadius` scan now finds 29 remaining numeric values across 22 files, down from 55 across 34 files. `npm run check:mobile-v2` passes typecheck, lint, and all 338 tests.

### Learning study-session copy and readability — 2026-11-30

- `LearningStudySession` had 27 English/Chinese ternary branches inside compressed JSX. Moved those labels into the dedicated `educationStudy.ts` catalog and replaced nested label selection with named summary and action helpers. The reading position, completion callbacks, optional memory action, and practice metadata are unchanged.
- Added locale/interpolation coverage. The V2 source scan moved from 335 inline `zh ?` branches in 48 files to 308 in 47 files; `LearningStudySession` now has none. `npm run check:mobile-v2` passes TypeScript, lint, and 332 tests.

| Area | Current evidence | Decision |
| --- | --- | --- |
| Large screens (current line-count snapshot) | Four feature screens exceed 500 lines; see the current leaders above. `AiCreditPurchaseScreen` now holds screen state and composition while `aiCreditPurchaseStyles.ts` owns its themed style map. | Continue decomposition only where state ownership or presentation has a cohesive seam. The custom Palace save screen delegates media upload, create/update mutations, and draft cleanup to `useCustomPalaceSave`; Palace composer item entry/removal uses `PalaceComposerItemEditor`; Palace hydration, draft recovery/autosave, and keyboard focus have feature-hook owners; OCR capture and editable scan state use hooks; Library action mutations use `useMemorySetLibraryActions`; Number Peg result/session state and composer keyboard focus have feature-local owners. Selection and undo remain in `NotificationScreen` while API mutations use `useNotificationMutations`; its inline list-row renderer has one caller. Unreferenced legacy scene styles and the obsolete profile screen have been removed after route/import checks. Number Peg fresh-session reset is implemented; direct hook-level route-change, Palace answer-race coverage, and native keyboard/resume QA remain open. |
| Library actions | Library and Folder Detail separately implemented duplicate, archive, delete, and visibility mutations with the same success/error copy and reminder resync. | Added `features/library/hooks/useMemorySetLibraryActions` to centralize mutation feedback and shared side effects. Each screen continues to own its confirmation and sheet state. Folder-specific move and collection operations remain local to their screens. |
| Progress destinations | `/progress` rendered the older `AchievementsScreen`, while the Progress tab rendered `MemoProgressScreen`. `/progress` is linked from Profile and the redesigned badge gallery. | Consolidated `/progress` onto `MemoProgressScreen`, matching the tab and Figma's Progress destination. Removed the now-unreferenced legacy screen and its exclusive week-card, progress-share, level-header and milestone-progress code. Calendar and detailed statistics retain activity reporting; achievement badges remain on the dedicated badge gallery; result sharing stays in the result flows. |
| Design tokens | `designSystem.ts` defines shared typography, spacing, radii, layout and shadows. `memopalTheme.ts` defines light/dark semantic color roles. The light-only `memoPalV2.ts` compatibility module has been removed after all direct imports were migrated. `memoPalV2TextMetrics` remains as the Figma-measured role collection inside `designSystem.ts`; it is not the removed compatibility palette. V2 lint rules reject screen-local literal font sizes, font weights, and font families. | Keep active-theme color roles and central type metrics as the single shared system. Continue checking newly added typography against Figma and preserve centralized tokens. |
| Tab bar theme | Native and web tab bars were using the light-only `memoPalV2` palette even when NativeWind selected dark mode. | Both layouts now read the active semantic theme for the surface, border, active and inactive colors. Local browser checks verified both themes; native-device verification remains pending. |
| Learn dashboard theme | `MemoLearnScreen` used static light-only colors for the page, cards, text and status bar, so the dashboard remained light when the appearance setting selected Dark. | The Learn dashboard now derives its surfaces, text, actions, gradients and status-bar style from the active semantic theme. Local web screenshots verified the light and dark states; native-device verification remains pending. |
| Vocabulary theme | `MemoVocabularyScreen` used light-only surface, text and action colors while its shared `MemoPage` shell followed the selected theme. | Search, filters, word rows, labels and action icons now use semantic theme roles. Local web screenshots verified both themes with populated vocabulary; native-device verification remains pending. |
| Course catalog theme | `MemoCourseCatalogScreen` used static light-only search, chip, featured-course and course-card colors. | Search, category chips, featured-course surfaces, progress and subject tones now derive from semantic theme roles. TypeScript, lint and V2 tests pass; live visual verification in both themes remains pending. |
| Word list theme | `MemoWordListsScreen` used a light-only empty-state surface and fixed yellow row tone. | Empty-state text and surface plus list-row tone now use semantic theme roles. TypeScript, lint and V2 tests pass; live visual verification remains pending. |
| Word Import theme | `MemoWordImportScreen` used static light-only colors across its input, edit, organize and saved steps. | Form fields, step cards, language choices, row actions and saved summary now use semantic theme roles. TypeScript, lint and V2 tests pass; live visual verification across the multi-step flow remains pending. |
| Palace Room Creator theme | The active template-based room flow used fixed light colors for guidance surfaces, text and its room-name field. | The creator now uses the active theme for notes, text, and field surfaces while preserving room selection and save behavior. TypeScript, lint and V2 tests pass; live visual verification remains pending. |
| Profile preferences theme | Learning Preferences and Reminder Settings still used fixed light surfaces and labels despite the app-level theme. | Both settings pages now use semantic Light/Dark roles for their page content and form controls. Preference persistence and reminder scheduling behavior were left intact. TypeScript, lint and V2 tests pass; live visual verification remains pending. |
| Main Settings theme | Settings, About and Privacy still used the compatibility Light palette for text, cards and menu accents. | These views now use active semantic theme roles while preserving route actions, sheets and privacy request states. TypeScript, lint and V2 tests pass; live visual verification remains pending. |
| Recall page canvas theme | Palace and Number Peg recall pages used fixed Light canvas values despite theme-aware child styles. | Both page backgrounds now use the active semantic canvas. TypeScript, lint and V2 tests pass; dark-mode runtime capture remains pending. |
| Recall flow theme | Recall headers, results, Number Peg questions/hints, and Palace questions used light-only compatibility values. | The shared header, result, question, and hint surfaces/text now use active semantic roles; status-bar contrast follows the selected appearance. Figma typography and Light surfaces are preserved through matching theme values. TypeScript, lint and V2 tests pass; runtime visual verification remains pending because the local account has no saved Number Peg memory. |
| Shared Palace room theme | `MemoRoomBoard` and `MemoRoomCard` used fixed Light palette values across room gallery, detail, creation, and Education word selection. | Board markers, card surfaces, labels, selection, icons, and room placeholder tint now use semantic theme roles. The Light placeholder matches the Figma room-card color, and selection follows the source's teal outline. Runtime screen verification remains pending. |
| Achievements theme | The badge gallery used fixed Light card, text, progress and accent colors. | Cards, labels, detail copy, progress track and reward-history accent now use semantic theme roles; server-owned milestone behavior is unchanged. TypeScript, lint and V2 tests pass; live Light/Dark and native captures remain pending. |
| Public course theme | The public course's saved bookmark, overflow icon and starter-practice modal used fixed Light colors. | These surfaces now use semantic theme colors without changing course save, action menu or practice behavior. TypeScript, lint and V2 tests pass; live Dark-mode capture remains pending. |
| Guest Starter theme | The shared onboarding/game/room frame and the learner, subject and level chooser used fixed Light colors. | Shared frame, progress, feedback and chooser surfaces/text now use semantic theme roles. Subject tint mapping moved into the screen presentation layer. Navigation and scoring are unchanged. TypeScript, lint and V2 tests pass; unauthenticated runtime visual checks remain open. |
| Palace detail typography theme | Room Detail and Technique Detail used active theme surfaces but inherited fixed Light text colors from compatibility typography. | Their headings, labels, captions and body copy now use active semantic roles. Existing themed surfaces and navigation remain unchanged. TypeScript, lint and V2 tests pass; runtime Dark-mode capture remains pending. |
| Localization | Education UI copy is registered across five domain catalogs behind `core/i18n/catalogs/education.ts`; `useEducationCopy()` remains the feature adapter. | The English/Chinese key-parity check and runtime namespace/interpolation assertion cover the shared catalog. Preserve the adapter until consumers migrate to direct typed translation keys. |
| Session recovery | Number Peg already validates its persisted snapshot. Palace storage previously cast parsed JSON after checking only a few fields. | Added `isValidPalaceSessionSnapshot`; Palace now rejects and clears malformed state before restoration. Focused tests cover malformed fields and optional legacy fields. |
| Unused code | The V2 lint gate reported an unused `appRadii` import in `CustomPalaceLocusCanvas.tsx`; a TypeScript AST import-graph scan also found a shared `HighlightCard` with no callers. | Removed the import and `src/components/HighlightCard.tsx` after scanning all 681 source files and confirming no route, test, or platform consumer. The extensionless achievement-image import resolves to the `.web.ts` implementation on web and the generic implementation on native. The V2 gate passes with no lint warnings. |
| Speech recognition capability | The Figma speaking stage recognizes the spoken word; Expo Audio alone only recorded a local clip. | Added the SDK 54 compatible `expo-speech-recognition` module because no existing V2 dependency provides native speech recognition. It covers web, iOS, and Android; the mic permission is requested on user action, and recording/playback remains the fallback. Native permission and recognition QA remain open. |
| Global typography | V2 loads all six Nunito weights used by the Figma source, but the shared `bodyExtraBold` and `displayExtraBold` aliases resolved to Nunito 700. | Both aliases now resolve to the Figma Nunito 800 and 900 assets. The app uses one Nunito family with system fallback for unsupported glyphs; a regression test locks the family and weight mapping. Recheck the screen captures after this global weight correction. |
| Welcome branding | `MemoWelcomeScreen` showed a top-left Momo icon and “MemoPal” wordmark, although the redesign direction explicitly excludes that brand row. Its logo text metric had no other consumer. | Removed the brand row and orphaned logo metric. The hero mascot and shared Nunito metrics remain. The Figma source Welcome screen contains no top-left brand row. A fresh web runtime capture verified the hero and actions without branding; `check:mobile-v2` passed TypeScript, lint, and 269 tests. Exact 390 × 844 and native-device captures remain open. |

## Remaining audit work

- Palace restore/persistence and hint-based revisit policy now have feature-local owners and regression coverage. Number Peg fresh sessions and Palace session hydration now clear prior interaction state on route-key changes. Palace save completion is ignored after a session-key change, and restored hint counts continue to enforce the current question's hint limit. Pure transition-policy tests cover these boundaries; direct hook-render route-race coverage and native resume remain open.
- Continue decomposing large active screens at state or presentation seams; custom Palace upload/save orchestration and scan-destination handoff remain screen-owned, as intended for page-level operations.
- Continue the screen-by-screen Figma and runtime pass; this inventory is not visual verification.
- The import-graph pass found no other unreferenced runtime UI module. It retained the native achievement-share fallback and two documented Rive generation utilities. The duplicate Library `ActionRow` was consolidated, and the private Education draft-preview card was renamed `DraftPreviewQuestionCard` after confirming it has a different job from the reusable runtime question frame. The current component-function name scan reports no repeated names; continue the broader structural-pattern and dynamic-reference review.
- Review remaining feature Education localization boundaries only where copy has a real cross-feature reuse case; do not merge catalogs by size alone.
- Continue the matched-viewport Figma and native-device visual review. The clean Learn runtime check is not evidence of full screen parity.
- Re-run the full repository gates and platform QA after the remaining implementation changes.

## Repository gate update

After the OCR scan state extraction, `npm run check` completed through all workspaces: V1 200, V2 258, Admin 74 across 24 files, and deployment comparison 5. No tests failed. The gate still reports six V1 lint warnings and the Admin bundle-size advisory.

## Palace session lifecycle follow-up

The Palace screen now delegates snapshot hydration, persistence, restore resolution, and fresh recall setup to `usePalaceMemorySessionState`; the screen is 536 lines, down from 705. Focused resolver tests and the V2 gate pass (261 tests). Review of answer interaction races, direct hook-level route-switch tests, and native resume behavior remains open.

## 2026-11-30 Palace route hydration gate

Ordinary Palace sessions now wait until the hydrated snapshot key matches the active route key before rendering interactive session state. This closes the stale-session flash/input window on route changes and ensures missing Memory Set/scene handling can run before the restore gate. The pure readiness predicate has regression coverage; direct hook-render route-race coverage and native resume remain open. The Mobile V2 gate passes with 319 tests.

## Palace hinted-recall correction

Palace now passes persisted hint usage into the shared recall reinforcement policy. This fixes hinted correct answers skipping their intended revisit, including after session recovery. The focused regression and V2 gate pass; the full gate was not rerun in this pass.

## 2026-11-29 current architecture review

- Confirmed the active structure is feature-first: 22 feature folders, 29 app-wide components, 82 `*Screen.tsx` modules, and 93 Expo Router files. Route files are adapters; only the root layout owns provider/auth startup logic. The number of routes reflects multiple nested flows and is not, by itself, a reason to flatten or relocate them.
- V1 and V2 use the same core Expo SDK 54, React Native 0.81, React 19, TypeScript 5.9, Expo Router, Axios, and TanStack Query stack. V2's only additional packages are `expo-document-picker` and `expo-speech-recognition`, both used by shipped import and speaking flows. No Zustand or local database was found.
- Confirmed there is one Axios transport client and one root QueryClient; feature API modules and query hooks remain separated from presentation. No route file beyond `_layout` was found to own fetch/state logic.
- Split the shared English/Chinese copy into 33 namespace modules under `src/core/i18n/catalogs/`. `core/i18n/i18n.ts` now composes the typed catalog and retains the existing `translations` API; runtime callers and namespace/key types do not change. This keeps copy grouped by feature while avoiding a single multi-thousand-line catalog file.
- V2 uses semantic colors from `memopalTheme.ts` and typography/layout roles from `designSystem.ts`. A current source scan found no imports of the removed `memoPalV2` compatibility module. The remaining reference-named page gutter has been moved into `appLayout.pageGutter`; no compatibility facade remains.
- Consolidated `MemoPage` and the standalone photo editor onto `CommonHeader`; its `standard` variant remains the default for existing callers, and the `hero` variant owns the Figma gradient header. Back actions, title/eyebrow order, and action rendering are shared. The Memory Academy capture confirms the 126 px shell, left gutter, eyebrow-before-title order, and no logo or wordmark in the top-left. No API contracts changed.
- Removed the unused `@expo-google-fonts/baloo-2` dependency from the V2 workspace manifest after a repository-wide V2 source search found no imports or runtime use. Nunito remains the single loaded UI family. Typography roles reference the shared `fontFamilies` tokens; font weight values from 400–900 are centralized, and guest-flow overrides now use those tokens. A regression test checks the family mapping.
- Added V2 lint rules that reject literal font-family names, literal font-weight values, and screen-local font sizes outside the design-system and text-wrapper modules.
- Updated the visual regression checklist for the shared header and no-brand requirement. `npm run check:mobile-v2` passes TypeScript, lint, and all 262 tests after the lint rule change. The full `npm run check` also passes after the final V2 changes: V1 200, V2 262, Admin 74 across 24 files, and deployment comparison 5. Existing V1 lint warnings and the Admin bundle-size advisory remain.

## 2026-11-29 Memory composer keyboard focus seam

- Extracted keyboard event tracking, scroll offset tracking, and focused-input visibility adjustment from `MemoryComposerScreen` into `useComposerKeyboardFocus`. The screen still owns content editing and field references; the hook owns only the keyboard/scroll coordination.
- `npm run check:mobile-v2` passed TypeScript, lint with no warnings, and all 258 tests. Native keyboard behavior still requires device QA.

## Guest room hotspot interaction

- Runtime QA found that decorative room spot-name labels could cover adjacent hotspot buttons and swallow taps. Labels now use `pointerEvents="none"`; accessible marker buttons remain the interaction targets.
- A clean-origin browser run verified ten placements and 5/5 recall through the completion screen. `npm run check:mobile-v2` passed TypeScript, lint, and 258 tests.

## V2 module reference scan

A TypeScript AST import scan covered all 681 source files and the 54 V2 test scripts, and followed relative plus `@/` imports. Expo Router routes were excluded from dead-module candidates, and platform-specific achievement share adapters were checked against their extensionless import. `src/components/HighlightCard.tsx` had no callers in source or tests and was removed. The other apparent candidates were the native fallback selected for the extensionless achievement-share import and the two documented, manually invoked Rive asset generators. The V2 TypeScript, lint, and 258-test gate passed afterward.

## Palace feature token migration follow-up

- Removed the remaining `memoPalV2` compatibility-module imports from the Palace Scenes feature. Room Detail and Room Creator now use the shared typography metrics with active semantic text colors; the custom editor and recall session use `memoPalV2Layout` directly from `designSystem.ts`.
- Repository-wide compatibility imports fell from 40 to 36. The compatibility module remains in use elsewhere, so it stays until those consumers migrate.


## 2026-11-29 Welcome CTA theme token follow-up

- The Welcome primary action now reads its light/dark fill and depth from `memopalTheme.ts`; the teal color values are no longer hardcoded in the screen.
- `npm run check:mobile-v2`: passed (typecheck, lint, 269 tests). Dark-theme runtime appearance remains to be visually checked.

## 2026-11-29 profile token migration

- Profile settings, reminder settings, learning preferences, and preference switches now import typography metrics directly from `designSystem.ts` instead of the `memoPalV2` compatibility export. The preference switch surface, track, and text now follow the selected Light/Dark theme.
- Removed all profile-feature imports of `memoPalV2`; retained dimensions stay local until measured against Figma. `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Runtime dark-theme review of these controls remains pending.

## Progress screen stat variant

The shared `MemoStat` now has a `progress` variant for the Figma dashboard's larger, uppercase tile treatment. The variant is backed by `statCardValue`, `statCardLabel`, `statCardHeight`, `statCardPadding`, and `statGroupInset` design tokens. Only the Progress dashboard opts in; other stat cards preserve their existing hierarchy.

## 2026-11-29 Education typography migration

- `MemoCourseCatalogScreen` and `MemoWordListsScreen` now read their Nunito type metrics directly from `designSystem.ts`, with color roles supplied by their active themed style factories. This removes two consumers from the light-only `memoPalV2` compatibility module without changing the measured type roles or theme colors.
- The compatibility module now has 30 V2 source importers. The remaining screens and shared components still need feature-by-feature review before removal is safe.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests.

## 2026-11-29 Education shared typography follow-up

- Moved `EducationFamilyReportCard`, `MemoLearningPathScreen`, `EducationGuidedLearningSummary`, and `MemoCourseContent` to `memoPalV2TextMetrics` in `designSystem.ts`. Where the old compatibility styles supplied text color, the active palette now supplies the equivalent semantic role; the guided completion caption was also made theme-aware.
- These four Education consumers no longer import the `memoPalV2` compatibility module. Repository-wide direct importers are down from 30 to 26. Remaining references include onboarding, gamification, tabs, and other Education consumers whose legacy palette usage still needs its own theme review.
- `npm run check:mobile-v2` passed TypeScript and all 269 tests. The initial lint run identified a duplicate import in `MemoCourseContent`; after consolidating it, `npm run lint --workspace=memopal-v2` passed with no warnings.

## 2026-11-29 Theme-aware Education screens

- `MemoLearnScreen`, `MemoWordImportScreen`, and `EducationFamilyReportsScreen` now use the central Nunito metrics directly. Their existing active theme factories still provide semantic text colors, including on the highlighted lesson and selected language chip.
- Repository-wide direct imports of the light-only `memoPalV2` module fell from 26 to 23. The remaining references are concentrated in palette-dependent Education activity components, onboarding, gamification/share surfaces, and tab UI; those require separate review before the compatibility module can be removed.
- `npm run check:mobile-v2` passed TypeScript and all 269 tests. A duplicate `designSystem` import warning in `MemoLearnScreen` was fixed; the final `npm run lint --workspace=memopal-v2` passed with no warnings.

## 2026-11-29 Theme-aware Education activity components

- Migrated `MemoLessonDiscovery`, `LearningIconButton`, `LearningQuizLayout`, and `EducationGuidedLearningPlayer` to active semantic Light/Dark theme roles for activity surfaces, text, controls, progress, and feedback. Shared Nunito metrics and layout tokens now come directly from `designSystem.ts`; lesson, quiz, and navigation behavior are unchanged.
- Direct V2 source importers of `memoPalV2` fell from 23 to 19. The compatibility module remains in use elsewhere and is not ready for removal.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Live Light/Dark activity capture and native-device verification remain pending.

## 2026-11-29 Number Peg composer save boundary

- Moved the Number Peg composer save transaction from `NumberPegComposerScreen` into `useNumberPegComposerSave`. The feature hook now owns create/update mutations, retry identity persistence, onboarding linking, saved-draft cleanup, and destination routing; the screen retains form validation, navigation affordances, and error presentation.
- The screen is now 562 lines (down from 636). This is a responsibility boundary cleanup rather than a deletion of needed behavior. The existing request builder and client-create identity utilities remain the shared, tested sources for request shaping and retry identity.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Native save/retry and onboarding navigation remain unverified on device.

## 2026-11-30 Palace recovery clear ordering

- Fixed a startup race in `usePalaceMemorySessionState`: restart and stale-snapshot paths now await recovery removal before marking the session ready, so the autosave cannot be deleted by a late removal. A route-key change during the removal still cancels initialization.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. Direct hook-render race coverage and native resume QA remain open.

## 2026-11-30 compatibility typography migration

- Migrated the achievement gallery, native and web tab labels, and Vocabulary screen from `memoPalV2` text styles to `memoPalV2TextMetrics` in `designSystem.ts`. Existing semantic theme colors, measured dimensions, navigation, and behavior remain in their current owners.
- Direct source importers of the compatibility module fell from 18 to 13 after the follow-up GuestMemoryRoom theme migration. The remaining callers are concentrated in onboarding, gamification/share, and Education components; keep the module until those usages are reviewed.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests.

## 2026-11-30 Guest Memory Room semantic theme

- Replaced the Guest Memory Room's fixed Light fallback surface, hotspot fills, room word tokens, and association card with existing active semantic theme roles. All room geometry, landmark coordinates, accessibility targets, and pulsing behavior remain unchanged.
- The room and placement token now use shared Figma typography metrics. The compatibility import was removed from this component; runtime Light/Dark capture remains to be done.

## 2026-11-30 Number Peg reminder workflow boundary

- Moved the onboarding review-reminder choice state and permission/preference/notification-sync transaction from `NumberPegSessionScreen` into `useNumberPegReminderChoice` in the Number Peg feature. The screen supplies localized copy and composes the prompt; the hook prevents overlapping saves, surfaces persistence/sync failures, and explicitly cancels scheduled review notifications when the learner declines. Attempt save and retry behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. Native notification permission and reminder scheduling still require platform QA.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests.

## 2026-11-30 Figma typography guard

- Confirmed the Figma source uses Nunito 400–900, V2 loads those Expo font assets centrally, and screen typography styles use the shared `fontFamilies` and `appTextStyles` tokens. No component-level literal `fontFamily` or CSS `font-family` declarations were found.
- Added a theme regression test that scans V2 source and fails if a screen or component hardcodes a font-family string outside `designSystem.ts`. The typeface remains editable from the shared token file without changing individual screens.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. The broader audit and native visual verification remain open.

## 2026-11-30 semantic theme migration follow-up

- The Education word-room picker now uses active semantic theme roles for its lesson note surface and text, with Figma typography metrics and save/selection behavior unchanged. This removes its final light-only palette dependency.
- The `memoPalV2` compatibility imports are now 12, concentrated in onboarding, gamification/share, and two Education groups. Review each group before deleting the compatibility layer.
- `npm run check:mobile-v2` passed typecheck, lint, and all 270 tests. Guest Memory Room Light/Dark runtime capture is still pending: the existing Chrome window is bound to the stopped 8095 preview, and CUA could not navigate its browser surface. Port 8090 remains active and the requested route returned HTTP 200.

## 2026-11-30 Education summary semantic theme follow-up

- Moved the family progress layout and lesson word-room picker away from the legacy light-only palette to shared Figma typography roles and active Light/Dark theme colors. Existing report behavior, selection, save actions, and room capacity checks are unchanged.
- Direct compatibility imports fell from 12 to 11; only the Education question-input style module remains under Education. Onboarding and achievement share surfaces remain to review.
- `npm run check:mobile-v2` passed typecheck, lint, and all 270 tests. Guest room Light/Dark browser capture remains pending; CUA could not navigate the existing Chrome browser surface.

## 2026-11-30 Education public lesson palette cleanup

- Removed the Education question-input style module's dependency on the compatibility palette. Its public-lesson answer controls retain their Memo-style semantic mapping and now resolve colors from the active Light/Dark learning palette.
- This leaves 10 direct source imports of `memoPalV2`, all in onboarding and achievement sharing. Keep those until their interactions and unique visual treatments are checked.
- `npm run check:mobile-v2` passed typecheck, lint, and all 270 tests.

## 2026-11-30 legacy palette removal

- Migrated the remaining onboarding experience and achievement share UI away from the light-only compatibility palette. Interactive surfaces now use active semantic theme colors and shared Nunito metrics. Fixed Light colors remain only in the feature-local exported achievement card design.
- Removed the top-left MemoPal wordmark from the achievement share card, matching the no-top-left-wordmark requirement. Repository search found no remaining imports, so deleted `src/theme/memoPalV2.ts`.
- `npm run check:mobile-v2` passed typecheck, lint, and all 270 tests. Device and per-screen visual sign-off remain open.

- 2026-11-30 follow-up: audited the large Custom Palace editor after confirming its state, canvas, keyboard, and save responsibilities already have feature-local owners. Replaced five screen-local bilingual UI strings with the existing `palace` catalog and added interpolation/completeness coverage; keep the editor's state boundaries intact. V2 typecheck/lint and all 290 tests pass. Native editor rendering remains unverified.

- 2026-11-30 Scan Memory review found five screen-local study/word-list title and description strings bypassing the `memoryComposer` catalog. Moved them into the existing namespace and added bilingual key coverage. V2 typecheck/lint and all 291 tests pass; native scanning routes remain unverified in this pass.

- 2026-11-30 Library follow-up: moved its four inline bilingual entry/workspace/help/filter labels into the existing `library` namespace and added translation coverage. Typecheck/lint and all 292 V2 tests pass. Remaining app-wide inline locale selection should be reviewed per feature; avoid changing language-dependent backend content selection or locale formatting as part of UI-copy cleanup.

- 2026-11-30 Memory Composer follow-up: moved the help action label and three help-sheet instructions into the existing `memoryComposer` catalog. Its scanner variants were localized in the preceding follow-up. All catalog keys are covered for English and Simplified Chinese; V2 checks pass all 293 tests. Route flow is unchanged.

- 2026-11-30 predefined lesson category follow-up: localized collection download button and error toast through the current Practice catalog. Preserved language-based selection of authored lesson content. V2 typecheck/lint and all 294 tests pass; native flow QA remains open.

- 2026-11-30 lesson library follow-up: replaced its inline bilingual collection source label with the existing `practice.courseCollection` translation. Kept language-based selection for authored collection/lesson content. V2 typecheck/lint and all 294 tests pass.

### Follow-up asset and screen-size scan — 2026-11-30

- Current `*Screen.tsx` scan still finds 12 modules above 500 lines, but LibraryScreen is now 569 lines (the prior 590-line inventory is stale). The threshold scan remains a review queue; it does not justify extraction without a clear state or presentation boundary.
- `npm run audit:assets --prefix apps/mobile-v2` found 69 image files (12,339,639 bytes), no unused images, and no missing references.
- `npm run check:mobile-v2` passed typecheck, Expo lint, and all 294 tests. The typography regression tests passed, including the shared Nunito token check and the source scan that rejects literal font-family declarations outside the token module.

### Follow-up localization/dependency scan — 2026-11-30

- Localized the remaining visible English copy found in the Memory Rooms gallery into its existing typed `palace` namespace, including dynamic memory counts and due-review labels. Added bilingual catalog and interpolation assertions. V2 typecheck, lint, and all 295 tests pass.
- Kept `@rive-app/canvas` in V2 devDependencies after verifying the companion portrait exporter imports it to create the bundled Momo artwork. Source reference is a build-time asset tool, not the native runtime.

- 2026-11-30 course authoring Units follow-up: consolidated its bilingual screen copy into the Education catalog, including content-type-specific labels and accessibility text. V2 typecheck, Expo lint, and all 302 tests pass.
- 2026-11-30 shared icon follow-up: removed the centralized Ionicon renderer's fixed light ink default; unspecified icon colors now follow the active theme. Added a source contract assertion. V2 typecheck/lint and all 303 tests pass.
- 2026-11-30 Community Explore follow-up: consolidated the community hero and shortcut labels in the existing Library namespace, with English/Chinese key coverage. V2 typecheck/lint and all 304 tests pass.
- 2026-11-30 Account screen follow-up: moved all remaining screen display copy to the Profile namespace and added bilingual key coverage. V2 typecheck/lint and all 304 tests pass.

### Architecture inventory refresh and AI credit purchase follow-up — 2026-11-30

- Recounted the current tree: 749 TypeScript/TSX files across 22 features and 82 feature screen files. Three screens currently exceed 500 lines: Palace Memory Composer (527), Number Peg Session (519), and Number Peg Composer (507). Each retains cohesive screen-level flow coordination while independent editing/session units remain in their existing feature hooks and components.

### Shared Library action-row presentation — 2026-11-30

- The memory actions and folder actions sheets contained duplicate private `ActionRow` components with identical geometry, theme styling, destructive state, and disabled behavior. Moved that presentation into feature-local `MemoryActionRow` and reused it in both sheets. The shared control now exposes `accessibilityRole="button"` consistently; operation-specific labels, icons, availability, and callbacks stay with each sheet.
- Current `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 345 tests after the extraction. `git diff --check` passes. A direct exported-component-name scan now leaves only two distinct Education `QuestionCard` roles, which have different compositions and interaction contracts.
- The AI Credit Purchase screen's English/Chinese display branches and checkout explanation are now in the shared AI Credits catalog. Price and credit formatting follow the selected app locale. The screen remains unable to submit a purchase until store checkout and server receipt verification are integrated.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 315 tests. `git diff --check` passed.

### Palace answer concurrency guard coverage — 2026-11-30

- Extracted the two Palace recall admission checks into the existing session-concurrency utility and wired the screen through them. Unit coverage now guards empty answers, explicit forgets, in-flight duplicate checks, missing feedback/response, duplicate advances, and a session already finishing.
- This tests the answer/advance concurrency policy without introducing a UI hook-render dependency. A direct React Native hook render across route replacement and native keyboard/resume behavior remain unverified.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 317 tests; `git diff --check` passed.

### Education shared button pattern — 2026-11-30

- Removed the feature-local `LearningAppButton` alias after confirming it only re-exported the shared `AppButton`. Its three callers now import the shared component directly. The alias had no Education-specific variants or behavior; this removes one misleading layer and keeps button hierarchy centralized.
- Verified no remaining source/test references to `LearningAppButton`. V2 typecheck, lint, and all 319 tests pass; `git diff --check` passes.

### Scan Memory screen decomposition — 2026-11-30

- Split the 593-line scan screen at its existing presentation boundary. The route screen now owns navigation and OCR-draft handoff, while a feature-local view module owns choose/processing/review UI and its styles. The established OCR hook and draggable row retain state and gesture ownership.
- The route module is 174 lines and the grouped state-view module is 429 lines. `npm run check:mobile-v2` passed typecheck, lint, and all 319 tests; `git diff --check` passed. Native camera/OCR behavior remains covered by the existing platform checks and was not re-exercised in this refactor.

## 2026-11-30 AI credit amount validation boundary

- Moved custom credit amount validation out of `AiCreditPurchaseScreen` into a feature-local pure utility. The screen no longer uses non-null assertions against purchase configuration, and malformed ranges or nonpositive steps cannot produce a valid amount through modulo arithmetic.
- Added tests for valid minimum/step values, range and step rejection, disabled/missing configuration, malformed/unsafe amounts, invalid step, and inverted range. The UI continues to display server configuration, while checkout stays disabled until store purchase and server receipt verification exist.
- `npm run check:mobile-v2` passed typecheck, lint, and all 324 tests.

## 2026-11-30 Shared spacing token cleanup

- Replaced the narrowly named `menu` (10 px) and `statCardPadding` (14 px) values with reusable `compact` and `comfortable` spacing tokens. Existing callers were updated, and repeated 10/14 px spacing in shared UI components now reads from the design system; unique 7 px icon spacing and measured one-off offsets remain local.
- Updated the token regression assertion. Focused theme and AI-credit utility suites pass (22 tests); `npm run check:mobile-v2` passes typecheck, lint, and all 324 tests. Feature-screen spacing still has repeated values and remains in the broader audit.

## 2026-11-30 Feature spacing token migration

- Extended the shared `compact` (10 px) and `comfortable` (14 px) spacing tokens into Memory Hub, AI Credits, Number Peg composer, and Premium feature styles. This covers repeated page, card, control, and section spacing while leaving one-off dimensions and other measured values intact.
- A current scan still finds 10/14 px literals in other feature folders; this is an incremental migration, not yet proof that all V2 spacing uses tokens. `npm run check:mobile-v2` passes typecheck, lint, and all 324 tests.

### Feature spacing inventory correction — 2026-11-30

- After the first feature token pass, a fresh source scan still finds 317 repeated 10/14 px spacing literals across 133 feature files. The values are now centralized in the token source, but remaining feature usages must continue to migrate. Completed feature groups in this slice: Memory Hub, AI Credits, Number Peg composer, and Premium.

### Shared spacing migration completion — 2026-11-30

- Migrated all matching 10 px and 14 px common spacing properties across the mobile V2 TypeScript/TSX source to `appSpacing.compact` or `appSpacing.comfortable`, including the remaining Education layouts and components. The earlier count of 317 literals across 133 feature files is superseded by this source-wide migration.
- Added a regression test to `test/theme.test.mjs` that scans V2 source and rejects new common spacing literals. `rg` confirms no remaining matches; `npm run check:mobile-v2` passes typecheck, lint, and all 325 tests.

### Existing spacing-scale value migration — 2026-11-30

- Migrated direct 4, 8, 12, 16, and 20 px common spacing values to the existing `xs`, `sm`, `md`, `lg`, and `xl` tokens across V2. Combined with the prior 10/14 px pass, the source regression now guards common spacing values 4/8/10/12/14/16/20.
- `npm run check:mobile-v2` passes typecheck, lint, and all 325 tests. A follow-up inventory will review other repeated spacing values whose design role is not represented by the existing scale rather than forcing unrelated dimensions into these tokens.

### Extended repeated spacing scale — 2026-11-30

- Added shared tokens for recurring intermediate values (5, 6, 7, 9, 11, 13, 15, 18, and 22 px) and replaced their direct use across V2 spacing properties. Existing feature-specific 6/13 tokens were consolidated into the generic scale.
- Expanded the source regression to reject direct numeric spacing values from 4 through 22 px at the documented scale points. `npm run check:mobile-v2` passes typecheck, lint, and all 325 tests. Remaining numeric spacing properties are now limited to smaller or uncommon offsets and should be reviewed for true shared patterns before more tokens are added.

### Micro and measured spacing values — 2026-11-30

- Added `micro` (2 px), `microPlus` (3 px), and `lgMedium` (17 px) spacing tokens and applied them to recurring source uses. The 17 px value appeared in 11 feature files, primarily card padding and detail layout spacing.
- Extended the source regression to guard these values as well. `npm run check:mobile-v2` passes typecheck, lint, and all 325 tests. Direct numeric spacing remaining is limited to zero resets, one-pixel alignment adjustments, and uncommon values; these are being evaluated individually rather than merged automatically.

### One-pixel spacing follow-up — 2026-11-30

- Added `microTight` (1 px) and migrated repeated one-pixel margins, padding, and gaps across the V2 source. Zero-valued spacing remains an explicit reset; rare 19/23 px measurements remain local until a shared design role is evident.
- Expanded the spacing source guard to include 1 px. `npm run check:mobile-v2` passes typecheck, lint, and all 325 tests.

## 2026-11-30 Common radius token pass

- Audited 349 literal border radii across 115 V2 files. Added `appRadii.compact` (10 px) and `appRadii.largeControl` (16 px), then migrated repeated 8/10/12/14/16/18/20/24/999 values to the existing shared radius tokens without changing their measured values.
- Added a theme regression that rejects those common radius literals in V2 TS/TSX. `npm run check:mobile-v2` passes typecheck, lint, and all 326 tests. A current scan still finds 209 other direct radii, including rare illustration/circle values and several repeated card/hero values; the radius audit remains open.

### Extended radius token pass — 2026-11-30

- Added radius-scale tokens for repeated measured values 4/9/11/15/19/21/22/23/25/28/30 px and migrated direct uses to `appRadii.rN` tokens. Combined with the previous semantic-token pass, the regression now guards the common V2 radius values.
- `npm run check:mobile-v2` passes typecheck, lint, and all 326 tests. The current scan finds 77 direct radii across 42 files; remaining values are low-frequency small radii and circle geometry pending role review.

### Radius inventory follow-up — 2026-11-30

- Added value-keyed radius tokens for the repeated 4/9/11/15/19/21/22/23/25/28/30 px values and migrated their uses. Updated the regression to guard these common measured radii.
- The six 100 px radii in Companion Studio and its minigame targets describe circles with dimensions below 200 px; they now use the existing `pill` token, which preserves a fully round result. The full V2 gate passes with 326 tests.

## 2026-11-30 Repeated shadow token pass

- Consolidated four exact duplicate shadow signatures into `appShadows.surfaceElevated`, `memoryCard`, `mapMarker`, and `learningCard`. Reused these across Register/Tutorial, Memory Hub, Palace map markers, and Number Peg learning cards. Unique celebration, press-state, halo, and companion-art shadows remain local to their distinct roles.
- Added a source regression for those repeated signatures. `npm run check:mobile-v2` passes typecheck, lint, and all 327 tests.

## 2026-11-30 Shared functional icon sizing

- Added `appIconSizes` with the repeated functional icon sizes 11–28 px. Replaced 355 numeric JSX size props across 122 TSX files; the shared core icon renderer now gets its default size from `appIconSizes.display`.
- Added a source regression that rejects direct JSX size values from this repeated scale. `npm run check:mobile-v2` passes typecheck, lint, and all 328 tests.
- Lucide and Expo Ionicons package access now go through `core/icons/lucide.ts` and `core/icons/ionicons.ts`, guarded by a source regression. Theme-aware `core/icons` aliases now render Lucide; 37 feature modules still use Ionicons through its facade. Screen-level glyph parity with the Figma source remains to be verified.

### Achievement sharing copy ownership — 2026-11-30

- Moved achievement preview, export status, share-card heading/summary, metric labels, privacy, and actions into the existing bilingual Achievements catalog. The shared component now resolves language from app context; callers no longer pass a duplicate `zh` flag. Web image export uses the same localized card copy as native.
- Updated share-copy assertions for English/Chinese catalog-backed output and confirmed unrelated activity data remains excluded. The source `zh ?` scan fell from 168 branches across 41 files to 148 across 38 files. `npm run check:mobile-v2` passes typecheck, lint, and all 338 tests.

### Recall result copy ownership — 2026-11-30

- Moved recall/review result headings, review-complete eyebrow, interval accessibility labels, and day units into the existing Palace and Review catalogs. Kept locale-sensitive date formatting and review state unchanged.
- Added bilingual catalog assertions for both result types and singular/plural interval labels. The inline `zh ?` scan fell by five branches to 143 across 38 files. `npm run check:mobile-v2` passes typecheck, lint, and all 339 tests.

### Number Peg image editor copy ownership — 2026-11-30

- Moved image-generation actions, errors, preview state, and status copy into the existing Number Peg catalog, including the interpolated credit cost. The editor no longer selects UI language inline; generation gating, credit reservation, retry identity, and job status remain unchanged.
- Added bilingual assertions for the editor copy and credit interpolation. The source `zh ?` scan fell from 143 branches across 38 files to 135 across 37 files. `npm run check:mobile-v2` passes typecheck, lint, and all 340 tests.

### Education family study preparation copy ownership — 2026-11-30

- Moved the preparation card, query loading/error/retry states, modal title, and finish actions into the existing Education classroom catalog. The learning-point count is localized with English singular/plural handling; query and reading-session state remain in the component.
- Added bilingual copy and pluralization assertions. The `zh ?` source scan fell from 135 branches across 37 files to 127 across 36 files. `npm run check:mobile-v2` passes typecheck, lint, and all 341 tests.

### Education course unit copy ownership — 2026-11-30

- Reused the existing shared Education copy hook and moved unit labels, card/study-point counts, combined-practice text, and solved-question summaries into the bilingual courses catalog. The component no longer branches on locale.
- Added English/Chinese pluralization and interpolation assertions. The source `zh ?` scan fell from 127 branches across 36 files to 119 across 35 files. `npm run check:mobile-v2` passes typecheck, lint, and all 342 tests.

### Number Peg reminder presentation seam — 2026-11-30

- Extracted the reminder-choice card from `NumberPegSessionScreen` into `NumberPegReminderChoice`. The screen still controls when the prompt opens; `useNumberPegReminderChoice` still owns saving, notification permission, and sync side effects. The new feature component owns its bilingual presentation and themed styles.
- `NumberPegSessionScreen` shrank from 584 to 536 lines. `npm run check:mobile-v2` passes typecheck, lint, and all 342 tests; `git diff --check` passes. The next screen seam still needs a separate ownership review.

### Palace session mode rail seam — 2026-11-30

- Extracted the rehearsal/recall mode rail into `PalaceSessionModeControls`. The screen continues to own session-mode transitions, completion resets, and recall start behavior; the feature component owns only tab presentation, labels, accessibility state, and themed styles. The directory return action remains in its existing session-panel position.
- `PalaceMemorySessionScreen` shrank from 540 to 476 lines. `npm run check:mobile-v2` passes typecheck, lint, and all 342 tests; `git diff --check` passes. The current screen inventory now has nine modules above 500 lines.

### Palace composer authored-association copy — 2026-11-30

- Moved the predefined-lesson missing-association save error into the V2 bilingual Palace catalog. The screen uses the same translation path as its other validation messages; lesson validation and save behavior are unchanged. V2 typecheck, lint, and its existing tests pass.

### Custom Palace editor conditional readability — 2026-11-30

- Replaced nested JSX conditionals for canvas-mode guidance and the save button label with named screen-level functions. The existing priority order and labels are preserved; editor state, upload, and save behavior are unchanged. `npm run check:mobile-v2` passes typecheck, lint, and all 342 tests.

### Learn dashboard choice-card fidelity — 2026-11-30

- Matched the Figma card composition by allowing the title/detail to use the full text column and positioning the chevron independently. Detail text now uses the existing 9 px `insightCaption` style instead of the 11 px general caption. At 390 × 844, a fresh local V2 capture shows the course choice title and detail on one line as in the reference. The browser comparison is recorded in `VISUAL-REGRESSION-CHECKLIST.md`.

### Number Peg onboarding retry copy — 2026-11-30

- Moved the onboarding-completion retry message from an inline locale branch into the existing bilingual Number Peg catalog. The result error condition and retry action remain unchanged. Added direct English/Chinese copy assertions. The V2 gate passes with 343 tests; the now-unused locale binding was removed.

### Review dashboard stat-card reuse — 2026-11-30

- Reused the existing `MemoStat` progress presentation variant for the four Review metrics. A fresh 390 × 844 V2 capture confirms the card height, value scale, and uppercase label treatment, avoiding a Review-only component or style fork. The server-backed recently-recalled window qualifier wraps to a second line. Visual verification is limited to the top fold because the Figma host clipped the phone frame.


## 2026-11-30 Repository-wide validation

- `npm run check` passes all configured checks: mobile V1 (200 tests), mobile V2 (343 tests), admin (70 tests), and deploy (5 tests), along with their typecheck, lint, and build steps.
- The unused-component scan identified three apparent single-use feature components; each was confirmed imported and rendered by its owning screen. No component was removed based on filename or occurrence count alone.

### Number Peg composer scene update readability — 2026-11-30

- Replaced repeated inline scene-array mappings in `NumberPegComposerScreen` with named scene update handlers for story edits, image jobs, image adoption/removal, and generated-preview acceptance. Replaced the nested primary-action label conditional with a named label resolver. State ownership and save/generation behavior remain in the screen and existing hooks.
- `npm run check:mobile-v2` passes typecheck, lint, and all 343 tests.

### Notification inbox row presentation — 2026-11-30

- `NotificationScreen` had 533 lines and mixed inbox selection, API mutations, routing, undo state, list grouping, and row layout. The row layout, typed notification icon mapping, date formatting, and row styles now belong to `features/notifications/components/NotificationListItem`; the screen remains the owner of selection, mutations, routing, grouping, and undo.
- Migrated row layout from NativeWind utility strings and literal light-only colors to existing spacing/radius/text tokens and semantic Light/Dark theme roles. Preserved the existing 16 px horizontal margins and padding, 16 px corner radius, 48 px icon, and 20 px selection control dimensions.
- `NotificationScreen` is now 427 lines. The V2 typecheck, Expo lint, and all 345 tests pass; `git diff --check` passes. The Android emulator window was minimized during this check, and this row's native visual comparison remains pending.

### Premium member mode presentation seam — 2026-11-30

- `PremiumScreen` combined non-member plan selection and the authenticated premium-member account state. The already cohesive `PremiumMemberView` owned the member summary, entitlement details, live credit summary, cancellation sheet, and member-only styling; moved this mode into `features/subscription/components/PremiumMemberView`.
- The screen continues to own config/user queries, selected billing plan, refresh coordination, entitlement cancellation API call, and account state synchronization. `PremiumScreen` is now 393 lines; the member presentation module is 134 lines.
- TypeScript, Expo lint, and all 345 V2 tests passed after the extraction. A follow-up standalone TypeScript/lint run passed after removing two obsolete imports. Premium screen visual and device checks remain open.


### Number Peg session orchestration review — 2026-11-30

- Reviewed the 536-line `NumberPegSessionScreen` at its current call sites. Session hydration/restart owns persisted state in `useNumberPegSessionState`; hint sequencing is presented by `NumberPegRecallHints`; keyboard inset/scroll behavior is in `useRecallKeyboardLayout`; recall stage, rehearsal card, and reminder choice already have feature components.
- The remaining screen coordinates the shared recall flow: question ordering, hint-limited scoring, elapsed-time capture, first-try tracking, submission/retry, onboarding completion, and navigation between scene/recall modes. No extracted block has an independent state owner or a second consumer, so keep this orchestration together and retain the existing seams.

### Repeated spacing roles — 2026-11-30

- Added shared tokens for repeated 28 px (`xxlPlus`), 30 px page-bottom clearance (`pageBottomTight`), 36 px page-bottom clearance (`pageBottom`), 48 px extended spacing (`spaciousPlus`), and the 126 px bottom-dock content inset (`appLayout.bottomDockContentInset`). Migrated matching uses across V2 while retaining uncommon measured offsets locally.
- Extended the source regression in `test/theme.test.mjs` to reject direct common spacing literals for the migrated values. A fresh source scan finds no direct 28/30/36/48/126 px spacing properties. `npm run check:mobile-v2` passes typecheck, lint, and all 345 tests.

### Bottom-dock spacing token follow-through — 2026-11-30

- Replaced the remaining direct 126 px content insets in the Palace composer and Custom Palace editor with `appLayout.bottomDockContentInset`. Extended the theme source regression to reject direct 126 px spacing properties; the scan now finds no direct 28/30/36/48/126 px spacing properties.
- The design-system usage scan confirmed all 27 spacing tokens and all active layout values are used directly or through the Education `learningLayout` alias. Removed the unused `appRadii.sheet` alias; the Figma-matched 24 px radius remains available as `appRadii.hero`.
- `npm run check:mobile-v2` passes typecheck, Expo lint, and all 345 tests. `git diff --check` passes.

### Subscription terms sheet theme consolidation — 2026-11-30

- Replaced the terms sheet's NativeWind-only spacing, fixed text colors, and legacy inline color utilities with the shared spacing, radius, Nunito text, and active Light/Dark theme tokens. Preserved the 95% sheet snap point, section ordering, close actions, and existing terms data contract.
- `npm run check:mobile-v2` passes typecheck, Expo lint, and all 345 tests. The live Figma browser was inspected, but the always-on-top Android emulator obscured its frame; no matched screenshot claim was added. Browser-level comparison remains open.

### Leaderboard placement color consolidation — 2026-11-30

- Moved the repeated first-, second-, and third-place text colors into the feature's existing `LEADERBOARD_PALETTE`, then reused those roles for podium names, podium scores, and ranked-row badges. The medal colors and artwork remain distinct by placement.
- `npm run check:mobile-v2` passes typecheck, Expo lint, and all 345 tests. `git diff --check` passes; the three repeated colors now have a single source in the leaderboard palette.
