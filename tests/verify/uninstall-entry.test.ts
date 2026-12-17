// The installer check runs whatever this returns, so anything unexpected gives null or throws.
import { describe, expect, it } from 'vitest'
import { findUninstallEntry } from '../../scripts/verify/uninstall-entry.mts'

const dir = 'C:\\Users\\x\\AppData\\Local\\Programs\\wickwise'
const entry = (name: string, command = `"${dir}\\Uninstall Wickwise.exe" /currentuser`, key = 'a') =>
  [
    `HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${key}`,
    `    DisplayName    REG_SZ    ${name}`,
    `    UninstallString    REG_SZ    ${command}`,
    ''
  ].join('\r\n')

describe('uninstall entry', () => {
  it('reads the uninstaller, its arguments and the install folder', () => {
    expect(findUninstallEntry(entry('Wickwise 0.0.1'))).toEqual({
      uninstaller: `${dir}\\Uninstall Wickwise.exe`,
      args: ['/currentuser'],
      installDir: dir
    })
  })

  it('ignores other programs, the spike harness included', () => {
    for (const name of ['Wickwise Spike 0.0.1', 'Wickwiser', 'OtherApp 1.0.0']) {
      expect(findUninstallEntry(entry(name)), name).toBeNull()
    }
    expect(findUninstallEntry('')).toBeNull()
  })

  it('gives nothing for a command it does not fully understand', () => {
    for (const command of [
      `${dir}\\Uninstall Wickwise.exe`,
      '"cmd.exe" /c del',
      `"${dir}\\Uninstall Wickwise.exe" /currentuser & del x`,
      `"Uninstall Wickwise.exe" /currentuser`
    ]) {
      expect(findUninstallEntry(entry('Wickwise 0.0.1', command)), command).toBeNull()
    }
  })

  it('refuses to choose between two installs', () => {
    const two = entry('Wickwise 0.0.1') + '\r\n' + entry('Wickwise 0.0.2', undefined, 'b')
    expect(() => findUninstallEntry(two)).toThrow()
  })
})
