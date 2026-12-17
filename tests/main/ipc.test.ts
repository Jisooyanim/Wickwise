import { describe, expect, it, vi } from 'vitest'
import { createHandler, isTrustedUrl, rendererTarget } from '../../src/main/ipc/register'

const file = 'file:///C:/app/out/renderer/index.html'
const trusted = (url: string) => url === file
const from = (url: string | null) => ({ senderFrame: url === null ? null : { url } })

describe('IPC handler wrapper', () => {
  const impl = vi.fn(() => ({ version: '0.0.1' }))
  const handler = createHandler('app:getVersion', impl, trusted)

  it('answers the app page', () => {
    expect(handler(from(file), {})).toEqual({ version: '0.0.1' })
  })

  it('refuses a foreign or missing sender frame without running', () => {
    impl.mockClear()
    expect(() => handler(from('https://example.com/'), {})).toThrow()
    expect(() => handler(from(null), {})).toThrow()
    expect(impl).not.toHaveBeenCalled()
  })

  it('refuses a bad request without running', () => {
    impl.mockClear()
    expect(() => handler(from(file), { extra: 1 })).toThrow()
    expect(impl).not.toHaveBeenCalled()
  })

  it('refuses a bad response', () => {
    const bad = createHandler('app:getVersion', () => ({ version: '', key: 'k' }), trusted)
    expect(() => bad(from(file), {})).toThrow()
  })
})

describe('trusted page', () => {
  it('matches only the packaged file or the dev server', () => {
    expect(isTrustedUrl(file, { fileUrl: file })).toBe(true)
    expect(isTrustedUrl('file:///C:/other.html', { fileUrl: file })).toBe(false)
    expect(isTrustedUrl('http://localhost:5173/', { devUrl: 'http://localhost:5173' })).toBe(true)
    expect(isTrustedUrl('http://localhost:9999/', { devUrl: 'http://localhost:5173' })).toBe(false)
    expect(isTrustedUrl('not a url', { devUrl: 'http://localhost:5173' })).toBe(false)
  })

  it('ignores a dev-server variable in a packaged build', () => {
    const env = 'http://evil.example'
    expect(rendererTarget({ isPackaged: true, devUrl: env, fileUrl: file })).toEqual({ fileUrl: file })
    expect(rendererTarget({ isPackaged: false, devUrl: 'http://localhost:5173', fileUrl: file })).toEqual({
      devUrl: 'http://localhost:5173'
    })
    expect(rendererTarget({ isPackaged: false, devUrl: env, fileUrl: file })).toEqual({ fileUrl: file })
  })
})
