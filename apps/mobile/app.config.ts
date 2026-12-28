import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const configuredVersion = process.env.MEMOPAL_APP_VERSION?.trim();
  const compactApk = process.env.MEMOPAL_COMPACT_APK === '1';
  const plugins = (config.plugins ?? []).map((plugin) => {
    if (!Array.isArray(plugin) || plugin[0] !== 'expo-build-properties') return plugin;
    const options = plugin[1] ?? {};
    return [
      plugin[0],
      { ...options, android: { ...options.android, useLegacyPackaging: compactApk } },
    ] as [string, Record<string, unknown>];
  });
  plugins.push(['expo-speech-recognition', {
    microphonePermission: 'Use the microphone to practise words and record spoken assignments.',
    speechRecognitionPermission: 'Recognize the words you say during speaking practice.',
    androidSpeechServicePackages: ['com.google.android.googlequicksearchbox', 'com.google.android.tts'],
  }]);
  plugins.push('./withCourseShare.js');
  const buildEnvironment = process.env.EXPO_PUBLIC_BUILD_ENV?.trim() || 'development';
  const googleIosClient = process.env.EXPO_PUBLIC_GOOGLE_OAUTH_IOS_CLIENT_ID?.trim();
  const googleIosClientPrefix = /^([a-z0-9][a-z0-9_-]*)\.apps\.googleusercontent\.com$/i.exec(googleIosClient ?? '')?.[1];
  if (googleIosClientPrefix) {
    plugins.push(['@react-native-google-signin/google-signin', {
      iosUrlScheme: `com.googleusercontent.apps.${googleIosClientPrefix}`,
    }]);
  }

  return {
    ...config,
    plugins,
    name: config.name ?? 'MemoPal',
    slug: config.slug ?? 'memopal-v2',
    version: configuredVersion || config.version || '1.0.0',
    extra: {
      ...config.extra,
      buildEnvironment,
    },
  };
};
