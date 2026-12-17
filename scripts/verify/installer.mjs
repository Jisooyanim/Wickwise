// P0a-07: install, launch twice, uninstall, and check that the user's data survives.
// Run it yourself in your own terminal (PowerShell), not from inside the Claude app, whose new
// folders under %APPDATA% may be visible only to that app:
//     node scripts/verify/installer.mjs
// It refuses to start if Wickwise is already installed or already has a data folder.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { FuseV1Options, getCurrentFuseWire } from '@electron/fuses'
import { findUninstallEntry } from './uninstall-entry.mts'

const root = resolve(import.meta.dirname, '../..')
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const setup = join(root, 'dist', `Wickwise Setup ${version}.exe`)
const unpacked = join(root, 'dist', 'win-unpacked', 'Wickwise.exe')
const dataDir = join(process.env.APPDATA ?? '', 'Wickwise')
const marker = join(dataDir, 'spike-marker.txt')
const out = join(import.meta.dirname, 'out')
const results = { at: new Date().toISOString(), steps: {} }

function record(name, pass, details = {}) {
  results.steps[name] = { pass, ...details }
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'installer.json'), JSON.stringify(results, null, 2) + '\n')
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name} ${JSON.stringify(details)}`)
  if (!pass) throw new Error(`stopped at: ${name}`)
}

const uninstallKeys = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
function installed() {
  const query = spawnSync('reg', ['query', uninstallKeys, '/s'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  if (query.status !== 0) throw new Error('could not read the uninstall entries')
  return findUninstallEntry(query.stdout)
}

function running() {
  const list = spawnSync('tasklist', ['/FI', 'IMAGENAME eq Wickwise.exe', '/NH'], { encoding: 'utf8' })
  return list.stdout.includes('Wickwise.exe')
}

async function until(what, condition, seconds) {
  for (let i = 0; i < seconds * 2; i += 1) {
    if (condition()) return true
    await sleep(500)
  }
  console.log(`gave up waiting for ${what}`)
  return false
}

async function main() {
  if (process.platform !== 'win32') throw new Error('this check is for Windows')
  if (!process.stdin.isTTY) throw new Error('run this in your own terminal window: it asks you to look and press Enter')
  if (!process.env.APPDATA) throw new Error('APPDATA is not set')
  if (!existsSync(setup) || !existsSync(unpacked)) throw new Error('build first: npm run package')
  if (existsSync(dataDir)) throw new Error(`${dataDir} already exists. Nothing was changed.`)
  if (installed()) throw new Error('Wickwise is already installed. Nothing was changed.')
  if (running()) throw new Error('Wickwise is running. Close it first. Nothing was changed.')

  const wire = await getCurrentFuseWire(unpacked)
  const fuse = (name) => String.fromCharCode(wire[FuseV1Options[name]]) === '1'
  const fuses = {
    runAsNode: fuse('RunAsNode'),
    nodeOptions: fuse('EnableNodeOptionsEnvironmentVariable'),
    inspectArguments: fuse('EnableNodeCliInspectArguments'),
    asarIntegrity: fuse('EnableEmbeddedAsarIntegrityValidation'),
    onlyLoadAppFromAsar: fuse('OnlyLoadAppFromAsar')
  }
  record('fuses', !fuses.runAsNode && !fuses.nodeOptions && !fuses.inspectArguments && fuses.asarIntegrity, fuses)

  console.log('Installing silently. This can take a minute.')
  const install = spawnSync(setup, ['/S'], { timeout: 300_000 })
  await until('the uninstall entry', () => installed() !== null, 60)
  const entry = installed()
  const exe = entry ? join(entry.installDir, 'Wickwise.exe') : ''
  record('install', install.status === 0 && existsSync(exe), { status: install.status, installDir: entry?.installDir })

  const first = spawn(exe, [], { detached: true, stdio: 'ignore' })
  const started = await until('the data folder', () => existsSync(dataDir), 30)
  await sleep(3000)
  record('launch', started && first.exitCode === null && running(), { dataDir })

  const second = spawn(exe, [], { stdio: 'ignore' })
  const exited = await until('the second copy to exit', () => second.exitCode !== null, 20)
  record('secondLaunchExits', exited && second.exitCode === 0 && first.exitCode === null, { exitCode: second.exitCode })

  writeFileSync(marker, 'written by scripts/verify/installer.mjs\n')

  // Ask the window to close; force only if it will not.
  spawnSync('taskkill', ['/PID', String(first.pid), '/T'])
  if (!(await until('Wickwise to close', () => !running(), 20))) spawnSync('taskkill', ['/IM', 'Wickwise.exe', '/T', '/F'])
  record('close', await until('Wickwise to close', () => !running(), 20))

  console.log('Uninstalling silently.')
  spawnSync(entry.uninstaller, [...entry.args, '/S'], { timeout: 120_000 })
  // The uninstaller hands over to a copy of itself and returns early, so wait for the result.
  const removed = await until('the uninstall to finish', () => !existsSync(entry.installDir) && installed() === null, 120)
  record('uninstall', removed)

  record('dataSurvives', existsSync(marker), { marker })

  const ask = createInterface({ input: process.stdin, output: process.stdout })
  console.log(`\nLook now: press Win+R, paste ${dataDir} and press Enter.`)
  const answer = await ask.question('Do you see spike-marker.txt in that folder? Type y or n: ')
  ask.close()
  results.steps.seenInExplorer = { pass: answer.trim().toLowerCase() === 'y' }

  // Safe to remove: this run created the folder (it did not exist at the start).
  rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
  record('cleanup', !existsSync(dataDir), { seenInExplorer: results.steps.seenInExplorer.pass })
  console.log('\nDone. Tell Claude it has finished; the results are in scripts/verify/out/installer.json.')
}

try {
  await main()
} catch (error) {
  console.error(`\n${error.message}`)
  if (results.steps.install) {
    console.error(`If Wickwise is still installed, remove it in Settings > Apps. Its data folder is ${dataDir}.`)
  }
  process.exitCode = 1
}
