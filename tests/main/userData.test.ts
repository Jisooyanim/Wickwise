import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { resolveUserData } from '../../src/main/userData'

const appData = mkdtempSync(join(tmpdir(), 'ww-appdata-'))
const installed = join(appData, 'Wickwise')
const dev = join(appData, 'Wickwise-dev')
mkdirSync(installed)
symlinkSync(installed, join(appData, 'link'), 'junction')

afterAll(() => rmSync(appData, { recursive: true, force: true }))

describe('user-data folder (DEC-50)', () => {
  it('leaves a packaged build on its default folder, whatever the variable says', () => {
    expect(resolveUserData({ isPackaged: true, appData, override: join(appData, 'other') })).toBeNull()
  })

  it('sends an unpackaged run to Wickwise-dev', () => {
    expect(resolveUserData({ isPackaged: false, appData, override: undefined })).toBe(dev)
    expect(resolveUserData({ isPackaged: false, appData, override: '' })).toBe(dev)
  })

  it('honours a test folder', () => {
    const temp = join(appData, 'ww-test')
    expect(resolveUserData({ isPackaged: false, appData, override: temp })).toBe(temp)
  })

  it('never lets an unpackaged run reach the installed data, in any spelling', () => {
    for (const override of [
      installed,
      installed.toUpperCase(),
      join(installed, 'sub'),
      `${installed}.`,
      `${installed} `,
      `${installed}. \\sub`,
      `\\\\?\\${installed}`,
      `\\\\localhost\\c$\\Wickwise`,
      join(appData, 'link'),
      join(appData, 'link', 'sub'),
      'Wickwise',
      'C:Wickwise'
    ]) {
      expect(resolveUserData({ isPackaged: false, appData, override }), override).toBe(dev)
    }
  })
})
