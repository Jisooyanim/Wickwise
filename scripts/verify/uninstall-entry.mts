// Reads Wickwise's uninstall entry out of `reg query <Uninstall key> /s`.
export interface UninstallEntry {
  uninstaller: string
  args: string[]
  installDir: string
}

export function findUninstallEntry(registry: string): UninstallEntry | null {
  const matches = registry
    .split(/\r?\n(?=HKEY_)/)
    .filter((block) => /^\s+DisplayName\s+REG_SZ\s+Wickwise( \d+\.\d+\.\d+)?\s*$/m.test(block))
  if (matches.length > 1) throw new Error('more than one Wickwise install is registered')
  const command = /^\s+UninstallString\s+REG_SZ\s+(.+?)\s*$/m.exec(matches[0] ?? '')?.[1]
  // Exactly: a quoted full path to the uninstaller, then plain /switches.
  const parts = /^"([a-z]:\\[^"]*\\Uninstall Wickwise\.exe)"((?: \/[a-z]+)*)$/i.exec(command ?? '')
  if (!parts?.[1]) return null
  return {
    uninstaller: parts[1],
    args: (parts[2] ?? '').trim().split(' ').filter(Boolean),
    installDir: parts[1].slice(0, parts[1].lastIndexOf('\\'))
  }
}
