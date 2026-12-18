import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, session } from 'electron'
import { APP_URL, registerAppScheme, serveAppFiles } from './appProtocol'
import { handlerImpls } from './ipc/handlers'
import { createHandler, isTrustedUrl, rendererTarget } from './ipc/register'
import { denyDownloads, denyPermissions, focusExisting, lockNavigation } from './security'
import { resolveUserData } from './userData'
import { createWindow } from './window'

// Must run before the single-instance lock and `ready` (DEC-50).
const userData = resolveUserData({
  isPackaged: app.isPackaged,
  appData: app.getPath('appData'),
  override: process.env['WICKWISE_USER_DATA']
})
if (userData) app.setPath('userData', userData)
registerAppScheme()

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  start()
}

function start(): void {
  const target = rendererTarget({
    isPackaged: app.isPackaged,
    devUrl: process.env['ELECTRON_RENDERER_URL'],
    appUrl: APP_URL
  })

  app.on('web-contents-created', (_event, contents) => lockNavigation(contents))
  app.on('second-instance', () => {
    console.warn('second instance: focusing the first window')
    focusExisting(BrowserWindow.getAllWindows()[0])
  })
  app.on('window-all-closed', () => app.quit())

  void app.whenReady().then(() => {
    denyPermissions(session.defaultSession, (message) => console.warn(message))
    denyDownloads(session.defaultSession, (message) => console.warn(message))
    serveAppFiles(join(__dirname, '../renderer'))

    const impls = handlerImpls({ version: () => app.getVersion() })
    const trusted = (url: string) => isTrustedUrl(url, target)
    ipcMain.handle('app:getVersion', createHandler('app:getVersion', impls['app:getVersion'], trusted))

    const window = createWindow()
    void window.loadURL(target.devUrl ?? APP_URL)
  })
}
