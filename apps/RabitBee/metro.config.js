const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

const projectRoot = __dirname;

module.exports = mergeConfig(getDefaultConfig(projectRoot), {
  resetCache: true,
  watchFolders: [
    path.resolve(projectRoot, 'src'),   // only add folders that EXIST
  ],
  transformer: {
    unstable_allowRequireContext: true,
  },
});
