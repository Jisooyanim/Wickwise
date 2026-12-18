// P0a-05 and 06 spikes. WICKWISE_SPIKE names: sqlite, safestorage, websocket, charts, window (the real window from the app's factory: DevTools and Node access). inside Electron. Which run is chosen by WICKWISE_SPIKE, results go to
// WICKWISE_SPIKE_OUT. A check that throws or does not finish is a fail.
//
// Build:    npx electron-vite build --config scripts/verify/harness/electron.vite.config.ts
// Run:      node_modules/electron/dist/electron.exe scripts/verify/harness/out/main/index.js
// Package:  npx electron-builder --config scripts/verify/harness/electron-builder.yml --dir --publish never
// Packaged: "dist/spike/win-unpacked/Wickwise Spike.exe"
// Variant (DEC-53), added to the package command:
//   -c.electronFuses.onlyLoadAppFromAsar=true -c.electronFuses.grantFileProtocolExtraPrivileges=false -c.directories.output=dist/spike-variant
// Control for scripts/verify/fuses.mjs, on which the attacks succeed:
//   -c.electronFuses.runAsNode=true -c.electronFuses.enableNodeOptionsEnvironmentVariable=true -c.electronFuses.enableNodeCliInspectArguments=true -c.electronFuses.enableEmbeddedAsarIntegrityValidation=false -c.electronFuses.onlyLoadAppFromAsar=false -c.electronFuses.grantFileProtocolExtraPrivileges=true -c.directories.output=dist/spike-control
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { maxHeaderSize } from 'node:http'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { app, safeStorage } from 'electron'
import { APP_URL, registerAppScheme, serveAppFiles } from '../../../src/main/appProtocol'
import { createWindow } from '../../../src/main/window'

declare const LOGO_HASH: string

interface Outcome {
  pass: boolean
  details: Record<string, unknown>
}

// Its own folder, so a spike never touches Wickwise's data.
app.setPath('userData', join(app.getPath('appData'), 'Wickwise Spike'))
registerAppScheme()

const warnings: string[] = []
process.on('warning', (warning) => warnings.push(`${warning.name}: ${warning.message}`))

async function sqlite(): Promise<Outcome> {
  const dir = join(app.getPath('userData'), 'sqlite-check')
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const db = new DatabaseSync(join(dir, 'spike.db'))
  const mode = db.prepare('PRAGMA journal_mode = WAL').get()?.['journal_mode']
  db.exec('CREATE TABLE t (at INTEGER NOT NULL)')
  const at = 1_765_929_600_123
  db.prepare('INSERT INTO t VALUES (?)').run(at)
  db.exec('BEGIN')
  db.prepare('INSERT INTO t VALUES (?)').run(1)
  db.exec('ROLLBACK')
  const rows = db.prepare('SELECT at, typeof(at) AS kind FROM t').all()
  const copy = join(dir, 'copy.db')
  db.exec(`VACUUM INTO '${copy.replaceAll("'", "''")}'`)
  const version = db.prepare('SELECT sqlite_version() AS v').get()?.['v']
  db.close()
  const again = new DatabaseSync(copy)
  const copied = again.prepare('SELECT at FROM t').all()
  again.close()
  const pass =
    mode === 'wal' &&
    rows.length === 1 &&
    rows[0]?.['at'] === at &&
    rows[0]?.['kind'] === 'integer' &&
    copied.length === 1 &&
    copied[0]?.['at'] === at
  return { pass, details: { sqlite: version, journalMode: mode, rowsAfterRollback: rows.length, rowsInCopy: copied.length } }
}

async function keystore(): Promise<Outcome> {
  const available = await safeStorage.isAsyncEncryptionAvailable()
  // A made-up value. No real key is ever used in a spike.
  const value = 'wickwise-spike-made-up-value'
  const sealed = await safeStorage.encryptStringAsync(value)
  const opened = await safeStorage.decryptStringAsync(sealed)
  return {
    pass: available && opened.result === value && !sealed.includes(value),
    details: { available, sealedBytes: sealed.length, roundTrip: opened.result === value, shouldReEncrypt: opened.shouldReEncrypt }
  }
}

