# Architecture

`t3core-cli` is an interactive Tic Tac Toe game for the terminal. It renders
with [Ink](https://github.com/vadimdemedes/ink) (React for the terminal),
navigates between screens with a memory router, and delegates game rules,
turns and AI moves to [t3core](https://github.com/TenGosc007/t3core) through
one adapter. The [guides in `docs/`](docs/README.md) describe the user-facing
controls, flags and settings; [CONTRIBUTING.md](CONTRIBUTING.md) covers setup
and verification.

## Startup

```mermaid
flowchart LR
    Bin[index.ts] -->|sets NODE_ENV, dynamic import| Main[src/main.tsx]
    Main --> Init[appInit: load settings and records, apply flags]
    Main --> App[App: Layout + MemoryRouter]
    App --> Screens[screens]
```

1. [`index.ts`](index.ts) is the `bin` entry. It defaults `NODE_ENV` to
   `production` before React loads, then imports the app dynamically. The
   bundle keeps the app in a separate chunk, so a static import cannot be
   hoisted above that line.
2. [`src/main.tsx`](src/main.tsx) prints the usage or the version when
   `--help` or `--version` is the only argument. Otherwise it clears the
   terminal, runs [`appInit`](src/utils/appInit.ts) and renders `<App>` in
   `StrictMode`.
   StrictMode checks run only in the development build that `yarn start`
   and `yarn dev` select.
3. `appInit` loads saved settings and records, then applies CLI flags
   ([`utils/cli.ts`](src/utils/cli.ts), a small parser over `process.argv`) to
   the settings store.
4. [`App`](src/App.tsx) wraps a `MemoryRouter` in the shared `Layout`. The
   `--screen` flag selects its initial screen through
   [`resolveScreen`](src/navigation/resolveScreen.ts), and `getInitialEntries`
   in [`setupFlow.ts`](src/navigation/setupFlow.ts) puts the screens that
   normally lead to it in the router history.

## Modules

| Module | Responsibility | Boundary |
| --- | --- | --- |
| [`index.ts`](index.ts), [`src/main.tsx`](src/main.tsx) | Command entry, environment and first render. | No game or screen logic. |
| [`src/utils`](src/utils) | CLI flag parsing, startup, app version, shared arrow-key helpers, the zod entry point, the `m:ss` duration format of the turn clock and the ranked summary. | Pure helpers and startup only. |
| [`src/navigation`](src/navigation) | Route paths, typed navigation with route state, `--screen` resolution, game setup flow, validation of route state. | The only place that wraps the router's `useNavigate`; ESLint rejects importing it from `react-router` elsewhere. |
| [`src/screens`](src/screens) | One component per route, plus pure helpers that combine several features: `setupTrail.ts` (setup labels) and `gameScreenState.ts` (the game screen's active key handlers and end footer). Composes features, footers and shared hooks. | Thin: no game rules, persistence or input parsing. |
| [`src/features/<Feature>`](src/features) | `Menu`, `GameType`, `GameMode`, `BoardVariant`, `Difficulty`, `FirstPlayer`, `RankedLevel`, `Settings`, `Game` and `Records`: feature views, options, input and navigation hooks, and zod input schemas. The setup features hold options and navigation hooks (and, in `FirstPlayer`, `resolveHumanSymbol`); their screens render the shared `OptionScreen`. `RankedLevel` also holds the level labels and icons. `Records` scores a finished ranked game and renders its summary, the name prompt, the records table and the categories of the Records screen. | Features import each other only for shared types: the setup features, `Records` and `navigation` use the game config types and constants from `Game/engine`, `RankedLevel` and `Records` name the records tables with its `getRankedCategory`, `Records` takes the `AfterGameView` type from `Game/reducers`, and the settings service uses the `Settings` constants. Level labels stay in `RankedLevel`; the screens pass them to `Records`. |
| [`src/features/Game/engine`](src/features/Game/engine) | Adapter over a t3core session, derived history entries, the game of an online room and the rules for a list of moves. | The only module that imports `t3core`. |
| [`src/features/Online`](src/features/Online) | Views, hooks and texts of the online screens. [`activeRoom.ts`](src/features/Online/session/activeRoom.ts) holds the one open room outside the router and closes it when its screen is left. | Receives the rules and the terminal check from the screens. |
| [`src/features/Online/protocol`](src/features/Online/protocol) | Room codes, the topic and keys derived from them, and the encrypted messages of an online game. | Pure functions without a connection, rendering or game rules: it checks the shape of a message, the session checks the moves. |
| [`src/features/Online/session`](src/features/Online/session) | A private room: joining, keeping both players' games equal, resignation, absence and rematch. | No rendering. Receives the transport and the rules (`Judge`, provided by `judgeMoves` of the engine adapter) as options and does not import `t3core`. |
| [`src/services/network`](src/services/network) | The `Transport` contract, a connection that carries bytes between two topics, its MQTT implementation and the broker address. | The only module that imports `mqtt`, dynamically, so only online games load it. Knows nothing about games, messages or encryption. |
| [`src/services/clipboard`](src/services/clipboard) | Asks the terminal to copy text (OSC 52). | Output only; a terminal never confirms it. |
| [`src/components`](src/components) | Shared Ink components: layout, header, footer, lists, option screens, text input. `Layout` also tells, through `useFrameFitsTerminal`, whether the frame is lower than the window. | Presentation and generic input; no feature state. |
| [`src/hooks`](src/hooks) | Shared input hooks: going back, exit confirmation, option lists, delayed indicators, the terminal width. | Navigation and app services only. |
| [`src/services/settings`](src/services/settings) | Settings store (zustand), persistence repository (a JSON file) and the terminal bell. | The only module that reads or writes the settings file. |
| [`src/services/rankings`](src/services/rankings) | Records store (zustand), persistence repository (`rankings.json`) and the top-10 rules. | The only module that reads or writes the records file. Tables are keyed by a category string, so it imports nothing from the game. |
| [`src/services/storage`](src/services/storage) | The configuration folder, JSON reads and atomic writes shared by both repositories. | File access only. |
| [`src/services/app`](src/services/app) | Exit confirmation state shared by the footer and the home menu. | No rendering. |

## Dependency direction

```mermaid
flowchart TD
    Screens[screens] --> Features[features]
    Screens --> Components[components]
    Screens --> Hooks[hooks]
    Screens --> Navigation[navigation]
    Screens --> Services[services]
    Features --> Components
    Features --> Hooks
    Features --> Navigation
    Features --> Services
    Features --> Engine[features/Game/engine]
    Components --> Hooks
    Components --> Services
    Hooks --> Navigation
    Hooks --> Services
    Navigation --> Services
    Navigation -->|game config types| Engine
    Services -->|settings constants| Features
    Engine --> T3core[t3core]
```

The two labeled edges carry only types and constants. Imports use the `@/`
alias for `src/`. Keep terminal rendering and input in
the UI layers, route game state changes through the engine adapter, and keep
persistence in the settings and rankings repositories.

## Game engine adapter

[`createGameEngine`](src/features/Game/engine/gameEngine.ts) wraps one
t3core `TicTacToe` session and exposes `GameEngine`: `subscribe`,
`getSnapshot`, `getTurnElapsedMs`, `start`, `playMove`, `restart`, `stop`,
`undoTo` and `dispose`.

- **Modes.** The CLI offers `pvp`, `ai` and `aivsai`
  ([`engine/types.ts`](src/features/Game/engine/types.ts)). A `GameConfig`
  from the setup screens maps `ai` to a t3core `singleplayer` session against
  alpha-beta at the chosen difficulty, and `aivsai` to two alpha-beta players
  at the same difficulty. `CLI_DIFFICULTIES` offers a subset of the t3core
  presets; a test keeps it in sync with `TicTacToe.getCapabilities()`.
- **Ranked.** A `GameConfig` with `mode: "ranked"` (`RANKED_MODE`, not a
  `GameMode`) names a board from `RANKED_VARIANTS` and a level. The adapter
  creates a `singleplayer` session in which the user plays `O`, with
  `undo: false`, `pause: false` and `timing: true` and no seed;
  [`rankedLevels.ts`](src/features/Game/engine/rankedLevels.ts) maps
  Challenger to the hard preset and Master to custom alpha-beta values per
  board. The snapshot reports such a game as `mode: "ai"` with
  `ranked: { level }`, so labels and the board need no ranked case. t3core
  refuses `stop()` with `disabled`; leaving the screen still disposes the
  game.
- **Boards.** Every `GameConfig` names a t3core variant: `classic-3x3`,
  `four-in-row-5x5`, `five-in-row-7x7`, `gomoku-15x15`, `ultimate-9x9`
  or one of the `vanishing-*` boards, listed in `CLI_VARIANTS`. A test compares
  the list with `TicTacToe.getVariants()`, so a new t3core variant fails it
  until the CLI offers it or the test names it as left out.
  The snapshot carries the variant descriptor, so the board, the cursor, field
  input and game info take their size, line length and draw rule from it
  instead of assuming 3×3.
- **Small boards.** On `ultimate-9x9` the snapshot's `ultimate` names the
  small board to play in and the result of each, and `legalMoves` lists the
  allowed cells. `getUltimateCells` turns them into what each cell shows, and
  [`smallBoards.ts`](src/features/Game/utils/smallBoards.ts) holds the board
  names and the cursor rule. `useGameViewModel` moves the cursor during the
  render of a new position, once the user can play, so it costs no extra
  redraw. The double lines come from `variant.smallBoards` and stay in history
  previews; the rest describes only the current position.
- **Vanishing symbols.** On the `vanishing-*` boards a move also removes the
  player's oldest symbol, and `vanishing` names the cell each player loses
  next. The board marks both, but not in a history preview, because the
  snapshot describes only the current position. Count moves with
  `movesCount`, never by the symbols on the board.
- **AI engines.** The snapshot passes on t3core's `players`, the same object
  for the whole game. Game info names each AI player's engine with
  [`getAIEngineText`](src/features/Game/components/GameInfo/getAIEngineText.ts),
  and an engine registered through `aiProviders` by its provider ID; the CLI
  registers none outside tests.
- **AI vs AI.** t3core has no `start()` or `playMove()` in this mode, so
  `start()` calls t3core `run({ moveDelayMs })`, which pauses
  `AI_VS_AI_MOVE_DELAY_MS` before each move. `stop()` and `dispose()` end
  the run; after `restart()` or a successful `undoTo()`, a started game runs
  again. `playMove()` is refused, and `canPlay` stays false.
- **Snapshots.** `getSnapshot` derives a `GameSnapshot` once per t3core
  session snapshot and reuses it until the session publishes a new one, so
  `useSyncExternalStore` sees stable references.
- **History.** [`getHistoryEntries`](src/features/Game/engine/history.ts)
  lists the positions t3core can restore (`undoTargets`), followed by the
  current position. In AI mode only the user's turns are restorable. t3core
  accepts `undoTo` of the current position as a no-op success, so the history
  can list it last. `getHistoryBoard` builds the board of the previewed
  position with t3core's `replayBoard`, which validates the moves; the game
  screen memoizes it, so a long game does not rebuild every earlier board
  after each move.

### Online games

[`createOnlineEngine`](src/features/Game/engine/onlineEngine.ts) shows the
game of a room through the same `GameEngine` contract. The room
screen shows it with [`OnlineGame`](src/screens/OnlineGame.tsx) once the first game
starts, and stays mounted, so the room outlives each game.

- **The room decides, the session follows.** Moves go to the room, which
  checks them and tells the opponent. A `remote` t3core session then shows the
  result. When the moves, the ending or the game change, the adapter creates a
  new session with all moves (`initialMoves`) instead of calling t3core's
  `receiveMove`: the room can replace an ending, for example when a resignation
  crosses the winning move, and a finished session cannot take one back.
- **Link.** The adapter sees the room only as an
  [`OnlineLink`](src/features/Game/engine/onlineLink.ts), which
  [`createOnlineLink`](src/features/Online/session/onlineLink.ts) builds from a
  `Room`. A link is not serializable, so it is an argument of its own and not
  part of `GameConfig`, which is route state.
- **Snapshot.** An online game is reported as `mode: "pvp"` with `online`: the
  local symbol, the connection, the opponent's presence and the rematch. A
  resignation and an absence are the `reason` in `gameStatus`. `canPlay` is
  true only in the local player's turn and while the connection works. When
  only `online` changes, the board, moves and history stay the same objects.
- **Lifecycle.** `start()` begins to follow the room; an engine that never
  starts holds no subscription. `restart()` asks for a rematch, which starts
  once both players want it. `undoTo()` and `stop()` are refused, and
  `dispose()` leaves the room open.
- **Screen.** It uses the same view, view model and footer as local games, plus
  the texts of [`gameTexts.ts`](src/features/Online/utils/gameTexts.ts) for the
  connection and the rematch. A window too narrow for the board only hides it.
  The regular reports of the players change nothing in the snapshot, so they
  redraw nothing.
- **Refusals.** t3core names why the rules refuse a move. The adapter adds
  `not_connected` and `move_limit`, a game with as many moves as a message holds.

## Game screen

```mermaid
flowchart LR
    Engine[useGameEngine] --> Store[useGameStore: useSyncExternalStore]
    Store --> VM[useGameViewModel]
    UI[uiReducer: selection, info, history mode, input error, give-up question, after-game view] --> VM
    VM --> Commands[useGameCommands]
    Commands --> Engine
    VM --> View[Game view + GameFooter]
```

- [`useGameEngine`](src/features/Game/hooks/useGameEngine/useGameEngine.ts)
  keeps the engine that the screen creates, once per mount.
  [`createEngineLifecycle`](src/features/Game/hooks/useGameEngine/createEngineLifecycle.ts)
  starts it on mount. On unmount it stops the game and defers `dispose()` by
  one tick, so StrictMode's immediate remount resumes the same game.
- Game state comes only from the engine snapshot. UI-only state (selected
  cell, info panel, history mode and selection, input error, the give-up
  question and the view after a ranked game) lives in
  [`uiReducer`](src/features/Game/reducers/gameReducer.ts).
- [`useGameCommands`](src/features/Game/hooks/useGameViewModel/useGameCommands.ts)
  reads `engine.getSnapshot()` when a command runs, never a value captured by
  an earlier render, so commands do not act on a stale position while the AI
  is thinking. Failed moves become messages through
  [`getMoveError`](src/features/Game/validation/getMoveError.ts).
- [`useAIThinkingIndicator`](src/features/Game/hooks/useAIThinkingIndicator.ts)
  shows the spinner only when an AI turn lasts longer than a short delay.
- **Turn clock.** In a timed game (`GameSnapshot.timed`, only Ranked),
  [`getTurnClock`](src/features/Game/components/TurnClock/getTurnClock.ts)
  picks the turn the prompt names: the AI's turn only once its spinner shows,
  so a quick reply keeps the user's last time.
  [`CurrentTurnClock`](src/features/Game/components/TurnClock/TurnClock.tsx)
  shows the time of that turn, from 0:00 for each new turn. It polls
  `engine.getTurnElapsedMs()` through
  [`useTurnClock`](src/features/Game/hooks/useTurnClock/useTurnClock.ts) at
  each second boundary, and only it redraws; the snapshot does not change
  while the time runs. Its timer stops with the turn and on unmount. Ink
  clears the whole terminal on every redraw of a frame that does not fit
  the window, so each tick first asks `useFrameFitsTerminal` from
  [`Layout`](src/components/Layout/Layout.tsx); while the frame does not fit,
  the clock is hidden and redraws nothing.
- **Terminal width.**
  [`getRequiredColumns`](src/features/Game/utils/terminalWidth.ts) adds the
  board's width (`getBoardWidth`) to the frame and padding around it: 67
  columns for 15×15 and 43 for 9×9, or 97 and 52 with field numbers.
  [`useShowFieldNumbers`](src/features/Game/hooks/useShowFieldNumbers/useShowFieldNumbers.ts)
  shows numbers only for typed input, so the board and every width check agree. The board screen refuses a board that does not fit,
  using `getVariantDescriptor` from the adapter.
  [`useInitialTerminalFit`](src/features/Game/hooks/useTerminalFit/useTerminalFit.ts)
  decides before `useGameEngine` whether the game may start.
  `useStopWhenTooNarrow` disposes a running game in the `resize` event from
  [`useTerminalColumns`](src/hooks/useTerminalColumns/useTerminalColumns.ts)
  and checks the width again before a restart. The resulting error replaces
  the screen until it is left. A finished game keeps its result, and only its
  board is replaced by a notice while the window is too narrow.

### After a ranked game

```mermaid
flowchart LR
    Snapshot[snapshot.rankedSummary] --> Result[useRankedResult: score, place, name prompt]
    Store[useRankingsStore] --> Result
    Result -->|save| Store
    Result --> Gate[usePlayAgainGate]
    Result --> View[RankedAfterGame in the Game view]
    Gate -->|Enter| Restart[commands.restart]
```

- The adapter adds `rankedSummary` to the snapshot of a finished ranked
  game, from t3core's `summarizeGame`: outcome, moves, times, board use, the
  records category (board and versioned level, such as
  `five-in-row-7x7/master-v1`) and whether the game ran by the ranked rules.
  The snapshot reader keeps the same object while the moves stay the same,
  so a snapshot published after the end, such as on dispose, does not
  restart the work keyed by it.
- [`useRankedResult`](src/features/Records/hooks/useRankedResult.ts) shows
  the summary `SUMMARY_DELAY_MS` after the end, through `useShowAfterDelay`
  keyed by the summary. It scores a win with
  [`getRankedScore`](src/features/Records/utils/score.ts), finds its place
  with `getRecordPosition` and asks for a name when the result makes the top
  10. It saves from the prompt's submit handler, never from an effect, and at
  most once per summary.
- The screen passes the summary or the records to the `Game` view, which
  shows them instead of the board in a box of the board's height
  (`getBoardHeight`), so the frame does not move. The view tabs replace the
  player prompt. `uiReducer` holds the shown view; `RESET` returns to the
  summary.
- [`usePlayAgainGate`](src/features/Records/hooks/usePlayAgainGate.ts) lets
  `Enter` start a new game `PLAY_AGAIN_LOCK_MS` after the summary or the
  name prompt, and only as a press after `PLAY_AGAIN_QUIET_MS` without
  `Enter` or space. It reads a monotonic clock from
  [`clock.ts`](src/features/Records/utils/clock.ts), which tests replace.

## Input handling

Ink delivers every key press to every active `useInput` handler, so several
handlers can react to one key. When you change a key binding, check the
active screen and these handlers:

| Handler | Active when | Keys |
| --- | --- | --- |
| [`TextInput`](src/components/TextInput/TextInput.tsx) in [`Footer`](src/components/Footer/Footer.tsx) | Arrow-key navigation is off, no exit, give-up or clear-records question is shown, and on the game screen the game is running or move history is open. | Typed text and `Enter`; zod schemas in each feature's `validation/`, or `createOptionInputSchema` on option screens, check submissions. |
| Input hooks (`useMenuInput`, [`useOptionListInput`](src/hooks/useOptionListInput/useOptionListInput.ts), `useSettingsInput`, [`useArrowNavInput`](src/features/Game/hooks/useArrowNavInput/useArrowNavInput.ts)) | Arrow-key navigation is on. | Arrows and `Enter`; the game also uses `h` and `i`. |
| [`useGoBack`](src/hooks/useGoBack/useGoBack.ts) | Screens that call it; on the game screen, except during a running ranked or online game and while a top-10 result waits for its name. Always in the narrow-terminal error, where every other game handler is inactive. | `q` and `Esc` navigate back. |
| [`useForfeitConfirm`](src/features/Game/hooks/useForfeitConfirm/useForfeitConfirm.ts) | A running ranked or online game. Online, [`useEndGameQuestion`](src/features/Online/hooks/useEndGameQuestion.ts) holds the question and opens it by itself to offer the win over an opponent who has been away for long. | `q` and `Esc` ask to give up; `y`/`n` answer. While the question is open, `useArrowNavInput` is inactive and the footer shows the question instead of `TextInput`. |
| [`useExitConfirm`](src/hooks/useExitConfirm/useExitConfirm.ts) (in `Footer`) | Every screen with a footer. | `q` on the home screen asks to quit; `y`/`n` answer. |
| [`GameEndFooter`](src/features/Game/components/GameFooter/GameEndFooter.tsx) | The game has ended and history is closed, except while the name prompt is open. | `Enter` and space play again; after a ranked game through `usePlayAgainGate`. |
| [`useGameEndKeys`](src/features/Game/hooks/useGameEndKeys/useGameEndKeys.ts) | Typed input, once the game has ended, while history, the name prompt and the narrow-terminal error are closed. With arrow keys `useArrowNavInput` reads the same keys. | `h` and `i` as single keys, because `GameEndFooter` replaces the footer's text input. |
| [`useAfterGameViewInput`](src/features/Game/hooks/useAfterGameViewInput/useAfterGameViewInput.ts) | A ranked game's summary is shown and the name prompt is not open; in both input modes. | `←` and `→`, or `1`, `2` and `3` as single keys (there is no text input after a game), switch between the board, the summary and the records. |
| [`useRecordCategory`](src/features/Records/hooks/useRecordCategory.ts) | The Records screen with arrow-key navigation. | `←` and `→` switch tables; with typed input, `Footer` takes the table number instead. |
| [`useClearRecordsConfirm`](src/features/Settings/hooks/useClearRecordsConfirm/useClearRecordsConfirm.ts) | The Settings screen while it asks `Clear all records?`. | `y` clears, `n` or `Esc` cancels. Meanwhile `useGoBack` and `useSettingsInput` are inactive and the footer shows the question instead of `TextInput`. |
| [`RecordNamePrompt`](src/features/Records/components/RecordNamePrompt.tsx) (`TextInput` and its own `Esc` handler) | A top-10 result waits for its name. | Every key edits the name; `Enter` saves, `Esc` skips. `useGoBack`, `useArrowNavInput`, `useAfterGameViewInput`, `useGameEndKeys` and `GameEndFooter` are inactive meanwhile. |

Pure functions such as `handleArrowNavInput`, `shouldGoBack` and
`handleExitInput` decide what a key does; hooks only connect them to Ink, so
the decisions are unit-tested without a terminal. On the game screen,
[`getActiveInputs`](src/screens/gameScreenState.ts) decides which input hooks
are active in each state, and `getEndFooterProps` decides what
`GameEndFooter` shows and whether it takes `Enter`, as the table above
describes.

## Navigation

[`ROUTES`](src/navigation/types.ts) lists the fourteen screens: home,
settings, game type, game mode, board, difficulty, first player, level,
online, room code, room, game, records and about. The typed
[`useNavigate`](src/navigation/useNavigate.ts) requires route state where a
route declares it and rings the bell when enabled; `useNavigateTo` takes a
`RouteTarget` chosen at runtime.

Game setup passes its choices from screen to screen as route state:

```mermaid
flowchart LR
    Type[game type] -->|casual| Mode[game mode]
    Type -->|ranked| Board
    Mode --> Board[board]
    Board -->|pvp| Game[game]
    Board -->|ai, aivsai| Difficulty[difficulty]
    Board -->|ranked| Level[level]
    Difficulty -->|ai| First[first player]
    Difficulty -->|aivsai| Game
    First --> Game
    Level --> Game
    Type -->|online| Online[online]
    Online -->|create| Board
    Board -->|online| First
    First -->|online| Room[room]
    Online -->|join| Code[room code]
    Code --> Room
```

[`setupFlow.ts`](src/navigation/setupFlow.ts) picks the next screen, and the
setup screens render [`OptionScreen`](src/components/OptionScreen/OptionScreen.tsx).
[`useRouteState`](src/navigation/useRouteState.ts) validates each route's
state with the zod schemas in [`routeState.ts`](src/navigation/routeState.ts),
so the game route receives a complete `GameConfig`. A missing or invalid
state, such as after `--screen`, falls back to Player vs AI on the 3×3 board
at normal difficulty on the casual setup screens, to Ranked on 7×7 on the
level screen and to Player vs Player on 3×3 in game. The board screen lists
only the ranked boards in Ranked. Each route state carries every earlier
choice, so a setup screen's breadcrumb lists those choices, followed by its
own step name (`getSetupStepTitle`), and the game's info line lists all of
them. [`screens/setupTrail.ts`](src/screens/setupTrail.ts) turns the choices
into the labels the options show; it sits with the screens because it reads
the options of several features. A screen opened with `--screen` starts with the history of that
assumed setup, with the route states the setup screens pass (a test
compares them with the `get*Target` functions), so going back walks through
the setup screens to home. "Random" in who starts is resolved
when it is chosen, not while rendering.

## Settings and persistence

- [`SettingsRepository`](src/services/settings/SettingsRepository.ts) reads
  and writes three booleans (`beep`, `arrowNav`, `showHistory`) in a JSON
  file in the user's configuration directory, in the folder that earlier
  versions created through `conf`. It replaces the file with a temporary
  file and a rename, keeps keys it does not know, and falls back to the
  default of every missing or invalid value. Defaults come from
  [`settingsOptions.ts`](src/features/Settings/constants/settingsOptions.ts).
- [`useSettingsStore`](src/services/settings/useSettingsStore.ts) holds the
  current values. `toggle` and `reset` save every value through the
  repository; tests replace the repository with `vi.mock`.
- CLI flags change the store without saving it, so they apply to the current
  run. An omitted flag stays `undefined`, so the saved value applies. A
  later toggle saves all current values, including those set by flags.
- [`beep`](src/services/settings/beep.ts) writes the terminal bell when sound
  is enabled.
- [`RankingsRepository`](src/services/rankings/RankingsRepository.ts) keeps
  `rankings.json` next to the settings file: the last name entered and up to
  10 entries per category, validated with zod. Entries of another
  `SCORE_VERSION` stay in the file but are not shown. Saving reads the file
  again, inserts the entry with
  [`insertRecord`](src/services/rankings/records.ts) and writes it through
  the same atomic write as the settings; a file that is not valid JSON or
  not a records file is copied to `rankings.json.bak` first, and a file of a
  newer schema version is never replaced. `appInit` loads it into
  [`useRankingsStore`](src/services/rankings/useRankingsStore.ts); a failed
  write keeps the record for the current run. `clear` empties every table
  and keeps the last name; Settings calls it after a confirmation. The store
  also keeps `lastCategory`, set when a ranked level is chosen, for the
  Records screen; it is not saved. The test setup replaces the repository
  with one in memory for every test.

## Build and package

[tsup](tsup.config.ts) bundles `index.ts` and every runtime package into
minified ESM for Node.js 22, with code splitting for the startup order above.
Runtime packages are `devDependencies`, so installing the command, for
example with `npx`, downloads one package with no dependencies. The
production build replaces `process.env.NODE_ENV` with `"production"`, which
leaves React's development build out of the bundle. Only Ink's optional
`react-devtools-core` stays external; Ink loads its devtools module only
when `DEV=true` and that package resolves, which it never does for the
installed command, so the build replaces the module, and the browser window
polyfill it imports, with an empty one.
Another build plugin, [`trim-mqtt.mjs`](scripts/trim-mqtt.mjs), leaves the
unused parts of `mqtt` out of the bundle: its own WebSocket and stream
packages, which Node.js replaces, SOCKS proxies and mini program connections.
[Its test](scripts/trim-mqtt.test.mjs) connects the bundled transport to a
local broker, because the other tests load the complete `mqtt`.
A build plugin, [`third-party-licenses.mjs`](scripts/third-party-licenses.mjs),
writes the license notices of the bundled packages to
`dist/THIRD_PARTY_LICENSES.txt`. The package publishes `dist/*.js` and that
file, with `bin.t3core-cli`.

Schemas import zod through [`src/utils/zod.ts`](src/utils/zod.ts) as
`import * as z`. It re-exports `zod/mini`, which the bundler can tree-shake,
and loads the English error messages that players see.

[`yarn package:check`](scripts/check-package.mjs) packs the tarball, installs
it in a temporary directory, checks that no other package was installed and
that the notices are included, and runs the installed command with `--help`
and `--version`. [`yarn size:check`](scripts/check-size.mjs) installs the
tarball the same way and compares its size with the limits in
[`scripts/package-limits.json`](scripts/package-limits.json). Both share the
pack and install helpers in [`scripts/lib/package.mjs`](scripts/lib/package.mjs).

## Tests

Vitest tests live in [`src/tests`](src/tests) and mirror `src/`
(components, features, hooks, navigation, screens, services, utils), with shared
helpers in `src/tests/helpers` and console output silenced in
[`src/tests/setup.ts`](src/tests/setup.ts). The `cli` Vitest project runs
them; the `memory` project runs the leak checks in `src/tests/memory` with
`--expose-gc`; the `tooling` project runs the Git hook and release tests in
`scripts/`. Tests in `src/tests/app` render the whole app in Ink with a fake
terminal and replace the AI with a t3core provider that answers on demand,
to check render budgets and races; the leak checks use the same setup. tsup bundles only what `index.ts` imports, so tests never reach
`dist`. Keep decisions in pure functions where possible and test them
directly; test hooks and components where their wiring matters.
