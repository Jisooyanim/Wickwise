// The paid spike, run against a fake server on this machine. Costs nothing and sends nothing out.
import { spawn } from 'node:child_process'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { forbiddenEnv, MODELS } from '../../scripts/verify/claude-api-lib.mts'

const script = resolve(__dirname, '../../scripts/verify/claude-api.mjs')
const dirs: string[] = []
let server: Server
let base = ''
let seen: { method: string; url: string; headers: IncomingMessage['headers']; body: Record<string, unknown> }[] = []
let behaviour: (body: Record<string, unknown>, count: number) => { status: number; json: unknown } | null = () => null

const message = (model: string, cacheRead: boolean) => ({
  id: 'msg_mock',
  type: 'message',
  role: 'assistant',
  model,
  content: [{ type: 'text', text: JSON.stringify({ summary: 'ok', language: 'es', tags: ['a'] }) }],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage: {
    input_tokens: 40,
    output_tokens: 60,
    cache_creation_input_tokens: cacheRead ? 0 : 1700,
    cache_read_input_tokens: cacheRead ? 1700 : 0
  }
})

beforeAll(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      const body = text ? (JSON.parse(text) as Record<string, unknown>) : {}
      seen.push({ method: req.method ?? '', url: req.url ?? '', headers: req.headers, body })
      const send = (status: number, json: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(json))
      }
      // Only the mock key is accepted; the made-up wrong key must be refused.
      // The SDK sends the key as a bearer token; either header carries it.
      const credential = String(req.headers['x-api-key'] ?? req.headers['authorization'] ?? '')
      if (!credential.includes('mock')) {
        return send(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } })
      }
      if (req.url?.startsWith('/v1/models')) {
        return send(200, { data: Object.values(MODELS).map((id) => ({ id, type: 'model', display_name: id, created_at: '2026-01-01T00:00:00Z' })), has_more: false, first_id: null, last_id: null })
      }
      const model = String(body['model'])
      // 0 for the first request this model gets in a test, 1 for the second.
      const index = seen.filter((r) => r.url.startsWith('/v1/messages') && r.body['model'] === model).length - 1
      const custom = behaviour(body, index)
      if (custom) return send(custom.status, custom.json)
      send(200, message(model, index >= 1))
    })
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address()
  base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
})

afterAll(() => {
  server.close()
  dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true }))
})

