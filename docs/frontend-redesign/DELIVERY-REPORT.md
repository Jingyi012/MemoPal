# MemoPal 2.0 delivery report

This report covers the current worktree. The independent V2 app has working local builds and verified learning flows. UAT acceptance remains open.

## Application and design

[The project discovery](PROJECT-DISCOVERY.md) identifies the V1 stack. V2 uses Expo SDK 54, React Native 0.81.5, React 19.1, TypeScript 5.9, Expo Router 6, React Navigation 7, NativeWind 4, TanStack Query 5, Axios, React Context, SecureStore, and AsyncStorage. The runtime dependency comparison found matching declarations for every V1 dependency. V2 adds `expo-document-picker` for the documented CSV and TXT import. There are no Zustand, SQLite, or Drizzle dependencies.

The V2 entry and assets are under [apps/mobile-v2](../../apps/mobile-v2), with app ID `com.memopal.v2` and scheme `memopal-v2`. V2 uses the existing Momo. The two V1 auth edits were already present when the redesign started. The [Figma Make source](../Build%20MemoPal%20UI%20v2/) is the design reference. The screen inventory covers all 52 names in its `Screen` union. [Screen inventory](FIGMA-SCREEN-INVENTORY.md)

| Reference screens | V2 implementation | Status |
| --- | --- | --- |
| Welcome, learner, goal, level, lesson start, discovery, listen, speak, spell, room intro, room, recall, success, save, share | Guest starter under `src/features/onboarding/`. Uses bundled first lessons and optional private save after signing in | Implemented. Local Android and Chromium completed representative rounds. Full motion and platform fidelity remain partial |
| Home, learning path, courses, course detail, lesson detail, lesson complete | Learn plus `/discover`, `/education/learning-path`, public course and lesson preview, and guided assessment | Implemented. Android and Chromium verified navigation, real lesson states, and saved completion. Remaining activity layouts still need parity review |
| Memory Academy, techniques, technique detail, rooms, room detail, room creator | `/memory`, `/memory-techniques`, and `/palaces`. Templates, custom photo rooms, association editing, and walkthrough | Implemented. Local persistence verified in browser and Android for the flows recorded in the checklist |
| Review, daily review, review dashboard, weak words, vocabulary | `/review`, `/memory-review/[memorySetId]`, weak-word and vocabulary routes | Implemented. Native and browser verified due scope, wrong-answer recovery, and saved results. Favorites remain device scoped |
| Progress dashboard, calendar, achievements, statistics | Progress tab, practice history, calendar, badge gallery, and reward history | Implemented with server-owned XP and activity. Separate recognition, speaking, and spelling statistics remain unavailable |
| Profile, edit profile, preferences, notifications, settings | Profile tab, dedicated editor, preference and reminder screens | Chromium and Android verified saved names and avatars. Android release verified a review notification from a stopped process through saved recall. Further device checks remain open |
| Family, parent dashboard, child progress | Authorized family reports and guardian-link routes | Implemented with verified links and published assignment data. The report contract has no private recall or XP fields |
| Word lists, input method, word input, upload, word edit, organize, choose room, custom ready | `/education/word-lists`, `/education/word-list-import`, personal mini-lessons and placement | Implemented. Android verified CSV/TXT, photo-library OCR, word games, and a private room save. OCR from a physical camera and iOS input flows remain open |

The [API map](API-MAPPING.md) identifies the existing contracts reused by each screen, including Auth, Education, Memory Sets, Palace Scenes, Practice Attempts, Reviews, Milestones, notifications, and Family Reports. The [visual checklist](VISUAL-REGRESSION-CHECKLIST.md) records individual Figma comparisons, including 390 × 844 browser captures, narrow-screen checks, and large-text Android verification. Full visual and interaction parity remains open.

## Backend file inventory and decisions

File groups under [apps/api/src](../../apps/api/src) include both V2 changes and relevant inherited worktree changes. Within a group, short paths use the preceding project or feature directory. The [backend change audit](BACKEND-CHANGE-AUDIT.md) records compatibility decisions and data ownership.

