# MemoPal 2

This Expo Router workspace has its own bundle and package identifier (`com.memopal.v2`) and URL scheme (`memopal-v2`). It uses the existing MemoPal API, Expo SDK 54, React Native, TanStack Query, Axios, NativeWind, and existing Momo assets.

From the repository root, start the web app at `http://localhost:8090` or start the Expo development client on the same port.

```powershell
npm run web:mobile-v2
npm run dev:mobile-v2
npm run check:mobile-v2
```

For a local Android development build, run `npm run android --workspace=memopal-v2`. Local development uses `http://localhost:5080` by default. Set `EXPO_PUBLIC_API_BASE_URL` in this app's own `.env.development.local` for another environment. See `.env.example` for supported variables. Use a separate web origin from V1 to keep browser session storage separate.

V2 uses the [memopal-v2 Expo project](https://expo.dev/accounts/jingyi012/projects/memopal-v2). The Android workflow runs EAS Build with the internal `preview` profile and the V2 UAT signing key. App Store and Play Store release configuration is pending.

The [V2 CI workflow](../../.github/workflows/mobile-v2-ci.yml) checks this workspace and the packaged Journey content mapping, then exports the Web, Android, and iOS bundles. Signed artifacts use the separate V2 app credentials when configured.

## Android UAT preview

Download `memopal-v2-uat.apk` from the latest **MemoPal V2 Android UAT** prerelease in [GitHub Releases](https://github.com/Jingyi012/MemoPal/releases). The [Android UAT workflow](../../.github/workflows/build-mobile-v2-android-preview.yml) builds for ARM64 and x86-64, signs with the dedicated UAT certificate, then checks the package, bundled JS, native libraries, certificate fingerprint and v1/v2/v3 signatures. It also retains an Actions artifact for 14 days.

The `uat` environment supplies `MEMOPAL_V2_UAT_KEYSTORE_BASE64` (base64 PKCS#12) and `MEMOPAL_V2_UAT_KEYSTORE_PASSWORD`. Keep the same signing key for updates. Earlier debug-signed installations of `com.memopal.v2` cannot be upgraded in place.

The workflow reads the HTTPS API URL from `MEMOPAL_V2_UAT_API_BASE_URL` in the `uat` GitHub environment and can reuse `MEMOPAL_MOBILE_API_BASE_URL` when both apps share UAT. `MEMOPAL_V2_UAT_MEDIA_BASE_URL` similarly overrides the shared media environment value. The workflow passes the public Web client ID from `MEMOPAL_V2_GOOGLE_WEB_CLIENT_ID` or the shared `MEMOPAL_GOOGLE_WEB_CLIENT_ID` to EAS. Register the Android OAuth client for `com.memopal.v2` and the UAT certificate SHA-1 in the same Google Cloud project as the Web client.

## iOS Simulator preview

The [iOS Simulator workflow](../../.github/workflows/build-mobile-v2-ios-preview.yml) uses Xcode on a macOS runner to build the V2 app with a bundled JS entry point. It checks `com.memopal.v2` and `memopal-v2`, installs the app on an iPhone simulator, and uploads `memopal-v2-ios-simulator`. The workflow uses the same UAT API and media variables as Android. Set `MEMOPAL_V2_GOOGLE_WEB_CLIENT_ID` and `MEMOPAL_V2_GOOGLE_IOS_CLIENT_ID` for V2 Google Sign-In.

On a Mac, extract the artifact and install the included `.app` on a booted iOS simulator.

```sh
xcrun simctl install booted /path/to/MemoPal2.app
xcrun simctl launch booted com.memopal.v2
```

Physical iPhones and TestFlight require Apple signing and provisioning for `com.memopal.v2`.

See [implementation progress](../../docs/frontend-redesign/IMPLEMENTATION-PROGRESS.md) for screen coverage and verification.
