import { z } from 'zod'

// The P0a minimum: every lesson cites its source (DEC-25). Phase 4 extends this schema.
export const lessonFrontmatter = z.object({ source: z.string().min(1) })

/** Returns why the lesson file is refused, or null when it passes. */
export function checkLesson(text: string): string | null {
  const block = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text)?.[1]
  if (block === undefined) return 'no frontmatter'
  const fields: Record<string, string> = {}
  for (const line of block.split(/\r?\n/)) {
    const match = /^(\w+):\s*(.*)$/.exec(line)
    if (match?.[1]) fields[match[1]] = (match[2] ?? '').trim().replace(/^(["'])(.*)\1$/, '$2').trim()
  }
  const result = lessonFrontmatter.safeParse(fields)
  return result.success ? null : 'source is missing or empty'
}
