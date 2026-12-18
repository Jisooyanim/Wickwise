// The paid spike, run against a fake server on this machine. Costs nothing and sends nothing out.
import { spawn } from 'node:child_process'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { forbiddenEnv, MODELS } from '../../scripts/verify/claude-api-lib.mts'

const script = resolve(__dirname, '../../scripts/verify/claude-api.mjs')
const dirs: string[] = []
let server: Server
let base = ''
type Seen = { method: string; url: string; headers: IncomingMessage['headers']; body: Record<string, unknown> }
let seen: Seen[] = []
let behaviour: (body: Record<string, unknown>, index: number) => { status: number; json: unknown } | null = () => null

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

const isMessage = (r: Seen) => r.url.startsWith('/v1/messages')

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
      // The SDK sends the key as a bearer token; either header carries it. Only the mock key is accepted.
      const credential = String(req.headers['x-api-key'] ?? req.headers['authorization'] ?? '')
      if (!credential.includes('mock')) {
        return send(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } })
      }
      if (req.url?.startsWith('/v1/models')) {
        return send(200, { data: Object.values(MODELS).map((id) => ({ id, type: 'model', display_name: id, created_at: '2026-01-01T00:00:00Z' })), has_more: false, first_id: null, last_id: null })
      }
      const model = String(body['model'])
      // 0 for the first request this model gets in a test, 1 for the second.
      const index = seen.filter((r) => isMessage(r) && r.body['model'] === model).length - 1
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

const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([name]) => !forbiddenEnv({ [name]: '1' }).length))
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'ww-spike-'))
  dirs.push(dir)
  return dir
}

