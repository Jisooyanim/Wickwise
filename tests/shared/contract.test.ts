import { describe, expect, it } from 'vitest'
import { apiMethods, ipcContract } from '../../src/shared/ipc/contract'

describe('app:getVersion contract', () => {
  const { request, response } = ipcContract['app:getVersion']

  it('accepts an empty request and a version string', () => {
    expect(request.safeParse({}).success).toBe(true)
    expect(response.safeParse({ version: '0.0.1' }).success).toBe(true)
  })

  it('rejects anything else', () => {
    for (const bad of [undefined, null, 'x', { extra: 1 }]) expect(request.safeParse(bad).success).toBe(false)
    for (const bad of [{}, { version: '' }, { version: 1 }, { version: '1', key: 'k' }]) {
      expect(response.safeParse(bad).success).toBe(false)
    }
  })

  it('names every channel behind exactly one preload method', () => {
    expect(Object.values(apiMethods).sort()).toEqual(Object.keys(ipcContract).sort())
  })
})
