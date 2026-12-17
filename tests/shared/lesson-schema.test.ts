import { describe, expect, it } from 'vitest'
import { checkLesson } from '../../src/shared/lessons/schema.ts'

const lesson = (frontmatter: string) => `---\n${frontmatter}\n---\n\nBody.\n`

describe('lesson frontmatter (C12)', () => {
  it('accepts a cited source', () => {
    expect(checkLesson(lesson('id: a\nsource: CMT Level I, chapter 1'))).toBeNull()
    expect(checkLesson(lesson('source: CMT').replaceAll('\n', '\r\n'))).toBeNull()
  })

  it('refuses a missing or empty source, or no frontmatter', () => {
    for (const bad of [lesson('id: a'), lesson('source:'), lesson('source: ""'), lesson('source: "   "'), 'source: x\n', '---\nsource: x\n']) {
      expect(checkLesson(bad), JSON.stringify(bad)).not.toBeNull()
    }
  })
})
