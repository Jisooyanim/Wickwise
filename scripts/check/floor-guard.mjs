// The quality floor of CONSTRAINTS.md. Exit 0 clean, 1 violation, 2 could not run.
// Usage: floor-guard [--root dir] [--message file] <pre-commit|all|range base..HEAD> [rule…]
// Only the `typescript` package is used besides Node (DEC-44). Secret values are never printed.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, posix, resolve } from 'node:path'
import ts from 'typescript'
import { SECRET_SHAPES } from './secret-shapes.mts'
import { withStagedCopy } from './staged.mjs'

const here = createRequire(import.meta.url)

class CannotRun extends Error {}

// ---------- reading the repository ----------

function git(root, args, optional = false) {
  const result = spawnSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 })
  if (result.status === 0) return result.stdout
  if (optional) return null
  throw new CannotRun(`git ${args[0]} failed: ${(result.stderr ?? result.error?.message ?? '').trim()}`)
}

const names = (text) => text.split('\n').filter(Boolean)

function cleanMessage(raw) {
  return raw.split(/^# -+ >8 -+$/m)[0].split('\n').filter((line) => !line.startsWith('#')).join('\n')
}

/** A view of the tree for one scope: `files` is the whole tree, `changed` what a commit touches. */
function snapshot(root, scope, { sha, messageFile } = {}) {
  if (scope === 'all') {
    const files = names(git(root, ['ls-files', '--cached', '--others', '--exclude-standard'])).filter((f) => {
      const path = join(root, f)
      return existsSync(path) && statSync(path).isFile()
    })
    return {
      root, scope, files, changed: files, message: null,
      read: (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null),
      before: (f) => git(root, ['show', `HEAD:${f}`], true)
    }
  }
  const cached = scope === 'pre-commit'
  const spec = cached ? '' : sha
  const files = names(git(root, cached ? ['ls-files'] : ['ls-tree', '-r', '--name-only', sha]))
  const hasParent = !cached && git(root, ['rev-parse', '--verify', '-q', `${sha}^`], true) !== null
  // A merge commit is judged by what it adds on its own: the combined diff, which lists nothing for a clean merge,
  // because the commits it joins were each checked; a hand-resolved conflict is listed and checked (DEC-69).
  const merge = !cached && hasParent && (names(git(root, ['rev-list', '--parents', '-n', '1', sha]))[0] ?? '').split(' ').length > 2
  const changed = names(git(root, cached
    ? ['diff', '--cached', '--name-only', '--no-renames']
    : merge ? ['diff-tree', '--cc', '--name-only', '-r', '--no-commit-id', sha]
      : hasParent ? ['diff', '--name-only', '--no-renames', `${sha}^`, sha] : ['ls-tree', '-r', '--name-only', sha]))
  const known = new Set(files)
  const cache = new Map()
  return {
    root, scope, files, changed, sha,
    message: cached ? (messageFile ? cleanMessage(readFileSync(messageFile, 'utf8')) : null) : git(root, ['log', '-1', '--format=%B', sha]),
    read(f) {
      if (!known.has(f)) return null
      if (!cache.has(f)) cache.set(f, git(root, ['show', `${spec}:${f}`]))
      return cache.get(f)
    },
    before: (f) => git(root, ['show', `${cached ? 'HEAD' : `${sha}^`}:${f}`], true)
  }
}

// ---------- parsing ----------

function parse(path, text) {
  const kind = path.endsWith('x') ? ts.ScriptKind.TSX : /\.[mc]?js$/.test(path) ? ts.ScriptKind.JS : ts.ScriptKind.TS
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind)
  if (source.parseDiagnostics?.length) throw new CannotRun(`cannot parse ${path}`)
  return source
}

function walk(node, visit) {
  visit(node)
  ts.forEachChild(node, (child) => walk(child, visit))
}

const lineOf = (node) => node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1
const isCode = (f) => /\.(ts|tsx|mjs|js|cjs)$/.test(f)
const codeUnder = (view, prefix) => view.files.filter((f) => f.startsWith(prefix) && isCode(f))
const text = (node) => (node && ts.isStringLiteralLike(node) ? node.text : null)

/** Every import form: declarations, re-exports, `import x = require`, `import()` and `require()`. */
function imports(source) {
  const found = []
  walk(source, (node) => {
    let spec
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) spec = node.moduleSpecifier
    else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) spec = node.moduleReference.expression
    else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText() === 'require')) spec = node.arguments[0] ?? node
    if (spec) found.push({ spec: text(spec), line: lineOf(node) })
  })
  return found
}

/** The repository path an import names, without its extension. */
const target = (file, spec) => (spec.startsWith('.') ? posix.join(posix.dirname(file), spec) : spec).replace(/\.(ts|tsx|js|mjs)$/, '')

