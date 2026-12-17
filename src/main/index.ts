import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, ipcMain, session } from 'electron'
import { createHandler, isTrustedUrl, rendererTarget } from './ipc/register'
import { denyPermissions, focusExisting, lockNavigation } from './security'
import { resolveUserData } from './userData'
import { createWindow } from './window'

// Must run before the single-instance lock and `ready` (DEC-50).
const userData = resolveUserData({
  isPackaged: app.isPackaged,
  appData: app.getPath('appData'),
  override: process.env['WICKWISE_USER_DATA']
})
if (userData) app.setPath('userData', userData)

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  start()
}

function start(): void {
  const rendererFile = join(__dirname, '../renderer/index.html')
  const target = rendererTarget({
    isPackaged: app.isPackaged,
    devUrl: process.env['ELECTRON_RENDERER_URL'],
    fileUrl: pathToFileURL(rendererFile).href
  })

  app.on('web-contents-created', (_event, contents) => lockNavigation(contents))
  app.on('second-instance', () => focusExisting(BrowserWindow.getAllWindows()[0]))
  app.on('window-all-closed', () => app.quit())

  void app.whenReady().then(() => {
    denyPermissions(session.defaultSession, (message) => console.warn(message))

    ipcMain.handle(
      'app:getVersion',
      createHandler(
        'app:getVersion',
        () => ({ version: app.getVersion() }),
        (url) => isTrustedUrl(url, target)
      )
    )

    const window = createWindow()
    if (target.devUrl) void window.loadURL(target.devUrl)
    else void window.loadFile(rendererFile)
  })
}
