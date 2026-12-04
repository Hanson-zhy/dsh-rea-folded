# dsh-rea-folded

[![npm version](https://img.shields.io/npm/v/dsh-rea-folded?style=flat-square&color=cb3837)](https://www.npmjs.com/package/dsh-rea-folded)

**简体中文** · [English](README.md)

**[dsh-rea](https://github.com/dushudou/dsh-rea) 的分叉**，把 REA 的工具面折叠成两个 DSH 原生工具。

上游 REA（[Reverse Engineer Anything](https://github.com/morluto/rea)）暴露 207 个 MCP 工具，其 JSON
schema 合计约 **3.1 MB**。原版适配器挂载官方 MCP 客户端，把每个工具都注册成 `mcp__rea__*`，于是整份
目录被**塞进每一次请求**。工具定义不可变：上下文压缩永远无法缩减它们。在 128K 窗口的模型上，
仅 schema 就超过压缩阈值，每次切换模型都报 `no safe compaction range`。

本分叉替换工具面，其余全部保留：

- `rea_tools` — 按需浏览目录：分类概览 + 分页工具列表、关键词搜索、或单个工具的完整参数 schema。
- `rea_call` — 按名字带参数执行一个工具；超大结果会在回复里截断，全文写到文件并回报路径。
- 原插件的插件页设置与自检原样保留：Ghidra 目录、单次调用超时、`rea/status` 环境检查照旧可用。

模型看到的不再是 207 个平铺工具：

| 之前（原版 dsh-rea） | 之后（本分叉） |
|---|---|
| 207 个 `mcp__rea__*` 工具，每次请求 ~3.1 MB schema | 只有 `rea_tools` + `rea_call`，~600 字节 schema |
| 能力全可见，代价是小窗口模型直接崩 | 目录按需取——207 个上游工具一个不少 |

> **第三方适配器。** 本仓库不属于 REA，不分发任何 REA 代码，也非 REA 作者维护。它是
> [dsh-rea](https://github.com/dushudou/dsh-rea)（MIT）的分叉，通过 stdio 连接上游
> [rea](https://github.com/morluto/rea)（MIT）CLI。
> REA 自身的问题去[它的 tracker](https://github.com/morluto/rea/issues)；**本插件的问题**去本仓库 issues。

## 能做什么 / 不能做什么

分析能力属于上游；本节仅复述上游自身的约定，以设定期望。

- **无法恢复完整源码。** 对原生二进制上游返回*伪代码和汇编*，Android APK 返回*反编译方法*，
  JEB 返回*伪代码*，JavaScript/Electron 返回*模块及其关系*。上游工具约定声明伪代码"是反编译器
  输出，非原始源码，且与其他提供商的输出非文本等价"。
- 实际不可恢复：原始标识符名、类型、注释、宏和模板展开、构建脚本和资源。优化（内联、重排）、
  符号剥离、混淆、加壳和虚拟机保护只会让输出更差。
- 每个结果都带有**置信度和限制说明**（`observed` / `derived` / `inferred`，加显式限制列表）。
  将它们视为证据，永远不要当作恢复的源码。
- 适用场景：理解行为、定位实现、互操作和兼容性重实现、安全审查、迁移参考。要获取实际源码，
  请走合法途径——上游仓库、厂商授权或厂商自有 SDK。

## 安装

**前置要求**

- Node.js 版本须为 REA 接受（`^22.19.0 || ^24.11.0 || >=26.0.0`）。
- 全局安装 REA CLI，**6.3.0 或更高**：`npm i -g rea-agents@latest`。
- 原生分析需要 Ghidra **12.1.x**（Hopper / IDA 在各自许可下可作为替代）。
  JavaScript/Electron 与 .NET 静态分析不需要任何引擎。

**插件本体**

```
dsh plugin --profile <profile> add dsh-rea-folded
```

或在 DSH Web 侧边栏的**插件**页面安装。

## 用法

模型看到的不是 207 个工具，而是先浏览目录：

- `rea_tools` 不带参数 → 分类概览 + 第一页工具名。
- `rea_tools {query: "frida"}` → 名字或描述匹配的工具。
- `rea_tools {tool: "open_binary"}` → 单个工具的完整参数 schema。
- `rea_call {tool: "open_binary", arguments: {...}}` → 执行。

未知工具名会得到相近建议；比 `maxResultBytes` 大的结果在回复里截断，
完整文本落盘（路径随回复给出，位于 `$DSH_HOME/cache/rea-fold`）。

## 插件页设置

打开 DSH Web 侧边栏**插件**，选择 **REA reverse engineering** 页。三部分：

1. **环境检查** — REA CLI 及其版本（6.3.0+）、折叠工具是否已加载、Ghidra（可选）、
   Java（Ghidra 需要）。需要处理的项会说明原因并给出修复命令，带复制按钮。**重新检查**会再跑一遍。
2. **试一试** — 可直接粘贴进聊天的示例提问。
3. **设置** — 保存进你的 profile，REA 立刻按新值重启：

| 设置 | 默认 | 含义 |
|---|---|---|
| Ghidra 安装目录（`ghidraInstallDir`） | 空 | 作为 `GHIDRA_INSTALL_DIR` 传给 REA。空：继承环境变量。 |
| 单次调用超时（`toolCallTimeoutMs`） | `300000` | 反编译大型程序可能耗时数分钟。 |
| 目录分页（`pageSize`） | `40` | `rea_tools` 每页条数。 |
| 结果截断（`maxResultBytes`） | `65536` | `rea_call` 结果超过该大小截断，全文写文件。 |

没有 Ghidra 时 JavaScript / Electron 和 .NET 分析仍可用；原生二进制（exe / ELF / Mach-O）
需要 Ghidra **12.1.x** 与 **JDK 21+**。

手工覆盖设置：在你的 profile 的 `cordis.patch.yml` 里覆盖行：

```yaml
- id: rea-folded
  config:
    ghidraInstallDir: /Applications/ghidra_12.1.1_PUBLIC
```

## 验证

环境检查会为 REA CLI 与折叠工具显示绿色。然后在聊天里问，例如
"Use REA to analyze the Electron app /Applications/Visual Studio Code.app"。配置了 Ghidra 时，
底层的 `binary_session` 会报告引擎检查（`configuration` / `installation` / `headless` /
`native_decompiler` / `java`），均应 `ok: true`。

## License

MIT — 与它所分叉的 [dsh-rea](https://github.com/dushudou/dsh-rea) 及它连接的上游
[rea](https://github.com/morluto/rea) 适配器一致。
