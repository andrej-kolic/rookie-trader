import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import util from 'util';
import path from 'path';

const debuglog = util.debuglog('app-vite');

import { appCorePublic, appCoreEnvDir } from '@repo/dev-tools/config/paths';
import pkg from './package.json' with { type: 'json' };

// NOTE on environments: Vite's mode should be set to the same as
// BUILD_ENVIRONMENT

if (!process.env.BUILD_ENVIRONMENT) {
  const errorMsg =
    'BUILD_ENVIRONMENT environment variable is not set. ' +
    'If you are running locally, edit .env file and run task from project root. ' +
    'IF on CI/CD, set the variable in your pipeline.';
  throw new Error(errorMsg);
}

export default defineConfig((configEnv) => {
  // Vite's configEnv.mode should be set to the same as BUILD_ENVIRONMENT
  debuglog('configEnv:', configEnv);

  return {
    base: '', // generate relative paths

    // do not use loadEnvironmentVariables from
    // '@repo/dev-tools/config/environment', but Vite's native mechanism
    // behavior is same as in getEnvVariables()
    // NOTE: alternatively use loadEnvironmentVariables for consistency across
    // all apps
    envDir: appCoreEnvDir,
    envPrefix: 'APP_REACT',
    define: {
      'import.meta.env.BUNDLER': JSON.stringify('app-vite'),
      'import.meta.env.BUILD_ENVIRONMENT': JSON.stringify(
        process.env.BUILD_ENVIRONMENT,
      ),
      // Polyfill process.env for ts-kraken which imports dotenv
      // 'process.env': {},
    },

    plugins: [react(), tailwindcss()],

    publicDir: appCorePublic,

    server: { port: pkg.devPort },
    preview: { port: pkg.previewPort },

    resolve: {
      alias: {
        // Polyfill Node.js modules that ts-kraken tries to import but doesn't
        // actually need in browser
        dotenv: path.resolve(import.meta.dirname, 'src/polyfills/empty.js'),
        // Replace Node.js 'ws' module with browser's native WebSocket
        ws: path.resolve(import.meta.dirname, 'src/polyfills/ws.js'),
        // Polyfill crypto module (used by ts-kraken for private API, not needed
        // in browser)
        crypto: path.resolve(import.meta.dirname, 'src/polyfills/crypto.js'),
      },
    },

    // TODO: remove, added for readable output
    // build: {
    //   minify: false,
    //   rollupOptions: {
    //     // external: ["react", "react-dom", "react/jsx-runtime"],
    //     treeshake: false,
    //   },
    // },
  };
});
