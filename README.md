# dsh-rea

[![npm version](https://img.shields.io/npm/v/dsh-rea?style=flat-square&color=cb3837)](https://www.npmjs.com/package/dsh-rea)

**English** · [简体中文](README.zh-CN.md)

Brings the upstream **[REA — Reverse Engineer Anything](https://github.com/morluto/rea)** MCP server into
**DeepSeek Harness** (dsh), so its tools show up in a session as `mcp__rea__*`.

## What this is

A **configuration-only Cordis bundle**. `package.json` declares `dsh.bundle.patch`, and that patch inserts
one row of the official MCP client plugin (`@deepseek-ai/dsh-mcp-client`) pointing at the `rea --mcp` stdio
server already installed on your machine. There is no analysis code here.

> **Third-party adapter.** This repository is not part of REA, ships none of REA's code, and is not
> maintained by REA's authors. It composes one configuration row.
> Upstream: [github.com/morluto/rea](https://github.com/morluto/rea) (MIT) ·
> [docs](https://github.com/morluto/rea#what-you-can-analyze) ·
> [中文文档](https://github.com/morluto/rea/blob/main/README_zh.md#可以分析什么) ·
> [rea.tools](https://rea.tools/) · npm package `rea-agents`.
> REA's own problems go to its tracker; **this plugin's** problems go to
> [this repository's issues](https://github.com/dushudou/dsh-rea/issues).

**It adds exactly one thing:** the tool registration under the `mcp__rea__*` names, with cross-platform
auto-detection of the correct command form.

## What it can and cannot do

The analysis is upstream's; this section only restates upstream's own contract so expectations are right.

- **It cannot recover complete source code.** For native binaries upstream returns *pseudocode and
  assembly*, for Android APKs *decompiled methods*, for JEB units *pseudocode*, and for JavaScript/Electron
  *modules and their relations*. Upstream's tool contract states the pseudocode "is decompiler output, not
  original source and not text-equivalent" to another provider's output.
- Not recoverable in practice: original identifier names, types, comments, macros and template expansion,
  build scripts and assets. Optimisation (inlining, reordering), symbol stripping, obfuscation, packing and
  VM protection only make the output worse.
- Every result carries **confidence and limitations** (`observed` / `derived` / `inferred`, plus an explicit
  limitations list). Read them as evidence, never as recovered source.
- Good for: understanding behaviour, locating an implementation, interoperability and compatible
  re-implementation, security review, migration reference. To obtain actual source code, use the legitimate
  route — the upstream repository, vendor authorisation, or the vendor's own SDK.

## Cross-platform auto-detection

The shipped patch uses `!!js` expressions to pick the right command at runtime:

- **Windows**: `cmd.exe /c rea --mcp` — the npm shim is a `.cmd` file, so a shell is required.
- **macOS / Linux**: `rea --mcp` — the npm shim is a direct executable on PATH.

No manual editing is needed when moving between platforms. The `--mcp` flag is the canonical stdio-server
startup form documented in `rea --help`.

## Verified against

| Component | Version |
|---|---|
| REA (`rea-agents`) | **6.5.0** |
| DeepSeek Harness | desktop runtime with bundled dsh CLI |
| `@deepseek-ai/dsh-mcp-client` (row provider) | bundled by the harness |
| Node.js | 22.19+ / 24.11+ / 26+ (REA engine requirement) |

The shipped row was exercised live: `rea --mcp` answered the MCP `initialize` handshake and returned
`serverInfo: { name: "rea", version: "6.5.0" }` with the full tool catalog.

## Install

**Prerequisites**

- Node.js on a version REA accepts (`^22.19.0 || ^24.11.0 || >=26.0.0`).
- The REA CLI installed globally: `npm i -g rea-agents`.
- For native analysis, Ghidra **12.1.x** (Hopper / IDA are alternatives under their own licences).
  Static JavaScript/Electron and .NET analysis need no engine at all.

**The plugin**

```
dsh plugin --profile <profile> add dsh-rea
```

## Configure — usually nothing

The shipped row carries **no machine-specific path** and auto-detects the OS.

The only optional piece is the analysis engine. REA reads `GHIDRA_INSTALL_DIR` from its environment, so
either:

1. set it as an **OS-level environment variable** and (re)start the harness, or
2. pin it for the MCP child only — override the row from your own profile's `cordis.patch.yml`:

```yaml
- id: mcp-rea
  config:
    env:
      GHIDRA_INSTALL_DIR: '<your Ghidra 12.1.x directory>'
```

A profile-level override is machine-local and never published.

Only one row may use `serverName: rea` in a profile.

## Verify

Ask for a `mcp__rea__*` call — `binary_session` reports the engine checks
(`configuration` / `installation` / `headless` / `native_decompiler` / `java`), all of which should be
`ok: true`. Then `open_binary` a PE/ELF, `binary_overview`, and `procedure_pseudo_code`.

## Scope and caveats

REA exposes 170+ tools at 6.5.0, so every session's tool list grows; the row sets
`failOnStartupError: false` so a missing REA never blocks harness startup. Some REA tools launch processes,
write files and access the network — DSH's permission policy applies. Analyse only artifacts you are
authorized to inspect.

## Updating — two independent things, both manual

- **This plugin** never updates itself. Installed from npm? Update it with `npm i -g dsh-rea@latest` and
  reinstall the bundle. Updating REA below does **not** update this plugin, and updating this plugin does
  not touch REA.
- **Upstream REA**: `npm i -g rea-agents@latest`. Its `bin` entry (`scripts/rea.mjs`) is stable across
  releases, so this needs no change here.
- **Ghidra** is version-gated by REA (12.1.x today): update REA first, then check that it accepts a newer
  Ghidra.
- **DeepSeek Harness**: a harness upgrade may change the MCP client's config schema — inspect the row with
  `Config.listConfigs name=@deepseek-ai/dsh-mcp-client` and adjust the field names.

## License

MIT (this adapter). REA is MIT and owned by its authors; Ghidra is Apache-2.0 and owned by the NSA. No
upstream code is redistributed here.
