/**
 * dsh-rea-folded — REA with a folded tool surface, keeping dsh-rea's UI.
 *
 * This is a vendored fork of `dsh-rea@1.2.0`. The fork keeps everything the
 * Plugins page needs (the `rea/status` Remote and the browser half, so the
 * Ghidra-path / call-timeout settings stay editable in place), and replaces
 * only the tool surface:
 *
 *   dsh-rea       mounts the official MCP client → 207 `mcp__rea__*` tools,
 *                 ~3.1 MB of JSON schema replayed in every single request
 *   dsh-rea-folded registers `rea_tools` (browse/lookup) and `rea_call`
 *                 (invoke) → ~650 bytes, every REA capability still reachable
 *
 * Why: 3.1 MB of schema cannot be compacted away (compaction summarizes
 * messages, never tool definitions), so on a 128K-window model the tool
 * catalog alone exceeds the whole context and every model switch fails with
 * "no safe compaction range". Folding makes those windows usable again.
 *
 * @module dsh-rea-folded
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import z from '@deepseek-ai/schemastery';
import { MIN_REA_VERSION, probeStatus, reaCommand } from './status.js';
import { ReaClient, renderMcpResult } from '../rea-client.js';

export { MIN_REA_VERSION, MIN_JAVA_MAJOR, SUPPORTED_GHIDRA, probeStatus, versionAtLeast } from './status.js';

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'dsh-rea-folded';

const DEFAULT_TIMEOUT_MS = 300_000;

export const Config = z.object({
  ghidraInstallDir: z
    .string()
    .default('')
    .description('Ghidra 12.1.x install directory, passed to REA as GHIDRA_INSTALL_DIR. Empty: inherit the environment.')
    .volatile(),
  toolCallTimeoutMs: z
    .number()
    .step(1)
    .min(10_000)
    .default(DEFAULT_TIMEOUT_MS)
    .description('Timeout for one REA tool call, in milliseconds. Decompilation of large binaries can take minutes.')
    .volatile(),
  pageSize: z
    .number()
    .step(1)
    .min(5)
    .max(200)
    .default(40)
    .description('How many catalog entries one rea_tools page lists.')
    .volatile(),
  maxResultBytes: z
    .number()
    .step(1)
    .min(1024)
    .default(65_536)
    .description('Truncate one REA tool result above this many bytes; the full text is written beside the spill directory.')
    .volatile(),
});

/** Read a volatile reference or a plain value (hosts without volatile config). */
function read(value) {
  return value !== null && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value;
}

/** Count the folded REA tools (rea_tools / rea_call), when the tool registry can say. */
function countReaTools(ctx) {
  try {
    const tools = ctx.get('tools');
    const schemas = typeof tools?.schemas === 'function' ? tools.schemas() : undefined;
    if (!Array.isArray(schemas)) return undefined;
    return schemas.filter((schema) => schema?.name === 'rea_tools' || schema?.name === 'rea_call').length;
  } catch {
    return undefined;
  }
}

/** Mark one `@Remote(method)` method without decorator syntax. */
function markRemoteMethod(Remote, prototype, method) {
  const decorator = Remote(method);
  decorator(undefined, {
    name: method,
    private: false,
    static: false,
    addInitializer(fn) {
      fn.call(Object.create(prototype));
    },
  });
}

