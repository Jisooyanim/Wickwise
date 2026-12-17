interface PermissionSession {
  setPermissionRequestHandler(
    handler: (contents: unknown, permission: string, callback: (granted: boolean) => void) => void
  ): void
  setPermissionCheckHandler(handler: () => boolean): void
  setDevicePermissionHandler(handler: () => boolean): void
}

export function denyPermissions(session: PermissionSession, log: (message: string) => void): void {
  session.setPermissionRequestHandler((_contents, permission, callback) => {
    log(`permission denied: ${permission}`)
    callback(false)
  })
  session.setPermissionCheckHandler(() => false)
  session.setDevicePermissionHandler(() => false)
}

interface GuardedContents {
  on(event: string, listener: (event: { preventDefault: () => void }) => void): unknown
  setWindowOpenHandler(handler: () => { action: 'deny' }): void
}

export function lockNavigation(contents: GuardedContents): void {
  for (const name of ['will-navigate', 'will-redirect', 'will-attach-webview']) {
    contents.on(name, (event) => event.preventDefault())
  }
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
}

interface FocusableWindow {
  isMinimized(): boolean
  restore(): void
  focus(): void
}

export function focusExisting(window: FocusableWindow | undefined): void {
  if (!window) return
  if (window.isMinimized()) window.restore()
  window.focus()
}