function objectKeys(source, variable) {
  let keys = null
  walk(source, (node) => {
    if (!ts.isVariableDeclaration(node) || node.name.getText() !== variable || !node.initializer) return
    let value = node.initializer
    while (ts.isAsExpression(value) || ts.isSatisfiesExpression(value) || ts.isParenthesizedExpression(value)) value = value.expression
    if (ts.isObjectLiteralExpression(value)) keys = value.properties.map((p) => (p.name ? (text(p.name) ?? p.name.getText()) : '...'))
  })
  return keys
}

const CONTRACT = 'src/shared/ipc/contract.ts'

function channels(view) {
  const body = view.read(CONTRACT)
  if (body === null) {
    if (view.files.some((f) => f.startsWith('src/'))) throw new CannotRun(`cannot read ${CONTRACT}`)
    return []
  }
  const keys = objectKeys(parse(CONTRACT, body), 'ipcContract')
  if (keys === null) throw new CannotRun(`no ipcContract object in ${CONTRACT}`)
  return keys
}

function contextBuilders(view) {
  const path = 'src/main/coach/context.ts'
  const body = view.read(path)
  if (body === null) return []
  const found = []
  for (const node of parse(path, body).statements) {
    if (ts.isExportDeclaration(node) && !node.exportClause) found.push('a star export, which hides builders')
    if (ts.isExportDeclaration(node) && node.exportClause && ts.isNamedExports(node.exportClause)) {
      found.push(...node.exportClause.elements.map((e) => e.name.text))
    }
    if (!node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
    if (ts.isFunctionDeclaration(node)) found.push(node.name?.text ?? 'default')
    if (ts.isVariableStatement(node)) found.push(...node.declarationList.declarations.map((d) => d.name.getText()))
  }
  return found
}

// ---------- counts for the ratchets ----------

function testCalls(view, prefix, filter = () => true) {
  let count = 0
  for (const f of codeUnder(view, prefix).filter((f) => /\.(test|spec)\./.test(f))) {
    walk(parse(f, view.read(f)), (node) => {
      if (ts.isCallExpression(node) && ['it', 'test'].includes(node.expression.getText()) && filter(f, node)) count += 1
    })
  }
  return count
}

function tool(root, args, what) {
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })
  if (result.status !== 0) throw new CannotRun(`${what} failed: ${(result.stderr || result.stdout || '').slice(0, 300)}`)
  return result.stdout
}

/** Test counts come from the runners' own reporters where the runners are installed. */
const listed = new Map()
function vitestList(view) {
  const vitest = join(view.root, 'node_modules/vitest/vitest.mjs')
  if (!existsSync(vitest)) return null
  if (!listed.has(view.root)) listed.set(view.root, JSON.parse(tool(view.root, [vitest, 'list', '--json'], 'vitest list')))
  return listed.get(view.root)
}

function testCount(view) {
  const list = vitestList(view)
  if (list === null) return testCalls(view, 'tests/') - testCalls(view, 'tests/e2e/') + testCalls(view, 'scripts/check/')
  const own = 'scripts/check/floor-guard.test.mjs'
  if (!view.files.includes(own)) return list.length
  const report = tool(view.root, ['--test', '--test-reporter=tap', own], 'guard tests')
  const guardTests = /^# tests (\d+)/m.exec(report)?.[1]
  if (guardTests === undefined) throw new CannotRun('could not read the guard test count')
  return list.length + Number(guardTests)
}

function boundaryCount(view) {
  const list = vitestList(view)
  if (list !== null) return list.filter((t) => /[\\/]teacher[\\/]/.test(t.file) && /boundar/i.test(t.name)).length
  return testCalls(view, 'tests/', (f, node) => f.includes('/teacher/') && /boundar/i.test(node.arguments[0]?.getText() ?? ''))
}

function e2eCount(view) {
  const cli = join(view.root, 'node_modules/@playwright/test/cli.js')
  if (!existsSync(cli)) return testCalls(view, 'tests/e2e/')
  const report = JSON.parse(tool(view.root, [cli, 'test', '--list', '--reporter=json'], 'playwright list'))
  const specs = (suite) => (suite.specs?.length ?? 0) + (suite.suites ?? []).reduce((n, s) => n + specs(s), 0)
  return report.suites.reduce((n, s) => n + specs(s), 0)
}

const POLICY = ['Content', 'Security', 'Policy'].join('-')
const lessonFiles = (view) => view.files.filter((f) => f.startsWith('resources/lessons/') && f.endsWith('.md'))

