// The installed program is checked against the list in electron-builder.yml, not against a second list.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { expectedFuses } from '../../scripts/verify/fuse-list.mts'

const yml = readFileSync(resolve(__dirname, '../../electron-builder.yml'), 'utf8').replaceAll('\r\n', '\n')

describe('expected fuses', () => {
  it('reads every switch of electron-builder.yml as the name Electron uses and a 0 or 1', () => {
    expect(expectedFuses(yml)).toEqual({
      RunAsNode: '0',
      EnableNodeOptionsEnvironmentVariable: '0',
      EnableNodeCliInspectArguments: '0',
      EnableEmbeddedAsarIntegrityValidation: '1',
      OnlyLoadAppFromAsar: '1',
      GrantFileProtocolExtraPrivileges: '0'
    })
  })

  it('refuses a file without a switch list or with a value it does not understand', () => {
    expect(() => expectedFuses('appId: x\n')).toThrow()
    expect(() => expectedFuses('electronFuses:\n  runAsNode: maybe\n')).toThrow()
  })
})
