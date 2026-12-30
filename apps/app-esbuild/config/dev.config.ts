import * as esbuild from 'esbuild';
import { copy } from 'esbuild-plugin-copy';
import { tailwindPlugin } from '@repo/dev-tools/config/esbuild-tailwind';
import { loadEnvironmentVariables } from '@repo/dev-tools/config/environment';
import { appCoreEnvDir } from '@repo/dev-tools/config/paths';
import util from 'util';
import { fileURLToPath } from 'url';
import path from 'path';
import pkg from '../package.json' with { type: 'json' };

const debuglog = util.debuglog('app-esbuild');

if (!process.env.BUILD_ENVIRONMENT) {
  const errorMsg =
    'BUILD_ENVIRONMENT environment variable is not set. ' +
    'If you are running locally, edit .env file and run task from project root. ' +
    'IF on CI/CD, set the variable in your pipeline.';
  throw new Error(errorMsg);
}

const DEV_DIR = 'dev';
const publicDir = path.join(
  path.dirname(
    path.dirname(fileURLToPath(import.meta.resolve('@repo/app-core'))),
  ),
  'public',
  '**',
  '*',
);

const environmentVariables = loadEnvironmentVariables({
  envDir: appCoreEnvDir,
  buildEnvironment: process.env.BUILD_ENVIRONMENT,
  customEnvVars: {
    BUNDLER: 'app-esbuild',
    MODE: 'N/A', // esbuild does not have modes like vite/webpack,
  },
});

debuglog('Runtime environment Variables:', environmentVariables);

async function dev() {
  const ctx = await esbuild.context({
    entryPoints: ['src/index.tsx'],
    bundle: true,
    outdir: DEV_DIR,
    metafile: true,
    sourcemap: true,
    loader: {
      '.webp': 'file',
      '.svg': 'file',
      '.woff': 'file',
      '.woff2': 'file',
    },
    format: 'esm',
    logLevel: 'info',
    alias: {
      // Polyfill Node.js modules that ts-kraken tries to import but doesn't
      // actually need in browser
      dotenv: './src/polyfills/empty.js',
      // Replace Node.js 'ws' module with browser's native WebSocket
      ws: './src/polyfills/ws.js',
      // Polyfill crypto module (used by ts-kraken for private API, not needed
      // in browser)
      crypto: './src/polyfills/crypto.js',
    },
    plugins: [
      tailwindPlugin(),
      copy({
        resolveFrom: 'cwd',
        assets: {
          from: [publicDir],
          to: [DEV_DIR],
        },
        watch: true, // Enable watching for dev mode
      }),
    ],
    define: {
      'import.meta.env': JSON.stringify(environmentVariables),
    },
  });

  await ctx.watch();

  const { hosts, port } = await ctx.serve({
    servedir: DEV_DIR,
    port: pkg.devPort,
  });

  debuglog(`Dev server running at: http://${hosts[0]}:${String(port)}`);
}

void dev();
