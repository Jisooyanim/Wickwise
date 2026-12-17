// Exit 0 all lessons pass, 1 a lesson is refused, 2 could not run.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

try {
  const { checkLesson } = await import('../../src/shared/lessons/schema.ts')
  const dir = resolve(import.meta.dirname, '../../resources/lessons')
  const files = existsSync(dir)
    ? readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('.md'))
    : []
  let refused = 0
  for (const name of files) {
    const reason = checkLesson(readFileSync(join(dir, name), 'utf8'))
    if (reason) {
      refused += 1
      console.error(`resources/lessons/${name}: ${reason}`)
    }
  }
  console.log(`${files.length} lessons, ${refused} refused`)
  process.exitCode = refused ? 1 : 0
} catch (error) {
  console.error(`could not run: ${error.message}`)
  process.exitCode = 2
}
