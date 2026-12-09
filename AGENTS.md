# Working on t3core-cli

`t3core-cli` is an interactive Tic Tac Toe CLI built with Ink. Read
[ARCHITECTURE.md](ARCHITECTURE.md) for module responsibilities and data flow,
and [CONTRIBUTING.md](CONTRIBUTING.md) for setup and verification. The root
`index.ts` is the npm command's entry point.

- Use Node.js from `.nvmrc` and Yarn from `packageManager`. Use
  `yarn install --frozen-lockfile` to reproduce CI dependencies. Update
  `package.json` and `yarn.lock` together for dependency changes.
- Run `yarn hooks:install` for local Git checks. Use Conventional Commit
  messages and PR titles; see [the commit guide](CONTRIBUTING.md#local-git-checks-and-commit-messages).
  Releases follow [Publishing to npm](.github/PUBLISHING.md).
- Keep terminal rendering and input in the UI. Route changes to game state
  through the game engine adapter, and keep persistence in the settings
  repository. Use the navigation wrapper in `src/navigation`.
- Follow the [Rules of React](https://react.dev/reference/rules) enforced by
  `eslint-plugin-react-hooks`. Fix reported code instead of disabling rules
  inline. Prefer validation and narrowing to unchecked casts or non-null
  assertions.
- Write code comments and developer documentation in English. Edit sources,
  not the generated `dist`.
- When flags, shortcuts, or settings change, check the corresponding help,
  README, and relevant tests. For keyboard changes, check the active screen
  and any competing input handlers.
- Run `yarn lint`, `yarn ts:check`, and the relevant Vitest suites for code
  changes. Use `yarn package:check` for changes to the command's entry point,
  flags, packaging, or runtime dependencies.
