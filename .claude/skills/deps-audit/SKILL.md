---
name: deps-audit
description: Read-only audit of t3core-cli's dependency health — security advisories in the packages bundled into the command and in the development tools, outdated coupled groups, the pinned t3core version, GitHub Actions majors, the pinned gitleaks version and the Node.js versions. Use when asked to audit dependencies, check for vulnerabilities or Dependabot alerts, or decide what to upgrade next. Produces a report; changes nothing except the gitignored dist build.
argument-hint: "[scope: all|security|outdated|ci]"
---

Read `${CLAUDE_PROJECT_DIR}/.agents/skills/deps-audit/SKILL.md` and follow
its workflow. Use the request and these invocation arguments: `$ARGUMENTS`.
