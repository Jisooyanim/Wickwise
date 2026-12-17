// One request per IPC channel and coach-context builder, keyed by name (C06, DEC-47).
// When market data exists, the driver also asserts that nothing is newer than the replay cursor.
import { describe, expect, it } from 'vitest'
import { handlerImpls } from '../../src/main/ipc/handlers'
import { createHandler } from '../../src/main/ipc/register'
import { ipcContract, type Channel } from '../../src/shared/ipc/contract'

const cases = {
  'app:getVersion': { request: {} }
} satisfies Record<Channel, { request: unknown }>

describe('leak sweep', () => {
  const impls = handlerImpls({ version: () => '9.9.9' })
  const sender = { senderFrame: { url: 'app://wickwise/index.html' } }

  it('has a case for every channel', () => {
    expect(Object.keys(cases).sort()).toEqual(Object.keys(ipcContract).sort())
  })

  it('returns only what each response schema allows', () => {
    for (const [channel, { request }] of Object.entries(cases)) {
      const name = channel as Channel
      const reply = createHandler(name, impls[name], () => true)(sender, request)
      // strict schemas: an extra field would have been refused, not passed through
      expect(ipcContract[name].response.parse(reply)).toEqual(reply)
    }
  })
})
