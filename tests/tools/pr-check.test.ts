// The pull request text is judged before it is sent to a public repository (DEC-64). Bad inputs are built from
// parts so this file does not trip the guard's own secret and path rules.
import { describe, expect, it } from 'vitest'
import { checkPrText, reviewerFor } from '../../scripts/tools/pr-check.mts'

const winPath = ['C:', 'Users', 'jane', 'Desktop'].join('\\')
const macPath = `see /${['Users', 'jane'].join('/')}/work`
const email = ['jane', 'example.com'].join('@')
const key = ['sk', 'ant', 'api03', 'abcdefgh12345678'].join('-')

describe('checkPrText', () => {
  it('lets a plain description through, including the USER path and a noreply email', () => {
    const text = `Adds the branch rule.\n\nFolder ${['C:', 'Users', 'USER', 'x'].join('\\')}, by 1+name@users.noreply.github.com.`
    expect(checkPrText(text)).toEqual([])
  })

  it('refuses attribution lines', () => {
    expect(checkPrText(`${['Co-Authored-', 'By'].join('')}: someone`)).toHaveLength(1)
    expect(checkPrText(`${['Generated', 'with'].join(' ')} a tool`)).toHaveLength(1)
    expect(checkPrText('made by \u{1F916}')).toHaveLength(1)
  })

  it('refuses a personal folder path on Windows and on macOS', () => {
    expect(checkPrText(`in ${winPath}`)).toHaveLength(1)
    expect(checkPrText(macPath)).toHaveLength(1)
  })

  it('refuses an email that is not a noreply address', () => {
    expect(checkPrText(`ask ${email}`)).toHaveLength(1)
  })

  it('refuses a private claude.ai link', () => {
    expect(checkPrText(`see https://claude.ai/${'artifact'}/abc`)).toHaveLength(1)
  })

  it('asks the repository owner to review, but never the author, whom GitHub would silently skip (DEC-65)', () => {
    expect(reviewerFor('a-bot', 'the-owner')).toBe('the-owner')
    expect(reviewerFor('the-owner', 'the-owner')).toBeNull()
    expect(reviewerFor('THE-OWNER', 'the-owner')).toBeNull()
    expect(reviewerFor('', 'the-owner')).toBeNull()
    expect(reviewerFor('a-bot', '')).toBeNull()
  })

  it('refuses a key-shaped string and reports each problem once', () => {
    expect(checkPrText(`token ${key}`)).toHaveLength(1)
    expect(checkPrText(`${key} ${winPath} ${email}`)).toHaveLength(3)
  })
})
