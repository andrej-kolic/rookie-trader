# AGENTS.md

Kraken trading front end in a pnpm + Turborepo monorepo. Start with [README.md](README.md), [docs/features.md](docs/features.md) and [docs/architecture.md](docs/architecture.md).

## Commands

- `pnpm quality-checks` — dependencies, unused code, agent files, links, format, types, lint and tests; run before proposing a commit.
- `pnpm e2e` — build the app on fake data, open it in a browser and run the E2E tests: [docs/template/e2e.md](docs/template/e2e.md).
- `pnpm check:size` — build the three apps and check their size limits: [docs/template/bundle-size.md](docs/template/bundle-size.md).
- `pnpm check:format`, `pnpm format:code` — oxfmt, including Markdown.
- `pnpm dev:app` — run the app on the bundler set by `BUNDLER` in `.env`: `web-vite`, `web-rspack` or `web-esbuild`.

Use Node 26 (`nvm use`), as in `.nvmrc` and CI.

## Monorepo conventions

- Scope work with `pnpm --filter <pkg> <script>`.
- Internal packages use the `@repo/` prefix and `workspace:*`.
- Extend `@repo/typescript-config` and `@repo/oxlint-config`.
- A package uses another only through its declared dependencies and `exports`, never by path.
- An external dependency used by two or more packages gets its version in the `pnpm-workspace.yaml` catalog and `catalog:` in each `package.json`. One used by a single package is pinned in that package, unless it must match a catalog entry's version (`@playwright/test` matches `playwright-core`, `turbo` matches `@turbo/gen`).
- Commit messages and PR titles: Conventional Commits, subject starts lowercase, header at most 72 characters (aim for 50). The `commit-msg` hook and the `Verify: Commits` workflow check them; rules in `commitlint.config.js`.

## Pick a tool to check the app

- **Logic or data**, no browser needed: `pnpm test`.
- **A state**, what the page is once it has settled, or what a click leads to: `x-browser-validation` skill.
- **A process**, anything that changes or takes time (loading, network): `x-browser-capture` skill. It only records.
- **A guard**, what must keep working after this change: an E2E test in `packages/e2e`, `pnpm e2e`.
- **The user's own browser**, when the check needs their login or open tabs: the browser extension (`mcp__claude-in-chrome__*`).

Override the browser target with `TARGET_URL`, never `PORT`, and never put it in `.env`: [docs/template/app-url.md](docs/template/app-url.md).

## Where documentation goes

1. **Repo (`README.md`, `docs/`)** — what the code does now: features and architecture. Update it in the same change as the behavior it describes.
2. **`docs/template/`** — the docs of the template repo, [turborepo-react-starter](https://github.com/andrej-kolic/turborepo-react-starter), some about parts that are not in this repo. Never add this project's own text there: [T0033-no-project-text-in-template-docs](docs/template/decisions/T0033-no-project-text-in-template-docs.md).
3. **Vault (via [grounder](https://github.com/andrej-kolic/grounder))** — plans, decisions and their alternatives, investigations, status. Nothing dated or speculative goes in the repo.

Last sync from turborepo-react-starter: commit `1db658d`, 2026-12-27T22:52:00Z. How to sync: [docs/template/sync.md](docs/template/sync.md).

If this project is linked (`grounder status` shows `Linked: yes`):

- `grounder plan <text>` for a plan or roadmap, `grounder note <text>` for a decision or investigation, `grounder handoff <text>` at the end of a session.
- `grounder search <query>` before planning work, to find earlier decisions.
- `grounder path notes|plans|logs` prints where each lives; don't hard-code vault paths.

If grounder is not set up, keep plans in chat and ask where to save them.

## Agent config

[rulesync](https://github.com/dyoshikawa/rulesync) generates the files in `.claude/` and `.cursor/` from two sources. Never edit the generated files.

- **`.rulesync/`** in this repo: rules, skills, commands and `mcp.json`. After a change, run `pnpm sync:agents` and commit the result.
- **The [playbook](https://github.com/andrej-kolic/playbook) repo**, at the commit pinned in `rulesync.lock`: the `code-comments`, `concision`, `conversation-style`, `decisions`, `documentation`, `git`, `security` and `testing` rules. Move to the latest with `pnpm rules:update` and commit the result.

After cloning, run `pnpm rules:install` once. `pnpm check:agents` fails when a generated file differs from its source.
