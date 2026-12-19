// Opens the pull request for the current branch (DEC-64). It never merges.
// Run: npm run pr -- "<title>" <body-file>
// Exit 0 opened (or already open), 1 refused, 2 could not run.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { checkPrText, checkPrTitle, reviewerFor } from './pr-check.mts'

const root = resolve(import.meta.dirname, '../..')

function run(command: string, args: string[], show = false) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', stdio: show ? 'inherit' : 'pipe' })
  return { status: result.status ?? 2, out: (result.stdout ?? '').trim() }
}

function stop(message: string, code = 1): never {
  console.error(`open-pr: ${message}`)
  process.exit(code)
}

const [title, bodyFile] = process.argv.slice(2)
if (!title || !bodyFile) stop('usage: npm run pr -- "<title>" <body-file>', 2)

let body: string
try {
  body = readFileSync(resolve(bodyFile), 'utf8')
} catch {
  stop(`cannot read the body file ${bodyFile}`, 2)
}

const problems = [...checkPrTitle(title), ...checkPrText(`${title}\n${body}`)]
if (problems.length) stop(`the pull request text contains ${problems.join('; ')}`)

const branch = run('git', ['branch', '--show-current']).out
if (!branch || /^(main|master)$/.test(branch)) stop('open a pull request from a branch, never from main (DEC-60)')
if (run('git', ['status', '--porcelain']).out) stop('the working tree has uncommitted changes')

const base = run('git', ['merge-base', 'origin/main', 'HEAD'])
if (base.status !== 0) stop('this branch shares no history with origin/main: the owner has to push main first', 2)

// Every commit already passed lint and the tests in the hooks; these two are the whole-branch checks (DEC-62).
for (const args of [['all'], ['range', `${base.out}..HEAD`]]) {
  if (run('node', ['scripts/check/floor-guard.mjs', ...args], true).status !== 0) stop(`floor-guard ${args[0]} is not clean`)
}

if (run('git', ['push', '-u', 'origin', branch], true).status !== 0) stop('the push failed', 2)

// The assignee is whoever opens it; the reviewer is the repository owner when that is somebody else (DEC-65).
const reviewer = reviewerFor(run('gh', ['api', 'user', '--jq', '.login']).out, run('gh', ['repo', 'view', '--json', 'owner', '--jq', '.owner.login']).out)
if (!reviewer) console.log('open-pr: no reviewer requested, because GitHub does not allow the author to review their own pull request')

const open = run('gh', ['pr', 'view', branch, '--json', 'url', '--jq', '.url'])
if (open.status === 0 && open.out) {
  run('gh', ['pr', 'edit', branch, '--add-assignee', '@me', ...(reviewer ? ['--add-reviewer', reviewer] : [])])
  console.log(`already open: ${open.out}`)
} else {
  const people = ['--assignee', '@me', ...(reviewer ? ['--reviewer', reviewer] : [])]
  const made = run('gh', ['pr', 'create', '--base', 'main', '--head', branch, '--title', title, '--body-file', resolve(bodyFile), ...people])
  if (made.status !== 0) stop('gh could not create the pull request', 2)
  console.log(made.out)
}
