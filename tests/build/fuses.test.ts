// The switches baked into the built program (DEC-35). One list, shared with the spike harness.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8').replaceAll('\r\n', '\n')

/** The indented `key: value` lines under a top-level key of a YAML file. */
function block(yaml: string, key: string): Record<string, string> {
  const body = new RegExp(`^${key}:\\n((?:[ ]+.*\\n?)*)`, 'm').exec(yaml)?.[1] ?? ''
  return Object.fromEntries(
    body
      .split('\n')
      .map((line) => /^ {2}(\w+):\s*(\S+)$/.exec(line))
      .filter((match) => match !== null)
      .map((match) => [match[1] as string, match[2] as string])
  )
}

describe('packaging', () => {
  const app = read('electron-builder.yml')
  const harness = read('scripts/verify/harness/electron-builder.yml')

  it('turns off Node mode, NODE_OPTIONS, inspect and file privileges, and loads only the sealed archive', () => {
    expect(block(app, 'electronFuses')).toEqual({
      runAsNode: 'false',
      enableNodeOptionsEnvironmentVariable: 'false',
      enableNodeCliInspectArguments: 'false',
      enableEmbeddedAsarIntegrityValidation: 'true',
      onlyLoadAppFromAsar: 'true',
      grantFileProtocolExtraPrivileges: 'false'
    })
  })

  it('gives the harness the same fuses by extending the app file', () => {
    expect(harness).toMatch(/^extends: \.\/electron-builder\.yml$/m)
    expect(harness).not.toMatch(/electronFuses/)
    expect(harness).toMatch(/^productName: Wickwise Spike$/m)
  })

  it('keeps the user data on uninstall', () => {
    expect(block(app, 'nsis')['deleteAppDataOnUninstall']).toBe('false')
    expect(block(app, 'nsis')['perMachine']).toBe('false')
  })
})
