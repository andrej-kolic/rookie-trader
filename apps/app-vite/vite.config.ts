import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import util from 'util';
import path from 'path';

const debuglog = util.debuglog('app-vite');

import { loadEnvironmentVariables } from '@repo/dev-tools/config/environment';
import { webPublic, webEnvDir } from '@repo/dev-tools/config/paths';
import pkg from './package.json' with { type: 'json' };

// NOTE on environments: Vite's mode should be set to the same as
// BUILD_ENVIRONMENT

const buildEnvironment = process.env.BUILD_ENVIRONMENT;
if (!buildEnvironment) {
  const errorMsg =
    'BUILD_ENVIRONMENT environment variable is not set. ' +
    'If you are running locally, edit .env file and run task from project root. ' +
    'IF on CI/CD, set the variable in your pipeline.';
  throw new Error(errorMsg);
}

export default defineConfig((configEnv) => {
  // Vite's configEnv.mode should be set to the same as BUILD_ENVIRONMENT
  debuglog('configEnv:', configEnv);

  const environmentVariables = loadEnvironmentVariables({
    envDir: webEnvDir,
    buildEnvironment,
    customEnvVars: {
      BUNDLER: 'app-vite',
      MODE: configEnv.mode,
      // Vite sets NODE_ENV before it loads this file, and takes its own PROD
      // from it.
      PROD: process.env.NODE_ENV === 'production',
    },
  });

  debuglog('Runtime environment Variables:', environmentVariables);

  return {
    base: '', // generate relative paths

    // loadEnvironmentVariables has already read the .env files, as it does for
    // the other bundlers. It puts the values into process.env, where Vite
    // finds them for %APP_REACT_TITLE% in index.html. After changing a .env
    // file, stop the dev server and start it again. Pressing "r" is not enough,
    // because process.env still holds the old values.
    envDir: false,
    envPrefix: 'APP_REACT',
    // Vite replaces only single keys, such as import.meta.env.BUNDLER, not the
    // whole import.meta.env object.
    define: Object.fromEntries(
      Object.entries(environmentVariables).map(([key, value]) => [
        `import.meta.env.${key}`,
        JSON.stringify(value),
      ]),
    ),

    plugins: [react(), tailwindcss()],

    publicDir: webPublic,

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
