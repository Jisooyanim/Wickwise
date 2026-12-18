// P0a-09: the one billed Claude API spike (DEC-45, DEC-51). Run it yourself, in your own terminal:
//     node scripts/verify/claude-api.mjs
// It asks for a key made just for this test (typed hidden, kept in memory, never written), prints the
// worst-case cost first and stops at $0.50 in total across all runs. For a free dry run against a fake
// server on this machine: node scripts/verify/claude-api.mjs --mock http://127.0.0.1:<port>
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import {
  appendSpend,
  assertLoopback,
  BASE_URL,
  CAP_USD,
  clientOptions,
  costUsd,
  forbiddenEnv,
  MODELS,
  paramToDrop,
  spentUsd,
  withholdLeaks,
  worstCaseUsd
} from './claude-api-lib.mts'

const MAX_TOKENS = 2048
const CALLS_PER_FAMILY = 4
const PLANNED_CALLS_PER_FAMILY = 2
const FALLBACK_BETA = 'server-side-fallback-2026-07-01'

class Refused extends Error {}

// ---- arguments ----
const args = process.argv.slice(2)
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const mock = option('--mock')
const outDir = resolve(option('--out-dir') ?? join(import.meta.dirname, 'out'))
const suffix = mock ? '-mock' : ''
const resultFile = join(outDir, `claude-api${suffix}.json`)
const ledgerFile = join(outDir, `spend${suffix}.json`)

let key = null
const say = (text = '') => console.log(withholdLeaks(String(text), key))

// A key-shaped value built from parts, so no key-like text sits in this file.
const fake = (tag) => ['sk', 'ant', 'api03', `${tag}-${'x'.repeat(40)}`].join('-')

// ---- the test prompt: stable, over the cache minimum, with non-ASCII text, no request to show reasoning ----
const PARAGRAPH =
  'Wickwise enseña a operar con dinero simulado: ¿qué es un «stop loss»? Una vela japonesa resume la apertura, el máximo, el mínimo y el cierre. ' +
  'Le risque se mesure avant l’entrée : la perte maximale acceptée, les frais et le glissement. Ein „Stopp‑Loss“ begrenzt den möglichen Verlust. ' +
  'Preço, volume e gestão de risco (R) — 价格、止损、风险管理。 ✓ € £ ₿. '
const SYSTEM =
  'Eres un asistente de pruebas para una aplicación educativa de práctica de trading. Responde siempre con JSON válido. ' +
  Array.from({ length: 12 }, (_, i) => `${i + 1}. ${PARAGRAPH}`).join('\n')
const USER = 'Resume en una frase el texto del sistema y di en qué idioma está escrito. Responde con el JSON pedido.'
const Reply = z.object({ summary: z.string(), language: z.string(), tags: z.array(z.string()) })
const PROMPT_CHARS = SYSTEM.length + USER.length + 800

// ---- helpers ----
function failInfo(error) {
  return {
    status: error?.status ?? null,
    type: error?.error?.error?.type ?? error?.name ?? 'Error',
    message: String(error?.message ?? error).slice(0, 300),
    requestId: error?.requestID ?? null
  }
}

async function askHidden(question) {
  process.stdout.write(question)
  const { stdin } = process
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')
  return new Promise((done, fail) => {
    let value = ''
    const finish = () => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.off('data', onData)
      process.stdout.write('\n')
    }
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          finish()
          return done(value.trim())
        }
        if (ch === '\u0003') {
          finish()
          return fail(new Refused('cancelled'))
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1)
        else value += ch
      }
    }
    stdin.on('data', onData)
  })
}

const results = { at: new Date().toISOString(), mock: Boolean(mock), sdk: null, prices: 'https://platform.claude.com/docs/en/about-claude/pricing, read 2026-12-18', totalUsd: 0 }

function save() {
  const text = JSON.stringify(results, null, 2) + '\n'
  // Fail closed: never write a file that holds part of the key.
  if (withholdLeaks(text, key) !== text) throw new Error('the results held part of the key, so nothing was written')
  mkdirSync(outDir, { recursive: true })
  writeFileSync(resultFile, text)
}

