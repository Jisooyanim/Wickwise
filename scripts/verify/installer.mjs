// P0a-07: install, launch twice, uninstall, and check that the user's data survives.
// Run it yourself in your own terminal (PowerShell), not from inside the Claude app, whose new
// folders under %APPDATA% may be visible only to that app:
//     npm run package
//     node scripts/verify/installer.mjs
// It refuses to start if Wickwise is already installed or already has a data folder, so
// everything it removes, on success or failure, is something this run created.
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
const dataDir = join(process.env.APPDATA ?? '', 'Wickwise')
const marker = join(dataDir, 'spike-marker.txt')
const out = join(import.meta.dirname, 'out')
const results = { at: new Date().toISOString(), pass: false, steps: {} }
let ranSetup = false

function save() {
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'installer.json'), JSON.stringify(results, null, 2) + '\n')
}

function record(name, pass, details = {}) {
  results.steps[name] = { pass, ...details }
  save()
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
  if (list.status !== 0) throw new Error('could not list running programs')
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

/** Closes the copies of the installed app. Returns true when a force was needed. */
async function closeApp(child) {
  if (child) spawnSync('taskkill', ['/PID', String(child.pid), '/T'])
  if (await until('Wickwise to close', () => !running(), 20)) return false
  // Wickwise was not running before this run, so any copy now is one it started.
  spawnSync('taskkill', ['/IM', 'Wickwise.exe', '/T', '/F'])
  await until('Wickwise to close', () => !running(), 20)
  return true
}

async function uninstall(entry) {
  spawnSync(entry.uninstaller, [...entry.args, '/S'], { timeout: 120_000 })
  // The uninstaller hands over to a copy of itself and returns early, so wait for the result.
  return until('the uninstall to finish', () => !existsSync(entry.installDir) && installed() === null, 120)
}

const removeData = () => rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })

/** The fuses of the program that was actually installed, each exactly on ('1') or off ('0'). */
async function fusesOf(exe) {
  const wire = await getCurrentFuseWire(exe)
  return Object.fromEntries(
    Object.entries({
      runAsNode: 'RunAsNode',
      nodeOptions: 'EnableNodeOptionsEnvironmentVariable',
      inspectArguments: 'EnableNodeCliInspectArguments',
      asarIntegrity: 'EnableEmbeddedAsarIntegrityValidation',
      onlyLoadAppFromAsar: 'OnlyLoadAppFromAsar',
      fileProtocolPrivileges: 'GrantFileProtocolExtraPrivileges'
    }).map(([name, option]) => [name, String.fromCharCode(wire[FuseV1Options[option]])])
  )
}

async function check() {
  console.log('Installing silently. This can take a minute.')
  ranSetup = true
  const install = spawnSync(setup, ['/S'], { timeout: 600_000 })
  await until('the uninstall entry', () => installed() !== null, 60)
  const entry = installed()
  const exe = entry ? join(entry.installDir, 'Wickwise.exe') : ''
  record('install', install.status === 0 && existsSync(exe), { status: install.status, installDir: entry?.installDir })

  const fuses = await fusesOf(exe)
  record(
    'fuses',
    fuses.runAsNode === '0' && fuses.nodeOptions === '0' && fuses.inspectArguments === '0' &&
      fuses.asarIntegrity === '1' && fuses.onlyLoadAppFromAsar === '1' && fuses.fileProtocolPrivileges === '0',
    fuses
  )

  const first = spawn(exe, [], { detached: true, stdio: 'ignore' })
  first.unref()
  const started = await until('the data folder', () => existsSync(dataDir), 30)
  await sleep(3000)
  record('launch', started && first.exitCode === null && running(), { dataDir })

  const second = spawn(exe, [], { stdio: 'ignore' })
  second.unref()
  const exited = await until('the second copy to exit', () => second.exitCode !== null, 20)
  record('secondLaunchExits', exited && second.exitCode === 0 && first.exitCode === null, { exitCode: second.exitCode })

  writeFileSync(marker, 'written by scripts/verify/installer.mjs\n')

  const forced = await closeApp(first)
  record('close', !running(), { forced })

  console.log('Uninstalling silently.')
  record('uninstall', await uninstall(entry))

  record('dataSurvives', existsSync(marker), { marker })

  const ask = createInterface({ input: process.stdin, output: process.stdout })
  console.log(`\nLook now: press Win+R, paste ${dataDir} and press Enter.`)
  const answer = await ask.question('Do you see spike-marker.txt in that folder? Type y or n: ')
  ask.close()
  record('seenInExplorer', answer.trim().toLowerCase() === 'y')
}

/** After success or failure: take away what this run put on the PC, and say what is left. */
async function cleanUp() {
  if (!ranSetup) return
  const left = []
  try {
    if (running()) await closeApp()
    const entry = installed()
    if (entry && !(await uninstall(entry))) left.push('Wickwise is still installed: remove it in Settings > Apps')
    if (running()) left.push('Wickwise is still running: close it in Task Manager')
    removeData()
    if (existsSync(dataDir)) left.push(`delete the folder ${dataDir}`)
  } catch (error) {
    left.push(`clean-up stopped (${error.message}): check Settings > Apps, then delete ${dataDir}`)
  }
  results.steps.cleanup = { pass: left.length === 0, left }
  save()
  for (const item of left) console.error(`LEFT BEHIND: ${item}`)
}

async function main() {
  if (process.platform !== 'win32') throw new Error('this check is for Windows')
  if (!process.stdin.isTTY) throw new Error('run this in your own terminal window: it asks you to look and press Enter')
  if (!process.env.APPDATA) throw new Error('APPDATA is not set')
  if (!existsSync(setup)) throw new Error('build first: npm run package')
  if (existsSync(dataDir)) throw new Error(`${dataDir} already exists. Nothing was changed.`)
  if (installed()) throw new Error('Wickwise is already installed. Nothing was changed.')
  if (running()) throw new Error('Wickwise is running. Close it first. Nothing was changed.')
  try {
    await check()
  } finally {
    await cleanUp()
  }
  results.pass = results.steps.cleanup?.pass === true
  save()
  if (!results.pass) throw new Error('the checks passed, but something was left behind')
  console.log('\nAll passed. Tell Claude it has finished; the results are in scripts/verify/out/installer.json.')
}

try {
  await main()
} catch (error) {
  console.error(`\nNOT PASSED: ${error.message}`)
  if (ranSetup && !results.steps.install?.pass) {
    console.error('If a half-installed Wickwise folder remains under %LOCALAPPDATA%\\Programs, delete it.')
  }
  process.exitCode = 1
}