function run(args: string[], env: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ww-spike-'))
  dirs.push(dir)
  const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !forbiddenEnv({ [name]: '1' }).length))
  return new Promise<{ code: number | null; out: string; dir: string }>((done) => {
    const child = spawn(process.execPath, [script, '--out-dir', dir, ...args], { env: { ...clean, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (c: Buffer) => (out += c))
    child.stderr.on('data', (c: Buffer) => (out += c))
    child.on('exit', (code) => done({ code, out, dir }))
  })
}

describe('claude-api.mjs against a fake server', () => {
  it('makes the planned calls with every setting, and records them', async () => {
    seen = []
    behaviour = () => null
    const { code, out, dir } = await run(['--mock', base])
    expect(code, out).toBe(0)
    const messages = seen.filter((r) => r.url.startsWith('/v1/messages'))
    expect(messages).toHaveLength(6)
    for (const family of Object.values(MODELS)) {
      const mine = messages.filter((r) => r.body['model'] === family)
      expect(mine, family).toHaveLength(2)
      const body = mine[0]?.body as {
        max_tokens: number
        thinking: unknown
        output_config: { effort: string; format: { type: string } }
        cache_control: unknown
        fallbacks: unknown
        system: unknown
      }
      expect(body['max_tokens']).toBe(2048)
      expect(body['thinking']).toEqual({ type: 'adaptive' })
      expect(body['output_config']['effort']).toBe('low')
      expect(body['output_config']['format']['type']).toBe('json_schema')
      expect(body['cache_control']).toEqual({ type: 'ephemeral' })
      expect(body['fallbacks']).toBe('default')
      expect(String(mine[0]?.headers['anthropic-beta'])).toContain('server-side-fallback-2026-07-01')
      expect(JSON.stringify(body['system'])).toMatch(/[áéíóúñ]/)
      expect(JSON.stringify(body)).not.toMatch(/reasoning|scratchpad/i)
    }
    expect(seen.filter((r) => r.url.startsWith('/v1/models')).length).toBeGreaterThanOrEqual(2)
    const result = JSON.parse(readFileSync(join(dir, 'claude-api-mock.json'), 'utf8'))
    expect(result.models.listed).toEqual(expect.arrayContaining(Object.values(MODELS)))
    expect(result.wrongKey).toMatchObject({ status: 401, type: 'authentication_error' })
    expect(result.opus.calls).toHaveLength(2)
    expect(result.opus.calls[1].usage.cache_read_input_tokens).toBe(1700)
    expect(result.totalUsd).toBeGreaterThan(0)
    expect(result.totalUsd).toBeLessThan(0.5)
    expect(JSON.parse(readFileSync(join(dir, 'spend-mock.json'), 'utf8')).runs.length).toBeGreaterThanOrEqual(6)
  }, 60_000)

  it('retries once without a parameter the model rejects, and says so', async () => {
    seen = []
    behaviour = (body, count) =>
      body['model'] === MODELS.haiku && 'fallbacks' in body && count === 0
        ? { status: 400, json: { type: 'error', error: { type: 'invalid_request_error', message: 'fallbacks: not supported for this model' } } }
        : null
    const { code, out, dir } = await run(['--mock', base])
    expect(code, out).toBe(0)
    const result = JSON.parse(readFileSync(join(dir, 'claude-api-mock.json'), 'utf8'))
    expect(result.haiku.calls[0]).toMatchObject({ ok: false, status: 400 })
    expect(result.haiku.calls[1]).toMatchObject({ ok: true, dropped: ['fallbacks'] })
    expect(result.haiku.calls.length).toBeLessThanOrEqual(4)
    behaviour = () => null
  }, 60_000)

  it('records a cut-off reply, which the SDK cannot parse, as its own result at its worst-case cost', async () => {
    seen = []
    behaviour = (body) => {
      if (body['model'] !== MODELS.opus) return null
      return { status: 200, json: { ...message(MODELS.opus, false), stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"summ' }] } }
    }
    const { out, dir } = await run(['--mock', base])
    const result = JSON.parse(readFileSync(join(dir, 'claude-api-mock.json'), 'utf8'))
    expect(result.opus.calls[0]).toMatchObject({ ok: false, parseFailure: true, status: null })
    expect(result.opus.calls[0].usd).toBeGreaterThan(0.04)
    expect(result.opus.calls).toHaveLength(1)
    expect(out).toMatch(/cut off at max_tokens/)
    behaviour = () => null
  }, 60_000)

  it('stops when the next call could pass the cap', async () => {
    seen = []
    const dir = mkdtempSync(join(tmpdir(), 'ww-spike-'))
    dirs.push(dir)
    const ledger = join(dir, 'spend-mock.json')
    rmSync(ledger, { force: true })
    writeFileSync(ledger, JSON.stringify({ runs: [{ at: 'x', usd: 0.499 }] }))
    const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !forbiddenEnv({ [name]: '1' }).length))
    const code = await new Promise<number | null>((done) => {
      const child = spawn(process.execPath, [script, '--out-dir', dir, '--mock', base], { env: clean, stdio: 'ignore' })
      child.on('exit', done)
    })
    expect(code).toBe(2)
    expect(seen.filter((r) => r.url.startsWith('/v1/messages'))).toHaveLength(0)
  }, 60_000)

  it('refuses to start when the environment could redirect the key', async () => {
    seen = []
    const { code, out } = await run(['--mock', base], { ANTHROPIC_BASE_URL: 'http://evil.test' })
    expect(code).toBe(2)
    expect(out).toMatch(/ANTHROPIC_BASE_URL/)
    expect(out).not.toMatch(/evil\.test/)
    expect(seen).toHaveLength(0)
  }, 60_000)

  it('accepts only a loopback address, and never asks for a key in mock mode', async () => {
    seen = []
    const { code, out } = await run(['--mock', 'https://api.example.test'])
    expect(code).toBe(2)
    expect(out).toMatch(/127\.0\.0\.1/)
  }, 60_000)

  it('refuses without a terminal outside mock mode', async () => {
    const { code, out } = await run([])
    expect(code).toBe(2)
    expect(out).toMatch(/terminal/i)
  }, 60_000)
})
