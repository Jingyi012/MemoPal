# MemoPal 2.0 project discovery

`new/simplified`, local `main`, and `origin/main` started at `6af7edff`. The working tree had existing changes before this redesign, including an untracked Figma export, standalone Expo workspace, admin publishing UI, shared auth and catalog code, API handlers and integration tests. Two development documents were already deleted. Git cannot attribute ownership of these uncommitted changes. See the backend audit for scoped decisions.

The updated product direction places V2 in its own `apps/mobile-v2` Expo workspace and uses the existing Momo character. The source snapshot was copied from V1 into V2 with its own native application identifiers, Expo scheme, and web development port. The original `apps/mobile` contains only the two auth edits that predated this work. `apps/mobile-v2` does not import files from `apps/mobile` or the standalone Journey prototype. Both versions use the existing server.

| Area | V1 implementation | Decision |
| --- | --- | --- |
| Runtime | `apps/mobile`, Expo SDK 54, React Native 0.81.5, React 19.1, TypeScript 5.9, React Native Web 0.21 | Keep |
| Routing | Expo Router 6 and React Navigation 7, `(auth)` and `(tabs)` groups, typed feature routes and deep links | Keep architecture, replace visible tabs with Learn, Memory, Review, Progress, Profile |
| State | React state and Context in `AuthProvider` and `UserStateContext`, scoped AsyncStorage for existing preferences and recovery | Keep |
| Server state | TanStack Query v5 with the existing cache, persistence, invalidation, and centralized Axios transport | Keep |
| Auth | Existing API auth, SecureStore on native, existing web auth adapter and token refresh; Expo Google Sign-In and WebBrowser social flows | Keep |
| UI | Owned React Native components, NativeWind 4 and StyleSheet, Expo LinearGradient, Nunito fonts, Lucide and Expo icons, react-native-svg | Keep primitives, replace Figma screen composition and feature palette incrementally |
| Forms | Controlled React Native inputs, existing validators, server validation, Gorhom bottom sheets | Keep domain validation; restyle at screen boundary |
| Motion and media | Reanimated 4, Gesture Handler, Expo Speech and Audio, Image Picker, Expo ML Kit OCR, Expo Image | Reuse existing native adapters |
| Build | Root npm workspace, Expo app config, Metro, EAS native builds, Expo Web, scripts in `apps/mobile/package.json` | Keep V1 build and dependencies |
| Previous Journey prototype | A separate Expo app with its own app entry, route state, API wrapper, workspace storage, and admin publishing tooling | V2 replaces the learner flow. The prototype still consumes its endpoints on compatible hosts |

V1 already has authenticated tabs, predefined onboarding lessons, education course discovery and authoring, public guided lessons, classroom assignments, memory-set libraries, Palace and Number Peg practice, scheduled review, gamification, companion customization, account settings, notifications, and verified family reports. The earlier `LearningDashboardScreen` combines current learning, practice and assignments. The redesigned Learn screen uses the course resume path, preserves assignment access, and uses the separately routable library and editor screens.
