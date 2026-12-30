import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEV_TOOLS_CONFIG_DIR = path.dirname(fileURLToPath(import.meta.url));

/** Monorepo root (`packages/dev-tools/config` → three levels up). */
const workspaceRoot = path.resolve(DEV_TOOLS_CONFIG_DIR, '../../..');

const __dirname = process.cwd();

const pathResolve = (pathEntry: string) => path.resolve(__dirname, pathEntry);

// These don't depend on the current folder, because knip loads the apps'
// bundler configs from the monorepo root.
const webEnvDir = path.join(workspaceRoot, 'packages/web');
const webPublic = path.join(webEnvDir, 'public');
const distPath = pathResolve('./dist');

export { webPublic, webEnvDir, distPath, workspaceRoot };
