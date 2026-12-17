import { beforeEach, describe, expect, it, vi } from 'vitest'

const electron = vi.hoisted(() => ({ app: { isPackaged: false }, BrowserWindow: class {} }))
vi.mock('electron', () => electron)

import { windowOptions } from '../../src/main/window'

describe('window settings (DEC-35, DEC-47)', () => {
  beforeEach(() => {
    electron.app.isPackaged = false
  })

  it('isolates and sandboxes the renderer', () => {
    expect(windowOptions().webPreferences).toMatchObject({
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    })
  })

  it('turns DevTools off when packaged', () => {
    expect(windowOptions().webPreferences?.devTools).toBe(true)
    electron.app.isPackaged = true
    expect(windowOptions().webPreferences?.devTools).toBe(false)
  })
})
