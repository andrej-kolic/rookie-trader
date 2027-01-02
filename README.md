# Rookie Trader

Live Kraken market data and your Kraken account in one browser page, built as a TypeScript monorepo.

![Rookie Trader Application](docs/rookie-screenshot.png)

## 📖 Overview

Pick a market to see its live ticker, order book and candlestick chart. Sign in with a Kraken API key to see your balances, open orders and recent trades. The same app is built with Vite, Rspack and esbuild, and its UI components are developed in Storybook.

Placing and cancelling orders is not built yet.

- [Features](docs/features.md): what each part of the page shows and where its data comes from.
- [Architecture](docs/architecture.md): code layers, live data handling, and how sign-in works.
- [Template docs](docs/template/features.md): the tooling this repo takes from [turborepo-react-starter](https://github.com/andrej-kolic/turborepo-react-starter). They also describe parts that are not here.

## 🚀 Tech Stack

- **Monorepo**: Managed with [Turborepo](https://turbo.build/) and [pnpm workspaces](https://pnpm.io/workspaces).
- **Languages**: 100% [TypeScript](https://www.typescriptlang.org/).
- **Frontend**: React.
- **Component Development**: [Storybook](https://storybook.js.org/) for UI component development and testing.
- **Bundlers**: Vite, Rspack, and esbuild (demonstrating multiple build strategies).
- **Infrastructure**: AWS (CloudFormation) and Netlify.

## 🛠 Prerequisites

- **Node.js**: (Check `.nvmrc` for version)
- **pnpm**: the version in `packageManager` in [`package.json`](package.json)

## 🏁 Getting Started

1. **Install dependencies and fetch the agent rules:**

   ```bash
   pnpm install
   pnpm rules:install
   ```

2. **Environment Setup:**
   Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

3. **Start Development Server:**
   To start all apps:

   ```bash
   pnpm dev
   ```

   To start a specific app (e.g., using vite):

   ```bash
   BUNDLER=web-vite pnpm dev:app
   ```

## 📂 Project Structure

### Apps

- **`web-esbuild`**: Main application bundled with esbuild.
- **`web-vite`**: Main application bundled with Vite.
- **`web-rspack`**: Main application bundled with Rspack.
- **`ui-storybook`**: Storybook development environment for the UI library.

### Packages

- **`browser-tools`**: CLI that checks the running page (`pnpm browser snapshot`, `validate`, `read`): [commands](packages/browser-tools/README.md).
- **`browser-capture`**: CLI that records network requests, traces and load speed (`pnpm capture`): [commands](packages/browser-capture/README.md).
- **`client-types`**: The list of `APP_REACT_*` variables a build accepts, and their types.
- **`commons`**: The logger every package uses (built with tsdown).
- **`core`**: Everything that needs no React or browser: Kraken's streams, backend calls, models and stores.
- **`dev-tools`**: Loads and checks the environment variables for the bundlers, checks their builds, and finds the running app's address.
- **`e2e`**: Playwright tests that open a build of the app in a browser, on fake data.
- **`@repo/ui`**: Shared React component library.
- **`@repo/oxlint-config`**: Shared oxlint configurations.
- **`@repo/typescript-config`**: Shared TypeScript configurations.
- **`web`**: The React app, which the three apps above bundle.

### Infrastructure

- **`infra/aws`**: CloudFormation templates for AWS deployment (CloudFront, S3, ACM).
- **`infra/netlify`**: Scripts and tools for Netlify deployment.

## 📜 Scripts

### Development

- `pnpm dev`: Start all applications in development mode.
- `pnpm dev:app`: Start a specific app (requires `BUNDLER` env var, e.g., `BUNDLER=web-vite pnpm dev:app`).
- `pnpm dev:ui`: Start Storybook development server.

### Preview

- `pnpm preview`: Preview all production builds locally.
- `pnpm preview:app`: Preview a specific app build (requires `BUNDLER` env var).
- `pnpm preview:ui`: Preview Storybook build.

### Build

- `pnpm build`: Build all apps and packages.
- `pnpm build:app`: Build a specific app (requires `BUNDLER` env var).
- `pnpm build:ui`: Build Storybook.

### Code Quality

- `pnpm lint`: Run oxlint across the workspace.
- `pnpm lint:app`: Lint a specific app and its dependencies (requires `BUNDLER` env var).
- `pnpm lint:ui`: Lint Storybook and its dependencies.
- `pnpm check:type`: Run TypeScript type checking.
- `pnpm check:format`: Check code formatting with oxfmt.
- `pnpm format:code`: Format code with oxfmt.

### Testing

- `pnpm test`: Run all tests.
- `pnpm test:watch`: Run tests in watch mode.
- `pnpm e2e`: Build the app set by `BUNDLER`, open it in a browser and run the E2E tests. First run `pnpm --filter @repo/e2e install:browsers` once: [details](docs/template/e2e.md).

### Dependencies Management

- `pnpm check:dependencies`: Check dependency versions are in sync with syncpack.
- `pnpm update:dependencies`: Pick newer dependency versions from a list.
- `pnpm format:dependencies`: Auto-fix dependency issues with sherif.
- `pnpm check:audit`: Report known security problems in dependencies.

### Quality Checks

- `pnpm check:page-split`: Build the three apps and check that each page loads in its own file.
- `pnpm check:size`: Build the three apps and check their size limits.
- `pnpm check:env-guards`: Build the three apps and check that switched-off code, such as error reporting, is not in them.
- `pnpm quality-checks`: Run every check below, plus dependency versions, format, types, lint and tests.
- `pnpm check:unused`: Find unused files, dependencies and exports with Knip.
- `pnpm check:links`: Find broken links between Markdown files, except in `docs/template/`.
- `pnpm check:agents`: Check that the generated agent files match their sources.

### Browser Checks

- `pnpm browser:ensure-app`: Start the app if it is not running, and print its address.
- `pnpm browser:setup`: Start Chrome for the commands below.
- `pnpm browser snapshot`: Print what the page shows; `validate`, `read`, `eval` and `screenshot` check parts of it.
- `pnpm capture record-trace`: Record what happens on the page over time.

### Deployment

- `pnpm deploy:aws`: Build and deploy to AWS (requires `BUILD_ENVIRONMENT` env var).
- `pnpm deploy:netlify`: Build and deploy to Netlify.

### Agent Rules

The agent files in `.claude/` and `.cursor/` are generated from `.rulesync/` and the `andrej-kolic/playbook` repo, and committed: see [`AGENTS.md`](AGENTS.md#agent-config).

- `pnpm sync:agents`: Generate them again after a change in `.rulesync/`.

- `pnpm rules:install`: Regenerate the committed rules from the playbook commit pinned in `rulesync.lock`.
- `pnpm rules:outdated`: Report whether a newer playbook commit exists.
- `pnpm rules:update`: Move to the latest playbook rules; commit the result.

### Maintenance

- `pnpm clear:cache`: Clear pnpm cache and all node_modules directories.
- `pnpm clear:output`: Clear build outputs across all packages.

## 🐛 Debugging

To debug the application in Chrome:

1. Open Chrome with remote debugging enabled, in a profile of its own:

   ```bash
   pnpm chrome:debug
   ```

   `pnpm chrome:debug --stop` closes it.

2. Use the VS Code debugger to attach to the process.
   See [VS Code React Debugging](https://code.visualstudio.com/docs/nodejs/reactjs-tutorial#_debugging-react) for more details.

## 🤝 Contributing

Issues and pull requests are welcome: see [`CONTRIBUTING.md`](CONTRIBUTING.md). Report security problems as described in [`SECURITY.md`](SECURITY.md).

## 📄 License

[MIT](LICENSE), except `infra/aws`, which is based on an AWS sample and stays under [Apache-2.0](infra/aws/LICENSE).
