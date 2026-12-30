import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEV_TOOLS_CONFIG_DIR = path.dirname(fileURLToPath(import.meta.url));

/** Monorepo root (`packages/dev-tools/config` → three levels up). */
const workspaceRoot = path.resolve(DEV_TOOLS_CONFIG_DIR, '../../..');

const __dirname = process.cwd();

const pathResolve = (pathEntry: string) => path.resolve(__dirname, pathEntry);

const appCorePublic = pathResolve('./node_modules/@repo/app-core/public');
const distPath = pathResolve('./dist');
const appCoreEnvDir = pathResolve('./node_modules/@repo/app-core/');

export { appCorePublic, appCoreEnvDir, distPath, workspaceRoot };