async function websocket(): Promise<Outcome> {
  const url = 'wss://data-stream.binance.vision/ws/btcusdt@kline_1m'
  const holdMs = 90_000
  const socket = new WebSocket(url)
  const started = Date.now()
  let openedAfterMs: number | null = null
  let messages = 0
  let closedCandles = 0
  let fields: string[] = []
  const closedEarly = await new Promise<string | null>((done) => {
    const timer = setTimeout(() => done(null), holdMs)
    const stop = (why: string) => {
      clearTimeout(timer)
      done(why)
    }
    socket.addEventListener('open', () => (openedAfterMs = Date.now() - started))
    socket.addEventListener('message', (event) => {
      messages += 1
      const data = JSON.parse(String(event.data)) as { e?: string; k?: Record<string, unknown> }
      if (data.k && !fields.length) fields = Object.keys(data.k)
      if (data.k?.['x'] === true) closedCandles += 1
    })
    socket.addEventListener('close', (event) => stop(`closed with code ${event.code}`))
    socket.addEventListener('error', () => stop('error'))
  })
  const heldSeconds = Math.round((Date.now() - started) / 1000)
  socket.close()
  return {
    // 90 seconds always spans a candle close, so data that stops flowing is seen.
    pass: closedEarly === null && openedAfterMs !== null && messages > 0 && closedCandles > 0,
    details: { url, openedAfterMs, heldSeconds, messages, closedCandles, klineFields: fields, closedEarly }
  }
}

async function chartPage(page: string): Promise<Record<string, unknown>> {
  const window = createWindow()
  const consoleErrors: string[] = []
  window.webContents.on('console-message', (event) => {
    if (event.level === 'error') consoleErrors.push(event.message)
  })
  await window.loadURL(APP_URL.replace('index.html', page))
  const report = (await window.webContents.executeJavaScript('window.chartReport')) as Record<string, unknown>
  window.destroy()
  return { ...report, consoleErrors }
}

async function charts(): Promise<Outcome> {
  serveAppFiles(join(__dirname, '../renderer'))
  const underAppPolicy = await chartPage('index.html')
  const withLogoHash = await chartPage('hashed.html')
  const clean = (report: Record<string, unknown>) =>
    // The app's policy really is on the page, and something was drawn.
    String(report['policy']).includes("default-src 'none'") &&
    (report['canvases'] as number) > 0 &&
    report['panes'] === 2 &&
    report['markers'] === 1 &&
    report['logo'] === true &&
    report['logoStyled'] === true &&
    (report['violations'] as string[]).length === 0
  return {
    pass: clean(underAppPolicy),
    details: { underAppPolicy, withLogoHash, withLogoHashPasses: clean(withLogoHash), logoHash: LOGO_HASH }
  }
}

// The real window from the app's own factory, judged by what it does: whether DevTools will open, and what a page in it can see.
async function windowSettings(): Promise<Outcome> {
  const window = createWindow()
  await window.loadURL('about:blank')
  const seen = (await window.webContents.executeJavaScript('typeof require + "/" + typeof process')) as string
  window.webContents.openDevTools({ mode: 'detach' })
  await new Promise((done) => setTimeout(done, 1500))
  const devToolsOpened = window.webContents.isDevToolsOpened()
  window.destroy()
  const pass = seen === 'undefined/undefined' && devToolsOpened === !app.isPackaged
  return { pass, details: { pageSeesRequireAndProcess: seen, devToolsOpened, packaged: app.isPackaged } }
}

const CHECKS: Record<string, () => Promise<Outcome>> = { sqlite, safestorage: keystore, websocket, charts, window: windowSettings }

void app.whenReady().then(async () => {
  const wanted = (process.env['WICKWISE_SPIKE'] ?? 'sqlite,safestorage').split(',')
  const out = process.env['WICKWISE_SPIKE_OUT'] || join(app.getPath('userData'), 'out')
  mkdirSync(out, { recursive: true })
  // Closing a spike window must not end the run.
  app.on('window-all-closed', () => {})
  const report: Record<string, unknown> = {
    at: new Date().toISOString(),
    packaged: app.isPackaged,
    // Changes only when NODE_OPTIONS is honoured; read by scripts/verify/fuses.mjs.
    maxHeaderSize,
    versions: { electron: process.versions.electron, node: process.versions.node, chrome: process.versions.chrome }
  }
  let failed = false
  for (const name of wanted) {
    const check = CHECKS[name]
    let outcome: Outcome
    try {
      if (!check) throw new Error('unknown check')
      outcome = await check()
    } catch (error) {
      outcome = { pass: false, details: { error: error instanceof Error ? error.message : String(error) } }
    }
    failed ||= !outcome.pass
    report[name] = outcome
    report['warnings'] = warnings
    writeFileSync(join(out, `harness-${app.isPackaged ? 'packaged' : 'unpackaged'}-${wanted.join('-')}.json`), JSON.stringify(report, null, 2) + '\n')
  }
  app.exit(failed ? 1 : 0)
})
