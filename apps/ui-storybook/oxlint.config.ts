import { defineConfig } from 'oxlint';
import base from '@repo/oxlint-config/base';

export default defineConfig({
  ...base,
  overrides: [
    ...(base.overrides ?? []),
    {
      // Storybook asks for every required prop in `args`, also when the story
      // renders the component itself: `args: {} as MarketSelectorProps`.
      files: ['src/stories/**'],
      rules: { 'typescript/no-unsafe-type-assertion': 'off' },
    },
  ],
});
