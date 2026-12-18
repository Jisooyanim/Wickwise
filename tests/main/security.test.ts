import { describe, expect, it, vi } from 'vitest'
import { denyDownloads, denyPermissions, focusExisting, lockNavigation } from '../../src/main/security'

describe('permissions', () => {
  it('denies every request, check and device', () => {
    let request: ((wc: unknown, name: string, done: (ok: boolean) => void) => void) | undefined
    let check: (() => boolean) | undefined
    let device: (() => boolean) | undefined
    denyPermissions(
      {
        setPermissionRequestHandler: (h) => (request = h),
        setPermissionCheckHandler: (h) => (check = h),
        setDevicePermissionHandler: (h) => (device = h)
      },
      () => {}
    )
    const done = vi.fn()
    request?.(null, 'notifications', done)
    expect(done).toHaveBeenCalledWith(false)
    expect(check?.()).toBe(false)
    expect(device?.()).toBe(false)
  })
})

describe('downloads', () => {
  it('cancels every download the page starts and says so', () => {
    let listener: ((event: { preventDefault: () => void }) => void) | undefined
    const log = vi.fn()
    denyDownloads({ on: (_name, handler) => (listener = handler) }, log)
    const preventDefault = vi.fn()
    listener?.({ preventDefault })
    expect(preventDefault).toHaveBeenCalled()
    expect(log).toHaveBeenCalledWith('download denied')
  })
})

describe('navigation', () => {
  it('blocks navigation, redirects, webviews and new windows', () => {
    const listeners = new Map<string, (event: { preventDefault: () => void }) => void>()
    let openHandler: (() => { action: string }) | undefined
    lockNavigation({
      on: (name, listener) => listeners.set(name, listener),
      setWindowOpenHandler: (h) => (openHandler = h)
    })
    for (const name of ['will-navigate', 'will-redirect', 'will-attach-webview']) {
      const preventDefault = vi.fn()
      listeners.get(name)?.({ preventDefault })
      expect(preventDefault, name).toHaveBeenCalled()
    }
    expect(openHandler?.()).toEqual({ action: 'deny' })
  })
})

describe('second launch', () => {
  it('restores a minimised window and focuses it', () => {
    const window = { isMinimized: () => true, restore: vi.fn(), focus: vi.fn() }
    focusExisting(window)
    expect(window.restore).toHaveBeenCalled()
    expect(window.focus).toHaveBeenCalled()
  })

  it('focuses without restoring a window that is not minimised', () => {
    const window = { isMinimized: () => false, restore: vi.fn(), focus: vi.fn() }
    focusExisting(window)
    expect(window.restore).not.toHaveBeenCalled()
    expect(window.focus).toHaveBeenCalled()
  })

  it('does nothing without a window', () => {
    expect(() => focusExisting(undefined)).not.toThrow()
  })
})
