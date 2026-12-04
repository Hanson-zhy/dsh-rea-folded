# dsh-rea-folded

[![npm version](https://img.shields.io/npm/v/dsh-rea-folded?style=flat-square&color=cb3837)](https://www.npmjs.com/package/dsh-rea-folded)

**English** · [简体中文](README.zh-CN.md)

A fork of **[dsh-rea](https://github.com/dushudou/dsh-rea)** that folds REA's tool surface down to two native DSH tools.

Upstream REA — [Reverse Engineer Anything](https://github.com/morluto/rea) — exposes 207 MCP tools, whose
JSON schemas total roughly **3.1 MB**. The stock adapter mounts the official MCP client and registers every
one of them as `mcp__rea__*`, so that whole catalog is replayed into **every request**. Tool definitions are
immutable: context compaction can never shrink them. On a 128K-window model the schemas alone exceed the
compaction threshold, so every model switch fails with `no safe compaction range`.

This fork replaces the tool surface, and keeps everything else:

- `rea_tools` — browse the catalog on demand: a category overview plus paged tool list, keyword search, or
  the full parameter schema for one tool.
- `rea_call` — run one tool by name with an arguments object; oversized results are truncated in the reply
  and the full text is written to a file whose path is reported.
- The Plugins-page settings and setup check from the original are untouched: Ghidra directory, per-call
  timeout, and the `rea/status` environment check still work as before.

What the model sees instead of 207 flat tools:

| Before (stock `dsh-rea`) | After (this fork) |
|---|---|
| 207 `mcp__rea__*` tools, ~3.1 MB of schema per request | `rea_tools` + `rea_call`, ~600 bytes of schema |
| Every capability visible, at the cost of breaking small-window models | Catalog retrieved on demand — every upstream tool still reachable |

> **Third-party adapter.** This repository is not part of REA, ships none of REA's code, and is not
> maintained by REA's authors. It is a fork of [dsh-rea](https://github.com/dushudou/dsh-rea) (MIT) that
> connects to the upstream [rea](https://github.com/morluto/rea) CLI (MIT) over stdio.
> REA's own problems go to [its tracker](https://github.com/morluto/rea/issues); **this plugin's** problems
> go to this repository's issues.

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

## Install

**Prerequisites**

- Node.js on a version REA accepts (`^22.19.0 || ^24.11.0 || >=26.0.0`).
- The REA CLI installed globally, **version 6.3.0 or newer**: `npm i -g rea-agents@latest`.
- For native analysis, Ghidra **12.1.x** (Hopper / IDA are alternatives under their own licences).
  Static JavaScript/Electron and .NET analysis need no engine at all.

**The plugin**

```
dsh plugin --profile <profile> add dsh-rea-folded
```

Or install it from the **Plugins** page in the DSH Web sidebar.

## Usage

The model never sees 207 tools. Instead it browses the catalog first:

- `rea_tools` with no arguments → category overview + first page of tool names.
- `rea_tools {query: "frida"}` → the tools whose names or descriptions match.
- `rea_tools {tool: "open_binary"}` → one tool's full parameter schema.
- `rea_call {tool: "open_binary", arguments: {...}}` → run it.

An unknown tool name gets a suggestion list; results larger than `maxResultBytes` are truncated in the
reply and the complete text is spilled to a file (path in the reply, under `$DSH_HOME/cache/rea-fold`).

## Set up and configure — on the Plugins page

Open **Plugins** in the DSH Web sidebar and select the **REA reverse engineering** page. It has three
parts:

1. **Setup check** — the REA CLI and its version (6.3.0+), whether the folded tools are loaded, Ghidra
   (optional), and Java (needed by Ghidra). Each item that needs attention says why and gives the command
   to fix it, with a copy button. **Check again** re-runs it.
2. **Try it** — example prompts to paste into a chat.
3. **Settings** — saved into your profile; REA restarts with the new values right away:

| Setting | Default | Meaning |
|---|---|---|
| Ghidra install directory (`ghidraInstallDir`) | empty | Passed to REA as `GHIDRA_INSTALL_DIR`. Empty: inherit the environment variable. |
| Timeout per tool call (`toolCallTimeoutMs`) | `300000` | Decompiling a large program can take minutes. |
| Catalog page size (`pageSize`) | `40` | Entries per `rea_tools` page. |
| Result truncation (`maxResultBytes`) | `65536` | Truncate a `rea_call` result above this size; the full text is written to a file. |

Without Ghidra, JavaScript / Electron and .NET analysis still work; native binaries (exe / ELF / Mach-O)
need Ghidra **12.1.x** and **JDK 21+**.

To pin the settings by hand instead, override the row in your profile's `cordis.patch.yml`:

```yaml
- id: rea-folded
  config:
    ghidraInstallDir: /Applications/ghidra_12.1.1_PUBLIC
```

## Verify

The setup check shows green for the REA CLI and the folded tools. Then ask in a chat, for example
"Use REA to analyze the Electron app /Applications/Visual Studio Code.app". With Ghidra configured, the
underlying `binary_session` reports the engine checks (`configuration` / `installation` / `headless` /
`native_decompiler` / `java`), all of which should be `ok: true`.

## License

MIT — the same as the upstream [dsh-rea](https://github.com/dushudou/dsh-rea) it forks and the upstream
[rea](https://github.com/morluto/rea) adapter it connects to.