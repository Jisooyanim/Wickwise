// Guards for the one billed spike (P0a-09, DEC-45, DEC-51). Pure and offline, so they are tested.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export const BASE_URL = 'https://api.anthropic.com'
/** DEC-51: the most the whole spike may cost, summed over every run. */
export const CAP_USD = 0.5

export type Family = 'opus' | 'sonnet' | 'haiku'

export const MODELS: Record<Family, string> = {
  opus: 'claude-opus-5-5',
  sonnet: 'claude-sonnet-5-5',
  haiku: 'claude-haiku-5-5'
}

// USD per million tokens, from https://platform.claude.com/docs/en/about-claude/pricing (read 2026-12-18).
// Haiku 5.5 is the price for prompts up to 100,000 tokens.
const PRICES: Record<Family, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  opus: { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  sonnet: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  haiku: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 }
}

export interface Usage {
  input_tokens?: number
  output_tokens?: number
  cache_creation_input_tokens?: number | null
  cache_read_input_tokens?: number | null
}

export function costUsd(family: Family, usage: Usage): number {
  const p = PRICES[family]
  const million = 1_000_000
  return (
    ((usage.input_tokens ?? 0) * p.input +
      (usage.output_tokens ?? 0) * p.output +
      (usage.cache_creation_input_tokens ?? 0) * p.cacheWrite +
      (usage.cache_read_input_tokens ?? 0) * p.cacheRead) /
    million
  )
}

/** Before a call: every prompt token at the cache-write price and every allowed output token used. */
export function worstCaseUsd(family: Family, promptChars: number, maxTokens: number): number {
  // DEC-39's estimate: characters / 3, plus 20%.
  const tokens = Math.ceil((promptChars / 3) * 1.2)
  return costUsd(family, { cache_creation_input_tokens: tokens, output_tokens: maxTokens })
}

/** Variables that could send the key somewhere else, change what the program loads, or log it. */
export function forbiddenEnv(env: Record<string, string | undefined>): string[] {
  return Object.keys(env).filter((name) => /^(ANTHROPIC_|NODE_|SSL_CERT_|OPENSSL_|SSLKEYLOGFILE$|(ALL|HTTPS?|NO)_PROXY$)/i.test(name))
}

const secretPart = (key: string) => key.replace(/^sk-ant-[a-z0-9]+-/i, '')

function windows(key: string): string[] {
  const secret = secretPart(key)
  return Array.from({ length: Math.max(0, secret.length - 7) }, (_, i) => secret.slice(i, i + 8))
}

/** Replaces each line that holds 8 characters of the key's secret part. Applied to everything printed or saved. */
export function withholdLeaks(text: string, key: string | null): string {
  if (!key) return text
  const pieces = windows(key)
  return text
    .split('\n')
    .map((line) => (pieces.some((piece) => line.includes(piece)) ? '[line withheld: it contained part of the key]' : line))
    .join('\n')
}

/** DEC-45: the address, the credential and the logging are set explicitly, never read from the environment. */
export function clientOptions(apiKey: string, baseURL: string = BASE_URL) {
  return { apiKey, authToken: null, baseURL, logLevel: 'off' as const, openTelemetry: false as const, timeout: 180_000, maxRetries: 0 }
}

/** The only other address allowed: a mock server on this machine, over plain http. */
export function assertLoopback(url: string): string {
  if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(url)) throw new Error('mock mode accepts only http://127.0.0.1:<port>')
  return url
}

/** The optional request parameter an error message complains about, if any. */
export function paramToDrop(message: string): 'fallbacks' | 'thinking' | 'effort' | 'cache_control' | null {
  for (const name of ['fallbacks', 'thinking', 'effort', 'cache_control'] as const) {
    if (message.includes(name)) return name
  }
  return null
}

/** Text that is safe to print: no escape sequences or other control characters from a server or a terminal. */
export function stripControls(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '').replace(/[\u0000-\u001f\u007f]/g, '')
}

interface Entry {
  id: string
  at: string
  usd: number
}

interface Ledger {
  runs: Entry[]
}

function readLedger(file: string): Ledger {
  if (!existsSync(file)) return { runs: [] }
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as Ledger
  if (!Array.isArray(parsed.runs) || parsed.runs.some((run) => typeof run.usd !== 'number')) throw new Error('the spend ledger is damaged')
  return parsed
}

function writeLedger(file: string, ledger: Ledger): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(ledger, null, 2) + '\n')
}

/** Total recorded across every run so far. A damaged ledger throws; it is never read as zero. */
export function spentUsd(file: string): number {
  return readLedger(file).runs.reduce((sum, run) => sum + run.usd, 0)
}

/**
 * Written before a call is made, at its worst-case cost. A run that is cut off mid-call therefore
 * leaves the worst case counted, never nothing.
 */
export function reserveSpend(file: string, worstUsd: number, at: string): string {
  const ledger = readLedger(file)
  const id = `${Date.now().toString(36)}-${ledger.runs.length}`
  ledger.runs.push({ id, at, usd: worstUsd })
  writeLedger(file, ledger)
  return id
}

/** Replaces a reservation with the real cost. If the entry is gone, the cost is added as a new one. */
export function settleSpend(file: string, id: string, usd: number): void {
  const ledger = readLedger(file)
  const entry = ledger.runs.find((run) => run.id === id)
  if (entry) entry.usd = usd
  else ledger.runs.push({ id, at: 'settled without its reservation', usd })
  writeLedger(file, ledger)
}

/** One run at a time. A run that crashes leaves the lock behind on purpose; the message says how to clear it. */
export function acquireLock(ledgerFile: string): () => void {
  const lock = `${ledgerFile}.lock`
  mkdirSync(dirname(lock), { recursive: true })
  try {
    closeSync(openSync(lock, 'wx'))
  } catch {
    throw new Error(`another run is already running, or one stopped without finishing. If none is running, delete ${lock} and look at the ledger first.`)
  }
  return () => rmSync(lock, { force: true })
}
