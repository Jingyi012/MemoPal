import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { expo } = JSON.parse(readFileSync(new URL('../../apps/mobile/app.json', import.meta.url)));
const version = process.env.MEMOPAL_APP_VERSION?.trim() || expo.version;
const metadata = readFileSync(0, 'utf8');

switch (process.argv[2]) {
  case 'android': {
    const header = metadata.match(/^package: (.+)$/m)?.[1];
    assert.equal(header?.match(/name='([^']+)'/)?.[1], expo.android.package, 'Android package');
    assert.equal(header?.match(/versionName='([^']+)'/)?.[1], version, 'Android version');
    assert.equal(metadata.match(/^application-label:'(.+)'$/m)?.[1], expo.name, 'Android label');
    break;
  }
  case 'ios': {
    const info = JSON.parse(metadata);
    assert.equal(info.CFBundleIdentifier, expo.ios.bundleIdentifier, 'iOS bundle identifier');
    assert.equal(info.CFBundleDisplayName, expo.name, 'iOS display name');
    assert.equal(info.CFBundleShortVersionString, version, 'iOS version');
    assert.ok(info.CFBundleURLTypes?.some(type => type.CFBundleURLSchemes?.includes(expo.scheme)),
      'Missing iOS deep link scheme');
    break;
  }
  default:
    throw new Error('Expected android or ios');
}
console.log(`Verified ${expo.name} ${version} (${process.argv[2]})`);