const SUBJECTS = {
  tests: testCount,
  e2eTests: e2eCount,
  boundaryCases: boundaryCount,
  channels: (view) => channels(view).length,
  contextBuilders: (view) => contextBuilders(view).length,
  windows: (view) => codeUnder(view, 'src/').reduce((n, f) => n + windowsIn(f, parse(f, view.read(f))).length, 0),
  cspSites: (view) => view.files.filter((f) => f.startsWith('src/') && view.read(f).includes(POLICY)).length,
  lessons: (view) => lessonFiles(view).length
}

// ---------- window settings ----------

function windowsIn(file, source) {
  const direct = new Set()
  const spaces = new Set()
  for (const node of source.statements) {
    if (!ts.isImportDeclaration(node) || text(node.moduleSpecifier) !== 'electron') continue
    const bound = node.importClause?.namedBindings
    if (bound && ts.isNamespaceImport(bound)) spaces.add(bound.name.text)
    else if (bound) for (const e of bound.elements) if ((e.propertyName ?? e.name).text === 'BrowserWindow') direct.add(e.name.text)
    if (node.importClause?.name) spaces.add(node.importClause.name.text)
  }
  const found = []
  walk(source, (node) => {
    if (!ts.isNewExpression(node)) return
    const callee = node.expression
    const viaSpace = ts.isPropertyAccessExpression(callee) && callee.name.text === 'BrowserWindow' && spaces.has(callee.expression.getText())
    if (viaSpace || direct.has(callee.getText()) || callee.getText() === 'BrowserWindow') found.push(node)
  })
  return found
}

const LITERALS = { contextIsolation: 'true', nodeIntegration: 'false', sandbox: 'true', webSecurity: 'true' }

function checkPreferences(node, report) {
  const value = node.initializer
  if (!value || !ts.isObjectLiteralExpression(value)) return report(node, 'webPreferences is not an object literal')
  const seen = new Set()
  for (const property of value.properties) {
    if (!ts.isPropertyAssignment(property)) {
      report(property, 'spread or shorthand in webPreferences')
      continue
    }
    const name = text(property.name) ?? property.name.getText()
    const given = property.initializer
    seen.add(name)
    if (name in LITERALS && given.getText() !== LITERALS[name]) report(property, `${name} must be the literal ${LITERALS[name]}`)
    if (name === 'devTools' && given.getText() !== '!app.isPackaged') report(property, 'devTools must be !app.isPackaged')
    const joined = ts.isCallExpression(given) && given.expression.getText() === 'join' && given.arguments.length === 2 &&
      given.arguments[0].getText() === '__dirname' && text(given.arguments[1]) !== null
    if (name === 'preload' && !joined) report(property, 'preload must be join(__dirname, <literal>)')
    // Anything else (a partition or session that skips the permission handlers, extra Blink features or arguments) needs a guard change first.
    if (![...Object.keys(LITERALS), 'preload', 'devTools'].includes(name)) report(property, `${name} is not an allowed window setting`)
  }
  for (const name of [...Object.keys(LITERALS), 'preload', 'devTools']) if (!seen.has(name)) report(value, `${name} is missing`)
}

// ---------- rules ----------

const ROOT_CONFIG = /^(package\.json|package-lock\.json|tsconfig[^/]*\.json|electron\.vite\.config\.ts|vitest\.config\.ts|playwright\.config\.ts|eslint\.config\.mjs|electron-builder\.yml)$/
const PROTECTED = (f) => /^(src|tests|resources)\//.test(f) || ROOT_CONFIG.test(f)
const GUARD_OWN = (f) => f === 'CONSTRAINTS.md' || f.startsWith('scripts/check/') || f.startsWith('.githooks/')
const present = (view) => view.changed.filter((f) => view.read(f) !== null)

function lines(body, pattern, report, file, message) {
  body.split('\n').forEach((line, i) => {
    if (pattern(line)) report(file, i + 1, message)
  })
}

