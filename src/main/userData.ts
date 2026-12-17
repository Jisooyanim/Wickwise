import { realpathSync } from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'

interface UserDataInput {
  isPackaged: boolean
  appData: string
  override: string | undefined
}

/** The path with links and short names resolved, as far as it exists. */
function real(path: string): string {
  let head = resolve(path)
  const tail: string[] = []
  for (;;) {
    try {
      return join(realpathSync.native(head), ...tail)
    } catch {
      if (dirname(head) === head) return join(head, ...tail)
      tail.unshift(basename(head))
      head = dirname(head)
    }
  }
}

// Only a plain `C:\...` path is trusted: network and `\\?\` paths, relative paths and names
// that Windows rewrites (a trailing dot or space) could reach the installed folder unnoticed.
function isPlain(path: string): boolean {
  return /^[a-z]:[\\/]/i.test(path) && !path.split(/[\\/]/).some((part) => /[. ]$/.test(part))
}

/**
 * The user-data folder to switch to, or null to keep the default (DEC-50).
 * Test and development runs never touch the installed app's folder.
 */
export function resolveUserData({ isPackaged, appData, override }: UserDataInput): string | null {
  if (isPackaged) return null
  const dev = join(appData, 'Wickwise-dev')
  if (!override || !isPlain(override)) return dev
  const installed = real(join(appData, 'Wickwise')).toLowerCase()
  const wanted = real(override).toLowerCase()
  if (wanted === installed || wanted.startsWith(installed + sep)) return dev
  return override
}
