// Every rule has a fixture that must fire and one that must pass. Fixtures are written into a
// temporary repository from joined strings, so the guard never trips on its own tests.
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'

// Inside a git hook these point at the real repository; fixtures must never inherit them.
for (const name of Object.keys(process.env)) if (name.startsWith('GIT_') || name === 'WICKWISE_MERGE') delete process.env[name]

const guard = join(import.meta.dirname, 'floor-guard.mjs')
const made = []
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

const j = (...parts) => parts.join('')
const SKIP = j('.', 'skip')
const KEY = j('sk-', 'ant-', 'A1b2'.repeat(6))
const HEX = 'deadbeef'.repeat(4)

const contract = `export const ipcContract = { 'app:getVersion': { request: z.strictObject({}), response: z.strictObject({ version: z.string() }) } } as const\n`
const sweep = `const cases = { 'app:getVersion': {} }\n`
const window = (extra = '', flags = 'contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true') =>
  `import { app, BrowserWindow } from 'electron'\nimport { join } from 'node:path'\nexport const make = () => new BrowserWindow({ webPreferences: { ${flags}, preload: join(__dirname, 'p.js'), devTools: !app.isPackaged${extra} } })\n`
const html = (csp = "default-src 'none'") => `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n`
const lock = `export function lock(c) { c.on('will-navigate', (e) => e.preventDefault()); c.setWindowOpenHandler(() => ({ action: 'deny' })) }\n`
const preload = `import { contextBridge, ipcRenderer } from 'electron'\nimport { apiMethods } from '../shared/ipc/contract'\nconst api = Object.fromEntries(Object.entries(apiMethods).map(([method, channel]) => [method, (r) => ipcRenderer.invoke(channel, r)]))\ncontextBridge.exposeInMainWorld('wickwise', api)\n`
const main = `ipcMain.handle('app:getVersion', createHandler('app:getVersion', run, trusted))\n`
const IGNORE = ['node_modules/', 'out/', 'dist/', '*.db', '*.db-wal', '*.db-shm', '.env*', 'settings.local.json', 'scripts/verify/out/'].join('\n') + '\n'

const base = {
  'src/shared/ipc/contract.ts': contract,
  'tests/security/leak-sweep.test.ts': sweep,
  'src/main/window.ts': window(),
  'src/main/security.ts': lock,
  'src/main/index.ts': main,
  'src/preload/index.ts': preload,
  'src/renderer/index.html': html(),
  '.gitignore': IGNORE
}

function git(dir, ...args) {
  const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'core.autocrlf=false', ...args], { cwd: dir, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
}

function put(dir, files) {
  for (const [path, text] of Object.entries(files)) {
    if (text === null) rmSync(join(dir, path), { force: true })
    else {
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), text)
    }
  }
}

function repo(files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ww-guard-'))
  made.push(dir)
  git(dir, 'init', '-q')
  put(dir, { ...base, ...files })
  return dir
}

function commit(dir, files, message = 'change') {
  put(dir, files)
  git(dir, 'add', '-A')
  // Files the test names are tracked even when the ignore rules would skip them.
  for (const [path, text] of Object.entries(files)) if (text !== null) git(dir, 'add', '-f', '--', path)
  git(dir, 'commit', '-q', '--allow-empty', '-m', message)
}

function run(dir, ...args) {
  const result = spawnSync(process.execPath, [guard, '--root', dir, ...args], { encoding: 'utf8' })
  return { code: result.status, out: result.stdout + result.stderr }
}

/** A rule fires on `bad` and passes on `good`, over the whole tree. */
function pair(rule, bad, good = {}) {
  const fired = run(repo(bad), 'all', rule)
  assert.equal(fired.code, 1, `${rule} should fire:\n${fired.out}`)
  assert.match(fired.out, new RegExp(rule))
  const passed = run(repo(good), 'all', rule)
  assert.equal(passed.code, 0, `${rule} should pass:\n${passed.out}`)
}

