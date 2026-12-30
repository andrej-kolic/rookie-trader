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
      // The package's entry file exports hooks and class names beside the
      // components, and `tab` styles the header links as well as `Tab`.
      files: ['src/index.tsx', 'src/Tab/index.tsx'],
      rules: { 'react/only-export-components': 'off' },
    },
  ],
});
