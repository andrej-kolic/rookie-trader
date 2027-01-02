import { defineConfig } from 'oxlint';
import react from '@repo/oxlint-config/react';

export default defineConfig({
  ...react,
  rules: {
    ...react.rules,
    // `<output>` may hold only inline content, and these status regions hold
    // blocks; `<dialog>` keeps its own open state, which React sets here.
    'jsx-a11y/prefer-tag-over-role': 'off',
    // react-virtuoso takes its rows and header as render functions.
    'react/no-unstable-nested-components': ['error', { allowAsProps: true }],
  },
  overrides: [
    ...(react.overrides ?? []),
    {
      // Files the shadcn CLI writes stay as it writes them, so an update is
      // not a hand merge. They export class variants beside the component
      // (`buttonVariants` in button.tsx) and start with
      // `import * as React from 'react'`.
      files: ['src/shadcn/**'],
      rules: {
        'react/only-export-components': 'off',
        'no-restricted-imports': 'off',
      },
    },
    {
      // The package's entry file exports hooks and class names beside the
      // components, and `tab` styles the header links as well as `Tab`.
      files: ['src/index.tsx', 'src/Tab/index.tsx'],
      rules: { 'react/only-export-components': 'off' },
    },
  ],
});
