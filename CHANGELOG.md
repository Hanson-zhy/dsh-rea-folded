# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0-fold.1] — 2026-12-04

Fork of `dsh-rea@1.2.0`. Everything from upstream 1.2.0 (Plugins-page settings, setup check,
`rea/status` Remote, cross-platform command detection, Ghidra/Java probes) is kept; the tool surface
is replaced.

### Changed

- **Tool surface folded.** Instead of mounting `@deepseek-ai/dsh-mcp-client` and registering all 207
  upstream MCP tools as `mcp__rea__*` (~3.1 MB of schema replayed in every request), the plugin now
  registers two native tools:
  - `rea_tools` — category overview + paged catalog, keyword search, or one tool's full parameter schema.
  - `rea_call` — run one tool by name with an arguments object; oversized results are truncated in the
    reply and the full text is spilled to a file under `$DSH_HOME/cache/rea-fold` (path in the reply).
- The REA child process is now driven by a hand-written stdio JSON-RPC client (`rea-client.js`) instead
  of the official MCP client; `GHIDRA_INSTALL_DIR` from the settings is merged into the child
  environment and a volatile config change restarts the child.
- New volatile settings: `pageSize` (default 40, `rea_tools` page length) and `maxResultBytes`
  (default 65536, truncation threshold for `rea_call` results).
- Dropped the `@deepseek-ai/dsh-mcp-client` peer dependency.
- Package renamed to `dsh-rea-folded`; the bundle row id is now `rea-folded`.
- Client module id, `ENTRY` and `PACKAGE` bindings renamed so the Plugins-page settings still land on
  the folded row.

### Why

Tool definitions are immutable; context compaction can never shrink the flat catalog. On a 128K-window
model, 3.1 MB of schema alone exceeds the compaction threshold, so every model switch fails with
`no safe compaction range`. Folding makes small-window models usable again with no REA capability lost.

## [1.2.0] — 2026-10-16 (upstream)

History before the fork; see [dushudou/dsh-rea](https://github.com/dushudou/dsh-rea) for the original
changelog.
