// C13: no test may inherit a real API key. tests/setup.ts removes them before any test runs.
import { describe, expect, it } from 'vitest'

describe('test environment', () => {
  it('has no Anthropic credential or address variable', () => {
    expect(Object.keys(process.env).filter((name) => /^ANTHROPIC_/i.test(name))).toEqual([])
  })
})