function runRaw(args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: number | null; out: string }>((done) => {
    const child = spawn(process.execPath, [script, ...args], { env: { ...cleanEnv(), ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (c: Buffer) => (out += c))
    child.stderr.on('data', (c: Buffer) => (out += c))
    child.on('exit', (code) => done({ code, out }))
  })
}

async function run(args: string[], env: Record<string, string> = {}, dir = tempDir()) {
  const { code, out } = await runRaw(['--out-dir', dir, ...args], env)
  return { code, out, dir }
}

const resultsOf = (dir: string) => JSON.parse(readFileSync(join(dir, 'claude-api-mock.json'), 'utf8'))

describe('claude-api.mjs against a fake server', () => {
  it('makes the planned calls with every setting, and records them', async () => {
    seen = []
    behaviour = () => null
    const { code, out, dir } = await run(['--mock', base])
    expect(code, out).toBe(0)
    const messages = seen.filter(isMessage)
    expect(messages).toHaveLength(9)
    for (const model of Object.values(MODELS)) {
      const mine = messages.filter((r) => r.body['model'] === model)
      expect(mine, model).toHaveLength(3)
      const [raw, repeat, stable] = mine as [Seen, Seen, Seen]
      for (const call of [raw, repeat, stable]) {
        const body = call.body as {
          max_tokens: number
          thinking: unknown
          output_config: { effort: string; format: { type: string } }
          cache_control: unknown
          system: unknown
        }
        expect(body.max_tokens).toBe(2048)
        expect(body.thinking).toEqual({ type: 'adaptive' })
        expect(body.output_config.effort).toBe('low')
        expect(body.output_config.format.type).toBe('json_schema')
        expect(body.cache_control).toEqual({ type: 'ephemeral' })
        expect(JSON.stringify(body.system)).toMatch(/[áéíóúñ]/)
        expect(JSON.stringify(body)).not.toMatch(/reasoning|scratchpad/i)
        expect(String(call.headers['authorization'])).toMatch(/^Bearer /)
      }
      // The first two calls go through the beta path with server-side fallback; the third is the stable parse, with neither.
      for (const call of [raw, repeat]) {
        expect(call.body['fallbacks']).toBe('default')
        expect(String(call.headers['anthropic-beta'])).toContain('server-side-fallback-2026-07-01')
      }
      expect(stable.url).toBe('/v1/messages')
      expect(stable.body['fallbacks']).toBeUndefined()
      expect(String(stable.headers['anthropic-beta'] ?? '')).not.toContain('server-side-fallback')
      expect(String(stable.headers['anthropic-beta'] ?? '')).not.toContain('structured-outputs')
    }
    expect(seen.filter((r) => r.url.startsWith('/v1/models')).length).toBeGreaterThanOrEqual(2)
    const result = resultsOf(dir)
    expect(result.sdk).toMatch(/^\d+\.\d+\.\d+/)
    expect(result.models.listed).toEqual(expect.arrayContaining(Object.values(MODELS)))
    expect(result.wrongKey).toMatchObject({ status: 401, type: 'authentication_error', class: 'AuthenticationError' })
    expect(result.opus.calls.map((c: { via: string }) => c.via)).toEqual(['create', 'beta-parse', 'parse'])
    expect(result.opus.calls[1].usage.cache_read_input_tokens).toBe(1700)
    expect(result.opus.calls[0]).toMatchObject({ ok: true, valid: true, stopReason: 'end_turn' })
    expect(result.totalUsd).toBeGreaterThan(0)
    expect(result.totalUsd).toBeLessThan(0.5)
    const ledger = JSON.parse(readFileSync(join(dir, 'spend-mock.json'), 'utf8')).runs
    expect(ledger).toHaveLength(9)
    expect(ledger.every((entry: { usd: number }) => entry.usd < 0.01)).toBe(true)
  }, 60_000)

  it('never asks for a key in mock mode, and the mock key reaches neither the screen nor the results', async () => {
    seen = []
    behaviour = () => null
    const { out, dir } = await run(['--mock', base])
    expect(out).not.toMatch(/paste the key/i)
    expect(out).not.toContain('x'.repeat(8))
    expect(readFileSync(join(dir, 'claude-api-mock.json'), 'utf8')).not.toContain('x'.repeat(8))
  }, 60_000)

  it('retries once without a parameter the model rejects, and says so', async () => {
    seen = []
    behaviour = (body, index) =>
      body['model'] === MODELS.haiku && 'fallbacks' in body && index === 0
        ? { status: 400, json: { type: 'error', error: { type: 'invalid_request_error', message: 'fallbacks: not supported for this model' } } }
        : null
    const { code, out, dir } = await run(['--mock', base])
    expect(code, out).toBe(0)
    const calls = resultsOf(dir).haiku.calls
    expect(calls[0]).toMatchObject({ ok: false, status: 400, usd: 0 })
    expect(calls[1]).toMatchObject({ ok: true, dropped: ['fallbacks'] })
    expect(calls).toHaveLength(4)
    behaviour = () => null
  }, 60_000)

  it('records a cut-off reply: the raw call keeps the stop reason, parse() throws and is counted at its worst case', async () => {
    seen = []
    behaviour = (body) => {
      if (body['model'] !== MODELS.opus) return null
      return { status: 200, json: { ...message(MODELS.opus, false), stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"summ' }] } }
    }
    const { out, dir } = await run(['--mock', base])
    const calls = resultsOf(dir).opus.calls
    expect(calls[0]).toMatchObject({ ok: true, stopReason: 'max_tokens', valid: false, via: 'create' })
    expect(calls[1]).toMatchObject({ ok: false, parseFailure: true, status: null, via: 'beta-parse' })
    expect(calls[1].usd).toBeGreaterThan(0.04)
    expect(calls).toHaveLength(2)
    expect(out).toMatch(/max_tokens/)
    behaviour = () => null
  }, 60_000)

  it('refuses before sending anything when the planned calls could pass the cap', async () => {
    seen = []
    behaviour = () => null
    const dir = tempDir()
    writeFileSync(join(dir, 'spend-mock.json'), JSON.stringify({ runs: [{ id: 'a', at: 'x', usd: 0.499 }] }))
    const { code } = await run(['--mock', base], {}, dir)
    expect(code).toBe(2)
    expect(seen.filter(isMessage)).toHaveLength(0)
  }, 60_000)

  it('stops before a call when another run has used up the cap meanwhile', async () => {
    seen = []
    const dir = tempDir()
    // After the first call is received, "another run" records spend that leaves no room.
    behaviour = () => {
      writeFileSync(join(dir, 'spend-mock.json'), JSON.stringify({ runs: [{ id: 'other', at: 'x', usd: 0.49 }] }))
      return null
    }
    const { code, out } = await run(['--mock', base], {}, dir)
    expect(code, out).toBe(2)
    expect(out).toMatch(/pass the cap/)
    expect(seen.filter(isMessage)).toHaveLength(1)
    behaviour = () => null
  }, 60_000)

  it('counts a call at its worst case before it is answered, so a cut-off run leaves it recorded', async () => {
    seen = []
    const dir = tempDir()
    let ledgerDuringCall = 0
    behaviour = () => {
      if (ledgerDuringCall > 0) return null
      ledgerDuringCall = (JSON.parse(readFileSync(join(dir, 'spend-mock.json'), 'utf8')).runs as { usd: number }[]).reduce((sum, r) => sum + r.usd, 0)
      return null
    }
    await run(['--mock', base], {}, dir)
    // While the very first call was in flight, its worst case was already in the ledger.
    expect(ledgerDuringCall).toBeGreaterThan(0.04)
    behaviour = () => null
  }, 60_000)

  it('refuses a second run while one is working', async () => {
    seen = []
    const dir = tempDir()
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'spend-mock.json.lock'), '')
    const { code, out } = await run(['--mock', base], {}, dir)
    expect(code).toBe(2)
    expect(out).toMatch(/already running|delete/i)
    expect(seen).toHaveLength(0)
  }, 60_000)

  it('refuses to start when the environment could redirect the key', async () => {
    seen = []
    const { code, out } = await run(['--mock', base], { ANTHROPIC_BASE_URL: 'http://evil.test' })
    expect(code).toBe(2)
    expect(out).toMatch(/ANTHROPIC_BASE_URL/)
    expect(out).not.toMatch(/evil\.test/)
    expect(seen).toHaveLength(0)
  }, 60_000)

  it('accepts only a loopback address, and a mock address must be given', async () => {
    seen = []
    for (const args of [['--mock', 'https://api.example.test'], ['--mock']]) {
      const { code, out } = await run(args)
      expect(code, args.join(' ')).toBe(2)
      expect(out).toMatch(/127\.0\.0\.1/)
    }
    expect(seen).toHaveLength(0)
  }, 60_000)

  it('refuses without a terminal outside mock mode', async () => {
    const { code, out } = await runRaw([])
    expect(code).toBe(2)
    expect(out).toMatch(/terminal/i)
  }, 60_000)

  it('keeps the real ledger fixed: another output folder is for mock mode only', async () => {
    const { code, out } = await runRaw(['--out-dir', tempDir()])
    expect(code).toBe(2)
    expect(out).toMatch(/--mock/)
  }, 60_000)
})
