const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const webStubs = {
  'react-native-maps': path.resolve(__dirname, 'lib/maps.web.tsx'),
  '@stripe/stripe-react-native': path.resolve(__dirname, 'lib/stripe.web.ts'),
};

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Expo Router and the app must share the mobile workspace's React runtime.
  if (/^react(?:-dom)?(?:\/|$)/.test(moduleName)) {
    return context.resolveRequest({ ...context, originModulePath: __filename }, moduleName, platform);
  }
  if (platform === 'web' && webStubs[moduleName]) {
    return { type: 'sourceFile', filePath: webStubs[moduleName] };
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

// Metro must be able to follow a workspace's linked dependency directories.
const fs = require('fs');
for (const dir of [path.join(__dirname, 'node_modules'), path.resolve(__dirname, '../../node_modules')]) {
  if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink()) {
    const target = fs.realpathSync(dir);
    config.watchFolders = [...new Set([...(config.watchFolders || []), target])];
    config.resolver.nodeModulesPaths = [...(config.resolver.nodeModulesPaths || []), target];
  }
}
module.exports = config;
