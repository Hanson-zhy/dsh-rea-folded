# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] — 2026-10-16

### Added

- **Plugins page** for the bundle: a setup check (REA CLI version, loaded tools, Ghidra, Java) with the
  reason and a copyable fix command for each problem, example prompts, and settings.
- Settings `ghidraInstallDir` (passed to REA as `GHIDRA_INSTALL_DIR`) and `toolCallTimeoutMs`
  (default 300000). They are volatile: saving restarts the REA child with the new values, without
  restarting the harness.
- A `rea/status` Remote namespace that the page reads; all probes are local.

### Changed

- The bundle row is now `rea` (the dsh-rea host plugin), which mounts `@deepseek-ai/dsh-mcp-client` for
  `rea --mcp`. Profiles that overrode the old `mcp-rea` row should move the setting to the page or to
  `- id: rea` (`ghidraInstallDir`).
- Default tool-call timeout raised from 60 s to 5 minutes for long decompilations.

## [1.1.0] — 2026-10-16

### Changed

- Requires `rea-agents` **6.3.0 or newer**. Older REA releases advertise a tool schema with a `\0` regex
  escape that DeepSeek's native model rejects (`Invalid schema for function
  'mcp__rea__capture_process_scenario'`), failing every turn while REA is connected
  ([morluto/rea#1329](https://github.com/morluto/rea/issues/1329)). Verified with REA 6.5.0: 207 tools, all
  600 input-schema patterns compile under the Rust `regex` engine.
- Declares a `@deepseek-ai/dsh-mcp-client` peer range (`>=0.2.0-rc.0 <0.3.0`), so DSH refuses the bundle
  on a harness whose MCP client config schema may differ instead of loading a row that silently fails.
- Update instructions use `dsh plugin … add dsh-rea@latest` instead of `npm i -g`; REA updates now say to
  restart the harness.

### Added

- DSH display metadata: `locale/en.json`, `locale/zh.json`, and `icon.svg` for the Plugins page.
- Troubleshooting section (schema errors, missing tools, skipped bundle).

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
