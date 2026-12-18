// P0a-10: screenshots of the mock site, one per entry of design/mock-site/screens.json.
// Run with Electron (no network, nothing leaves this PC):
//     node_modules/electron/dist/electron.exe scripts/tools/mock-screens.mjs
// Each entry: { "name": "trade-ticket", "hash": "#trade", "before": "optional JavaScript run in the page first" }.
// The pictures go to design/mock-site/screens/<name>.png.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { app, BrowserWindow } from 'electron'

const root = resolve(import.meta.dirname, '../..')
const site = join(root, 'design', 'mock-site')
const out = join(site, 'screens')

// A throwaway profile, so a screenshot run never touches any app data.
app.setPath('userData', join(app.getPath('temp'), `wickwise-mock-screens-${process.pid}`))

async function capture(window, screen) {
  try {
    // Stored data is cleared before every page, so the pictures do not depend on each other.
    await window.webContents.session.clearStorageData()
    await window.loadURL(pathToFileURL(join(site, 'index.html')).href)
    await sleep(300)
    // Switched like a visitor would, not loaded straight onto the route.
    if (screen.hash) await window.webContents.executeJavaScript(`location.hash = ${JSON.stringify(screen.hash)}`)
    await sleep(300)
    if (screen.before) {
      await window.webContents.executeJavaScript(screen.before)
      await sleep(300)
    }
    const image = await window.webContents.capturePage()
    if (image.isEmpty()) throw new Error('empty picture')
    writeFileSync(join(out, `${screen.name}.png`), image.toPNG())
    console.log(`ok   ${screen.name}`)
    return true
  } catch (error) {
    console.error(`FAIL ${screen.name}: ${error.message}`)
    return false
  }
}

// Waiting for `ready` at the top level of an ES module stops Electron from starting, so it is not done here.
async function main() {
  const screens = JSON.parse(readFileSync(join(site, 'screens.json'), 'utf8'))
  mkdirSync(out, { recursive: true })
  const window = new BrowserWindow({ show: false, width: 1280, height: 860, webPreferences: { sandbox: true, contextIsolation: true } })
  let failed = 0
  for (const screen of screens) {
    if (!(await capture(window, screen))) failed += 1
  }
  app.exit(failed ? 1 : 0)
}

app.whenReady().then(main, (error) => {
  console.error(error)
  app.exit(2)
})
