const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// packages/shared (plain TypeScript, also used by apps/web) lives outside this project.
const sharedRoot = path.resolve(__dirname, "../../packages/shared");
config.watchFolders = [...(config.watchFolders ?? []), sharedRoot];

module.exports = withNativeWind(config, { input: "./global.css" });
