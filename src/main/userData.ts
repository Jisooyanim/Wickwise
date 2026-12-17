import { join, resolve, sep } from 'node:path'

interface UserDataInput {
  isPackaged: boolean
  appData: string
  override: string | undefined
}

/**
 * The user-data folder to switch to, or null to keep the default (DEC-50).
 * Test and development runs never touch the installed app's folder.
 */
export function resolveUserData({ isPackaged, appData, override }: UserDataInput): string | null {
  if (isPackaged) return null
  const dev = join(appData, 'Wickwise-dev')
  if (!override) return dev
  const installed = resolve(appData, 'Wickwise').toLowerCase()
  const wanted = resolve(override).toLowerCase()
  if (wanted === installed || wanted.startsWith(installed + sep)) return dev
  return override
}