const RULES = {
  C01: { name: 'tests', diff: true, run(view, report) {
    const files = present(view).filter((f) => isCode(f) && (f.startsWith('tests/') || /\.test\./.test(f)))
    for (const f of files) {
      walk(parse(f, view.read(f)), (node) => {
        if (ts.isPropertyAccessExpression(node) && /^(skip|skipIf|runIf|todo|only|fixme)$/.test(node.name.text) && /^(it|test|describe)\b/.test(node.expression.getText())) report(f, lineOf(node), `test ${node.name.text}`)
        else if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'skip' && !/^(it|test|describe)\b/.test(node.expression.expression.getText())) report(f, lineOf(node), 'test skipped from inside')
        if (ts.isCallExpression(node) && /^(x(it|describe|test)|f(it|describe))$/.test(node.expression.getText())) report(f, lineOf(node), 'disabled or focused test')
        if (ts.isCallExpression(node) && /^(it|test|describe)$/.test(node.expression.getText())) {
          for (const arg of node.arguments) {
            if (ts.isObjectLiteralExpression(arg) && arg.properties.some((p) => /^(skip|todo|only)$/.test(p.name?.getText() ?? ''))) report(f, lineOf(node), 'skip option')
          }
        }
      })
    }
    return files.length
  } },

  C02: { name: 'typecheck', run(view, report) {
    if (view.scope === 'range') return 0
    const configs = view.files.filter((f) => /^tsconfig\.(main|preload|renderer|shared|test)\.json$/.test(f))
    const check = (dir) => {
      for (const config of configs) {
        const result = spawnSync(process.execPath, [here.resolve('typescript/bin/tsc'), '-p', config, '--noEmit'], { cwd: dir, encoding: 'utf8' })
        if (result.status === null) throw new CannotRun('tsc did not run')
        if (result.status !== 0) report(config, 1, `type errors: ${result.stdout.split('\n')[0]}`)
      }
    }
    if (configs.length) {
      if (view.scope === 'pre-commit') withStagedCopy(view.root, check)
      else check(view.root)
    }
    return configs.length
  } },

  C03: { name: 'thresholds', diff: true, run(view, report) {
    if (view.message === null) return 0
    const files = view.changed.filter((f) => ['src/main/config/rules.ts', 'src/main/coach/prices.ts', 'src/main/engine/signals.ts'].includes(f))
    if (!/\bDEC-\d+\b/.test(view.message)) for (const f of files) report(f, 1, 'changed without a DEC id in the commit message')
    return files.length
  } },

  C04: { name: 'data', diff: true, run(view, report) {
    const files = present(view)
    for (const f of files) {
      if (/\.(db|db-wal|db-shm|sqlite|sqlite3|pem|pfx|p12|key|log|dmp)$|(^|\/)\.env[^/]*$|(^|\/)(settings\.local|secrets)\.json$|(^|\/)backups\//.test(f)) report(f, 1, 'user data, key or local settings tracked')
    }
    // Spike results hold local paths and the spending ledger; user data and keys must stay ignored.
    if (view.scope === 'all' || view.changed.includes('.gitignore')) {
      const ignored = (view.read('.gitignore') ?? '').split(/\r?\n/).map((line) => line.trim())
      for (const line of ['node_modules/', 'out/', 'dist/', '*.db', '*.db-wal', '*.db-shm', '.env*', 'settings.local.json', 'scripts/verify/out/']) {
        if (!ignored.includes(line)) report('.gitignore', 1, `no longer ignores ${line}`)
      }
    }
    return files.length
  } },

  C05: { name: 'secrets', diff: true, run(view, report) {
    const files = present(view)
    const key = new RegExp(SECRET_SHAPES.join('|'))
    for (const f of files) {
      // UTF-16 (the PowerShell default) reads as ASCII once the NUL bytes are dropped.
      const body = view.read(f).replaceAll('\0', '')
      lines(body, (line) => key.test(line), report, f, 'secret-shaped string')
      const scoped = /^(src|tests|scripts|resources)\//.test(f) || (ROOT_CONFIG.test(f) && f !== 'package-lock.json')
      if (!scoped) continue
      lines(body, (line) => {
        let rest = line.replace(/https?:\/\/\S+/g, '')
        if (/sha256/i.test(rest)) rest = rest.replace(/(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])/gi, '')
        return /[0-9a-f]{32,}/i.test(rest)
      }, report, f, 'long hex string')
    }
    return files.length
  } },

  // DEC-58: the repository is public, so no personal path and no personal email may be committed.
  C17: { name: 'privacy', diff: true, run(view, report) {
    const personal = /(?:[A-Za-z]:[\\/]+|\/[a-z]\/|\/)Users[\\/]+(?!(?:USER|x|Public|Default)(?![A-Za-z0-9_-]))[^\\/\s'"`<>)]+/
    const files = present(view).filter((f) => !GUARD_OWN(f) && /\.(md|html|ts|tsx|mts|mjs|cjs|js|json|yml|yaml|css|txt)$/.test(f))
    for (const f of files) lines(view.read(f), (line) => personal.test(line), report, f, 'a personal folder path (use USER)')
    if (view.scope !== 'all') {
      const [author = '', committer = ''] = view.scope === 'pre-commit'
        ? ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT'].map((name) => /<([^>]*)>/.exec(git(view.root, ['var', name]))?.[1] ?? '')
        : names(git(view.root, ['log', '-1', '--format=%ae%n%ce', view.sha]))
      const noreply = (email) => /@users\.noreply\.github\.com$/.test(email)
      // A merge made on GitHub names GitHub itself as committer (DEC-69). Only history can hold that: a commit being made now never does.
      const committerOk = noreply(committer) || (view.scope !== 'pre-commit' && committer === 'noreply@github.com')
      // The address is not printed: it is the thing being kept private.
      if (!noreply(author) || !committerOk) report('git identity', 1, 'author or committer email is not a GitHub noreply address')
    }
    return files.length
  } },

  // DEC-60: every phase and feature is built on its own branch in its own worktree; only a merge reaches main.
  C18: { name: 'branch', run(view, report) {
    const branch = git(view.root, ['symbolic-ref', '--short', '-q', 'HEAD'], true)?.trim() ?? ''
    const merging = process.env.WICKWISE_MERGE === '1' || git(view.root, ['rev-parse', '-q', '--verify', 'MERGE_HEAD'], true)?.trim()
    if (/^(main|master)$/.test(branch) && !merging) report('git branch', 1, `build on a phase or feature branch in a worktree, never commit directly on ${branch} (DEC-60)`)
    // DEC-63: <type>/<slug>. An empty name is a detached head (a rebase), which is left alone.
    else if (branch && !/^(main|master)$/.test(branch) && !/^(phase|feat|fix|docs|chore|refactor|test|spike)\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(branch)) {
      report('git branch', 1, `name the branch <type>/<slug> with a type of phase, feat, fix, docs, chore, refactor, test or spike, not ${branch} (DEC-63)`)
    }
    return 1
  } },

  C06: { name: 'leak-sweep', run(view, report) {
    const wanted = [...channels(view), ...contextBuilders(view)]
    const path = 'tests/security/leak-sweep.test.ts'
    const body = view.read(path)
    const swept = body === null ? [] : (objectKeys(parse(path, body), 'cases') ?? [])
    for (const name of wanted) if (!swept.includes(name)) report(path, 1, `no sweep case for ${name}`)
    for (const f of codeUnder(view, 'src/main/coach/').filter((f) => f !== 'src/main/coach/context.ts')) {
      for (const { spec, line } of imports(parse(f, view.read(f)))) {
        if (spec === null) report(f, line, 'computed import in coach code')
        else if (/^src\/main\/data(\/|$)/.test(target(f, spec))) report(f, line, 'coach code reads the data layer outside context.ts')
      }
    }
    return wanted.length
  } },

  C07: { name: 'candles', run(view, report) {
    const files = codeUnder(view, 'src/').filter((f) => !f.startsWith('src/main/data/'))
    for (const f of files) {
      walk(parse(f, view.read(f)), (node) => {
        const part = ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.text : null
        if (part && /\b(from|join|into|update)\s+["'`[]?candles\b/i.test(part)) report(f, lineOf(node), 'reads the candles table')
      })
    }
    return files.length
  } },

  C08: { name: 'imports', run(view, report) {
    const files = [...codeUnder(view, 'src/main/teacher/'), ...codeUnder(view, 'src/main/engine/')]
    for (const f of files) {
      for (const { spec, line } of imports(parse(f, view.read(f)))) {
        if (spec === null) report(f, line, 'computed import')
        else if (/(^|\/)coach(\/|$)/.test(target(f, spec))) report(f, line, 'engine and teacher never import coach code')
      }
    }
    return files.length
  } },

  C09: { name: 'ratchets', diff: true, run(view, report) {
    const path = 'scripts/check/ratchets.json'
    const read = (body) => {
      if (body === null) return null
      try {
        return JSON.parse(body)
      } catch {
        throw new CannotRun(`cannot parse ${path}`)
      }
    }
    const now = read(view.read(path))
    const old = read(view.before(path))
    if (now === null) {
      if (old !== null) report(path, 1, 'ratchet file removed')
      return 0
    }
    if (view.scope !== 'all' && view.message !== null && old !== null) {
      const lowered = Object.keys(old).filter((k) => !(now[k] >= old[k]))
      const allowed = [...view.message.matchAll(/\bDEC-\d+\b/g)].some(([id]) =>
        (view.read('planning/decisions.md') ?? '').split('\n').some((row) => row.startsWith(`| ${id} | Accepted`) && /\bC09\b/.test(row)))
      if (!allowed) for (const k of lowered) report(path, 1, `${k} lowered without an Accepted DEC naming C09`)
    }
    if (view.scope !== 'range') {
      for (const [name, floor] of Object.entries(now)) {
        if (!(name in SUBJECTS)) throw new CannotRun(`unknown ratchet ${name}`)
        // Test counts need the runners, so they are compared over the whole tree at task end.
        if (view.scope === 'pre-commit' && ['tests', 'e2eTests', 'boundaryCases'].includes(name)) continue
        const count = SUBJECTS[name](view)
        if (count < floor) report(path, 1, `${name}: ${count} is below the ratchet ${floor}`)
      }
    }
    return Object.keys(now).length
  } },

  C10: { name: 'self', diff: true, run(view, report) {
    if (view.scope === 'all') return 0
    const own = view.changed.filter(GUARD_OWN)
    const code = view.changed.filter(PROTECTED)
    if (own.length && code.length) report(own[0], 1, `guard and checked code in one commit (${code[0]})`)
    return view.changed.length
  } },

  C11: { name: 'electron', run(view, report) {
    let windows = 0
    let navigation = false
    let openDenied = false
    const inWindowFile = { built: [], preferences: 0, keys: new Set() }
    for (const f of codeUnder(view, 'src/')) {
      const source = parse(f, view.read(f))
      const here_ = (node, message) => report(f, lineOf(node), message)
      for (const node of windowsIn(f, source)) {
        windows += 1
        if (f !== 'src/main/window.ts') here_(node, 'BrowserWindow constructed outside src/main/window.ts')
        else inWindowFile.built.push(node)
      }
      walk(source, (node) => {
        if ((ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node)) && node.name.getText() === 'webPreferences') {
          if (f !== 'src/main/window.ts') here_(node, 'webPreferences outside src/main/window.ts')
          else {
            checkPreferences(node, here_)
            inWindowFile.preferences += 1
          }
        }
        if (ts.isCallExpression(node) && /commandLine\.(appendSwitch|appendArgument)$/.test(node.expression.getText())) here_(node, 'command-line switches are not allowed')
        if (text(node) === 'will-navigate' && source.text.includes('.preventDefault()')) navigation = true
        if (ts.isCallExpression(node) && node.expression.getText().endsWith('.setWindowOpenHandler')) {
          const denies = /^\(\)\s*=>\s*\(\s*\{\s*action:\s*['"]deny['"]\s*\}\s*\)$/.test(node.arguments[0]?.getText() ?? '')
          if (denies) openDenied = true
          else here_(node, "the window-open handler must be () => ({ action: 'deny' })")
        }
      })
    }
    // Each window takes its settings from the one checked object.
    for (const node of inWindowFile.built) {
      const given = node.arguments?.[0]?.getText() ?? ''
      if (!/^windowOptions\(\)$/.test(given) && !given.includes('webPreferences')) report('src/main/window.ts', lineOf(node), 'a window without the checked settings')
    }
    const page = 'src/renderer/index.html'
    for (const f of view.files.filter((f) => (f.startsWith('src/') || ROOT_CONFIG.test(f)) && f !== page && f !== 'electron.vite.config.ts' && f !== 'package-lock.json')) {
      lines(view.read(f), (line) => line.toLowerCase().includes(POLICY.toLowerCase()), report, f, 'security policy outside its one place')
    }
    const html = view.read(page)
    if (html !== null) {
      const policies = [...html.matchAll(new RegExp(`http-equiv="${POLICY}"\\s+content="([^"]*)"`, 'gi'))]
      if (policies.length !== 1) report(page, 1, 'exactly one security policy is required')
      for (const [, value] of policies) {
        const directives = value.split(';').map((d) => d.trim().split(/\s+/)).filter((d) => d[0])
        if (!directives.some((d) => d[0] === 'default-src')) report(page, 1, 'the policy has no default-src')
        // Only these sources are local; anything else, with or without a scheme, is refused.
        // A fixed nonce in a page that never changes protects nothing, so only hashes are allowed.
        const local = /^('none'|'self'|'(sha256|sha384|sha512)-[^']+')$/
        for (const [name, ...sources] of directives) {
          // data: can carry script and style, so it is allowed for pictures and fonts only.
          const dataOk = name === 'img-src' || name === 'font-src'
          if (sources.some((source) => !local.test(source) && !(dataOk && source === 'data:'))) report(page, 1, `remote or unsafe source in ${name}`)
        }
      }
    }
    const config = view.read('electron.vite.config.ts')
    if (config !== null) {
      walk(parse('electron.vite.config.ts', config), (node) => {
        if (!node.name || node.name.getText() !== 'transformIndexHtml' || !ts.isObjectLiteralExpression(node.parent)) return
        const serve = node.parent.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'apply' && text(p.initializer) === 'serve')
        if (!serve) report('electron.vite.config.ts', lineOf(node), "a page transform must have apply: 'serve'")
      })
    }
    if (windows && !(navigation && openDenied)) report('src/main/window.ts', 1, 'navigation or window.open is not denied')
    return windows
  } },

  C12: { name: 'lessons', run(view, report) {
    const lessons = lessonFiles(view)
    if (lessons.length) {
      // One schema, the app's own (DEC-25).
      const { checkLesson } = here('../../src/shared/lessons/schema.ts')
      for (const f of lessons) {
        const reason = checkLesson(view.read(f))
        if (reason) report(f, 1, reason)
      }
    }
    for (const f of view.files.filter((f) => /^(src|resources)\/.*\.md$/.test(f) && !f.startsWith('resources/lessons/'))) {
      const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(view.read(f))?.[1] ?? ''
      if (/^handsOn:/m.test(block)) report(f, 1, 'lesson file outside resources/lessons/')
    }
    return lessons.length
  } },

  C13: { name: 'api-in-tests', diff: true, run(view, report) {
    const files = present(view).filter((f) => f.startsWith('tests/') && isCode(f))
    const hosts = /api\.anthropic\.com|(data-)?(api|stream)\.binance\.(com|vision)/
    for (const f of files) {
      lines(view.read(f), (line) => hosts.test(line), report, f, 'real service host in a test')
      walk(parse(f, view.read(f)), (node) => {
        if (ts.isNewExpression(node) && /(^|\.)Anthropic$/.test(node.expression.getText()) && !/\bbaseURL\b/.test(node.arguments?.[0]?.getText() ?? '')) report(f, lineOf(node), 'API client without a mock baseURL')
      })
    }
    return files.length
  } },

  C14: { name: 'key', run(view, report) {
    const files = codeUnder(view, 'src/')
    for (const f of files) {
      if (f.startsWith('src/main/coach/') || f === 'src/main/ipc/keyHandlers.ts') continue
      for (const { spec, line } of imports(parse(f, view.read(f)))) {
        if (spec !== null && /(^|\/)keyStore$/.test(target(f, spec))) report(f, line, 'keyStore imported outside coach/ and keyHandlers.ts')
        if (spec === null && !f.startsWith('src/main/secrets/')) report(f, line, 'computed import')
      }
    }
    const body = view.read(CONTRACT)
    if (body !== null) {
      const source = parse(CONTRACT, body)
      const declared = new Map()
      walk(source, (node) => {
        if (ts.isVariableDeclaration(node) && node.initializer) declared.set(node.name.getText(), node.initializer)
      })
      const visited = new Set()
      const scan = (schema) => walk(schema, (inner) => {
        if (ts.isPropertyAssignment(inner) && /key|secret|credential/i.test(inner.name.getText()) && !/^z\.boolean\(\)/.test(inner.initializer.getText())) report(CONTRACT, lineOf(inner), 'a response schema carries a key field')
        if (ts.isShorthandPropertyAssignment(inner) && /key|secret|credential/i.test(inner.name.getText())) report(CONTRACT, lineOf(inner), 'a response schema carries a key field')
        if (ts.isIdentifier(inner) && declared.has(inner.text) && !visited.has(inner.text)) {
          visited.add(inner.text)
          scan(declared.get(inner.text))
        }
      })
      walk(source, (node) => {
        if (ts.isPropertyAssignment(node) && node.name.getText() === 'response') scan(node.initializer)
      })
    }
    return files.length
  } },

  C16: { name: 'ipc', run(view, report) {
    const known = new Set(channels(view))
    let used = 0
    const exposures = []
    for (const f of codeUnder(view, 'src/preload/')) {
      const source = parse(f, view.read(f))
      walk(source, (node) => {
        if (ts.isCallExpression(node) && /\.exposeInMainWorld$/.test(node.expression.getText())) exposures.push({ f, node })
      })
      walk(source, (node) => {
        if (!ts.isIdentifier(node) || node.text !== 'ipcRenderer' || ts.isImportSpecifier(node.parent)) return
        const access = node.parent
        const call = access.parent
        const invoke = ts.isPropertyAccessExpression(access) && access.expression === node && ts.isCallExpression(call) && call.expression === access && ['invoke', 'on', 'removeListener'].includes(access.name.text)
        if (!invoke) return report(f, lineOf(node), 'ipcRenderer used as a value or with a forbidden method')
        const channel = call.arguments[0]
        if (text(channel) !== null && known.has(text(channel))) return
        let fromContract = false
        for (let up = call.parent; up && !fromContract; up = up.parent) {
          if (ts.isCallExpression(up) && up.expression.getText() === 'Object.entries(apiMethods).map') {
            const bound = up.arguments[0]?.parameters?.[0]?.name
            fromContract = !!bound && ts.isArrayBindingPattern(bound) && bound.elements[1]?.name?.getText() === channel?.getText()
          }
        }
        if (!fromContract) report(f, lineOf(node), 'channel does not come from the contract')
      })
    }
    // The page gets one object, built from the contract; a second global would be a second door.
    if (codeUnder(view, 'src/preload/').length && exposures.length !== 1) report('src/preload/', 1, `the preload must expose exactly once (found ${exposures.length})`)
    for (const { f, node } of exposures) {
      if (text(node.arguments[0]) !== 'wickwise' || node.arguments[1]?.getText() !== 'api') report(f, lineOf(node), "expose only the generated api, as 'wickwise'")
    }
    for (const f of codeUnder(view, 'src/main/')) {
      const source = parse(f, view.read(f))
      const aliases = new Set(['ipcMain'])
      walk(source, (node) => {
        if (ts.isImportSpecifier(node) && (node.propertyName ?? node.name).text === 'ipcMain') aliases.add(node.name.text)
      })
      const isBus = (expression) => aliases.has(expression.getText()) || /\.(ipc|ipcMain)$/.test(expression.getText())
      walk(source, (node) => {
        if (ts.isIdentifier(node) && aliases.has(node.text) && !ts.isImportSpecifier(node.parent) &&
          !(ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node) &&
          !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node)) report(f, lineOf(node), 'ipcMain passed around as a value')
        if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression) || !isBus(node.expression.expression)) return
        if (!/^(handle|handleOnce|on|once|addListener)$/.test(node.expression.name.text)) return
        used += 1
        const [channel, handler] = node.arguments
        const name = text(channel)
        const wrapped = handler && ts.isCallExpression(handler) && handler.expression.getText() === 'createHandler' && text(handler.arguments[0]) === name
        if (node.expression.getText() !== 'ipcMain.handle' || name === null || !known.has(name) || !wrapped) report(f, lineOf(node), 'handler does not validate with the contract')
      })
    }
    return used
  } }
}

