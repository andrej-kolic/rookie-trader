import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEV_TOOLS_CONFIG_DIR = path.dirname(fileURLToPath(import.meta.url));

/** Monorepo root (`packages/dev-tools/config` → three levels up). */
const workspaceRoot = path.resolve(DEV_TOOLS_CONFIG_DIR, '../../..');

const __dirname = process.cwd();

const pathResolve = (pathEntry: string) => path.resolve(__dirname, pathEntry);

const webPublic = pathResolve('./node_modules/@repo/web/public');
const distPath = pathResolve('./dist');
const webEnvDir = pathResolve('./node_modules/@repo/web/');

export { webPublic, webEnvDir, distPath, workspaceRoot };
