import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { protocol } from 'electron'

// The page has its own address, so the policy's 'self' means the app's files only (DEC-52).
const SCHEME = 'app'
const HOST = 'wickwise'
export const APP_URL = `${SCHEME}://${HOST}/index.html`

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
}

export function contentType(file: string): string {
  return TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'
}

// Windows opens these as devices, and silently drops a trailing dot or space.
const UNSAFE_NAME = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)|[. ]$/i

/** True when `file` is below `folder`. A sibling whose name starts the same (out/renderer-x) is not. */
export function isInside(folder: string, file: string): boolean {
  return resolve(file).startsWith(resolve(folder) + sep)
}

/** The file an app:// address names inside `root`, or null when it may not be served. */
export function resolveAppFile(url: string, root: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== `${SCHEME}:` || parsed.host !== HOST) return null
    const path = decodeURIComponent(parsed.pathname).slice(1)
    if (!path || /[\\:\0]/.test(path)) return null
    if (path.split('/').some((part) => UNSAFE_NAME.test(part))) return null
    const file = resolve(root, path)
    return isInside(root, file) ? file : null
  } catch {
    return null
  }
}

/** Must run before `ready`. */
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true } }])
}

/** Must run after `ready`. Anything that cannot be served is a 404. */
export function serveAppFiles(root: string): void {
  protocol.handle(SCHEME, async (request) => {
    const file = resolveAppFile(request.url, root)
    if (!file) return new Response(null, { status: 404 })
    try {
      return new Response(new Uint8Array(await readFile(file)), { headers: { 'content-type': contentType(file) } })
    } catch {
      return new Response(null, { status: 404 })
    }
  })
}
