# Security policy

## Supported versions

Security fixes target only the most recent release on npm:

| Version | Status |
| --- | --- |
| The newest release under the `latest` dist-tag | Supported |
| Every older release | Not supported |

Upgrade to the newest version before reporting an issue. `npx t3core-cli@latest`
runs it without an installation.

## Reporting a vulnerability

Do not report vulnerabilities in public issues, pull requests or discussions.

Report privately through
[GitHub private vulnerability reporting](https://github.com/TenGosc007/t3core-cli/security/advisories/new).
Include, where you can:

- the affected version or commit, Node.js version, operating system and terminal;
- the affected area (CLI flags, saved settings, terminal input or output,
  package contents or tooling);
- steps or the exact command that reproduces the issue;
- the impact you expect for users;
- a suggested fix, if you have one.

Do not include secrets, credentials or personal data in a report.

## Scope

t3core-cli runs locally in the user's terminal and stores its settings and
records in the user's configuration directory. It uses the network only for
online rooms, through an MQTT broker; the messages are encrypted with keys
derived from the room code, while the broker sees IP addresses, timing and sizes. Relevant
reports include:

- command-line flags or a modified settings file that crash the command,
  corrupt saved settings or run unintended code;
- messages from a broker or an opponent that crash the command, reveal a room
  code or key, or change a game against its rules;
- output that injects unexpected terminal control sequences;
- vulnerable runtime dependencies or package contents that affect users;
- release tooling issues that could publish a tampered package.

Out of scope: issues that require a compromised machine or a malicious
terminal emulator, and versions that are no longer supported. Report
vulnerabilities in the game engine to [t3core](https://github.com/TenGosc007/t3core/security).

## What to expect

The maintainer acknowledges a report, asks for details when needed, and
coordinates a fix and its disclosure. Fixed issues are described in the
release notes or a GitHub security advisory.
