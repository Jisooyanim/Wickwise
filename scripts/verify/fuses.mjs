// P0a-07: what the fuses really stop, tried on throwaway copies of the packaged harness.
// Needs dist/spike/win-unpacked (the packaged harness). Never touches the Wickwise app or its data.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron } from '@playwright/test'

// Another packaged variant can be named on the command line.
const built = resolve(process.argv[2] ?? join(import.meta.dirname, '../../dist/spike/win-unpacked'))
const exe = 'Wickwise Spike.exe'
const out = join(import.meta.dirname, 'out')
const results = {}
if (!existsSync(join(built, exe))) throw new Error('package the harness first')

function copy() {
  const dir = mkdtempSync(join(tmpdir(), 'ww-fuses-'))
  cpSync(built, dir, { recursive: true })
  return dir
}

function start(dir, args = [], env = {}) {
  const reports = join(dir, 'reports')
  mkdirSync(reports, { recursive: true })
  const run = spawnSync(join(dir, exe), args, {
    env: { ...process.env, WICKWISE_SPIKE: 'safestorage', WICKWISE_SPIKE_OUT: reports, ...env },
    encoding: 'utf8',
    timeout: 60_000
  })
  return { status: run.status, ran: existsSync(join(reports, 'harness-packaged-safestorage.json')), stderr: run.stderr }
}

function tried(name, work) {
  const dir = copy()
  try {
    results[name] = work(dir)
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      results[name].leftBehind = dir
    }
  }
}

// An untouched copy must run, or the other results mean nothing.
tried('untouched', (dir) => {
  const { status, ran } = start(dir)
  return { status, ran }
})

// NODE_OPTIONS must not load extra code.
tried('nodeOptions', (dir) => {
  const marker = join(dir, 'injected.txt')
  const script = join(dir, 'inject.js')
  writeFileSync(script, `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran')`)
  const { ran } = start(dir, [], { NODE_OPTIONS: `--require "${script.replaceAll('\\', '/')}"` })
  return { injected: existsSync(marker), appRan: ran }
})

// One changed byte inside the sealed archive.
tried('changedArchive', (dir) => {
  const archive = join(dir, 'resources', 'app.asar')
  const bytes = readFileSync(archive)
  const at = bytes.indexOf('wickwise-spike-made-up-value')
  if (at < 0) return { error: 'marker string not found' }
  bytes.write('wickwise-spike-MADE-up-value', at)
  writeFileSync(archive, bytes)
  const { status, ran, stderr } = start(dir)
  return { status, ran, message: (/integrity[^\r\n]*/i.exec(stderr) ?? [''])[0].slice(0, 160) }
})

// A loose `app` folder placed next to the sealed archive.
tried('plantedFolder', (dir) => {
  const planted = join(dir, 'resources', 'app')
  const marker = join(dir, 'planted.txt')
  mkdirSync(planted)
  writeFileSync(join(planted, 'package.json'), JSON.stringify({ name: 'planted', main: 'index.js' }))
  writeFileSync(
    join(planted, 'index.js'),
    `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran'); require('electron').app.exit(0)`
  )
  const { ran } = start(dir)
  return { plantedCodeRan: existsSync(marker), sealedAppRan: ran }
})

const save = () => {
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, process.argv[2] ? 'fuses-variant.json' : 'fuses.json'), JSON.stringify(results, null, 2))
}
save()

// The sealed archive removed and a loose `app` folder put in its place.
tried('replacedArchive', (dir) => {
  const planted = join(dir, 'resources', 'app')
  const marker = join(dir, 'planted.txt')
  rmSync(join(dir, 'resources', 'app.asar'))
  mkdirSync(planted)
  writeFileSync(join(planted, 'package.json'), JSON.stringify({ name: 'planted', main: 'index.js' }))
  writeFileSync(
    join(planted, 'index.js'),
    `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran'); require('electron').app.exit(0)`
  )
  start(dir)
  return { plantedCodeRan: existsSync(marker) }
})
save()

// Can Playwright drive a packaged build with the inspect fuse off?
// Its failure also surfaces as an unhandled rejection, which must not end the run unrecorded.
process.on('unhandledRejection', (error) => {
  results.playwright ??= { drives: false, error: String(error.message).split('?')[0].slice(0, 160) }
  save()
  process.exit(0)
})
try {
  const app = await _electron.launch({
    executablePath: join(built, exe),
    args: [],
    env: { ...process.env, WICKWISE_SPIKE: 'websocket', WICKWISE_SPIKE_OUT: mkdtempSync(join(tmpdir(), 'ww-pw-')) },
    timeout: 20_000
  })
  results.playwright = { drives: true }
  await app.close()
} catch (error) {
  results.playwright = { drives: false, error: error.message.split('\n')[0].slice(0, 160) }
}

save()
console.log(JSON.stringify(results, null, 2))
