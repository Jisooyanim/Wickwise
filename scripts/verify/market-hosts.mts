// P0a-08: two closed 1m candles from each public market-data host. No key, no account.
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const hosts = ['https://api.binance.com', 'https://data-api.binance.vision']
const now = Date.now()
const results = []

for (const host of hosts) {
  // endTime two minutes ago, so every returned candle has closed.
  const url = `${host}/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=2&endTime=${now - 120_000}`
  try {
    const reply = await fetch(url, { signal: AbortSignal.timeout(15_000) })
    const rows = (await reply.json()) as unknown[][]
    const first = Array.isArray(rows) ? rows[0] : undefined
    results.push({
      host,
      status: reply.status,
      rows: Array.isArray(rows) ? rows.length : 0,
      columns: first?.length ?? 0,
      types: first?.map((value) => typeof value) ?? [],
      allClosed: Array.isArray(rows) && rows.every((row) => Number(row[6]) < now),
      weight: reply.headers.get('x-mbx-used-weight-1m')
    })
  } catch (error) {
    results.push({ host, error: error instanceof Error ? error.message : String(error) })
  }
}

const out = join(import.meta.dirname, 'out')
mkdirSync(out, { recursive: true })
const report = { checkedAt: new Date(now).toISOString(), node: process.version, results }
writeFileSync(join(out, 'market-hosts.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
process.exitCode = results.every((r) => 'status' in r && r.status === 200 && r.rows === 2 && r.allClosed) ? 0 : 1