| Change | Why | Files |
| --- | --- | --- |
| Seed the bundled edition as regular Education content | Reuse existing publication, authorization, progress, and grading for seven courses and thirteen lessons | `MemoPal.Api/Security/EducationStarterCatalogSeeder.cs`, `MemoPal.Api/Security/EducationV2StarterCatalog.cs`, `MemoPal.Api/Security/EducationV2Starter.v1.json`, `MemoPal.Api/MemoPal.Api.csproj`, `MemoPal.Application/Features/Education/Attempts/EducationPracticeQuestionTypes.cs` |
| Reuse the existing Palace scene and artwork | Make anonymous placement use the published Palace image and loci, then save as a private memory through the existing Palace and Memory Sets contracts after authentication | Existing `palace-guest-living-room` API record and `/assets/palace-scenes/cozy-living-room.webp` |
| Read words from practiced public course content | Give My Vocabulary an account-scoped, paginated view of published cards from practiced objectives without enumerating the public catalog in the client | `MemoPal.Api/Controllers/EducationPublicLearningController.cs`, `MemoPal.Application/Features/Education/PublicLearning/Queries/GetEducationPublicVocabularyQuery.cs`, `DTOs/EducationPublicVocabularyItemDto.cs` |
| Expose dated learning activity | Supply lessons, ordinary practice, and scheduled review completion to the calendar and weekly statistics using the existing bounded UTC, account-scoped read | `MemoPal.Api/Controllers/PracticeAttemptsController.cs`, `MemoPal.Application/Features/PracticeAttempts/Queries/GetPracticeActivityQuery.cs` |
| Retry Palace and Memory Set creation safely | Reuse a client create ID on retries and keep ownership on the server | `MemoPal.Application/Common/ClientCreateIdentity.cs`, `Features/MemorySets/Commands/CreateMemorySetCommand.cs`, `DTOs/MemorySetDtos.cs`, `MemorySetAggregate.cs`, `Features/PalaceScenes/Commands/ManagePalaceSceneCommands.cs`, `DTOs/PalaceSceneDtos.cs`, `PalaceSceneAggregate.cs` |
| Retire unused Journey API/editor source while preserving stored rows and referenced media | V1/V2 clients in this repository use Education, Practice Attempts, Memory Sets and Palace contracts. The routes are retired in source; verify active external consumers before deploying. Keep legacy media and persisted data intact | `MemoPal.Api/Assets/Journey/Media/`, `MemoPal.Api/Security/EducationV2StarterCatalog.cs`, `Features/SystemSettings/`, `Features/PracticeAttempts/Commands/CreatePracticeAttemptBatchCommand.cs`, `MemoPal.Infrastructure/Persistence/AppDbContext.cs`, `MemoPal.IntegrationTests/RetiredJourneyRoutesTests.cs` |

Backend test changes cover Education starters and vocabulary, Journey compatibility and route removal, private guest saves, and auth configuration. Relevant files are [MemoPal.IntegrationTests](../../apps/api/tests/MemoPal.IntegrationTests) and [MemoPal.UnitTests](../../apps/api/tests/MemoPal.UnitTests).

**Migrations.** The worktree includes an additive Education course-description migration; no migration was introduced for Journey route retirement. No UAT or production database change was executed as part of this verification.

**Journey API/editor source retired.** Current source does not register the catalog, progress, checkpoint, Admin catalog, or account learning-settings routes. `RetiredJourneyRoutesTests` passes and confirms the old paths return 404. A Visual Studio API process at `localhost:5080` still returns the old catalog from its loaded binary; treat it as stale, not as current source behavior. This source change leaves the stored publication, private checkpoint rows, Palace records, and media files intact, and generic settings APIs continue protecting archived keys. Verify external clients, Admin use, database references and replacement media before deployment or any persisted-data retirement. [Read-only deployment audit](../../deploy/journey-cutover-audit.sql) · [Publication comparison](../../deploy/compare-journey-publication.mjs)

## Verification

| Check | Observed result |
| --- | --- |
| `npm run check` | Passed in this worktree: V1 200 tests, V2 345 tests, Admin 70 tests across 22 files, and deployment comparator 5 tests. Existing V1 lint warnings, Admin chunk-size advisory, and jsdom/Ant Design notices remain |
| Fresh Expo web export | `npx expo export --platform web` passed from `apps/mobile-v2`; Metro bundled 4,996 modules and generated static web output in `.artifacts/mobile-v2-web-check`. The output remains local and untracked; do not include it in a source commit |
| `dotnet build MemoPal.slnx --artifacts-path .artifacts/current-goal-validation` | Passed with zero errors. Existing NuGet vulnerability advisories and compiler/analyzer warnings remain. The normal output path was locked by the running API and Visual Studio, so validation used isolated artifacts |
| `dotnet test apps/api/tests/MemoPal.UnitTests/MemoPal.UnitTests.csproj --artifacts-path .artifacts/current-goal-validation` | 358 passed |
| `dotnet test apps/api/tests/MemoPal.IntegrationTests/MemoPal.IntegrationTests.csproj --artifacts-path .artifacts/uat-seed-regression` | 154 passed; 6 PostgreSQL-dependent tests skipped because no PostgreSQL test connection is configured |
| Chromium production Web export | Verified auth, guided course completion and browser history, word input and sharing, family reports, library, saved review, and settings against disposable local data |
| Android 16 x86-64 | Recent local emulator sessions loaded authenticated V2 Review with live API counts, Weak Words, Palace recall, theme status-bar behavior, and the Review queue disclosure. Review actions were not submitted. This supersedes the earlier blank-screen dev-client attempt. Full route-by-route native QA and iOS verification remain open |
  | Android dev-client bundle refresh | The all-ABI APK was 269 MB and its install stalled, so built a 99 MB x86_64-only APK. `adb install -r` succeeded and updated the private dev bundle timestamp to 2026-11-30 without clearing app data. First launch of the 21 MB bundle was slow and produced startup ANRs; the app recovered after JavaScript initialization. The signed-in home loaded with live account values, and “Review Due Today” opened Review. An Android 16 capture at 381 × 839 px verified the white Start Review label on teal. Review was not started and no account data changed. |