// ---------- command line ----------

function main(argv) {
  let root = resolve(import.meta.dirname, '../..')
  let messageFile
  const rest = []
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root') root = resolve(argv[++i])
    else if (argv[i] === '--message') messageFile = resolve(argv[++i])
    else rest.push(argv[i])
  }
  const scope = rest.shift()
  if (!['pre-commit', 'all', 'range'].includes(scope)) throw new CannotRun('scope must be pre-commit, all or range')
  const range = scope === 'range' ? rest.shift() : null
  if (scope === 'range' && !/^[^.]+.*\.\..+$/.test(range ?? '')) throw new CannotRun('range needs <base>..HEAD')
  // Rules that need something a scope does not have are never reported as clean there.
  const unable = { all: ['C03', 'C10', 'C18'], range: ['C02', 'C18'], 'pre-commit': [] }[scope]
  const ids = rest.length
    ? rest.map((wanted) => {
        const id = Object.keys(RULES).find((k) => k === wanted || RULES[k].name === wanted)
        if (!id) throw new CannotRun(`unknown rule ${wanted}`)
        if (unable.includes(id)) throw new CannotRun(`${id} cannot run in ${scope}`)
        return id
      })
    : Object.keys(RULES).filter((id) => !unable.includes(id) && (scope !== 'range' || RULES[id].diff))
  if (!existsSync(root)) throw new CannotRun(`no folder ${root}`)

  const views = scope === 'range'
    ? names(git(root, ['rev-list', '--reverse', range])).map((sha) => snapshot(root, scope, { sha }))
    : [snapshot(root, scope, { messageFile })]

  if (!views.length) throw new CannotRun('no commits in range')

  const violations = []
  const newest = views.at(-1)
  const table = (newest.read('CONSTRAINTS.md') ?? '').split(/^## Exceptions/m)[1] ?? ''
  for (const row of table.split('\n').filter((line) => line.startsWith('|'))) {
    const expires = /(\d{4}-\d{2}-\d{2})\s*\|\s*$/.exec(row)?.[1]
    if (expires && expires < new Date().toISOString().slice(0, 10)) violations.push(`exception CONSTRAINTS.md expired on ${expires}`)
  }
  const counts = Object.fromEntries(ids.map((id) => [id, 0]))
  for (const view of views) {
    for (const id of ids) {
      const report = (file, line, message) =>
        violations.push(`${id} ${view.sha ? `${view.sha.slice(0, 7)} ` : ''}${file}:${line} ${message}`)
      counts[id] += RULES[id].run(view, report)
    }
  }
  console.log(`floor-guard ${scope}: ${ids.map((id) => `${id}=${counts[id]}`).join(' ')}`)
  if (!ids.includes('C15')) console.log('C15 is off until P0b (DEC-40)')
  for (const violation of violations) console.error(violation)
  return violations.length ? 1 : 0
}

try {
  process.exitCode = main(process.argv.slice(2))
} catch (error) {
  console.error(`floor-guard could not run: ${error instanceof CannotRun ? error.message : error.stack}`)
  process.exitCode = 2
}
