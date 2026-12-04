/**
 * Minimal stdio JSON-RPC client for the upstream `rea --mcp` server.
 *
 * The harness ships an official MCP client, but it registers every server tool
 * as its own `mcp__<server>__*` entry. REA answers with 207 tools totalling
 * ~3.1 MB of JSON schema, which is sent on every request and, at a 128K window,
 * alone exceeds the whole context budget. This client keeps the same wire
 * protocol and folds the catalog behind two harness tools instead.
 *
 * @module dsh-rea-folded/rea-client
 */

import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const PROTOCOL_VERSION = '2024-11-05'
const DEFAULT_TIMEOUT_MS = 300_000

/** Choose the same command form dsh-rea uses for this platform. */
export function reaCommand() {
  return process.platform === 'win32'
    ? { command: 'cmd.exe', args: ['/c', 'rea', '--mcp'] }
    : { command: 'rea', args: ['--mcp'] }
}

/**
 * One live connection to `rea --mcp`.
 *
 * Requests are serialized: REA is a single-threaded analysis server and
 * overlapping calls would interleave their stdout frames.
 */
export class ReaClient {
  #child
  #buffer = ''
  #pending = new Map()
  #nextId = 0
  #ready
  #tools
  #queue = Promise.resolve()
  #log
  #options

  /**
   * @param {{ log?: (message: string) => void, command?: {command: string, args: string[]}, env?: () => Record<string, string> }} [options]
   */
  constructor(options = {}) {
    this.#log = options.log ?? (() => {})
    this.#options = options
  }

  /** Tool catalog as the server last reported it (raw MCP entries). */
  get tools() {
    return this.#tools ?? []
  }

  /** Connect and complete the MCP handshake; resolves once tools are listed. */
  async connect() {
    if (this.#ready !== undefined) return this.#ready
    this.#ready = this.#handshake().catch((error) => {
      this.#ready = undefined
      this.dispose()
      throw error
    })
    return this.#ready
  }

  async #handshake() {
    const resolved = typeof this.#options.command === 'function' ? this.#options.command() : this.#options.command
    const { command, args } = resolved ?? reaCommand()
    const extraEnv = this.#options.env?.() ?? {}
    this.#child = spawn(command, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ...extraEnv },
    })
    this.#child.stdout.setEncoding('utf8')
    this.#child.stdout.on('data', (chunk) => this.#onData(chunk))
    this.#child.stderr.setEncoding('utf8')
    this.#child.stderr.on('data', (chunk) => {
      const text = String(chunk).trim()
      if (text !== '') this.#log(`[rea stderr] ${text}`)
    })
    this.#child.on('exit', (code) => {
      this.#ready = undefined
      for (const { reject } of this.#pending.values()) {
        reject(new Error(`rea --mcp exited (code ${String(code)})`))
      }
      this.#pending.clear()
    })
    const init = await this.#request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'dsh-rea-folded', version: '1.2.0-fold.1' },
    })
    const listed = await this.#request('tools/list', {})
    this.#tools = Array.isArray(listed?.tools) ? listed.tools : []
    try {
      this.#child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`)
    } catch {
      /* the server may not require it */
    }
    this.#log(`ready: ${String(this.#tools.length)} tools (${String(init?.serverInfo?.name ?? 'rea')})`)
    return this.#tools
  }

  #onData(chunk) {
    this.#buffer += chunk
    let newline
    while ((newline = this.#buffer.indexOf('\n')) >= 0) {
      const line = this.#buffer.slice(0, newline).trim()
      this.#buffer = this.#buffer.slice(newline + 1)
      if (!line.startsWith('{')) continue
      let message
      try {
        message = JSON.parse(line)
      } catch {
        continue
      }
      if (message.id === undefined) continue
      const waiter = this.#pending.get(message.id)
      if (waiter === undefined) continue
      this.#pending.delete(message.id)
      if (message.error !== undefined) waiter.reject(new Error(`${String(message.error.message ?? 'rea error')} (code ${String(message.error.code ?? '?')})`))
      else waiter.resolve(message.result)
    }
  }

  #request(method, params, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const child = this.#child
    if (child === undefined || child.stdin.destroyed) return Promise.reject(new Error('rea client is not connected'))
    const id = ++this.#nextId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id)
        reject(new Error(`rea ${method} timed out after ${String(timeoutMs)} ms`))
      }, timeoutMs)
      timer.unref?.()
      this.#pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer)
          resolve(value)
        },
        reject: (error) => {
          clearTimeout(timer)
          reject(error)
        },
      })
      try {
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
      } catch (error) {
        clearTimeout(timer)
        this.#pending.delete(id)
        reject(error)
      }
    })
  }

  /** Call one REA tool by its raw MCP name. */
  async call(name, args, timeoutMs = DEFAULT_TIMEOUT_MS) {
    await this.connect()
    const run = this.#queue.then(() => this.#request('tools/call', { name, arguments: args ?? {} }, timeoutMs))
    this.#queue = run.catch(() => {})
    return run
  }

  /** Drop the child process; the next call reconnects. */
  dispose() {
    const child = this.#child
    this.#child = undefined
    this.#ready = undefined
    this.#tools = undefined
    if (child !== undefined && !child.killed) {
      try {
        child.stdin.end()
        child.kill()
      } catch {
        /* already gone */
      }
    }
  }
}

/** Flatten one MCP tool result into text, spilling binary content to files. */
export function renderMcpResult(result, spillDir) {
  const content = Array.isArray(result?.content) ? result.content : []
  const parts = []
  for (const [index, block] of content.entries()) {
    if (block?.type === 'text') {
      parts.push(String(block.text ?? ''))
      continue
    }
    if (block?.type === 'image' || block?.type === 'audio') {
      const extension = String(block.mimeType ?? 'application/octet-stream').split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'bin'
      try {
        mkdirSync(spillDir, { recursive: true })
        const file = join(spillDir, `rea-${Date.now().toString(36)}-${String(index)}.${extension}`)
        writeFileSync(file, Buffer.from(String(block.data ?? ''), 'base64'))
        parts.push(`[${String(block.type)} written to ${file} (${String(block.mimeType ?? 'unknown')})]`)
      } catch (error) {
        parts.push(`[${String(block.type)} omitted: ${error instanceof Error ? error.message : String(error)}]`)
      }
      continue
    }
    parts.push(JSON.stringify(block))
  }
  if (result?.isError === true) throw new Error(parts.join('\n') || 'rea tool returned an error')
  return parts.join('\n')
}