| iOS | Expo configuration and JS exports verified. Native build and interaction checks remain pending on macOS or an iOS device |

## Open acceptance items

- **Partially completed.** Guest starter animation and activity fidelity and several course layouts need further comparison. The reference's sample source-specific statistics and private family activity need corresponding authorized data contracts before those values can be represented. [Gap analysis](IMPLEMENTATION-GAP-ANALYSIS.md)
- **Not implemented.** Retirement of persisted legacy publication/checkpoint data and Journey media. Those rows and files remain deliberately preserved; any removal requires a reviewed backup and migration plan.
- **Not ready for UAT yet.** The latest authenticated November 30 read-only recheck confirms UAT login and `/auth/me` work, but UAT still exposes 9 public courses with 0 `system-v2-*` starter IDs and 10 Palace scenes without `palace-guest-living-room`. The expected guest-scene path and canonical `cozy-living-room.webp` both return 404 while `/health` returns 200. Retired Journey and learning-settings routes return 404. The deploy workflow now enables both idempotent starter seeders for UAT only and checks for at least seven seeded courses, the published guest scene, and its ten active loci; the separate HTTP check verifies the asset. Compose/YAML and remote Bash syntax validation passed, but no remote deployment was run. Repeat the authenticated smoke test after deploying and confirm the seeded courses, guest scene, and asset. No business content was changed during the recheck. Production `/health` and canonical-image probes both returned 502; no authenticated production requests were made. Deployment database/client inventories remain unverified; Docker is unavailable locally, so no remote SQL audit was run.
- **Not verified.** Native iOS build and flows, physical ARM64 delivery, and remaining platform QA in the [implementation log](IMPLEMENTATION-PROGRESS.md). Workflows are present for [Android UAT](../../.github/workflows/build-mobile-v2-android-preview.yml) and [iOS Simulator](../../.github/workflows/build-mobile-v2-ios-preview.yml). The local APK uses loopback for QA and is separate from the UAT artifact.
- **Partially verified.** A fresh Figma Make/V2 Welcome screenshot comparison verified the fish artwork and, at the Figma host-limited 430 × 678 viewport, measured the primary CTA at y=539.4 px and h=56 px in both previews with the same `#20B8A7` fill. The required 390 × 844 matched comparison is still unavailable because the Figma host viewport remains 430 × 678; broader routes and native layouts remain open. The Figma “I already have an account” action navigates to its signed-in dashboard instead of a sign-in form, so the V2 `/login` route has no Figma counterpart to compare. Chrome DevTools on port 8090 still contains accumulated resolution errors from a Metro process created on November 28; the fresh current-source export passes, so that transcript is not treated as current runtime proof.


## 2026-11-30 UAT starter recheck update

- Repeated the authenticated UAT read-only check after reviewing the current deployment workflow. The UAT API is healthy, but still has nine public courses and zero `system-v2-*` starters; its ten Palace scenes do not include the V2 guest scene. The guest-scene route and canonical image return 404. The temporary audit login was revoked, and no account learning or authored content was changed.
- The deployment workflow is prepared to seed and verify the missing starter content in UAT, but remains undispatched. UAT readiness is therefore still incomplete until that workflow runs and the post-deployment checks pass. No production request or deployment was made.

## Deployment configuration follow-up — 2026-11-30

- Authenticated UAT reads still show missing V2 starter courses and guest Palace content. The UAT-only deployment workflow is prepared to seed and verify these records and the static image.
- Hardened its preflight to require `MEMOPAL_PRIVATE_UPLOADS_PATH` as an absolute persistent path before any image pull or container action. Local `.env` was incomplete, while Compose validation passes when the required path is supplied. The UAT server's `.env` value has not been inspected; no deployment was run.

## 2026-11-30 Current worktree regression rerun

- `npm run check` passed: V1 mobile 200/200 tests, V2 mobile 345/345, Admin build and lint passed with 70/70 tests across 22 files, and deployment comparator tests passed 5/5. Existing V1 lint warnings, the Admin large-chunk notice, and jsdom/Ant Design test notices remain.
- `dotnet build MemoPal.slnx -c Release -p:UseArtifactsOutput=true -p:ArtifactsPath=.artifacts/current-goal-validation` passed with 0 errors and 37 existing NuGet/analyzer/nullability warnings. The outputs were isolated from the running Visual Studio/API binaries.
- `dotnet test apps/api/tests/MemoPal.UnitTests/MemoPal.UnitTests.csproj -c Release --no-build -p:UseArtifactsOutput=true -p:ArtifactsPath=.artifacts/current-goal-validation` passed 358/358.
- `dotnet test apps/api/tests/MemoPal.IntegrationTests/MemoPal.IntegrationTests.csproj -c Release --no-build -p:UseArtifactsOutput=true -p:ArtifactsPath=.artifacts/current-goal-validation` passed 154 tests; six PostgreSQL-dependent tests were skipped because no test connection is configured.
- These are source/build/test checks, not evidence of complete visual/native parity or UAT deployment readiness. Those acceptance items remain open above.
