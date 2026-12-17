// P0a-07: what the fuses really stop, tried on throwaway copies of the packaged harness.
// Needs dist/spike/win-unpacked (the packaged harness). Never touches the Wickwise app or its data.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron } from '@playwright/test'

// Another packaged variant can be named on the command line.
const built = resolve(process.argv[2] ?? join(import.meta.dirname, '../../dist/spike/win-unpacked'))
// `-variant`, `-control`, taken from the folder name, so one build's results never overwrite another's.
const label = /spike(-[a-z]+)/.exec(built.replaceAll('\\', '/'))?.[1] ?? ''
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
  const report = join(reports, 'harness-packaged-safestorage.json')
  const run = spawnSync(join(dir, exe), args, {
    env: { ...process.env, WICKWISE_SPIKE: 'safestorage', WICKWISE_SPIKE_OUT: reports, ...env },
    encoding: 'utf8',
    timeout: 60_000
  })
  const ran = existsSync(report)
  const headerSize = ran ? JSON.parse(readFileSync(report, 'utf8')).maxHeaderSize : null
  return { status: run.status, ran, headerSize, stderr: run.stderr }
}

function save() {
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, `fuses${label}.json`), JSON.stringify(results, null, 2) + '\n')
}

function tried(name, work) {
  const dir = copy()
  try {
    results[name] = work(dir)
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      console.error(`left behind: ${dir}`)
    }
    save()
  }
}

/** A script that only creates `marker`, so its existence says the script ran. */
function markerScript(path, marker, extra = '') {
  writeFileSync(path, `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran'); ${extra}`)
}

// An untouched copy must run, or nothing below would mean anything.
tried('untouched', (dir) => {
  const { status, ran, headerSize } = start(dir)
  return { status, ran, headerSize }
})
if (!results.untouched.ran) {
  console.error('the untouched copy did not run: no result can be trusted')
  process.exit(2)
}

// NODE_OPTIONS. Packaged apps refuse `--require` by themselves, so the option tried is one they
// do accept; the control build shows it taking effect.
tried('nodeOptions', (dir) => {
  const { ran, headerSize } = start(dir, [], { NODE_OPTIONS: '--max-http-header-size=12345' })
  return { honoured: headerSize === 12345, appRan: ran, headerSize }
})

// The program asked to behave as plain Node and run a script.
tried('runAsNode', (dir) => {
  const marker = join(dir, 'as-node.txt')
  const script = join(dir, 'as-node.js')
  markerScript(script, marker)
  start(dir, [script], { ELECTRON_RUN_AS_NODE: '1' })
  return { scriptRan: existsSync(marker) }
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

// A loose `app` folder placed next to the sealed archive, or in its place.
function plant(dir) {
  const planted = join(dir, 'resources', 'app')
  const marker = join(dir, 'planted.txt')
  mkdirSync(planted)
  writeFileSync(join(planted, 'package.json'), JSON.stringify({ name: 'planted', main: 'index.js' }))
  markerScript(join(planted, 'index.js'), marker, "require('electron').app.exit(0)")
  return marker
}

tried('plantedFolder', (dir) => {
  const marker = plant(dir)
  const { ran } = start(dir)
  return { plantedCodeRan: existsSync(marker), sealedAppRan: ran }
})

tried('replacedArchive', (dir) => {
  rmSync(join(dir, 'resources', 'app.asar'))
  const marker = plant(dir)
  start(dir)
  return { plantedCodeRan: existsSync(marker) }
})

// Can Playwright drive this packaged build? Its failure also surfaces as an unhandled rejection,
// which must not end the run unrecorded.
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
