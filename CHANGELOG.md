# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-10-14

### Added

- Initial release: configuration-only Cordis bundle that registers the upstream
  REA (`rea-agents`) MCP server into DeepSeek Harness as `mcp__rea__*` tools.
- Cross-platform auto-detection via `!!js` expressions: Windows uses
  `cmd.exe /c rea --mcp`, POSIX uses `rea --mcp` — no manual patch editing
  needed when switching OS.
- Uses the canonical `--mcp` stdio-server flag documented in `rea --help`.
- `failOnStartupError: false` so a missing REA never blocks harness startup.
- Full bilingual README (English + 简体中文) with install, configure, verify
  and scope sections.
