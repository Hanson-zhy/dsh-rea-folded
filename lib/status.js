/**
 * Setup probes for the Plugins page guide: the REA CLI and its version,
 * Ghidra, and Java. Every probe is local and bounded; nothing here talks to
 * the network. Kept free of DSH imports so it runs (and is tested) anywhere.
 *
 * @module dsh-rea/status
 */

import { execFile } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { delimiter, join } from 'node:path';

/** Oldest REA whose tool schemas strict providers (DeepSeek's native model) accept — morluto/rea#1329. */
export const MIN_REA_VERSION = '6.3.0';

/** Ghidra line REA 6.x supports. */
export const SUPPORTED_GHIDRA = '12.1';

/** Java major version Ghidra 12 requires. */
export const MIN_JAVA_MAJOR = 21;

/** `rea --mcp` in the form the platform needs (npm shims are .cmd files on Windows). */
export function reaCommand() {
  return process.platform === 'win32' ? { command: 'cmd.exe', args: ['/c', 'rea', '--mcp'] } : { command: 'rea', args: ['--mcp'] };
}

/** Run a short command; resolves with stdout+stderr, or undefined when it cannot run. */
function run(command, args, timeoutMs = 15_000) {
  return new Promise((resolve) => {
    execFile(command, args, { timeout: timeoutMs, windowsHide: true, shell: process.platform === 'win32' }, (error, stdout, stderr) => {
      if (error !== null && error.code === 'ENOENT') resolve(undefined);
      else resolve(`${stdout ?? ''}${stderr ?? ''}`);
    });
  });
}

/** First executable named `bin` on PATH. */
function which(bin) {
  const names = process.platform === 'win32' ? [`${bin}.cmd`, `${bin}.exe`, bin] : [bin];
  for (const directory of (process.env.PATH ?? '').split(delimiter)) {
    if (directory === '') continue;
    for (const candidate of names) {
      const file = join(directory, candidate);
      try {
        if (statSync(file).isFile()) return file;
      } catch {
        // not here
      }
    }
  }
  return undefined;
}

/** Compare dotted versions numerically (prerelease suffixes ignored). */
export function versionAtLeast(version, minimum) {
  const parse = (text) => text.split('-')[0].split('.').map((part) => Number.parseInt(part, 10) || 0);
  const a = parse(version);
  const b = parse(minimum);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const left = a[index] ?? 0;
    const right = b[index] ?? 0;
    if (left !== right) return left > right;
  }
  return true;
}

/** Ghidra's version from `Ghidra/application.properties`, or undefined. */
function ghidraVersion(dir) {
  try {
    const text = readFileSync(join(dir, 'Ghidra', 'application.properties'), 'utf8');
    return /application\.version=([^\s]+)/.exec(text)?.[1];
  } catch {
    return undefined;
  }
}

/**
 * What the setup guide shows. Every probe is local and bounded; nothing here
 * talks to the network.
 */
export async function probeStatus(options) {
  const reaPath = which('rea');
  let rea = { found: false, minVersion: MIN_REA_VERSION, ok: false };
  if (reaPath !== undefined) {
    const output = await run(reaPath, ['--version']);
    const version = output === undefined ? undefined : /(\d+\.\d+\.\d+(?:-[\w.]+)?)/.exec(output)?.[1];
    rea = { found: true, path: reaPath, minVersion: MIN_REA_VERSION, ...(version !== undefined ? { version } : {}), ok: version !== undefined && versionAtLeast(version, MIN_REA_VERSION) };
  }

  const fromSettings = options.ghidraInstallDir !== '' ? options.ghidraInstallDir : undefined;
  const fromEnv = process.env.GHIDRA_INSTALL_DIR !== undefined && process.env.GHIDRA_INSTALL_DIR !== '' ? process.env.GHIDRA_INSTALL_DIR : undefined;
  const dir = fromSettings ?? fromEnv;
  let ghidra = { configured: dir !== undefined, supported: SUPPORTED_GHIDRA, ok: false };
  if (dir !== undefined) {
    const exists = existsSync(dir);
    const version = exists ? ghidraVersion(dir) : undefined;
    ghidra = {
      configured: true,
      dir,
      source: fromSettings !== undefined ? 'settings' : 'env',
      exists,
      ...(version !== undefined ? { version } : {}),
      supported: SUPPORTED_GHIDRA,
      ok: version !== undefined && version.startsWith(SUPPORTED_GHIDRA),
    };
  }

  const javaOutput = which('java') === undefined ? undefined : await run('java', ['-version']);
  const javaVersion = javaOutput === undefined || /Unable to locate a Java Runtime/i.test(javaOutput) ? undefined : /version "(\d+)(?:\.(\d+))?/.exec(javaOutput);
  const javaMajor = javaVersion === undefined || javaVersion === null ? undefined : Number(javaVersion[1] === '1' ? javaVersion[2] : javaVersion[1]);
  const java = { found: javaMajor !== undefined, minMajor: MIN_JAVA_MAJOR, ...(javaMajor !== undefined ? { major: javaMajor } : {}), ok: javaMajor !== undefined && javaMajor >= MIN_JAVA_MAJOR };

  return {
    rea,
    ghidra,
    java,
    tools: { count: options.toolCount() },
    timeoutMs: options.toolCallTimeoutMs,
    platform: process.platform,
  };
}
