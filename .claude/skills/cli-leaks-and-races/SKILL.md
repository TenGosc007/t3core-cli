---
name: cli-leaks-and-races
description: Review or test a t3core-cli change for leaked games and timers, stale asynchronous results and extra renders. Use when a change adds an effect, a timer, a subscription, an input handler or an awaited engine call; when it touches the engine adapter, createEngineLifecycle, game commands, restart, undo, AI vs AI or leaving the game screen; or when a game keeps playing, shows a stale message or flickers.
---

Read `${CLAUDE_PROJECT_DIR}/.agents/skills/cli-leaks-and-races/SKILL.md`
and follow it using the request and `$ARGUMENTS`.
