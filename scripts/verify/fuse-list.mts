// The switches electron-builder.yml sets, in the names Electron's fuse list uses. One list: the installer
// check reads it from there instead of keeping a copy.
export function expectedFuses(yaml: string): Record<string, '0' | '1'> {
  const block = /^electronFuses:\n((?: {2}.*\n?)*)/m.exec(yaml.replaceAll('\r\n', '\n'))?.[1]
  if (!block) throw new Error('electron-builder.yml has no electronFuses list')
  const found: Record<string, '0' | '1'> = {}
  for (const line of block.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'))) {
    const match = /^ {2}(\w+):\s*(true|false)\s*$/.exec(line)
    if (!match?.[1]) throw new Error(`cannot read the fuse line: ${line.trim()}`)
    found[match[1][0]!.toUpperCase() + match[1].slice(1)] = match[2] === 'true' ? '1' : '0'
  }
  if (!Object.keys(found).length) throw new Error('electron-builder.yml has an empty electronFuses list')
  return found
}
