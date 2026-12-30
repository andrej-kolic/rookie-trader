import { defineConfig } from 'oxlint';
import react from '@repo/oxlint-config/react';

export default defineConfig({
  ...react,
  rules: {
    ...react.rules,
    // `<output>` may hold only inline content, and these status regions hold
    // blocks; `<dialog>` keeps its own open state, which React sets here.
    'jsx-a11y/prefer-tag-over-role': 'off',
  },
});
