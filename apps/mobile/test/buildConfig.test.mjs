import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import configure from '../app.config.ts';
import { allowsLocalPreview, isLocalPreviewAccount } from '../src/core/dev/localPreviewMode.ts';
const config = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
test('client-only preview is disabled in release even when the flag is enabled', () => {
  assert.equal(allowsLocalPreview(false, 'true'), false);
  assert.equal(allowsLocalPreview(true, ' TRUE '), true);
  assert.equal(allowsLocalPreview(true, 'false'), false);
  assert.equal(allowsLocalPreview(true, undefined), false);
  assert.equal(isLocalPreviewAccount(true, 'local-preview-user'), true);
  assert.equal(isLocalPreviewAccount(true, 'real-user'), false);
  assert.equal(isLocalPreviewAccount(false, 'local-preview-user'), false);
});
function properties(result) {
  return result.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-build-properties'
  )[1];
}
test('normal release retains platform packaging and enables code and resource shrinking', () => {
  const old = process.env.MEMOPAL_COMPACT_APK;
  try {
    delete process.env.MEMOPAL_COMPACT_APK;
    const result = configure({ config });
    const props = properties(result);
    assert.equal(props.android.enableMinifyInReleaseBuilds, true);
    assert.equal(props.android.enableShrinkResourcesInReleaseBuilds, true);
    assert.equal(props.android.enableBundleCompression, true);
    assert.equal(props.android.useLegacyPackaging, false);
    assert.match(props.android.extraProguardRules, /-keep class .*\.NotificationContent \{/);
    assert.match(props.android.extraProguardRules, /private void writeObject\(java\.io\.ObjectOutputStream\);/);
    assert.match(props.android.extraProguardRules, /private void readObject\(java\.io\.ObjectInputStream\);/);
    assert.equal(props.ios.deploymentTarget, '16.0');
    assert.equal(
      result.plugins.some((plugin) => plugin === './plugins/withChineseMlkitOcr'),
      true
    );
  } finally {
    if (old === undefined) delete process.env.MEMOPAL_COMPACT_APK;
    else process.env.MEMOPAL_COMPACT_APK = old;
  }
});
test('compact APK mode enables legacy packaging', () => {
  const old = process.env.MEMOPAL_COMPACT_APK;
  try {
    process.env.MEMOPAL_COMPACT_APK = '1';
    assert.equal(properties(configure({ config })).android.useLegacyPackaging, true);
  } finally {
    if (old === undefined) delete process.env.MEMOPAL_COMPACT_APK;
    else process.env.MEMOPAL_COMPACT_APK = old;
  }
});

test('MemoPal retains its native identity and EAS association', () => {
  const result = configure({ config });
  assert.equal(result.name, 'MemoPal');
  assert.equal(config.version, JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
  assert.equal(result.android.package, 'com.memopal.v2');
  assert.equal(result.ios.bundleIdentifier, 'com.memopal.v2');
  assert.equal(result.scheme, 'memopal-v2');
  assert.equal(result.extra.eas.projectId, '223d42ef-2284-4787-ac35-3f7e1d58a400');
});

test('MemoPal registers a Google iOS callback only for a complete configured client ID', () => {
  const key = 'EXPO_PUBLIC_GOOGLE_OAUTH_IOS_CLIENT_ID';
  const previous = process.env[key];
  const googlePlugin = () => configure({ config }).plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === '@react-native-google-signin/google-signin'
  );
  try {
    for (const invalidId of ['', '.apps.googleusercontent.com', 'example.bad.apps.googleusercontent.com']) {
      process.env[key] = invalidId;
      assert.equal(googlePlugin(), undefined);
    }
    process.env[key] = '123456-v2-fixture.apps.googleusercontent.com';
    assert.equal(googlePlugin()[1].iosUrlScheme, 'com.googleusercontent.apps.123456-v2-fixture');
  } finally {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  }
});

test('MemoPal speech recognition declares focused microphone and recognition permissions', () => {
  assert.ok(configure({ config }).android.permissions.includes('android.permission.RECORD_AUDIO'));
  const plugin = configure({ config }).plugins.find(
    (value) => Array.isArray(value) && value[0] === 'expo-speech-recognition'
  );
  assert.ok(plugin);
  assert.match(plugin[1].microphonePermission, /practise words and record spoken assignments/);
  assert.match(plugin[1].speechRecognitionPermission, /speaking practice/);
  assert.deepEqual(plugin[1].androidSpeechServicePackages, ['com.google.android.googlequicksearchbox', 'com.google.android.tts']);
});

test('MemoPal resolves bundled launch and Momo art from shared assets', () => {
  const root = new URL('../../../shared/assets/', import.meta.url);
  const app = new URL('../', import.meta.url);
  for (const path of [config.icon, config.android.adaptiveIcon.foregroundImage, config.web.favicon]) {
    const file = new URL(path, app);
    assert.ok(file.href.startsWith(root.href));
    assert.ok(readFileSync(file).length > 0);
  }
  for (const file of ['mobile.ts', 'momoPortraits.ts']) {
    const manifest = readFileSync(new URL(file, root), 'utf8');
    const files = [...manifest.matchAll(/require\('([^']+)'\)/g)];
    assert.ok(files.length);
    for (const [, path] of files) assert.ok(readFileSync(new URL(path, root)).length);
  }
});