/** Mount the `rea/*` Remote namespace for the Plugins page (Web host only). */
async function mountRemote(ctx, statusOf, logger) {
  if (typeof ctx.reflect?.provide !== 'function') return;
  let protocol;
  try {
    protocol = await import('@deepseek-ai/dsh-typert-protocol');
  } catch (error) {
    logger.warn(`setup guide unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  class ReaRemote extends protocol.TypertRemoteService {
    constructor(context) {
      super(context, 'rea');
    }

    /** Setup status for the Plugins page guide. */
    async status(request) {
      return await statusOf();
    }
  }
  markRemoteMethod(protocol.Remote, ReaRemote.prototype, 'status');
  new ReaRemote(ctx);
}

/** 一行目录：工具名 + 一句话用途。 */
function summarise(tool) {
  const description = String(tool.description ?? '').replace(/\s+/g, ' ').trim();
  const short = description.length > 140 ? `${description.slice(0, 137)}...` : description;
  return `- ${String(tool.name)}: ${short}`;
}

/** 单个工具的紧凑参数说明（只列参数名/类型/必填/描述首句）。 */
function describeSchema(tool) {
  const schema = tool.inputSchema ?? {};
  const properties = schema.properties ?? {};
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const lines = Object.entries(properties).map(([key, value]) => {
    const type = Array.isArray(value?.type) ? value.type.join('|') : String(value?.type ?? 'any');
    const description = String(value?.description ?? '').replace(/\s+/g, ' ').trim();
    const clipped = description.length > 200 ? `${description.slice(0, 197)}...` : description;
    const flag = required.has(key) ? ' (required)' : '';
    return `  - ${key}: ${type}${flag}${clipped === '' ? '' : ` — ${clipped}`}`;
  });
  return lines.length === 0 ? '  (no parameters)' : lines.join('\n');
}

/** 超大结果落盘，返回路径。 */
function spillResult(text, dir) {
  try {
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `rea-result-${Date.now().toString(36)}.txt`);
    writeFileSync(file, text);
    return file;
  } catch {
    return '(could not be written)';
  }
}

const TEXT_OUTPUT = {
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: { text: { type: 'string', required: true } },
  },
  render: (_args, value) => [{ type: 'text', text: String(value.text) }],
};

export async function apply(ctx, config) {
  const logger = typeof ctx.logger === 'function' ? ctx.logger('rea') : { info() {}, warn: console.warn };
  const client = new ReaClient({
    command: () => reaCommand(),
    env: () => {
      const ghidraInstallDir = read(config.ghidraInstallDir) ?? '';
      return ghidraInstallDir !== '' ? { GHIDRA_INSTALL_DIR: ghidraInstallDir } : {};
    },
    log: (message) => logger.info?.(message),
  });

  const settings = () => ({
    toolCallTimeoutMs: read(config.toolCallTimeoutMs) ?? DEFAULT_TIMEOUT_MS,
    pageSize: read(config.pageSize) ?? 40,
    maxResultBytes: read(config.maxResultBytes) ?? 65536,
  });
  const spillDir = () => {
    const home = process.env.DSH_HOME ?? `${process.env.HOME ?? '.'}/.dsh`;
    return join(home, 'cache', 'rea-fold');
  };

  // 设置变更（volatile）后重启 REA 子进程，让它看到新的 GHIDRA_INSTALL_DIR。
  ctx.on('loader/volatile-update', () => client.dispose());
  ctx.effect(() => () => client.dispose());

  ctx.tools.register({
    name: 'rea_tools',
    description:
      'Browse the REA (Reverse Engineer Anything) tool catalog on demand. '
      + 'No arguments: category overview plus the first page of tool names; '
      + '`query`: keyword search; `tool`: the full parameter schema for one tool. '
      + 'Look a tool up here before calling rea_call.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', description: 'Case-insensitive keyword matched against tool names and descriptions.' },
        tool: { type: 'string', description: 'Exact tool name: return its parameter schema instead of the list.' },
        page: { type: 'integer', description: 'Zero-based page of the listing (default 0).' },
      },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const { pageSize } = settings();
      const tools = await client.connect();
      const wanted = typeof args?.tool === 'string' ? args.tool.trim() : '';
      if (wanted !== '') {
        const tool = tools.find((entry) => entry.name === wanted);
        if (tool === undefined) {
          const near = tools.map((entry) => entry.name)
            .filter((entryName) => entryName.includes(wanted) || wanted.includes(entryName))
            .slice(0, 10);
          return { text: `Unknown REA tool "${wanted}".${near.length > 0 ? ` Did you mean: ${near.join(', ')}?` : ' Search with rea_tools {query}.'}` };
        }
        return { text: `REA tool: ${tool.name}\n${String(tool.description ?? '').trim()}\n\nParameters:\n${describeSchema(tool)}` };
      }

      const query = typeof args?.query === 'string' ? args.query.trim().toLowerCase() : '';
      const matched = query === ''
        ? tools
        : tools.filter((tool) => `${String(tool.name)} ${String(tool.description ?? '')}`.toLowerCase().includes(query));
      const page = Number.isInteger(args?.page) && args.page >= 0 ? args.page : 0;
      const start = page * pageSize;
      const slice = matched.slice(start, start + pageSize);
      const header = query === ''
        ? `REA exposes ${String(tools.length)} tools. Load one schema with rea_tools {tool:"<name>"}, then run it with rea_call.\n`
        : `Matched ${String(matched.length)} of ${String(tools.length)} REA tools for "${query}".\n`;
      const overview = query === '' && page === 0
        ? `\nCategories: ${Object.entries(tools.reduce((accumulator, tool) => {
            const parts = String(tool.name).split('_');
            const key = parts.length > 1 ? `${parts[0]}_*` : tool.name;
            accumulator[key] = (accumulator[key] ?? 0) + 1;
            return accumulator;
          }, {})).map(([key, count]) => `${key}(${String(count)})`).join(', ')}\n`
        : '';
      const body = slice.length === 0 ? '\n(no entries on this page)' : `\n${slice.map(summarise).join('\n')}`;
      const more = start + slice.length < matched.length
        ? `\n\nMore on page ${String(page + 1)}: pass {page:${String(page + 1)}}.`
        : '';
      return { text: `${header}${overview}${body}${more}` };
    },
  });

  ctx.tools.register({
    name: 'rea_call',
    description:
      'Run one REA (Reverse Engineer Anything) analysis tool. Look it up with rea_tools first '
      + '(that returns its parameter schema), then pass {tool, arguments}. Oversized results are '
      + 'truncated and the full text is written to a file whose path is reported.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        tool: { type: 'string', description: 'Exact REA tool name, as listed by rea_tools.' },
        arguments: { type: 'object', description: 'Arguments object for that tool.' },
      },
      required: ['tool'],
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const toolName = typeof args?.tool === 'string' ? args.tool.trim() : '';
      if (toolName === '') throw new Error('rea_call requires a tool name; browse them with rea_tools');
      const { toolCallTimeoutMs, maxResultBytes } = settings();
      const callArguments = typeof args?.arguments === 'object' && args.arguments !== null ? args.arguments : {};
      const tools = await client.connect();
      if (!tools.some((tool) => tool.name === toolName)) throw new Error(`unknown REA tool "${toolName}"; list the catalog with rea_tools`);
      const result = await client.call(toolName, callArguments, toolCallTimeoutMs);
      if (exec?.signal?.aborted === true) throw new Error('cancelled');
      let text = renderMcpResult(result, spillDir());
      const bytes = Buffer.byteLength(text, 'utf8');
      if (bytes > maxResultBytes) {
        const file = spillResult(text, spillDir());
        text = `${text.slice(0, maxResultBytes)}\n\n[... truncated at ${String(maxResultBytes)} bytes of ${String(bytes)}; full output: ${file}]`;
      }
      return { text: text === '' ? `${toolName} completed with no textual output.` : text };
    },
  });

  logger.info('REA tools folded into rea_tools/rea_call (the whole 207-tool catalog no longer rides in every request)');

  await mountRemote(
    ctx,
    async () =>
      await probeStatus({
        ghidraInstallDir: read(config.ghidraInstallDir) ?? '',
        toolCallTimeoutMs: read(config.toolCallTimeoutMs) ?? DEFAULT_TIMEOUT_MS,
        toolCount: () => countReaTools(ctx),
      }),
    logger,
  );
}