async function main() {
  const bad = forbiddenEnv(process.env)
  if (bad.length) throw new Refused(`these environment variables are set and could redirect or expose the key: ${bad.join(', ')}. Open a fresh terminal without them. Nothing was sent.`)

  let baseURL = BASE_URL
  if (mock) {
    baseURL = assertLoopback(mock)
    key = fake('mock')
  } else {
    if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Refused('run this in your own terminal window, so the key can be typed hidden')
  }

  // The worst case, before anything is sent or asked.
  const spent = spentUsd(ledgerFile)
  const planned = Object.keys(MODELS).map((family) => ({ family, usd: PLANNED_CALLS_PER_FAMILY * worstCaseUsd(family, PROMPT_CHARS, MAX_TOKENS) }))
  const plannedTotal = planned.reduce((sum, p) => sum + p.usd, 0)
  say('Claude API spike (P0a-09). Worst-case cost, assuming every output token is used:')
  for (const p of planned) say(`  ${MODELS[p.family]}: ${PLANNED_CALLS_PER_FAMILY} calls, up to $${p.usd.toFixed(3)}`)
  say(`  planned worst case $${plannedTotal.toFixed(3)}; already spent on earlier runs $${spent.toFixed(3)}; cap $${CAP_USD.toFixed(2)} in total`)
  if (spent + plannedTotal > CAP_USD) throw new Refused('the planned calls could pass the cap. Nothing was sent.')

  if (!mock) {
    say('\nYou need a Claude Console account with credits (there is no free tier; the minimum purchase is $5).')
    key = await askHidden('Paste the key made for this test (nothing will show), then press Enter: ')
    if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) throw new Refused('that does not look like an Anthropic key. Nothing was sent.')
    const ask = createInterface({ input: process.stdin, output: process.stdout })
    const answer = await ask.question(`Type GO to make up to ${PLANNED_CALLS_PER_FAMILY * 3} billed calls (worst case $${plannedTotal.toFixed(2)}): `)
    ask.close()
    if (answer.trim() !== 'GO') throw new Refused('not confirmed. Nothing was sent.')
  }

  const client = new Anthropic(clientOptions(key, baseURL))
  results.sdk = Anthropic.VERSION ?? null
  let runUsd = 0

  // One list call (no tokens). Confirm in the Console that it was not billed.
  try {
    const page = await client.models.list({ limit: 100 })
    const listed = page.data.map((m) => m.id)
    results.models = { listed: Object.values(MODELS).filter((id) => listed.includes(id)), total: listed.length, hasMore: page.has_more ?? null }
    say(`models.list: ${listed.length} models, ours present: ${results.models.listed.length} of ${Object.keys(MODELS).length}`)
  } catch (error) {
    results.models = { error: failInfo(error) }
    say(`models.list failed: ${results.models.error.type}`)
  }

  // A made-up key must be refused.
  try {
    await new Anthropic(clientOptions(fake('wrong'), baseURL)).models.list({ limit: 1 })
    results.wrongKey = { accepted: true }
  } catch (error) {
    const info = failInfo(error)
    results.wrongKey = { status: info.status, type: info.type }
  }
  say(`made-up key: ${JSON.stringify(results.wrongKey)}`)
  save()

  for (const family of Object.keys(MODELS)) {
    const model = MODELS[family]
    const entry = (results[family] = { model, calls: [], costUsd: 0 })
    const dropped = []

    const attempt = async () => {
      const worst = worstCaseUsd(family, PROMPT_CHARS, MAX_TOKENS)
      if (spentUsd(ledgerFile) + worst > CAP_USD) throw new Refused(`the next call could pass the cap ($${CAP_USD.toFixed(2)} in total). Stopped.`)
      const params = {
        model,
        max_tokens: MAX_TOKENS,
        system: SYSTEM,
        messages: [{ role: 'user', content: USER }],
        cache_control: { type: 'ephemeral' },
        thinking: { type: 'adaptive' },
        output_config: { effort: 'low', format: zodOutputFormat(Reply) },
        fallbacks: 'default',
        betas: [FALLBACK_BETA]
      }
      if (dropped.includes('cache_control')) delete params.cache_control
      if (dropped.includes('thinking')) delete params.thinking
      if (dropped.includes('effort')) delete params.output_config.effort
      if (dropped.includes('fallbacks')) {
        delete params.fallbacks
        delete params.betas
      }
      const record = { n: entry.calls.length + 1, dropped: [...dropped] }
      const started = Date.now()
      let spend
      try {
        const response = await client.beta.messages.parse(params)
        record.latencyMs = Date.now() - started
        record.ok = true
        record.stopReason = response.stop_reason
        record.parsed = response.parsed_output !== null && response.parsed_output !== undefined
        record.servedBy = response.model
        record.usage = {
          input_tokens: response.usage.input_tokens,
          output_tokens: response.usage.output_tokens,
          cache_creation_input_tokens: response.usage.cache_creation_input_tokens ?? 0,
          cache_read_input_tokens: response.usage.cache_read_input_tokens ?? 0
        }
        record.iterations = (response.usage.iterations ?? []).map((i) => i.type)
        record.thinkingBlocks = response.content.filter((b) => b.type === 'thinking').length
        spend = costUsd(family, record.usage)
        record.usd = spend
      } catch (error) {
        record.latencyMs = Date.now() - started
        record.ok = false
        Object.assign(record, failInfo(error))
        // parse() throws, with no usage to read, when the reply is not valid JSON (for example cut off at max_tokens).
        record.parseFailure = /Failed to parse structured output/.test(record.message)
        // A call that fails before it is answered is not billed; a timeout or cut connection may be, so it counts at its worst case.
        spend = record.status !== null && record.status >= 400 && record.status < 500 ? 0 : worst
        record.usd = spend
      }
      entry.calls.push(record)
      entry.costUsd += spend
      runUsd += spend
      results.totalUsd = runUsd
      appendSpend(ledgerFile, spend, new Date().toISOString())
      save()
      say(`  ${family} call ${record.n}: ${record.ok ? `ok, stop ${record.stopReason}, parsed ${record.parsed}, cache write ${record.usage.cache_creation_input_tokens} read ${record.usage.cache_read_input_tokens}, ${record.latencyMs} ms, $${spend.toFixed(4)}` : `FAILED ${record.status} ${record.type}: ${record.message}${record.parseFailure ? ' (the SDK could not parse the reply, probably cut off at max_tokens; counted at its worst case)' : ''}`}${record.stopReason === 'max_tokens' ? ' (stopped at max_tokens)' : ''}`)
      return record
    }

    say(`\n${model}`)
    let record = await attempt()
    if (!record.ok && record.status === 400 && entry.calls.length < CALLS_PER_FAMILY) {
      const name = paramToDrop(record.message)
      if (name) {
        say(`  the model rejected "${name}"; trying once without it`)
        dropped.push(name)
        record = await attempt()
      }
    }
    // The same request again shows whether the prefix was cached.
    if (record.ok && entry.calls.length < CALLS_PER_FAMILY) await attempt()
  }

  save()
  const worked = Object.keys(MODELS).every((family) => results[family].calls.some((c) => c.ok && c.parsed))
  say(`\nTotal counted this run: $${runUsd.toFixed(4)} (from the usage the API reported, at the prices above).`)
  say(`Results: ${resultFile}`)
  say('Now: (1) in the Console, check that the models.list call was not billed; (2) tomorrow compare the Console total with this one; (3) delete the key you made for this test.')
  return worked ? 0 : 1
}

try {
  process.exitCode = await main()
} catch (error) {
  say(error instanceof Refused ? `\nNOT RUN: ${error.message}` : `\nSTOPPED: ${error.message}`)
  process.exitCode = 2
}
