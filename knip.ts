import type { KnipConfig } from 'knip';

// The bundler configs swap Node modules ts-kraken imports for these files, by
// path: `ws: './src/polyfills/ws.js'`.
const polyfills = 'src/polyfills/*.js';

export default {
  // Code kept on purpose with no user yet: `@deprecated` when a replacement
  // exists, `@unused` when none does.
  tags: ['-deprecated', '-unused'],
  workspaces: {
    '.': {
      // Run by the `browser:ensure-app` script through dev-tools-app-target,
      // which knip can't follow.
      entry: ['scripts/ensure-app.js'],
      // Its bin runs through dev-tools-app-target in the `capture` script.
      ignoreDependencies: ['@repo/browser-capture'],
    },
    'apps/app-esbuild': {
      entry: ['src/index.tsx', polyfills],
    },
    'apps/app-vite': {
      entry: [polyfills],
    },
    'apps/app-webpack': {
      entry: [polyfills],
      // Named as a string in postcss-loader's options.
      ignoreDependencies: ['@tailwindcss/postcss'],
      webpack: { config: ['config/webpack.config.ts'] },
    },
    'infra/netlify': {
      // Run by tools/deploy-netlify.sh, which knip can't follow.
      ignoreDependencies: ['netlify-cli'],
    },
    'packages/core': {
      // Kept with their @deprecated functions; nothing imports the files.
      ignore: [
        'src/markets/trading-pair-api.ts',
        'src/markets/trading-pair-mapper.ts',
      ],
    },
    'packages/dev-tools': {
      // bin/app-target.js loads it by file name through run-ts.js.
      entry: ['bin/*.ts'],
    },
    'packages/web': {
      // Only named in tests, in vi.mock('ts-kraken'), which knip can't follow.
      ignoreDependencies: ['ts-kraken'],
    },
  },
} satisfies KnipConfig;
