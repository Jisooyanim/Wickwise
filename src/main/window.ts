import { join } from 'node:path'
import { app, BrowserWindow, type BrowserWindowConstructorOptions } from 'electron'

// The only place a window is built. The four safety settings stay literals (DEC-47, C11).
export function windowOptions(): BrowserWindowConstructorOptions {
  return {
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    title: 'Wickwise',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      preload: join(__dirname, '../preload/index.js'),
      devTools: !app.isPackaged
    }
  }
}

export function createWindow(): BrowserWindow {
  const window = new BrowserWindow(windowOptions())
  window.once('ready-to-show', () => window.show())
  return window
}
