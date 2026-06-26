const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add 'wasm' to the list of file extensions that Metro considers "assets"
config.resolver.assetExts.push('wasm');

module.exports = config;