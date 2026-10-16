/**
 * dsh-rea host plugin.
 *
 * Mounts the official MCP client (`@deepseek-ai/dsh-mcp-client`) for the
 * upstream `rea --mcp` stdio server, so the model sees `mcp__rea__*` tools,
 * and owns the two settings people actually change — the Ghidra install
 * directory and the per-call timeout. Both are volatile Config fields: the
 * Plugins page edits them in place, and a change remounts the MCP client so
 * the REA child restarts with the new environment.
 *
 * A Typert Remote namespace (`rea/status`) reports what the setup guide on the
 * Plugins page needs: the REA CLI and its version, Ghidra, Java, and whether
 * the tools are registered.
 *
 * @module dsh-rea
 */

import z from '@deepseek-ai/schemastery';
import { MIN_REA_VERSION, probeStatus, reaCommand } from './status.js';

export { MIN_REA_VERSION, MIN_JAVA_MAJOR, SUPPORTED_GHIDRA, probeStatus, versionAtLeast } from './status.js';

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'dsh-rea';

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
});

/** Read a volatile reference or a plain value (hosts without volatile config). */
function read(value) {
  return value !== null && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value;
}

/** Count registered `mcp__rea__*` tools, when the tool registry can say. */
function countReaTools(ctx) {
  try {
    const tools = ctx.get('tools');
    const schemas = typeof tools?.schemas === 'function' ? tools.schemas() : undefined;
    if (!Array.isArray(schemas)) return undefined;
    return schemas.filter((schema) => typeof schema?.name === 'string' && schema.name.startsWith('mcp__rea__')).length;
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

export async function apply(ctx, config) {
  const logger = typeof ctx.logger === 'function' ? ctx.logger('rea') : { info() {}, warn: console.warn };
  const mcp = await import('@deepseek-ai/dsh-mcp-client');
  let fiber;

  const mount = (reason) => {
    const ghidraInstallDir = read(config.ghidraInstallDir) ?? '';
    const toolCallTimeoutMs = read(config.toolCallTimeoutMs) ?? DEFAULT_TIMEOUT_MS;
    fiber?.dispose?.();
    fiber = ctx.plugin(mcp, {
      transport: 'stdio',
      serverName: 'rea',
      ...reaCommand(),
      env: ghidraInstallDir !== '' ? { GHIDRA_INSTALL_DIR: ghidraInstallDir } : {},
      toolCallTimeoutMs,
      failOnStartupError: false,
    });
    logger.info(`REA MCP client ${reason}${ghidraInstallDir !== '' ? ` (GHIDRA_INSTALL_DIR=${ghidraInstallDir})` : ''}`);
  };

  mount('mounted');
  // Volatile settings are committed in place; restart the REA child so it sees them.
  ctx.on('loader/volatile-update', () => mount('restarted after a settings change'));
  ctx.effect(() => () => fiber?.dispose?.());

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
