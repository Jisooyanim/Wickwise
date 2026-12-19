// A temporary copy of exactly what is staged, so checks judge the commit and not the working tree.
// As a command: node scripts/check/staged.mjs "<shell command>"
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdtempSync, rmdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

export function withStagedCopy(root, run) {
  const dir = mkdtempSync(join(tmpdir(), 'ww-staged-'))
  const link = join(dir, 'node_modules')
  try {
    const out = spawnSync('git', ['checkout-index', '--all', `--prefix=${dir}${sep}`], { cwd: root, encoding: 'utf8' })
    if (out.status !== 0) throw new Error(`could not copy the staged files: ${out.stderr}`)
    const modules = join(root, 'node_modules')
    if (existsSync(modules)) symlinkSync(modules, link, 'junction')
    return run(dir)
  } finally {
    // Remove the link itself first. Never delete recursively while it still points at node_modules.
    if (existsSync(link) && lstatSync(link).isSymbolicLink()) rmdirSync(link)
    if (!existsSync(link)) rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  const root = resolve(import.meta.dirname, '../..')
  try {
    process.exitCode = withStagedCopy(root, (dir) => {
      const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_|^ANTHROPIC_|^WICKWISE_MERGE$/i.test(name)))
      return spawnSync(process.argv[2], { cwd: dir, shell: true, stdio: 'inherit', env }).status ?? 2
    })
  } catch (error) {
    console.error(`staged check could not run: ${error.message}`)
    process.exitCode = 2
  }
}
