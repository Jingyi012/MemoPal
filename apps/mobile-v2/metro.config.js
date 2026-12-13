const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

// get default config
const config = getDefaultConfig(projectRoot);
// Use the recursive Watchman backend instead of one fs.watch per directory on
// Windows. Large workspace trees can otherwise exhaust local file handles.
if (process.platform === 'win32') {
  config.resolver.useWatchman = process.env.CI !== '1';
  config.maxWorkers = 1;
}
// Resolve hoisted dependencies and shared contracts without watching the other apps.
config.watchFolders = [path.join(workspaceRoot, 'node_modules'), path.join(workspaceRoot, 'shared')];
const existingBlockList = [config.resolver.blockList].flat().filter(Boolean);
config.resolver.blockList = [
  ...existingBlockList,
  /[/\\]apps[/\\](?:mobile|memopal-journey|admin|api)[/\\]/,
  /[/\\]apps[/\\]mobile-v2[/\\](?:android|ios|dist)[/\\]/,
  /[/\\]docs[/\\]Build MemoPal UI v2[/\\]/,
];

// set your alias
config.resolver.extraNodeModules = {
  '@': path.resolve(projectRoot, 'src'), // point "@" to src
  react: path.resolve(projectRoot, 'node_modules', 'react'),
  'react-dom': path.resolve(projectRoot, 'node_modules', 'react-dom'),
};

// wrap with NativeWind
module.exports = withNativeWind(config, { input: './global.css' });
