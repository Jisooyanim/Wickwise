import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolveUserData } from '../../src/main/userData'

const appData = join('C:', 'Users', 'x', 'AppData', 'Roaming')
const installed = join(appData, 'Wickwise')
const dev = join(appData, 'Wickwise-dev')

describe('user-data folder (DEC-50)', () => {
  it('leaves a packaged build on its default folder, whatever the variable says', () => {
    expect(resolveUserData({ isPackaged: true, appData, override: join('D:', 'other') })).toBeNull()
  })

  it('sends an unpackaged run to Wickwise-dev', () => {
    expect(resolveUserData({ isPackaged: false, appData, override: undefined })).toBe(dev)
    expect(resolveUserData({ isPackaged: false, appData, override: '' })).toBe(dev)
  })

  it('honours a test folder', () => {
    const temp = join('C:', 'Temp', 'ww-test')
    expect(resolveUserData({ isPackaged: false, appData, override: temp })).toBe(temp)
  })

  it('never lets an unpackaged run reach the installed data, in any spelling', () => {
    for (const override of [installed, installed.toUpperCase(), join(installed, 'sub'), join(installed, '.')]) {
      expect(resolveUserData({ isPackaged: false, appData, override })).toBe(dev)
    }
  })
})
