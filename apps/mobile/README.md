# MemoPal

The app ships as MemoPal with a default version of `1.0.0`. Keep the existing native identifier (`com.memopal.v2`), URL scheme (`memopal-v2`), Expo project and signing keys to preserve updates and deep links.

From the repository root, start the web app at `http://localhost:8090` or start the Expo development client on the same port.

```powershell
npm run web:mobile
npm run dev:mobile
npm run check:mobile
```

For a local Android development build, run `npm run android --workspace=memopal`. Local development uses `http://localhost:5080` by default. Set `EXPO_PUBLIC_API_BASE_URL` in this app's own `.env.development.local` for another environment. See `.env.example` for supported variables.

MemoPal uses the [existing Expo project](https://expo.dev/accounts/jingyi012/projects/memopal-v2). The Android UAT workflow runs Gradle on GitHub Actions with the UAT signing key. It does not require EAS. App Store and Play Store release configuration is pending.

The [CI workflow](../../.github/workflows/mobile-ci.yml) checks this workspace and the packaged Journey content mapping, then exports the Web, Android, and iOS bundles. Signed artifacts use the app credentials when configured.

## Releases

Run preview and unsigned iOS jobs from `uat`. Production Android jobs require
`main`, the `prod` environment and the confirmation `BUILD-PROD`.

- [EAS](../../.github/workflows/build-mobile-production.yml) uses the linked Expo project, increments its remote build number and publishes a GitHub release.
- [Gradle](../../.github/workflows/build-mobile-production-gradle.yml) builds on the runner using the supplied version code and the production signing credentials. It checks the configured certificate fingerprint and uploads a short-lived artifact.

Use the same signing identity and a higher version code for each update. Coordinate
version codes across both workflows. Keep the existing `MEMOPAL_V2_*` environment
keys for signing and OAuth. Both paths build only `apps/mobile`.

## Android UAT preview

Run **Build MemoPal Android UAT APK** manually on `uat` or include `[uat-apk]` in the tip commit message when pushing to `uat`. The push option works even before the workflow reaches the default branch. Its version code is 100000 plus the workflow run number. A rerun keeps the same code. Start a new run to increment it.

Download `memopal-uat.apk` from the latest **MemoPal Android UAT** prerelease in [GitHub Releases](https://github.com/Jingyi012/MemoPal/releases). The [Android UAT workflow](../../.github/workflows/build-mobile-android-preview.yml) builds for ARM64 and x86-64, signs with the dedicated UAT certificate, then checks the package, bundled JS, native libraries, certificate fingerprint and v1/v2/v3 signatures. It also retains an Actions artifact for 14 days.

The `uat` environment supplies `MEMOPAL_V2_UAT_KEYSTORE_BASE64` (base64 PKCS#12) and `MEMOPAL_V2_UAT_KEYSTORE_PASSWORD`. Keep the same signing key for updates. Earlier debug-signed installations of `com.memopal.v2` cannot be upgraded in place.

The workflow reads the HTTPS API URL from `MEMOPAL_V2_UAT_API_BASE_URL` in the `uat` GitHub environment and can reuse `MEMOPAL_MOBILE_API_BASE_URL` for UAT. `MEMOPAL_V2_UAT_MEDIA_BASE_URL` similarly overrides the shared media environment value. The workflow passes the public Web client ID from `MEMOPAL_V2_GOOGLE_WEB_CLIENT_ID` or the shared `MEMOPAL_GOOGLE_WEB_CLIENT_ID` to the Android build. Register the Android OAuth client for `com.memopal.v2` and the UAT certificate SHA-1 in the same Google Cloud project as the Web client.

## iOS Simulator preview

The [iOS Simulator workflow](../../.github/workflows/build-mobile-ios-preview.yml) uses Xcode on a macOS runner to build the app with a bundled JS entry point. It checks `com.memopal.v2` and `memopal-v2`, installs the app on an iPhone simulator, and uploads `memopal-ios-simulator`. The workflow uses the same UAT API and media variables as Android. Set `MEMOPAL_V2_GOOGLE_WEB_CLIENT_ID` and `MEMOPAL_V2_GOOGLE_IOS_CLIENT_ID` for Google Sign-In.

On a Mac, extract the artifact and install the included `.app` on a booted iOS simulator.

```sh
xcrun simctl install booted /path/to/MemoPal.app
xcrun simctl launch booted com.memopal.v2
```

Physical iPhones and TestFlight require Apple signing and provisioning for `com.memopal.v2`.

See [implementation progress](../../docs/frontend-redesign/IMPLEMENTATION-PROGRESS.md) for screen coverage and verification.