describe('floor-guard', () => {
  it('passes the base fixture on every rule', () => {
    const result = run(repo(), 'all')
    assert.equal(result.code, 0, result.out)
  })

  it('C01 skipped, todo and focused tests', () => {
    for (const bad of [`it${SKIP}('x', () => {})\n`, `test.describe${SKIP}('x', () => {})\n`, j('describe.', "only('x', () => {})\n"), j('it.', "todo('x')\n"), `it('x', { ${'skip'}: true }, () => {})\n`]) {
      pair('C01', { 'tests/a.test.ts': bad }, { 'tests/a.test.ts': "it('skip the word', () => {})\n" })
    }
  })

  it('C02 a type error', () => {
    const config = JSON.stringify({ compilerOptions: { noEmit: true, strict: true, types: [] }, include: ['x.ts'] })
    pair('C02', { 'tsconfig.main.json': config, 'x.ts': "const n: number = 'a'\n" }, { 'tsconfig.main.json': config, 'x.ts': 'const n: number = 1\n' })
  })

  it('C03 a threshold change without a DEC', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    commit(dir, { 'src/main/config/rules.ts': 'export const a = 1\n' }, 'tune')
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C03').code, 1)
    commit(dir, { 'src/main/config/rules.ts': 'export const a = 2\n' }, 'tune (DEC-99)')
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C03').code, 0)
  })

  it('C04 tracked data and env files', () => {
    for (const path of ['wickwise.db', 'a/x.db-wal', '.env.local', 'settings.local.json']) {
      const dir = repo()
      put(dir, { [path]: 'x' })
      git(dir, 'add', '-f', '--', path)
      assert.equal(run(dir, 'all', 'C04').code, 1, path)
    }
    assert.equal(run(repo(), 'all', 'C04').code, 0)
  })

  it('C05 secret shapes, without printing them', () => {
    pair('C05', { 'docs/note.md': `key ${KEY}\n` }, { 'docs/note.md': 'the sk-ant- prefix\n' })
    pair('C05', { 'x.md': j('ANTHROPIC_API_KEY', '=abc\n') }, { 'x.md': j('ANTHROPIC_API_KEY', '=`\n') })
    pair('C05', { 'src/a.ts': `const t = '${HEX}'\n` }, { 'docs/a.md': `${HEX}\n`, 'src/a.ts': `// https://x.test/${HEX}\n// sha256 ${HEX}${HEX}\n` })
    assert.ok(!run(repo({ 'docs/note.md': KEY }), 'all', 'C05').out.includes(KEY))
  })

  it('C04 key, certificate, log and dump files', () => {
    for (const path of ['keys/a.pem', 'a.pfx', 'a.p12', 'my.key', 'run.log', 'crash.dmp', 'secrets.json', 'x.sqlite3']) pair('C04', { [path]: 'x' }, { 'docs/a.md': 'x' })
  })

  it('C05 other vendors key shapes, built from parts so the guard does not trip on itself', () => {
    const shapes = [
      j('ghp_', 'A1b2'.repeat(6)),
      j('github_pat_', 'A1b2'.repeat(6)),
      j('AKIA', 'ABCDEFGHIJKLMNOP'),
      j('xox', 'b-', '1234567890-abcdefghij'),
      j('AIza', 'A1b2'.repeat(9)),
      j('sk_live_', 'abcd1234'.repeat(3)),
      j('-----BEGIN ', 'RSA PRIVATE KEY-----'),
      j('sk-', 'A1b2'.repeat(10))
    ]
    for (const shape of shapes) pair('C05', { 'docs/note.md': `token ${shape}\n` }, { 'docs/note.md': 'the ghp_ and AKIA prefixes, BEGIN markers and sk_live_ are named here\n' })
  })

  it('C17 a personal path in a text file, but not USER, x or the guard itself', () => {
    const win = j('C:', '\\Users\\', 'alice', '\\Desktop')
    const unix = j('/Users', '/alice/work')
    const msys = j('/c', '/Users/', 'alice/work')
    for (const bad of [win, unix, msys, j('C:', '/Users/', 'alice')]) pair('C17', { 'docs/note.md': `see ${bad}\n` }, { 'docs/note.md': 'see C:\\Users\\USER\\Desktop and C:\\Users\\x\\AppData and %USERPROFILE%\n' })
    assert.equal(run(repo({ 'scripts/check/x.mjs': `const a = '${win}'\n` }), 'all', 'C17').code, 0)
  })

  it('C17 refuses a commit by an author or committer who is not a GitHub noreply address', () => {
    const noreply = '12345+someone@users.noreply.github.com'
    const clean = (dir, extra = {}) => {
      const result = spawnSync(process.execPath, [guard, '--root', dir, 'pre-commit', 'C17'], { encoding: 'utf8', env: { ...process.env, ...extra } })
      return result.status
    }
    const dir = repo({ 'docs/a.md': 'x\n' })
    git(dir, 'add', '-A')
    const ident = { GIT_AUTHOR_NAME: 'n', GIT_COMMITTER_NAME: 'n' }
    assert.equal(clean(dir, { ...ident, GIT_AUTHOR_EMAIL: noreply, GIT_COMMITTER_EMAIL: noreply }), 0)
    assert.equal(clean(dir, { ...ident, GIT_AUTHOR_EMAIL: 'alice@gmail.test', GIT_COMMITTER_EMAIL: noreply }), 1)
    assert.equal(clean(dir, { ...ident, GIT_AUTHOR_EMAIL: noreply, GIT_COMMITTER_EMAIL: 'alice@gmail.test' }), 1)
    // History: a commit already made under another address is found by the range scope.
    commit(dir, {}, 'start')
    commit(dir, {}, 'old')
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C17').code, 1)
    assert.ok(!run(dir, 'range', 'HEAD~1..HEAD', 'C17').out.includes('example.test'))

    // A merge made on GitHub has GitHub itself as committer (noreply@github.com): history may hold that, nothing else.
    const made = (author, committer) => {
      const env = { ...process.env, GIT_AUTHOR_NAME: 'n', GIT_COMMITTER_NAME: 'n', GIT_AUTHOR_EMAIL: author, GIT_COMMITTER_EMAIL: committer }
      const result = spawnSync('git', ['-c', 'core.autocrlf=false', 'commit', '-q', '--allow-empty', '-m', 'merge'], { cwd: dir, encoding: 'utf8', env })
      assert.equal(result.status, 0, result.stderr)
      return run(dir, 'range', 'HEAD~1..HEAD', 'C17').code
    }
    assert.equal(made(noreply, 'noreply@github.com'), 0)
    assert.equal(made('noreply@github.com', noreply), 1)
    assert.equal(made(noreply, 'noreply@github.com.example.test'), 1)
    assert.equal(made(noreply, 'other-noreply@github.com'), 1)
    // A commit being made now is never by GitHub.
    assert.equal(clean(dir, { ...ident, GIT_AUTHOR_EMAIL: noreply, GIT_COMMITTER_EMAIL: 'noreply@github.com' }), 1)
  })

  it('C18 refuses a commit made directly on main, but not on a branch or while a merge is being concluded', () => {
    const dir = repo({ 'docs/a.md': 'x\n' })
    git(dir, 'add', '-A')
    git(dir, 'symbolic-ref', 'HEAD', 'refs/heads/main')
    const direct = run(dir, 'pre-commit', 'C18')
    assert.equal(direct.code, 1)
    assert.match(direct.out, /DEC-60/)
    git(dir, 'symbolic-ref', 'HEAD', 'refs/heads/master')
    assert.equal(run(dir, 'pre-commit', 'C18').code, 1)
    git(dir, 'symbolic-ref', 'HEAD', 'refs/heads/phase/P9-example')
    assert.equal(run(dir, 'pre-commit', 'C18').code, 0)
    for (const good of ['fix/null-price', 'feat/P1-chart', 'docs/readme', 'chore/branch-policy']) {
      git(dir, 'symbolic-ref', 'HEAD', `refs/heads/${good}`)
      assert.equal(run(dir, 'pre-commit', 'C18').code, 0, good)
    }
    for (const bad of ['wip', 'my-branch', 'fix', 'bugfix/x', 'feat/-lead', 'feat/a@b']) {
      git(dir, 'symbolic-ref', 'HEAD', `refs/heads/${bad}`)
      const named = run(dir, 'pre-commit', 'C18')
      assert.equal(named.code, 1, bad)
      assert.match(named.out, /DEC-63/)
    }
    git(dir, 'symbolic-ref', 'HEAD', 'refs/heads/phase/P9-example')
    // A merge of a phase branch into main is how work reaches main.
    commit(dir, {}, 'start')
    const sha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).stdout.trim()
    git(dir, 'symbolic-ref', 'HEAD', 'refs/heads/main')
    // The merge hook runs before git writes MERGE_HEAD, so it tells the guard through the environment.
    const hook = spawnSync(process.execPath, [guard, '--root', dir, 'pre-commit', 'C18'], { encoding: 'utf8', env: { ...process.env, WICKWISE_MERGE: '1' } })
    assert.equal(hook.status, 0)
    writeFileSync(join(dir, '.git', 'MERGE_HEAD'), `${sha}\n`)
    assert.equal(run(dir, 'pre-commit', 'C18').code, 0)
    assert.equal(run(dir, 'all', 'C18').code, 2)
  })

  it('C06 an unswept channel, a missing builder case, coach reading data', () => {
    pair('C06', { 'tests/security/leak-sweep.test.ts': 'const cases = {}\n' })
    pair('C06', { 'src/main/coach/context.ts': 'export function build() {}\n' }, { 'src/main/coach/context.ts': 'export function build() {}\n', 'tests/security/leak-sweep.test.ts': "const cases = { 'app:getVersion': {}, build: {} }\n" })
    pair('C06', { 'src/main/coach/other.ts': "import { x } from '../data/visible'\n" })
    pair('C06', { 'src/main/coach/other.ts': "const x = await import('../data/visible')\n" })
  })

  it('C07 the candles table outside the data layer', () => {
    const sql = "export const q = 'SELECT * FROM candles'\n"
    pair('C07', { 'src/main/engine/a.ts': sql }, { 'src/main/data/a.ts': sql })
  })

  it('C08 engine or teacher importing coach code', () => {
    for (const bad of ["import '../coach/spend'\n", "export * from '../coach/spend'\n", "const x = require('../coach/spend')\n", "const x = await import('../coach/spend')\n"]) {
      pair('C08', { 'src/main/teacher/a.ts': bad }, { 'src/main/teacher/a.ts': "import '../engine/sizing'\n" })
    }
  })

  it('C09 a lowered ratchet, and a count below it', () => {
    const file = (n) => JSON.stringify({ channels: n }) + '\n'
    pair('C09', { 'scripts/check/ratchets.json': file(2) }, { 'scripts/check/ratchets.json': file(1) })
    const dir = repo({ 'scripts/check/ratchets.json': file(1), 'planning/decisions.md': '| DEC-77 | Accepted 2026 | lowers C09 |\n' })
    commit(dir, {}, 'start')
    commit(dir, { 'scripts/check/ratchets.json': file(0) }, 'tidy')
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C09').code, 1)
    git(dir, 'commit', '-q', '--amend', '-m', 'lower (DEC-77)')
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C09').code, 0)
  })

  it('C10 guard and checked code in one commit', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    commit(dir, { 'CONSTRAINTS.md': 'a', 'src/a.ts': 'export {}\n' })
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C10').code, 1)
    commit(dir, { 'CONSTRAINTS.md': 'b', 'scripts/check/x.mjs': '//\n' })
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C10').code, 0)
  })

  it('C10 does not count a merge commit as one commit: its two sides were each checked on their own (DEC-69)', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    git(dir, 'switch', '-q', '-c', 'side')
    commit(dir, { 'CONSTRAINTS.md': 'x' }, 'guard side')
    commit(dir, { 'src/a.ts': 'export {}\n' }, 'code side')
    git(dir, 'switch', '-q', '-')
    git(dir, 'merge', '-q', '--no-ff', '-m', 'merge', 'side')
    // Against its first parent the merge shows both files at once; it must still pass, and the sides pass on their own.
    assert.equal(run(dir, 'range', 'HEAD^1..HEAD', 'C10').code, 0)
    // The same two files in one ordinary commit are still refused.
    commit(dir, { 'CONSTRAINTS.md': 'y', 'src/b.ts': 'export {}\n' })
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C10').code, 1)
  })

  /** A repository whose last commit merges a side branch and adds `own` in the merge commit itself (a hand-resolved conflict). */
  function mergeCarrying(own) {
    const dir = repo()
    commit(dir, {}, 'start')
    git(dir, 'switch', '-q', '-c', 'side')
    commit(dir, { 'docs/side.md': 'side\n' }, 'side')
    git(dir, 'switch', '-q', '-')
    commit(dir, { 'docs/main.md': 'main\n' }, 'main')
    git(dir, 'merge', '-q', '--no-ff', '--no-commit', 'side')
    put(dir, own)
    git(dir, 'add', '-A')
    git(dir, 'commit', '-q', '-m', 'merge')
    return dir
  }

  it('C17 a merge commit is judged by what it adds itself: a personal path in the merge is refused, a clean merge passes (DEC-69)', () => {
    const bad = mergeCarrying({ 'docs/resolved.md': `see ${j('C:', '\\Users\\', 'alice', '\\Desktop')}\n` })
    // The fixture commits use an example address, so the identity half of C17 fires too: look for the path line itself.
    assert.match(run(bad, 'range', 'HEAD^1..HEAD', 'C17').out, /docs\/resolved\.md:\d+ a personal folder path/)
    assert.doesNotMatch(run(mergeCarrying({}), 'range', 'HEAD^1..HEAD', 'C17').out, /personal folder path/)
  })

  it('C05 a merge commit is judged by what it adds itself: a secret in the merge is refused, without printing it (DEC-69)', () => {
    const refused = run(mergeCarrying({ 'docs/resolved.md': `key ${KEY}\n` }), 'range', 'HEAD^1..HEAD', 'C05')
    assert.equal(refused.code, 1, refused.out)
    assert.match(refused.out, /C05/)
    assert.ok(!refused.out.includes(KEY))
    assert.equal(run(mergeCarrying({}), 'range', 'HEAD^1..HEAD', 'C05').code, 0)
  })

  /** A repository whose last commit merges two side branches at once (an octopus merge) and adds `own` in the merge commit itself. */
  function octopusCarrying(own) {
    const dir = repo()
    commit(dir, {}, 'start')
    git(dir, 'switch', '-q', '-c', 'guard-side')
    commit(dir, { 'CONSTRAINTS.md': 'x' }, 'guard side')
    git(dir, 'switch', '-q', '-')
    git(dir, 'switch', '-q', '-c', 'code-side')
    commit(dir, { 'src/a.ts': 'export {}\n' }, 'code side')
    git(dir, 'switch', '-q', '-')
    commit(dir, { 'docs/main.md': 'main\n' }, 'main')
    git(dir, 'merge', '-q', '--no-ff', '--no-commit', 'guard-side', 'code-side')
    put(dir, own)
    git(dir, 'add', '-A')
    git(dir, 'commit', '-q', '-m', 'merge')
    return dir
  }

  it('C10 and C17 treat a merge of three branches like any merge: a clean one passes, one carrying a personal path is refused (DEC-69)', () => {
    const clean = octopusCarrying({})
    // Against its first parent the merge shows a guard file and code at once; it is a merge, so it must still pass.
    assert.equal(run(clean, 'range', 'HEAD^1..HEAD', 'C10').code, 0)
    assert.doesNotMatch(run(clean, 'range', 'HEAD^1..HEAD', 'C17').out, /personal folder path/)
    const bad = octopusCarrying({ 'docs/resolved.md': `see ${j('C:', '\\Users\\', 'alice', '\\Desktop')}\n` })
    assert.match(run(bad, 'range', 'HEAD^1..HEAD', 'C17').out, /docs\/resolved\.md:\d+ a personal folder path/)
  })

  it('C11 window and policy settings', () => {
    const flags = 'contextIsolation: true, nodeIntegration: false, sandbox: false, webSecurity: true'
    for (const bad of [
      { 'src/main/window.ts': window('', flags) },
      { 'src/main/window.ts': window(', ...extra') },
      { 'src/main/window.ts': window('', 'contextIsolation: flag, nodeIntegration: false, sandbox: true, webSecurity: true') },
      { 'src/main/window.ts': window('').replace('!app.isPackaged', 'true') },
      { 'src/main/other.ts': "import { BrowserWindow as W } from 'electron'\nnew W()\n" },
      { 'src/main/other.ts': "import * as e from 'electron'\nnew e.BrowserWindow()\n" },
      { 'src/renderer/index.html': html("default-src 'none'; connect-src https:") },
      { 'src/main/csp.ts': `export const h = '${j('Content-Security', '-Policy')}'\n` },
      { 'src/main/security.ts': 'export {}\n' },
      { 'electron.vite.config.ts': 'export default { plugins: [{ transformIndexHtml: (h) => h }] }\n' }
    ]) {
      pair('C11', bad, { 'electron.vite.config.ts': "export default { plugins: [{ apply: 'serve', transformIndexHtml: (h) => h }] }\n" })
    }
  })

  it('C11 allows data: only for images and fonts, and no nonce', () => {
    for (const csp of [
      "default-src 'none'; script-src 'self' data:",
      'default-src data:',
      "default-src 'none'; style-src data:",
      "default-src 'none'; script-src 'nonce-abc123'"
    ]) {
      pair('C11', { 'src/renderer/index.html': html(csp) })
    }
    const ok = repo({ 'src/renderer/index.html': html("default-src 'none'; img-src data:; font-src 'self' data:") })
    assert.equal(run(ok, 'all', 'C11').code, 0)
  })

  it('C11 allows no other window settings and no command-line switches', () => {
    for (const extra of [", partition: 'persist:x'", ', session: s', ", enableBlinkFeatures: 'x'", ", additionalArguments: ['--x']"]) {
      pair('C11', { 'src/main/window.ts': window(extra) })
    }
    for (const call of ["app.commandLine.appendSwitch('no-sandbox')\n", "electron.app.commandLine.appendArgument('--x')\n"]) {
      pair('C11', { 'src/main/switches.ts': call })
    }
  })

  it('C16 allows exactly one exposure, named wickwise and built from the generated api', () => {
    const bad = [
      preload + "contextBridge.exposeInMainWorld('dev', api)\n",
      preload.replace("'wickwise'", "'other'"),
      preload.replace("exposeInMainWorld('wickwise', api)", "exposeInMainWorld('wickwise', { open: () => 1 })"),
      preload.replace("contextBridge.exposeInMainWorld('wickwise', api)", '')
    ]
    for (const body of bad) pair('C16', { 'src/preload/index.ts': body })
  })

  it('C04 keeps the ignore rules for data, keys and spike output', () => {
    const lines = IGNORE.trim().split('\n')
    for (const gone of lines) pair('C04', { '.gitignore': lines.filter((l) => l !== gone).join('\n') + '\n' })
    pair('C04', { '.gitignore': null })
  })

  it('C12 a lesson without a source, or outside its folder', () => {
    const lesson = (fields) => `---\n${fields}\n---\n`
    pair('C12', { 'resources/lessons/a.md': lesson('id: a') }, { 'resources/lessons/a.md': lesson('source: CMT') })
    pair('C12', { 'resources/x.md': lesson('source: CMT\nhandsOn: {}') })
  })

  it('C13 a real client or host in a test', () => {
    pair('C13', { 'tests/a.test.ts': j('new Anth', "ropic({ apiKey: 'x' })\n") }, { 'tests/a.test.ts': j('new Anth', "ropic({ apiKey: 'x', baseURL: mock })\n") })
    pair('C13', { 'tests/a.test.ts': j("fetch('https://api.", "binance.com/x')\n") })
  })

  it('C14 the key outside its two readers, or in a response', () => {
    pair('C14', { 'src/main/index2.ts': "import '../main/secrets/keyStore'\n" }, { 'src/main/coach/a.ts': "import '../secrets/keyStore'\n" })
    pair('C14', { 'src/shared/ipc/contract.ts': contract.replace('version: z.string()', 'apiKey: z.string()') })
  })

  it('C16 a passthrough in the preload or an unvalidated handler', () => {
    for (const bad of [
      { 'src/preload/index.ts': "import { contextBridge, ipcRenderer } from 'electron'\ncontextBridge.exposeInMainWorld('a', { invoke: (c, r) => ipcRenderer.invoke(c, r) })\n" },
      { 'src/preload/index.ts': preload + "contextBridge.exposeInMainWorld('raw', ipcRenderer)\n" },
      { 'src/main/index.ts': "ipcMain.handle('app:getVersion', (e, p) => run(p))\n" },
      { 'src/main/index.ts': "ipcMain.on('x', run)\n" }
    ]) {
      pair('C16', bad)
    }
  })

  it('C05 reads UTF-16 files, which PowerShell writes by default', () => {
    const wide = (be) => {
      const bytes = Buffer.from(`\uFEFF$k = '${KEY}'\r\n`, 'utf16le')
      return be ? bytes.swap16() : bytes
    }
    for (const be of [false, true]) pair('C05', { 'scripts/setkey.ps1': wide(be) })
  })

  it('C07 allows the schema that creates the table', () => {
    const dir = repo({ 'src/main/db/migrations.ts': "export const m = 'CREATE TABLE candles (a)'\n" })
    assert.equal(run(dir, 'all', 'C07').code, 0)
  })

  it('ignores comment lines and the diff that git leaves in the message file', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    put(dir, { 'src/main/config/rules.ts': 'export const a = 1\n' })
    git(dir, 'add', '-A')
    const message = join(dir, '.git', 'MSG')
    writeFileSync(message, 'tune\n# DEC-26\n# ------------------------ >8 ------------------------\n+// DEC-26\n')
    assert.equal(run(dir, '--message', message, 'pre-commit', 'C03').code, 1)
    writeFileSync(message, 'tune (DEC-26)\n')
    assert.equal(run(dir, '--message', message, 'pre-commit', 'C03').code, 0)
  })

  it('checks merge commits in a range', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    git(dir, 'checkout', '-q', '-b', 'side')
    commit(dir, { 'CONSTRAINTS.md': 'x', 'settings.local.json': '{}' }, 'side')
    git(dir, 'checkout', '-q', '-')
    commit(dir, { 'src/z.ts': 'export {}\n' }, 'main')
    git(dir, 'merge', '-q', '--no-ff', 'side', '-m', 'merge')
    assert.equal(run(dir, 'range', 'HEAD~1..HEAD', 'C04').code, 1)
  })

  it('C11 needs every window locked, every key present and every handler denying', () => {
    const second = window() + 'export const other = () => new BrowserWindow({ width: 300 })\n'
    for (const bad of [
      { 'src/main/window.ts': second },
      { 'src/main/window.ts': window().replace(', devTools: !app.isPackaged', '') },
      { 'src/main/window.ts': window().replace(", preload: join(__dirname, 'p.js')", '') },
      { 'src/main/security.ts': lock.replace("action: 'deny'", "action: 'allow'") },
      { 'src/main/security.ts': lock.replace('e.preventDefault()', 'e') },
      { 'src/renderer/index.html': html("default-src 'none'; connect-src api.anthropic.com") },
      { 'src/renderer/index.html': html("script-src 'self'") }
    ]) {
      pair('C11', bad)
    }
  })

  it('C16 sees an aliased ipcMain, a window-level handler and ipcMain passed around', () => {
    for (const body of [
      "import { ipcMain as bus } from 'electron'\nbus.handle('x', raw)\n",
      "w.webContents.ipc.handle('x', raw)\n",
      "import * as e from 'electron'\ne.ipcMain.on('x', raw)\n",
      "import { ipcMain } from 'electron'\nconst bus = ipcMain\nbus.handle('x', raw)\n",
      "ipcMain.handleOnce('app:getVersion', raw)\n"
    ]) {
      pair('C16', { 'src/main/extra.ts': body })
    }
  })

  it('C14 follows a named response schema and allows a yes/no flag', () => {
    const named = "const r = z.strictObject({ apiKey: z.string() })\n" + contract.replace('z.strictObject({ version: z.string() })', 'r')
    pair('C14', { 'src/shared/ipc/contract.ts': named }, { 'src/shared/ipc/contract.ts': contract.replace('version: z.string()', 'keySaved: z.boolean()') })
  })

  it('C01 catches conditional and context skips', () => {
    for (const bad of [`it${SKIP}If(true)('x', () => {})\n`, `it('x', (ctx) => { ctx${SKIP}() })\n`]) pair('C01', { 'tests/a.test.ts': bad })
  })

  it('C06 refuses a star export in the coach context', () => {
    pair('C06', { 'src/main/coach/context.ts': "export * from './builders'\n" })
  })

  it('fails an expired exception', () => {
    const table = (date) => `## Exceptions\n\n| Rule | Why | DEC | Expires |\n|---|---|---|---|\n| C07 | x | DEC-1 | ${date} |\n`
    assert.equal(run(repo({ 'CONSTRAINTS.md': table('2000-01-01') }), 'all', 'C07').code, 1)
    assert.equal(run(repo({ 'CONSTRAINTS.md': table('2999-01-01') }), 'all', 'C07').code, 0)
  })

  it('C02 judges what is staged, not the working tree', () => {
    const config = JSON.stringify({ compilerOptions: { noEmit: true, strict: true, types: [], module: 'esnext', moduleResolution: 'bundler' }, include: ['a.ts'] })
    const dir = repo({ 'tsconfig.main.json': config })
    commit(dir, {}, 'start')
    put(dir, { 'a.ts': "import { b } from './b'\nexport const a: number = b\n" })
    git(dir, 'add', 'a.ts')
    put(dir, { 'b.ts': 'export const b = 1\n' })
    assert.equal(run(dir, 'pre-commit', 'C02').code, 1)
    git(dir, 'add', 'b.ts')
    assert.equal(run(dir, 'pre-commit', 'C02').code, 0)
  })

  it('refuses a rule that cannot run in the scope asked, and an empty range', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    assert.equal(run(dir, 'all', 'C03').code, 2)
    assert.equal(run(dir, 'range', 'HEAD..HEAD').code, 2)
  })

  it('counts expanded tests only from the runner, so it.each never blocks a commit', () => {
    const dir = repo({ 'tests/a.test.ts': "it.each([1, 2, 3])('boundary %s', () => {})\n", 'scripts/check/ratchets.json': '{"tests": 3}\n' })
    git(dir, 'add', '-A')
    assert.equal(run(dir, 'pre-commit', 'C09').code, 0)
  })

  it('reads the staged files in pre-commit scope, not the working tree', () => {
    const dir = repo()
    commit(dir, {}, 'start')
    put(dir, { 'docs/a.md': KEY })
    assert.equal(run(dir, 'pre-commit', 'C05').code, 0)
    git(dir, 'add', '-A')
    put(dir, { 'docs/a.md': 'clean' })
    assert.equal(run(dir, 'pre-commit', 'secrets').code, 1)
  })

  it('exits 2 when it cannot run', () => {
    assert.equal(run(repo({ 'src/shared/ipc/contract.ts': 'export const = {{\n' }), 'all', 'C06').code, 2)
    assert.equal(run(repo(), 'all', 'C99').code, 2)
    assert.equal(run(join(tmpdir(), 'ww-no-such-folder'), 'all').code, 2)
    assert.equal(run(repo(), 'range', 'nope..HEAD').code, 2)
  })
})
