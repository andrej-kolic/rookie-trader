/**
 * Types the `import.meta.env` keys that every bundler here sets, from the
 * schema that the build checks them against.
 * A package that reads them loads this file with
 * `/// <reference types="@repo/client-types/env" />`.
 */
// The type is imported inline, because a top-level import would make this file
// a module, and ImportMetaEnv would stop being global.
type RepoBundlerEnv = Readonly<
  Omit<import('./env-schema').EnvironmentVariables, 'MODE'>
>;

// The name is the one vite/client uses, so that the two declarations merge.
interface ImportMetaEnv extends RepoBundlerEnv {
  // This is not readonly, because vite/client declares it this way and merged
  // declarations must match.
  MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
