// The guards around the one billed spike (P0a-09, DEC-45, DEC-51). Nothing here calls the network.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import { afterAll, describe, expect, it } from 'vitest'
import {
  BASE_URL,
  CAP_USD,
  appendSpend,
  assertLoopback,
  clientOptions,
  costUsd,
  forbiddenEnv,
  paramToDrop,
  spentUsd,
  withholdLeaks,
  worstCaseUsd
} from '../../scripts/verify/claude-api-lib.mts'

const j = (...parts: string[]) => parts.join('')
// Built from parts so this file never holds a key-shaped string (C05).
const KEY = j('sk-', 'ant-', 'api03-', 'Qz7mK2vXr9TbLw4NcYe8HpJd5GfUs3A')
const dirs: string[] = []
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

describe('environment', () => {
  it('names every variable that could redirect or expose the key, in any case', () => {
    const env = {
      PATH: 'x',
      anthropic_base_url: 'x',
      ANTHROPIC_PROFILE: 'x',
      Node_Options: 'x',
      NODE_EXTRA_CA_CERTS: 'x',
      https_proxy: 'x',
      ALL_PROXY: 'x',
      SSL_CERT_FILE: 'x',
      USERNAME: 'x'
    }
    expect(forbiddenEnv(env).sort()).toEqual(
      ['ALL_PROXY', 'ANTHROPIC_PROFILE', 'NODE_EXTRA_CA_CERTS', 'Node_Options', 'SSL_CERT_FILE', 'anthropic_base_url', 'https_proxy'].sort()
    )
    expect(forbiddenEnv({ PATH: 'x', TEMP: 'y' })).toEqual([])
  })

  it('treats a variable that is set but empty as set', () => {
    expect(forbiddenEnv({ ANTHROPIC_API_KEY: '' })).toEqual(['ANTHROPIC_API_KEY'])
  })
})

describe('key fragments', () => {
  it('withholds any line holding 8 characters of the secret part', () => {
    const secret = KEY.slice(KEY.lastIndexOf('-') + 1)
    expect(withholdLeaks(`the key is ${KEY}`, KEY)).toMatch(/withheld/)
    expect(withholdLeaks(`part ${secret.slice(5, 14)} only`, KEY)).toMatch(/withheld/)
    expect(withholdLeaks('401 authentication_error', KEY)).toBe('401 authentication_error')
    expect(withholdLeaks(`seven ${secret.slice(0, 7)} chars`, KEY)).not.toMatch(/withheld/)
  })

  it('does nothing without a key', () => {
    expect(withholdLeaks('anything', null)).toBe('anything')
  })
})

describe('client options (DEC-45)', () => {
  it('pins the address, the credential, the logging and the retries', () => {
    expect(clientOptions(KEY)).toEqual({
      apiKey: KEY,
      authToken: null,
      baseURL: BASE_URL,
      logLevel: 'off',
      timeout: 180_000,
      maxRetries: 0
    })
  })

  it('builds a real client from them without the SDK refusing', () => {
    // Pointed at this machine, as every test client must be (C13); the pinned address is checked above.
    const client = new Anthropic({ ...clientOptions(KEY), baseURL: 'http://127.0.0.1:9' })
    expect(client.maxRetries).toBe(0)
    expect(client.timeout).toBe(180_000)
  })

  it('allows another address only on this machine', () => {
    expect(assertLoopback('http://127.0.0.1:4010')).toBe('http://127.0.0.1:4010')
    for (const bad of ['https://127.0.0.1:4010', 'http://localhost:4010', 'http://127.0.0.1.evil.test:80', 'http://127.0.0.1', `${BASE_URL}`, 'x']) {
      expect(() => assertLoopback(bad), bad).toThrow()
    }
  })
})

describe('cost', () => {
  it('prices a call from its usage, per model', () => {
    const usage = { input_tokens: 1000, output_tokens: 500, cache_creation_input_tokens: 2000, cache_read_input_tokens: 4000 }
    // Opus 5.5: $4 in, $20 out, $5 cache write, $0.20 cache read (per million tokens)
    expect(costUsd('opus', usage)).toBeCloseTo(0.004 + 0.01 + 0.01 + 0.0008, 6)
    expect(costUsd('haiku', usage)).toBeCloseTo(0.0001 + 0.00025 + 0.00025 + 0.00004, 6)
  })

  it('bounds a call before it is made', () => {
    const worst = worstCaseUsd('opus', 4500, 2048)
    expect(worst).toBeGreaterThan(costUsd('opus', { input_tokens: 1500, output_tokens: 2048 }))
    expect(worst).toBeLessThan(0.1)
    expect(CAP_USD).toBe(0.5)
  })

  it('keeps the whole run under the cap at the planned size', () => {
    const per = (family: 'opus' | 'sonnet' | 'haiku') => 4 * worstCaseUsd(family, 6000, 2048)
    expect(per('opus') + per('sonnet') + per('haiku')).toBeLessThan(CAP_USD)
  })
})

describe('spend ledger', () => {
  it('adds up across runs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ww-ledger-'))
    dirs.push(dir)
    const file = join(dir, 'spend.json')
    expect(spentUsd(file)).toBe(0)
    appendSpend(file, 0.12, '2026-12-18T00:00:00Z')
    appendSpend(file, 0.05, '2026-12-18T01:00:00Z')
    expect(spentUsd(file)).toBeCloseTo(0.17, 6)
    expect(JSON.parse(readFileSync(file, 'utf8')).runs).toHaveLength(2)
  })

  it('refuses a damaged ledger instead of starting from zero', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ww-ledger-'))
    dirs.push(dir)
    const file = join(dir, 'spend.json')
    appendSpend(file, 0.1, 'x')
    appendSpend(join(dir, 'other.json'), 0, 'y')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('node:fs').writeFileSync(file, '{ not json')
    expect(() => spentUsd(file)).toThrow()
  })
})

describe('rejected parameters', () => {
  it('names the optional parameter an error complains about', () => {
    expect(paramToDrop('fallbacks: Extra inputs are not permitted')).toBe('fallbacks')
    expect(paramToDrop('thinking.type: adaptive is not supported')).toBe('thinking')
    expect(paramToDrop('output_config.effort: invalid value')).toBe('effort')
    expect(paramToDrop('cache_control is not allowed here')).toBe('cache_control')
    expect(paramToDrop('max_tokens must be positive')).toBeNull()
    expect(paramToDrop('')).toBeNull()
  })
})
