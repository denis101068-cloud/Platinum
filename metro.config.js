const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Local HTML assets are loaded by react-native-webview.
config.resolver.assetExts.push('html');
config.resolver.assetExts.push('css');

module.exports = config;
